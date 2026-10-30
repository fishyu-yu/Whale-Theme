const scriptLoads = new Map();
const tokenFields = { recaptcha: 'recaptcha_data', turnstile: 'turnstile_token', 'recaptcha-v3': 'recaptcha_v3_token' };
let callbackId = 0;
let activeChallenge = false;
const cancelled = () => new DOMException('已取消验证', 'AbortError');
const enabled = value => value === true || value === 1 || value === '1';

export function resolveCaptchaConfig(config = {}, fallbackType = 'google') {
  const rawType = config.captcha_type || fallbackType;
  const type = { google: 'recaptcha', cloudflare: 'turnstile' }[rawType] || rawType;
  // Older V2board installations also put the Turnstile key in recaptcha_site_key.
  const siteKey = type === 'turnstile'
    ? config.turnstile_site_key || (!config.captcha_type ? config.recaptcha_site_key : '')
    : config[type === 'recaptcha-v3' ? 'recaptcha_v3_site_key' : 'recaptcha_site_key'];
  return { enabled: enabled(config.is_captcha ?? config.is_recaptcha), type, siteKey, tokenField: config.captcha_type ? tokenFields[type] : 'recaptcha_data' };
}

function loadProvider(type, siteKey) {
  const provider = () => type === 'turnstile' ? window.turnstile : window.grecaptcha;
  const ready = api => typeof api?.[type === 'recaptcha-v3' ? 'execute' : 'render'] === 'function';
  if (ready(provider())) return Promise.resolve(provider());
  const src = type === 'turnstile'
    ? 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
    : `https://www.recaptcha.net/recaptcha/api.js?render=${type === 'recaptcha-v3' ? encodeURIComponent(siteKey) : 'explicit'}`;
  if (!scriptLoads.has(src)) {
    const load = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      const callback = `__whaleCaptchaReady${++callbackId}`;
      let timeout, settled = false;
      const finish = failure => {
        if (settled) return;
        settled = true;
        clearTimeout(timeout);
        delete window[callback];
        if (failure) {
          script.remove();
          scriptLoads.delete(src);
          reject(new Error('验证组件加载失败，请检查网络后重试。'));
        } else resolve(provider());
      };
      // api.js can finish downloading before its dependencies are ready.
      // The provider's onload callback is the render-ready signal.
      window[callback] = () => finish(!ready(provider()));
      script.src = `${src}&onload=${callback}`;
      script.async = true;
      script.defer = true;
      script.onerror = () => finish(true);
      timeout = setTimeout(() => finish(true), 20000);
      document.head.appendChild(script);
    });
    scriptLoads.set(src, load);
  }
  return scriptLoads.get(src);
}

function providerChallengeVisible() {
  return [...document.querySelectorAll('iframe')].some(frame => {
    try {
      const url = new URL(frame.src);
      return /(^|\.)(google\.com|recaptcha\.net)$/.test(url.hostname)
        && /\/recaptcha\/.+\/bframe/.test(url.pathname)
        && frame.getBoundingClientRect().height > 0
        && getComputedStyle(frame).visibility !== 'hidden';
    } catch { return false; }
  });
}

export const isCaptchaCancel = error => error?.name === 'AbortError';

export function requestCaptcha({ enabled, type, siteKey, tokenField = tokenFields[type], action = 'register', signal } = {}) {
  if (signal?.aborted) return Promise.reject(cancelled());
  if (!enabled) return Promise.resolve({});
  if (!tokenFields[type] || !tokenField) return Promise.reject(new Error('当前人机验证类型暂不支持，请联系管理员。'));
  if (!siteKey) return Promise.reject(new Error('站点尚未配置人机验证密钥，请联系管理员。'));
  if (activeChallenge) return Promise.reject(new Error('请先完成当前安全验证。'));
  activeChallenge = true;

  return new Promise((resolve, reject) => {
    const previousFocus = document.activeElement;
    // Google's image challenge is appended to body and must remain above this
    // ARIA overlay, outside the native dialog top layer.
    const overlay = document.createElement('div');
    overlay.className = 'whale-captcha-overlay';
    overlay.innerHTML = '<section class="whale-captcha-dialog" role="dialog" aria-modal="true" aria-labelledby="whale-captcha-title" aria-describedby="whale-captcha-description" tabindex="-1"><div class="whale-captcha-progress" role="progressbar" aria-label="正在加载安全验证" aria-hidden="true"></div><header><h2 id="whale-captcha-title">安全验证</h2><button type="button" class="whale-captcha-close" aria-label="取消安全验证">×</button></header><p id="whale-captcha-description">完成验证后将自动继续。</p><div class="whale-captcha-status" role="status" aria-live="polite">正在加载验证组件…</div><div class="whale-captcha-widget"></div><div class="whale-captcha-error" role="alert" hidden></div><button type="button" class="whale-captcha-retry" hidden>重新验证</button></section>';
    document.body.appendChild(overlay);
    document.body.classList.add('whale-captcha-open');
    const root = document.getElementById('app');
    const priorInert = root?.inert;
    if (root) root.inert = true;
    const dialog = overlay.querySelector('.whale-captcha-dialog');
    const widget = overlay.querySelector('.whale-captcha-widget');
    const status = overlay.querySelector('.whale-captcha-status');
    const error = overlay.querySelector('.whale-captcha-error');
    const retry = overlay.querySelector('.whale-captcha-retry');
    const progress = overlay.querySelector('.whale-captcha-progress');
    let settled = false, removed = false, attempt = 0, widgetId, api, executionTimeout, closeTimeout, resultToken, resultFailure;
    const closeAnimations = [];

    const setLoading = message => {
      dialog.dataset.loading = 'true';
      progress.setAttribute('aria-hidden', 'false');
      widget.setAttribute('aria-busy', 'true');
      status.hidden = false;
      status.textContent = message;
    };
    const stopLoading = () => {
      dialog.dataset.loading = 'false';
      progress.setAttribute('aria-hidden', 'true');
      widget.setAttribute('aria-busy', 'false');
      status.hidden = true;
    };
    const ready = () => {
      stopLoading();
      widget.classList.add('is-ready');
    };

    const cleanupWidget = () => {
      clearTimeout(executionTimeout);
      if (widgetId !== undefined) {
        try {
          if (type === 'turnstile') api?.remove(widgetId);
          else api?.reset(widgetId);
        } catch { /* Provider cleanup must not trap the dialog. */ }
      }
      widgetId = undefined;
      widget.replaceChildren();
    };
    const remove = () => {
      if (removed) return;
      removed = true;
      clearTimeout(closeTimeout);
      closeAnimations.forEach(animation => animation.cancel());
      cleanupWidget();
      signal?.removeEventListener('abort', abort);
      document.removeEventListener('keydown', onKeydown, true);
      overlay.remove();
      document.body.classList.remove('whale-captcha-open');
      if (root) root.inert = priorInert;
      activeChallenge = false;
      const restoreFocus = () => { if (previousFocus?.isConnected) previousFocus.focus(); };
      restoreFocus();
      if (previousFocus?.disabled) setTimeout(restoreFocus, 0);
      if (resultFailure || signal?.aborted) reject(resultFailure || cancelled());
      else resolve({ [tokenField]: resultToken });
    };
    const finish = (token, failure, immediate = false) => {
      if (settled) {
        if (immediate && !removed) { resultFailure = failure || resultFailure; remove(); }
        return;
      }
      settled = true;
      attempt++;
      clearTimeout(executionTimeout);
      resultToken = token;
      resultFailure = failure;
      dialog.style.minHeight = `${dialog.getBoundingClientRect().height}px`;
      stopLoading();
      if (immediate || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || !overlay.animate || !dialog.animate) {
        remove();
        return;
      }
      overlay.dataset.closing = 'true';
      try {
        const overlayStyle = getComputedStyle(overlay), dialogStyle = getComputedStyle(dialog);
        const timing = { duration: 180, easing: 'cubic-bezier(.4, 0, 1, 1)', fill: 'forwards' };
        closeAnimations.push(overlay.animate([{ opacity: overlayStyle.opacity }, { opacity: 0 }], timing));
        closeAnimations.push(dialog.animate([
          { opacity: dialogStyle.opacity, transform: dialogStyle.transform },
          { opacity: 0, transform: 'translateY(8px) scale(.98)' }
        ], timing));
        closeTimeout = setTimeout(remove, 240);
        Promise.allSettled(closeAnimations.map(animation => animation.finished)).then(remove);
      } catch { remove(); }
    };
    const cancel = () => finish('', cancelled());
    const abort = () => finish('', cancelled(), true);
    const onKeydown = event => {
      if (settled) {
        if (event.key === 'Escape' || event.key === 'Tab') event.preventDefault();
        return;
      }
      if (providerChallengeVisible()) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        cancel();
      } else if (event.key === 'Tab') {
        const focusable = [...dialog.querySelectorAll('button:not([disabled]):not([hidden]), iframe, a[href], [tabindex="0"]')].filter(node => node.getClientRects().length);
        const first = focusable[0], last = focusable.at(-1);
        if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog)) {
          event.preventDefault(); last?.focus();
        } else if (!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) {
          event.preventDefault(); first?.focus();
        }
      }
    };
    const render = async () => {
      const id = ++attempt;
      const valid = () => !settled && id === attempt && !signal?.aborted;
      cleanupWidget();
      widget.classList.remove('is-ready');
      setLoading('正在加载验证组件…');
      error.hidden = true;
      retry.hidden = true;
      const fail = message => {
        if (!valid()) return;
        attempt++;
        cleanupWidget();
        stopLoading();
        error.textContent = message;
        error.hidden = false;
        retry.hidden = false;
      };
      const success = token => Promise.resolve().then(() => {
        if (!valid()) return;
        if (typeof token !== 'string' || !token.trim()) return fail('未收到有效验证结果，请重新验证。');
        finish(token);
      });
      try {
        api = await loadProvider(type, siteKey);
        if (!valid()) return;
        if (type === 'recaptcha-v3') {
          setLoading('正在进行安全验证…');
          executionTimeout = setTimeout(() => fail('安全验证超时，请重新验证。'), 25000);
          const token = await api.execute(siteKey, { action });
          success(token);
          return;
        }
        const target = document.createElement('div');
        widget.appendChild(target);
        const options = {
          sitekey: siteKey,
          theme: document.body.classList.contains('dark-theme') ? 'dark' : 'light',
          callback: success,
          'expired-callback': () => fail('验证已过期，请重新验证。'),
          'error-callback': () => fail('验证服务连接失败，请检查网络后重试。')
        };
        if (type === 'turnstile') {
          options.size = widget.clientWidth < 300 ? 'compact' : 'flexible';
          options.action = action;
          options.retry = 'never';
          options['before-interactive-callback'] = () => {
            if (!valid()) return;
            clearTimeout(executionTimeout);
            ready();
          };
          options['timeout-callback'] = () => fail('安全验证超时，请重新验证。');
        } else options.size = widget.clientWidth < 304 ? 'compact' : 'normal';
        widgetId = api.render(target, options);
        if (!valid()) { cleanupWidget(); return; }
        const frame = type === 'recaptcha' ? target.querySelector('iframe') : null;
        if (type === 'turnstile') {
          if (dialog.dataset.loading === 'true') {
            setLoading('正在进行安全验证…');
            executionTimeout = setTimeout(() => fail('验证服务连接超时，请检查网络后重试。'), 30000);
          }
        } else if (frame) {
          // render() creates an iframe before its network content has loaded.
          // Keep a visible status and a retry path instead of a blank popup.
          executionTimeout = setTimeout(() => fail('验证组件加载超时，请检查网络后重试。'), 20000);
          frame.addEventListener('load', () => {
            if (!valid()) return;
            clearTimeout(executionTimeout);
            ready();
          }, { once: true });
        } else ready();
      } catch (cause) {
        fail(cause?.message || '验证组件加载失败，请重试。');
      }
    };
    overlay.querySelector('.whale-captcha-close').addEventListener('click', cancel);
    overlay.addEventListener('click', event => { if (event.target === overlay) cancel(); });
    retry.addEventListener('click', render);
    document.addEventListener('keydown', onKeydown, true);
    signal?.addEventListener('abort', abort, { once: true });
    dialog.focus();
    if (signal?.aborted) abort();
    else render();
  });
}

import { enabled } from './core.mjs';
import { icon } from './icons.mjs';
import { enterDialog, exitDialog } from './motion.mjs';
import { closeSelectMenu } from './select.mjs';

const scripts = new Map();
const protectedActions = new Set(['register', 'send_email_verify']);
const tokenFields = { turnstile: 'turnstile_token', recaptcha: 'recaptcha_data', 'recaptcha-v3': 'recaptcha_v3_token' };
export const captchaRequired = (guest = {}, action) => protectedActions.has(action) && enabled(guest.is_captcha ?? guest.is_recaptcha);
export const captchaCancelled = error => error?.name === 'AbortError';
const cancelled = () => new DOMException('已取消安全验证。', 'AbortError');
async function withTimeout(value, milliseconds, message, signal) {
  let timer, abort;
  try {
    return await Promise.race([value, new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error(message)), milliseconds);
      abort = () => reject(cancelled());
      if (signal?.aborted) abort(); else signal?.addEventListener('abort', abort, { once: true });
    })]);
  } finally { clearTimeout(timer); if (abort) signal?.removeEventListener('abort', abort); }
}

function loadScript(src) {
  if (scripts.has(src)) return scripts.get(src);
  const promise = new Promise((resolve, reject) => {
    const script = document.createElement('script'); let timer;
    const fail = () => { clearTimeout(timer); scripts.delete(src); script.remove(); reject(new Error('人机验证加载失败，请检查网络后重试。')); };
    script.src = src; script.async = true; script.defer = true;
    script.onload = () => { clearTimeout(timer); resolve(); }; script.onerror = fail;
    timer = setTimeout(fail, 20000); document.head.append(script);
  });
  scripts.set(src, promise); return promise;
}
async function loadProvider(type, guest) {
  if (type === 'turnstile') {
    if (!window.turnstile?.render) await loadScript('https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit');
    if (!window.turnstile?.render) throw new Error('人机验证尚未就绪，请重试。');
    return window.turnstile;
  }
  const key = type === 'recaptcha-v3' ? guest.recaptcha_v3_site_key : guest.recaptcha_site_key;
  if (!window.grecaptcha?.ready || !(type === 'recaptcha-v3' ? window.grecaptcha.execute : window.grecaptcha.render)) {
    await loadScript(`https://www.google.com/recaptcha/api.js?render=${type === 'recaptcha-v3' ? encodeURIComponent(key) : 'explicit'}`);
  }
  if (!window.grecaptcha?.ready) throw new Error('人机验证尚未就绪，请重试。');
  await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('人机验证连接超时，请重试。')), 15000);
    window.grecaptcha.ready(() => { clearTimeout(timeout); resolve(); });
  });
  return window.grecaptcha;
}

function providerChallengeVisible() {
  return [...document.querySelectorAll('iframe')].some(frame => {
    try {
      const url = new URL(frame.src);
      const provider = /(^|\.)(google\.com|recaptcha\.net)$/.test(url.hostname) && /\/recaptcha\/.+\/bframe/.test(url.pathname);
      return provider && frame.getBoundingClientRect().height > 0 && getComputedStyle(frame).visibility !== 'hidden';
    } catch { return false; }
  });
}

function openPopup({ action, type, onCancel, onRetry }) {
  // Google v2 adds its challenge iframe to body. A native dialog's top layer
  // would cover that iframe, so verification deliberately uses an ARIA overlay.
  const previousFocus = document.activeElement;
  const overlay = document.createElement('div'); overlay.className = 'captcha-overlay';
  overlay.innerHTML = `<section class="captcha-dialog" role="dialog" aria-modal="true" aria-labelledby="captcha-title" aria-describedby="captcha-description" tabindex="-1"><header class="captcha-heading"><span class="captcha-emblem">${icon('shield')}</span><div><span class="section-label">SECURE CONNECTION</span><h2 id="captcha-title">安全验证</h2></div><button type="button" class="icon-btn" data-captcha-close aria-label="取消安全验证">${icon('close')}</button></header><p id="captcha-description" class="captcha-description">${action === 'register' ? '完成验证后，继续创建账号。' : '完成验证后，继续发送邮箱验证码。'}</p><div class="captcha-status" role="status" aria-live="polite"><span class="spinner"></span><span data-captcha-status>正在连接验证服务…</span></div><div class="captcha-stage"></div><p class="captcha-error" role="alert" hidden></p><footer class="captcha-footer"><span>${type === 'turnstile' ? '由 Cloudflare Turnstile 提供安全保护' : '由 Google reCAPTCHA 提供安全保护'}</span><button type="button" class="btn btn-secondary captcha-retry" hidden>重新验证 ${icon('refresh')}</button></footer></section>`;
  document.body.append(overlay); document.body.classList.add('captcha-open');
  const dialog = overlay.querySelector('.captcha-dialog'), status = overlay.querySelector('.captcha-status'), error = overlay.querySelector('.captcha-error'), retry = overlay.querySelector('.captcha-retry');
  const roots = [document.getElementById('app'), document.getElementById('modal-root')].filter(Boolean);
  const priorInert = roots.map(root => root.inert); roots.forEach(root => root.inert = true);
  let closeResolve, closing = false, removed = false;
  const closed = new Promise(resolve => closeResolve = resolve);
  const controller = new AbortController();
  const finish = () => {
    if (removed) return; removed = true;
    dialog.getAnimations().forEach(animation => animation.cancel());
    controller.abort(); overlay.remove(); document.body.classList.remove('captcha-open');
    roots.forEach((root, index) => root.inert = priorInert[index]);
    const restoreFocus = () => { if (previousFocus?.isConnected && (!document.activeElement || document.activeElement === document.body)) previousFocus.focus(); };
    restoreFocus();
    // The initiating submit/send button is re-enabled by its promise handler.
    if (previousFocus?.disabled) setTimeout(restoreFocus, 0);
    closeResolve();
  };
  overlay.querySelector('[data-captcha-close]').onclick = onCancel; retry.onclick = onRetry;
  overlay.addEventListener('click', event => { if (event.target === overlay) onCancel(); });
  document.addEventListener('keydown', event => {
    if (providerChallengeVisible()) return;
    if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); onCancel(); return; }
    if (event.key !== 'Tab') return;
    const focusable = [...dialog.querySelectorAll('button:not([disabled]):not([hidden]), iframe, a[href], [tabindex="0"]')].filter(node => !node.hidden && node.getClientRects().length);
    const first = focusable[0], last = focusable.at(-1);
    if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog)) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) { event.preventDefault(); first?.focus(); }
  }, { capture: true, signal: controller.signal });
  enterDialog(dialog); dialog.focus();
  return {
    stage: overlay.querySelector('.captcha-stage'),
    loading(text) { error.hidden = true; retry.hidden = true; status.hidden = false; overlay.querySelector('[data-captcha-status]').textContent = text; },
    ready() { status.hidden = true; },
    error(message) { status.hidden = true; error.textContent = message; error.hidden = false; retry.hidden = false; },
    close({ immediate = false } = {}) {
      if (removed) return closed;
      if (immediate) finish();
      else if (!closing) { closing = true; overlay.dataset.closing = 'true'; exitDialog(dialog, finish); }
      return closed;
    }
  };
}

// The controller is independently testable with local provider mocks. Production
// always uses the configured provider and sends its opaque token to Xboard.
export function createCaptchaManager({ popup = openPopup, provider = loadProvider } = {}) {
  let current = null;
  function dispose() {
    if (!current) return;
    current.aborted = true;
    if (current.settling) current.popup?.close({ immediate: true });
    else current.finish(cancelled(), undefined, true);
  }
  async function request({ action, guest = {}, signal } = {}) {
    if (signal?.aborted) throw cancelled();
    if (!captchaRequired(guest, action)) return {};
    if (current) throw new Error('请先完成当前安全验证。');
    const type = guest.captcha_type || 'recaptcha';
    if (!tokenFields[type]) throw new Error('当前人机验证类型暂不支持，请联系管理员。');
    const key = guest[type === 'turnstile' ? 'turnstile_site_key' : type === 'recaptcha-v3' ? 'recaptcha_v3_site_key' : 'recaptcha_site_key'];
    if (!key) throw new Error('站点尚未配置有效的人机验证密钥，请联系管理员。');
    closeSelectMenu({ immediate: true });
    return new Promise((resolve, reject) => {
      const session = { popup: null, attempt: 0, widgetId: undefined, provider: null, settling: false, aborted: false, work: new AbortController() };
      current = session;
      const cleanupWidget = () => {
        if (session.widgetId !== undefined) { try { if (type === 'turnstile') session.provider?.remove(session.widgetId); else session.provider?.reset(session.widgetId); } catch {} }
        session.widgetId = undefined;
      };
      session.finish = (error, token, immediate = false) => {
        if (session.settling) return;
        session.settling = true; session.attempt++; cleanupWidget(); session.work.abort();
        signal?.removeEventListener('abort', abort);
        Promise.resolve(session.popup?.close({ immediate })).then(() => {
          if (current === session) current = null;
          if (error || session.aborted || signal?.aborted) reject(error || cancelled());
          else resolve({ [tokenFields[type]]: token });
        }, closeError => { if (current === session) current = null; reject(closeError); });
      };
      const abort = () => { session.aborted = true; session.finish(cancelled(), undefined, true); };
      const attempt = async () => {
        if (session.settling || current !== session) return;
        const id = ++session.attempt; cleanupWidget(); session.popup.stage.replaceChildren(); session.popup.loading('正在连接验证服务…');
        const valid = () => current === session && !session.settling && id === session.attempt && !signal?.aborted;
        const fail = message => {
          if (!valid()) return;
          session.attempt++; cleanupWidget(); session.popup.error(message);
        };
        const success = token => Promise.resolve().then(() => {
          if (!valid()) return;
          if (!token || typeof token !== 'string') return fail('未收到有效验证结果，请重新验证。');
          session.finish(null, token);
        });
        try {
          const api = await provider(type, guest); if (!valid()) return; session.provider = api;
          if (type === 'recaptcha-v3') {
            session.popup.loading('正在进行安全验证…');
            const token = await withTimeout(api.execute(key, { action }), 25000, '安全验证超时，请重新验证。', session.work.signal); if (valid()) success(token);
          } else {
            const options = { sitekey: key, theme: document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light', callback: success, 'expired-callback': () => fail('验证已过期，请重新验证。'), 'error-callback': () => fail('验证服务连接失败，请检查网络后重试。') };
            const compact = session.popup.stage.clientWidth < 300;
            if (type === 'turnstile') { options.size = compact ? 'compact' : 'flexible'; options.action = action; options['timeout-callback'] = () => fail('验证超时，请重新验证。'); }
            else options.size = compact ? 'compact' : 'normal';
            session.widgetId = api.render(session.popup.stage, options);
            if (valid()) session.popup.ready(); else cleanupWidget();
          }
        } catch (error) { fail(error.message || '验证服务暂时不可用，请重试。'); }
      };
      try {
        session.popup = popup({ action, type, onCancel: () => session.finish(cancelled()), onRetry: attempt });
        signal?.addEventListener('abort', abort, { once: true });
        if (signal?.aborted) abort(); else attempt();
      } catch (error) { session.finish(error, undefined, true); }
    });
  }
  return { request, dispose };
}
const manager = createCaptchaManager();
export const requestCaptcha = options => manager.request(options);
export const disposeCaptcha = () => manager.dispose();

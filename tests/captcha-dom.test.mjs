import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const preference = { matches: true, addEventListener() {} };
globalThis.matchMedia = () => preference;
const { createCaptchaManager, captchaCancelled } = await import('../src/captcha.mjs');
const flush = async () => { for (let i = 0; i < 6; i++) await Promise.resolve(); };
const settings = { is_captcha: 1, captcha_type: 'turnstile', turnstile_site_key: 'local-dom-test' };

class LocalAnimation extends EventTarget {
  constructor() {
    super(); this.playState = 'running';
    this.finished = new Promise((resolve, reject) => { this.resolve = resolve; this.reject = reject; });
    this.finished.catch(() => {});
  }
  cancel() { if (this.playState === 'idle') return; this.playState = 'idle'; this.dispatchEvent(new Event('cancel')); this.reject(new Error('cancelled')); }
  finish() { if (this.playState !== 'running') return; this.playState = 'finished'; this.dispatchEvent(new Event('finish')); this.resolve(); }
}

function fixture({ type = 'turnstile', provider: override } = {}) {
  const dom = new JSDOM('<!doctype html><html><body><main id="app"><button id="trigger">发送验证码</button><input id="next"></main><div id="modal-root"></div><div id="toast" role="status"></div></body></html>', { url: 'https://local.invalid/' });
  const { window } = dom;
  Object.defineProperty(window.HTMLElement.prototype, 'inert', { configurable: true, get() { return this.hasAttribute('inert'); }, set(value) { this.toggleAttribute('inert', !!value); } });
  const animations = new WeakMap();
  window.HTMLElement.prototype.getAnimations = function () { return (animations.get(this) || []).filter(a => a.playState === 'running'); };
  window.HTMLElement.prototype.animate = function () { const animation = new LocalAnimation(); animations.set(this, [...(animations.get(this) || []), animation]); return animation; };
  globalThis.window = window; globalThis.document = window.document;
  globalThis.AbortController = window.AbortController;
  globalThis.getComputedStyle = window.getComputedStyle.bind(window);
  let options, host; const cleaned = [];
  const sdk = {
    render(stage, callbacks) {
      host = stage; options = callbacks;
      const widget = window.document.createElement('iframe'); widget.title = '本地模拟验证控件'; widget.src = 'about:blank'; stage.append(widget);
      return 1;
    },
    remove(id) { cleaned.push(id); host?.replaceChildren(); },
    reset(id) { cleaned.push(id); host?.replaceChildren(); }
  };
  const manager = createCaptchaManager({ provider: override || (async () => sdk) });
  const doc = window.document, trigger = doc.getElementById('trigger'); trigger.focus();
  return {
    dom, window, doc, manager, cleaned, trigger,
    get options() { return options; },
    get overlay() { return doc.querySelector('.captcha-overlay'); },
    get dialog() { return doc.querySelector('.captcha-dialog'); },
    request(extra = {}) { return manager.request({ action: 'send_email_verify', guest: { ...settings, captcha_type: type, recaptcha_site_key: 'local-dom-test' }, ...extra }); },
    done() { preference.matches = true; manager.dispose(); dom.window.close(); }
  };
}

function assertRestored(f) {
  assert.equal(f.overlay, null);
  assert.equal(f.doc.body.classList.contains('captcha-open'), false);
  assert.equal(f.doc.getElementById('app').inert, false);
  assert.equal(f.doc.getElementById('modal-root').inert, false);
}

test('real popup close button cancels and restores application, body state and trigger focus', async () => {
  const f = fixture();
  try {
    const request = f.request(); const rejection = assert.rejects(request, captchaCancelled); await flush();
    assert.equal(f.doc.getElementById('app').inert, true);
    assert.equal(f.doc.body.classList.contains('captcha-open'), true);
    assert.equal(f.dialog.getAttribute('role'), 'dialog');
    assert.equal(f.dialog.getAttribute('aria-modal'), 'true');
    assert.equal(f.doc.activeElement, f.dialog);
    assert.ok(f.dialog.querySelector('.captcha-emblem svg'));
    f.dialog.querySelector('[data-captcha-close]').click(); await rejection;
    assertRestored(f); assert.equal(f.doc.activeElement, f.trigger); assert.deepEqual(f.cleaned, [1]);
  } finally { f.done(); }
});

test('Escape and backdrop cancellation never submit, and reopening does not retain old key handlers', async () => {
  const f = fixture();
  try {
    const first = f.request(); const firstRejected = assert.rejects(first, captchaCancelled); await flush();
    f.dialog.dispatchEvent(new f.window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await firstRejected; assertRestored(f);
    const second = f.request(); const secondRejected = assert.rejects(second, captchaCancelled); await flush();
    assert.ok(f.overlay); f.overlay.click(); await secondRejected; assertRestored(f);
  } finally { f.done(); }
});

test('successful provider callback removes the real popup and returns only the backend token field', async () => {
  const f = fixture();
  try {
    const request = f.request(); await flush(); f.options.callback('single-use-dom-token');
    assert.deepEqual(await request, { turnstile_token: 'single-use-dom-token' });
    assertRestored(f); assert.deepEqual(f.cleaned, [1]);
  } finally { f.done(); }
});

test('route abort removes real overlay while SDK load is pending and late loading cannot resurrect it', async () => {
  let completeLoad, renders = 0;
  const f = fixture({ provider: () => new Promise(resolve => completeLoad = resolve) });
  try {
    const controller = new f.window.AbortController();
    const request = f.request({ signal: controller.signal }); const rejection = assert.rejects(request, captchaCancelled);
    assert.ok(f.overlay); controller.abort(); await rejection; assertRestored(f);
    completeLoad({ render() { renders++; }, remove() {} }); await flush();
    assert.equal(renders, 0); assertRestored(f);
  } finally { f.done(); }
});

test('Google body challenge remains focusable above an ARIA popup without a native dialog top layer', async () => {
  const f = fixture({ type: 'recaptcha' });
  try {
    const request = f.request(); const rejection = assert.rejects(request, captchaCancelled); await flush();
    const challenge = f.doc.createElement('iframe'); challenge.src = 'https://www.google.com/recaptcha/api2/bframe'; challenge.title = '本地模拟 Google 挑战'; challenge.style.position = 'fixed'; challenge.style.zIndex = '2000000000';
    challenge.getBoundingClientRect = () => ({ height: 400, width: 300, x: 0, y: 0 }); f.doc.body.append(challenge);
    challenge.focus(); assert.equal(f.doc.activeElement, challenge);
    assert.equal(challenge.inert, false); assert.equal(f.doc.querySelector('dialog[open]'), null);
    challenge.dispatchEvent(new f.window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    assert.ok(f.overlay, 'provider challenge handles its own Escape first');
    f.dialog.querySelector('[data-captcha-close]').click(); await rejection; assertRestored(f);
  } finally { f.done(); }
});

test('animated exit retains the overlay until completion, then releases it and restores inert state', async () => {
  const f = fixture(); preference.matches = false;
  try {
    const request = f.request(); const rejection = assert.rejects(request, captchaCancelled); await flush();
    f.dialog.querySelector('[data-captcha-close]').click();
    assert.equal(f.overlay.dataset.closing, 'true'); assert.equal(f.doc.getElementById('app').inert, true);
    const exit = f.dialog.getAnimations().at(-1); assert.ok(exit); exit.finish();
    await rejection; assertRestored(f);
  } finally { f.done(); }
});

test('cancel restores focus after the initiating busy button is re-enabled by its handler', async () => {
  const f = fixture();
  try {
    const request = f.request(); const rejection = assert.rejects(request, captchaCancelled); await flush();
    f.trigger.disabled = true; f.dialog.querySelector('[data-captcha-close]').click(); await rejection;
    f.trigger.disabled = false;
    await new Promise(resolve => setTimeout(resolve, 5));
    assertRestored(f); assert.equal(f.doc.activeElement, f.trigger);
  } finally { f.done(); }
});

test('renderAuth send/register integration waits for popup success and cancellation never sends either request', async () => {
  const f = fixture(); const requests = [], callbacks = [], timeoutHandles = [], intervalHandles = [];
  const originalTimeout = globalThis.setTimeout, originalInterval = globalThis.setInterval;
  globalThis.setTimeout = (...args) => { const handle = originalTimeout(...args); timeoutHandles.push(handle); return handle; };
  globalThis.setInterval = (...args) => { const handle = originalInterval(...args); intervalHandles.push(handle); return handle; };
  globalThis.localStorage = f.window.localStorage; globalThis.sessionStorage = f.window.sessionStorage;
  globalThis.location = f.window.location; globalThis.FormData = f.window.FormData;
  f.window.MESL_PREVIEW_FETCH = async (url, options) => { requests.push({ url, data: JSON.parse(options.body) }); return new Response(JSON.stringify({ status: 'success', data: url.endsWith('/register') ? { auth_data: 'Bearer local-auth-flow' } : true }), { headers: { 'Content-Type': 'application/json' } }); };
  f.window.turnstile = { render(stage, options) { callbacks.push(options); return callbacks.length; }, remove() {} };
  const { state } = await import('../src/runtime.mjs');
  const { renderAuth } = await import('../src/auth.mjs');
  const { disposeCaptcha } = await import('../src/captcha.mjs');
  try {
    state.guest = { ...settings, is_email_verify: 1 }; state.configError = ''; state.sent = {}; state.controller = new f.window.AbortController();
    renderAuth('register');
    assert.equal(f.doc.querySelector('#auth-form .captcha'), null);
    assert.equal(callbacks.length, 0, 'no provider widget is mounted while the form is idle');
    const email = f.doc.getElementById('email'), send = f.doc.getElementById('send-code'); email.value = 'auth-flow';
    send.click(); await flush(); assert.ok(f.overlay); assert.equal(requests.length, 0);
    f.dialog.querySelector('[data-captcha-close]').click(); await flush();
    assert.equal(requests.length, 0); assert.equal(send.disabled, false); assertRestored(f);
    send.click(); await flush(); assert.ok(f.overlay); assert.equal(requests.length, 0);
    callbacks.at(-1).callback('fresh-auth-flow-token');
    for (let tries = 0; tries < 50 && !/秒后重发/.test(send.textContent); tries++) await new Promise(resolve => setTimeout(resolve, 1));
    assertRestored(f); assert.equal(requests.length, 1);
    assert.equal(requests[0].url, '/api/v1/passport/comm/sendEmailVerify');
    assert.deepEqual(requests[0].data, { email: 'auth-flow@gmail.com', turnstile_token: 'fresh-auth-flow-token' });
    assert.equal(send.disabled, true); assert.match(send.textContent, /秒后重发/);
    assert.equal(f.doc.querySelector('[data-error]').hidden, true);
    f.doc.getElementById('email_code').value = '123456';
    f.doc.getElementById('password').value = 'local-test-password';
    f.doc.getElementById('password_confirm').value = 'local-test-password';
    f.doc.querySelector('[name="terms"]').checked = true;
    const form = f.doc.getElementById('auth-form'); form.requestSubmit(); await flush();
    assert.ok(f.overlay); assert.equal(requests.length, 1, 'register must wait for its own new verification');
    f.dialog.querySelector('[data-captcha-close]').click(); await flush();
    assertRestored(f); assert.equal(requests.length, 1);
    form.requestSubmit(); await flush(); callbacks.at(-1).callback('fresh-registration-token');
    for (let tries = 0; tries < 50 && f.window.location.hash !== '#/dashboard'; tries++) await new Promise(resolve => setTimeout(resolve, 1));
    assertRestored(f); assert.equal(requests.length, 2);
    assert.equal(requests[1].url, '/api/v1/passport/auth/register');
    assert.equal(requests[1].data.turnstile_token, 'fresh-registration-token');
    assert.notEqual(requests[1].data.turnstile_token, requests[0].data.turnstile_token);
    assert.equal(f.window.location.hash, '#/dashboard');
  } finally {
    disposeCaptcha(); state.controller?.abort(); f.done();
    timeoutHandles.forEach(clearTimeout); intervalHandles.forEach(clearInterval);
    globalThis.setTimeout = originalTimeout; globalThis.setInterval = originalInterval;
  }
});

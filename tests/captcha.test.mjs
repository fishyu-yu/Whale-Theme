import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.matchMedia = () => ({ matches: true, addEventListener() {} });
globalThis.document = { documentElement: { dataset: { theme: 'light' } } };
const { createCaptchaManager, captchaRequired, captchaCancelled } = await import('../src/captcha.mjs');
const flush = async () => { for (let i = 0; i < 5; i++) await Promise.resolve(); };
const guest = (type = 'turnstile') => ({ is_captcha: 1, captcha_type: type, turnstile_site_key: 'local-site-key', recaptcha_site_key: 'local-site-key', recaptcha_v3_site_key: 'local-site-key' });
function fixture({ type = 'turnstile', width = 320, loader } = {}) {
  const widgets = [], removals = [], popups = [];
  const sdk = {
    render(stage, options) { widgets.push({ stage, options }); return widgets.length; },
    remove(id) { removals.push(id); }, reset(id) { removals.push(id); },
    async execute(key, options) { widgets.push({ key, options }); return `fresh-token-${widgets.length}`; }
  };
  const manager = createCaptchaManager({
    provider: loader || (async () => sdk),
    popup(options) {
      const item = { ...options, closeCalls: [], errors: [], stage: { clientWidth: width, replaceChildren() {} }, loading() {}, ready() {}, error(message) { this.errors.push(message); }, close(options) { this.closeCalls.push(options); } };
      popups.push(item); return item;
    }
  });
  return { manager, widgets, removals, popups, sdk, request: (options = {}) => manager.request({ action: 'register', guest: guest(type), ...options }) };
}

test('only backend-protected operations prompt; disabled captcha and login/reset submit remain direct', async () => {
  const f = fixture();
  assert.equal(captchaRequired(guest(), 'register'), true);
  assert.equal(captchaRequired(guest(), 'send_email_verify'), true);
  for (const action of ['login', 'forget', 'token_login']) assert.deepEqual(await f.request({ action }), {});
  assert.deepEqual(await f.request({ guest: { ...guest(), is_captcha: 0 } }), {});
  assert.equal(f.popups.length, 0);
});

test('cancelling verification never continues the protected API operation and late callbacks are ignored', async () => {
  const f = fixture(); let submitted = 0;
  const request = f.request().then(data => { submitted++; return data; });
  const rejection = assert.rejects(request, captchaCancelled);
  await flush(); f.popups[0].onCancel(); await rejection;
  f.widgets[0].options.callback('late-token'); await flush();
  assert.equal(submitted, 0);
  assert.deepEqual(f.removals, [1]);
  assert.equal(f.popups[0].closeCalls.length, 1);
});

test('each send/register attempt requires a fresh provider result rather than reusing the previous token', async () => {
  const f = fixture();
  const first = f.request({ action: 'send_email_verify' }); await flush();
  f.widgets[0].options.callback('first-token');
  assert.deepEqual(await first, { turnstile_token: 'first-token' });
  const second = f.request(); await flush();
  assert.equal(f.popups.length, 2); assert.equal(f.widgets.length, 2);
  f.widgets[0].options.callback('first-token'); await flush();
  assert.equal(f.popups[1].closeCalls.length, 0);
  f.widgets[1].options.callback('second-token');
  assert.deepEqual(await second, { turnstile_token: 'second-token' });
});

test('route cancellation while SDK loads prevents widget rendering and original operation', async () => {
  let ready; const sdk = { render() { throw new Error('must not render after route changed'); } };
  const f = fixture({ loader: () => new Promise(resolve => ready = resolve) });
  const controller = new AbortController();
  const request = f.request({ signal: controller.signal }); const rejection = assert.rejects(request, captchaCancelled);
  controller.abort(); await rejection; ready(sdk); await flush();
  assert.equal(f.popups[0].closeCalls[0].immediate, true);
});

test('loader failure stays in popup and retry can complete with a new attempt', async () => {
  let tries = 0; let sdk;
  const f = fixture({ loader: async () => { if (++tries === 1) throw new Error('provider offline'); return sdk; } }); sdk = f.sdk;
  const request = f.request(); await flush();
  assert.deepEqual(f.popups[0].errors, ['provider offline']);
  f.popups[0].onRetry(); await flush();
  f.widgets[0].options.callback('retried-token');
  assert.deepEqual(await request, { turnstile_token: 'retried-token' });
});

test('expired widgets cannot submit even if an old success callback arrives later', async () => {
  const f = fixture(); const request = f.request(); await flush();
  f.widgets[0].options['expired-callback']();
  f.widgets[0].options.callback('expired-token'); await flush();
  assert.equal(f.popups[0].closeCalls.length, 0);
  assert.match(f.popups[0].errors[0], /过期/);
  f.popups[0].onRetry(); await flush();
  f.widgets[1].options.callback('current-token');
  assert.deepEqual(await request, { turnstile_token: 'current-token' });
});

test('Google v2 uses compact widget on small popups and the Xboard recaptcha_data field', async () => {
  const f = fixture({ type: 'recaptcha', width: 240 }); const request = f.request(); await flush();
  assert.equal(f.widgets[0].options.size, 'compact');
  f.widgets[0].options.callback('google-token');
  assert.deepEqual(await request, { recaptcha_data: 'google-token' });
  assert.deepEqual(f.removals, [1]);
});

test('Google v3 executes on the requested action and returns a newly generated token each time', async () => {
  const f = fixture({ type: 'recaptcha-v3' });
  assert.deepEqual(await f.request({ action: 'send_email_verify' }), { recaptcha_v3_token: 'fresh-token-1' });
  assert.deepEqual(await f.request(), { recaptcha_v3_token: 'fresh-token-2' });
  assert.deepEqual(f.widgets.map(w => w.options.action), ['send_email_verify', 'register']);
});

test('overlapping requests do not replace the challenge already in progress', async () => {
  const f = fixture(); const first = f.request(); const rejection = assert.rejects(first, captchaCancelled); await flush();
  await assert.rejects(f.request({ action: 'send_email_verify' }), /先完成当前/);
  assert.equal(f.popups.length, 1); f.manager.dispose(); await rejection;
});

test('cancelling a pending v3 execution also releases its local timeout work', async () => {
  const f = fixture({ type: 'recaptcha-v3', loader: async () => ({ execute: () => new Promise(() => {}) }) });
  const request = f.request(); const rejection = assert.rejects(request, captchaCancelled); await flush();
  f.manager.dispose(); await rejection;
  assert.equal(f.popups[0].closeCalls[0].immediate, true);
});

test('navigation during the successful popup exit discards the token instead of continuing', async () => {
  let callbacks, closeDone;
  const manager = createCaptchaManager({
    provider: async () => ({ render: (_, options) => { callbacks = options; return 1; }, remove() {} }),
    popup: () => ({ stage: { clientWidth: 320, replaceChildren() {} }, loading() {}, ready() {}, error() {}, close({ immediate }) { if (immediate) closeDone?.(); else return new Promise(resolve => closeDone = resolve); } })
  });
  const request = manager.request({ action: 'register', guest: guest() }); const rejection = assert.rejects(request, captchaCancelled);
  await flush(); callbacks.callback('token-before-navigation'); await flush();
  manager.dispose(); await rejection;
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolveCaptchaConfig, requestCaptcha, isCaptchaCancel } from '../src/utils/captchaChallenge.mjs';

const require = createRequire(import.meta.url);
const { parse } = require('@vue/compiler-sfc');
const { parse: parseScript } = require('@babel/parser');

test('Xboard config selects its provider, site key and request field over frontend defaults', () => {
  for (const [type, key, field] of [
    ['turnstile', 'turnstile_site_key', 'turnstile_token'],
    ['recaptcha', 'recaptcha_site_key', 'recaptcha_data'],
    ['recaptcha-v3', 'recaptcha_v3_site_key', 'recaptcha_v3_token']
  ]) {
    assert.deepEqual(resolveCaptchaConfig({ is_captcha: '1', captcha_type: type, [key]: 'site-key' }, 'google'),
      { enabled: true, type, siteKey: 'site-key', tokenField: field });
  }
  assert.equal(resolveCaptchaConfig({ is_captcha: 0, is_recaptcha: 1 }).enabled, false);
  assert.equal(resolveCaptchaConfig({ is_captcha: '0' }).enabled, false);
});

test('legacy V2board config keeps its provider aliases and recaptcha_data payload', () => {
  assert.deepEqual(resolveCaptchaConfig({ is_recaptcha: true, recaptcha_site_key: 'old-key' }, 'cloudflare'),
    { enabled: true, type: 'turnstile', siteKey: 'old-key', tokenField: 'recaptcha_data' });
  assert.equal(resolveCaptchaConfig({ is_recaptcha: 1, recaptcha_site_key: 'old-key' }).type, 'recaptcha');
  assert.equal(resolveCaptchaConfig({ is_captcha: 1, captcha_type: 'turnstile', recaptcha_site_key: 'wrong-provider' }).siteKey, '');
});

test('disabled CAPTCHA needs no DOM; missing keys, unknown providers and pre-aborted requests fail closed', async () => {
  assert.deepEqual(await requestCaptcha({ enabled: false }), {});
  await assert.rejects(requestCaptcha({ enabled: true, type: 'turnstile' }), /密钥/);
  await assert.rejects(requestCaptcha({ enabled: true, type: 'unknown', siteKey: 'key' }), /暂不支持/);
  const controller = new AbortController(); controller.abort();
  await assert.rejects(requestCaptcha({ signal: controller.signal }), isCaptchaCancel);
});

function mountLogic(layout, page, { captcha = true, configFailure = false } = {}) {
  const text = readFileSync(new URL(`../src/views/auth/${layout}/${page}.vue`, import.meta.url), 'utf8');
  const { descriptor, errors } = parse(text);
  assert.deepEqual(errors, []);
  const script = descriptor.script.content;
  const ast = parseScript(script, { sourceType: 'module' });
  const imports = ast.program.body.filter(n => n.type === 'ImportDeclaration');
  const importNames = imports.flatMap(n => n.specifiers.map(s => s.local.name));
  let body = script;
  for (const node of [...imports].reverse()) body = body.slice(0, node.start) + body.slice(node.end);
  body = body.replace('export default', 'return');
  const mounted = [], unmounted = [], toasts = [], requests = [], challenges = [];
  const noop = () => {};
  const config = { is_email_verify: 1, is_captcha: captcha ? 1 : 0, captcha_type: 'turnstile', turnstile_site_key: 'key' };
  const mocks = {
    ref: value => ({ value }), reactive: value => value, computed: getter => ({ get value() { return getter(); } }),
    onMounted: fn => mounted.push(fn), onBeforeUnmount: fn => unmounted.push(fn),
    useRouter: () => ({ push: noop }), useNavigator: () => ({ goTo: noop }),
    useI18n: () => ({ t: key => key }), useToast: () => ({ showToast: (...args) => toasts.push(args) }),
    isValidEmail: email => /^[^@]+@[^@]+\.[^@]+$/.test(email), isCaptchaCancel,
    useCaptcha: settings => action => {
      if (!resolveCaptchaConfig(settings).enabled) return Promise.resolve({});
      return new Promise((resolve, reject) => challenges.push({ action, resolve, reject }));
    },
    getWebsiteConfig: async () => { if (configFailure) throw Error('config unavailable'); return { data: config }; },
    sendEmailVerify: async data => { requests.push(['send', data]); return { data: true }; },
    register: async data => { requests.push(['register', data]); return { data: {} }; },
    resetPassword: async data => { requests.push(['reset', data]); return { data: true }; },
    checkLoginStatus: () => false, shouldShowAuthPopup: () => false,
    CAPTCHA_CONFIG: { captchaType: 'google' }, AUTH_LAYOUT_CONFIG: {}, SITE_CONFIG: {},
    AUTH_CONFIG: { autoAgreeTerms: true, popup: {}, verificationCode: { showCheckSpamTip: false } },
  };
  const fakeWindow = { EZ_CONFIG: { API_CONFIG: { showCheckBackend: false } }, location: { search: '', hash: '', href: 'https://local.invalid/' }, addEventListener: noop, removeEventListener: noop };
  const component = new Function(...importNames, 'window', 'document', 'setTimeout', 'setInterval', 'console', body)(
    ...importNames.map(name => mocks[name] ?? {}), fakeWindow,
    { addEventListener: noop, removeEventListener: noop }, noop, noop, { log: noop, error: noop });
  const state = component.setup();
  const ready = async () => { mounted.forEach(fn => fn()); for (let i = 0; i < 6; i++) await Promise.resolve(); };
  Object.assign(state.formData, { email: 'test@example.invalid', verificationCode: '123456', password: 'test-pass-123', confirmPassword: 'test-pass-123', newPassword: 'test-pass-123', agreeTerms: true });
  return { state, ready, toasts, requests, challenges, template: descriptor.template.content };
}

for (const layout of ['split', 'center']) {
  test(`${layout} register validates first, then awaits a fresh popup token for each protected action`, async () => {
    const f = mountLogic(layout, 'Register'); await f.ready();
    assert.equal(f.challenges.length, 0);
    assert.doesNotMatch(f.template, /form-recaptcha|form-turnstile|captcha-modal|captcha-container/);
    f.state.formData.password = '';
    await f.state.handleRegister(); assert.equal(f.challenges.length, 0);
    f.state.formData.password = 'test-pass-123';
    const send = f.state.sendVerificationCode();
    assert.equal(f.state.loading.value, true);
    assert.equal(f.requests.length, 0);
    await f.state.sendVerificationCode(); assert.equal(f.challenges.length, 1);
    f.challenges[0].resolve({ turnstile_token: 'email-token' }); await send;
    assert.deepEqual(f.requests[0], ['send', { email: 'test@example.invalid', isForgetPassword: false, turnstile_token: 'email-token' }]);
    assert.equal(f.state.cooldown.value, 60);
    assert.equal(f.state.loading.value, false);
    const submit = f.state.handleRegister();
    assert.equal(f.challenges[1].action, 'register'); assert.equal(f.requests.length, 1);
    f.challenges[1].resolve({ turnstile_token: 'register-token' }); await submit;
    assert.equal(f.requests[1][1].turnstile_token, 'register-token');
    assert.equal(f.requests[1][1].email_code, 123456);
  });

  for (const page of ['Register', 'ForgotPassword']) {
    test(`${layout} ${page} cancellation never sends email or starts a cooldown; retry starts a new challenge`, async () => {
      const f = mountLogic(layout, page); await f.ready();
      const send = f.state.sendVerificationCode();
      f.challenges[0].reject(new DOMException('cancelled', 'AbortError')); await send;
      assert.deepEqual(f.requests, []); assert.equal(f.state.cooldown.value, 0);
      assert.equal(f.state.loading.value, false); assert.deepEqual(f.toasts, []);
      const retry = f.state.sendVerificationCode();
      assert.equal(f.challenges.length, 2);
      f.challenges[1].resolve({ turnstile_token: 'fresh-token' }); await retry;
      assert.equal(f.requests[0][1].isForgetPassword, page === 'ForgotPassword');
      assert.equal(f.requests[0][1].turnstile_token, 'fresh-token');
    });

    test(`${layout} ${page} disabled CAPTCHA submits directly and missing config blocks submission`, async () => {
      const f = mountLogic(layout, page, { captcha: false }); await f.ready();
      await f.state.sendVerificationCode();
      assert.equal(f.challenges.length, 0); assert.equal(f.requests.length, 1);
      assert.equal('turnstile_token' in f.requests[0][1], false);
      const blocked = mountLogic(layout, page, { configFailure: true }); await blocked.ready();
      await blocked.state.sendVerificationCode();
      await (page === 'Register' ? blocked.state.handleRegister() : blocked.state.handleSubmit());
      assert.equal(blocked.requests.length, 0); assert.equal(blocked.challenges.length, 0);
    });
  }
}

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolveCaptchaConfig } from '../src/utils/captchaChallenge.mjs';

const require = createRequire(import.meta.url);
const { parse } = require('@babel/parser');
const requestSource = readFileSync(new URL('../src/api/request.js', import.meta.url), 'utf8');
const requestAst = parse(requestSource, { sourceType: 'module' });
const registration = requestAst.program.body.find(node => node.type === 'ExpressionStatement'
  && requestSource.slice(node.expression.callee?.start, node.expression.callee?.end) === 'request.interceptors.request.use');
const interceptor = registration.expression.arguments[0];
const authSource = readFileSync(new URL('../src/api/auth.js', import.meta.url), 'utf8');
const authAst = parse(authSource, { sourceType: 'module' });
const send = authAst.program.body.find(node => node.type === 'ExportNamedDeclaration'
  && node.declaration?.id?.name === 'sendEmailVerify').declaration;

function transport() {
  const window = { EZ_CONFIG: { PANEL_TYPE: 'Xboard', API_MIDDLEWARE_ENABLED: false } };
  const configure = new Function('window', 'getApiBaseUrl', 'isXiaoV2board', 'isXboard', 'localStorage', 'require', 'CUSTOM_HEADERS_CONFIG',
    'const isEncrypted = false; return (' + requestSource.slice(interceptor.start, interceptor.end) + ');')(
    window, () => '/api/v1', () => false, () => true, { getItem: () => null }, () => ({ getCookie: () => null }), { enabled: false });
  return new Function('window', 'request', authSource.slice(send.start, send.end) + '; return sendEmailVerify;')(
    window, options => configure({ ...options, headers: { 'Content-Type': 'application/json' } }));
}

for (const [type, key, field] of [
  ['turnstile', 'turnstile_site_key', 'turnstile_token'],
  ['recaptcha', 'recaptcha_site_key', 'recaptcha_data'],
  ['recaptcha-v3', 'recaptcha_v3_site_key', 'recaptcha_v3_token']
]) {
  test(`${type}: enabling CAPTCHA changes only its token field in the real Xboard request serializer`, () => {
    const sendEmailVerify = transport();
    const base = { email: 'request-test@example.invalid', isForgetPassword: false };
    const withoutCaptcha = sendEmailVerify(base);
    const resolved = resolveCaptchaConfig({ is_captcha: 1, captcha_type: type, [key]: 'site-key' });
    const token = 'opaque+token/with&reserved=characters';
    const withCaptcha = sendEmailVerify({ ...base, [resolved.tokenField]: token });
    assert.equal(withCaptcha.url, '/passport/comm/sendEmailVerify');
    assert.equal(withCaptcha.url, withoutCaptcha.url);
    assert.equal(withCaptcha.baseURL, withoutCaptcha.baseURL);
    assert.deepEqual(withCaptcha.headers, withoutCaptcha.headers);
    assert.equal(withCaptcha.headers['Content-Type'], 'application/x-www-form-urlencoded');
    assert.equal(withCaptcha.data.get(field), token);
    withCaptcha.data.delete(field);
    assert.deepEqual([...withCaptcha.data], [...withoutCaptcha.data]);
    assert.equal(withoutCaptcha.data.has('from'), false);
    assert.equal(withoutCaptcha.data.has('email_from_address'), false);
  });
}

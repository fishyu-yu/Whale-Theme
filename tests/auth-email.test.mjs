import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><div id="app"></div><div id="toast"></div><div id="modal-root"></div>', { url: 'https://local.invalid/#/register' });
const { window } = dom;
globalThis.window = window; globalThis.document = window.document;
globalThis.localStorage = window.localStorage; globalThis.sessionStorage = window.sessionStorage;
globalThis.location = window.location; globalThis.FormData = window.FormData;
globalThis.matchMedia = () => ({ matches: true, addEventListener() {} });
window.MESL_CONFIG = { email_suffixes: 'f1shyu.com' };
const { state } = await import('../src/runtime.mjs');
const { renderAuth } = await import('../src/auth.mjs');
after(() => dom.window.close());

const flush = async () => { for (let i = 0; i < 3; i++) await new Promise(resolve => setImmediate(resolve)); };
const response = (value, status = 200) => new Response(JSON.stringify(value), { status, headers: { 'Content-Type': 'application/json' } });
function fixture(t, fetcher) {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
  state.guest = { is_email_verify: 1, is_captcha: 0 }; state.configError = ''; state.sent = {}; state.controller = new window.AbortController();
  document.getElementById('toast').textContent = '';
  window.MESL_PREVIEW_FETCH = fetcher;
  renderAuth('register');
  document.getElementById('email').value = 'test2';
  t.after(() => { state.controller.abort(); document.getElementById('app').replaceChildren(); t.mock.timers.reset(); });
  return { send: document.getElementById('send-code'), error: document.querySelector('[data-error]'), toast: document.getElementById('toast') };
}

test('HTTP 520 does not report email success or start a cooldown; a retry clears stale errors', async t => {
  const requests = []; let completeRetry;
  const f = fixture(t, async (url, options) => {
    requests.push({ url, options });
    if (requests.length === 1) return response({ status: 'fail', message: '', error: '邮件服务暂不可用' }, 520);
    return new Promise(resolve => completeRetry = resolve);
  });
  f.send.click(); await flush();
  assert.equal(requests.length, 1);
  assert.equal(requests[0].url, '/api/v1/passport/comm/sendEmailVerify');
  assert.equal(requests[0].options.method, 'POST');
  assert.deepEqual(JSON.parse(requests[0].options.body), { email: 'test2@f1shyu.com' });
  assert.equal(requests[0].options.headers.Authorization, undefined);
  assert.equal(f.error.hidden, false); assert.equal(f.error.textContent, '邮件服务暂不可用');
  assert.equal(f.send.disabled, false); assert.equal(f.send.textContent, '发送验证码');
  assert.equal(state.sent['test2@f1shyu.com'], undefined); assert.equal(f.toast.textContent, '');

  f.send.click(); await flush();
  assert.equal(f.error.hidden, true); assert.equal(f.send.disabled, true);
  f.send.click(); await flush(); assert.equal(requests.length, 2, 'busy retry must not send duplicate requests');
  completeRetry(response({ status: 'success', message: '操作成功', data: true, error: null })); await flush();
  assert.equal(f.error.hidden, true); assert.equal(f.send.disabled, true); assert.match(f.send.textContent, /秒后重发/);
  assert.ok(state.sent['test2@f1shyu.com'] > Date.now());
  assert.match(f.toast.textContent, /发送请求已受理/);
  assert.doesNotMatch(f.toast.textContent, /验证码已发送/);
});

test('backend duplicate-send responses remain errors and never claim email delivery', async t => {
  for (const message of ['验证码已发送，请过一会儿再请求', 'Email verification code has been sent, please request again later']) {
    await t.test(message, async t => {
      const f = fixture(t, async () => response({ status: 'fail', message, data: null, error: null }, 400));
      f.send.click(); await flush();
      assert.equal(f.error.hidden, false); assert.match(f.error.textContent, /发送请求过于频繁/);
      assert.doesNotMatch(f.error.textContent, /验证码已发送/);
      assert.equal(f.toast.textContent, ''); assert.equal(state.sent['test2@f1shyu.com'], undefined);
      assert.equal(f.send.disabled, false);
    });
  }
});

test('other backend HTTP 400 validation failures preserve their actual explanation', async t => {
  const f = fixture(t, async () => response({ status: 'fail', message: '邮箱后缀不在白名单中', error: null }, 400));
  f.send.click(); await flush();
  assert.equal(f.error.textContent, '邮箱后缀不在白名单中'); assert.equal(f.toast.textContent, '');
  assert.equal(f.send.disabled, false);
});

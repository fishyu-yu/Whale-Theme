import test from 'node:test';
import assert from 'node:assert/strict';
import { createAPI, availablePeriods, money, bytes, safeURL, normalizeBase, arrayConfig, escapeHTML } from '../src/core.mjs';
const json = (value, status = 200) => new Response(JSON.stringify(value), { status, headers: { 'Content-Type': 'application/json' } });

test('Xboard success envelope preserves null, booleans and numeric zero', async () => {
  for (const data of [null, false, 0, true, { auth_data: 'Bearer example' }]) {
    const api = createAPI({ fetcher: async () => json({ status: 'success', message: 'Success', data }) });
    assert.deepEqual(await api('guest/comm/config'), data);
  }
});
test('authenticated requests forward the exact Xboard auth_data header', async () => {
  let actual;
  const api = createAPI({ base: '/api/v1/', getToken: () => 'Bearer opaque-token', fetcher: async (...args) => { actual = args; return json({ data: [] }); } });
  await api('user/knowledge/fetch', { data: { id: 8, language: 'zh-CN', keyword: 'a & b', missing: undefined } });
  assert.equal(actual[0], '/api/v1/user/knowledge/fetch?id=8&language=zh-CN&keyword=a+%26+b');
  assert.equal(actual[1].headers.Authorization, 'Bearer opaque-token');
  assert.equal(actual[1].credentials, 'omit');
  assert.equal(actual[1].cache, 'no-store');
});
test('guest and login requests never send a stored token', async () => {
  let actual;
  const api = createAPI({ getToken: () => 'private-token', fetcher: async (...args) => { actual = args; return json({ data: true }); } });
  await api('passport/auth/login', { method: 'POST', auth: false, data: { email: 'test@example.com', password: 'example-password' } });
  assert.equal(actual[1].headers.Authorization, undefined);
  assert.deepEqual(JSON.parse(actual[1].body), { email: 'test@example.com', password: 'example-password' });
});
test('checkout preserves top-level payment type instead of unwrapping data', async () => {
  const payment = { type: 0, data: 'https://pay.example.com/qr' };
  const api = createAPI({ fetcher: async () => json(payment) });
  assert.deepEqual(await api('user/order/checkout', { method: 'POST', raw: true }), payment);
});
test('business failures, validation errors and non-JSON responses are visible', async () => {
  let api = createAPI({ fetcher: async () => json({ status: 'fail', message: '邀请码无效', data: null }, 422) });
  await assert.rejects(api('passport/auth/register'), /邀请码无效/);
  api = createAPI({ fetcher: async () => json({ errors: { email: ['邮箱格式错误'] } }, 422) });
  await assert.rejects(api('passport/auth/register'), /邮箱格式错误/);
  api = createAPI({ fetcher: async () => new Response('<html>404</html>', { status: 404 }) });
  await assert.rejects(api('user/info'), /HTTP 404/);
});

test('Xboard singular error details survive generic or missing failure messages', async () => {
  for (const error of ['邮件服务连接失败', ['邮件服务连接失败'], { email: ['邮件服务连接失败'] }]) {
    const api = createAPI({ fetcher: async () => json({ status: 'fail', message: '操作失败', data: null, error }, 520) });
    await assert.rejects(api('passport/comm/sendEmailVerify', { method: 'POST', auth: false }), failure => {
      assert.equal(failure.message, '邮件服务连接失败');
      assert.equal(failure.status, 520);
      return true;
    });
  }
});

test('520 JSON without details and HTML gateway failures show a server error with HTTP status', async () => {
  for (const body of [{}, null, { status: 'fail', message: '  ', error: null }]) {
    const api = createAPI({ fetcher: async () => json(body, 520) });
    await assert.rejects(api('passport/comm/sendEmailVerify'), failure => failure.status === 520 && /服务器.*HTTP 520.*联系管理员/.test(failure.message));
  }
  const api = createAPI({ fetcher: async () => new Response('<html>gateway error</html>', { status: 520 }) });
  await assert.rejects(api('passport/comm/sendEmailVerify'), failure => {
    assert.equal(failure.status, 520);
    assert.match(failure.message, /服务器.*HTTP 520/);
    assert.doesNotMatch(failure.message, /API 配置|<html>/);
    return true;
  });
});

test('backend email rate limiting is an HTTP 400 failure even though its message says sent', async () => {
  const message = '验证码已发送，请过一会儿再请求';
  const api = createAPI({ fetcher: async () => json({ status: 'fail', message, data: null, error: null }, 400) });
  await assert.rejects(api('passport/comm/sendEmailVerify', { method: 'POST', auth: false }), failure => failure.status === 400 && failure.message === message);
});
test('expired authenticated session calls logout; failed anonymous login does not', async () => {
  let called = 0;
  const api = createAPI({ onUnauthorized: () => called++, fetcher: async () => json({ message: '登录已过期' }, 401) });
  await assert.rejects(api('user/info')); assert.equal(called, 1);
  await assert.rejects(api('passport/auth/login', { auth: false })); assert.equal(called, 1);
});
test('unavailable network and aborted route requests remain distinguishable', async () => {
  const api = createAPI({ fetcher: async () => { throw new TypeError('offline'); } });
  await assert.rejects(api('user/info'), /无法连接服务器/);
  const controller = new AbortController(); controller.abort();
  const abortError = new DOMException('aborted', 'AbortError');
  const cancelled = createAPI({ fetcher: async () => { throw abortError; } });
  await assert.rejects(cancelled('user/info', { signal: controller.signal }), error => error === abortError);
});
test('free periods remain purchasable; absent or invalid prices and reset-only purchases are excluded', () => {
  const plan = { month_price: 0, quarter_price: null, half_year_price: '', year_price: 10000, two_year_price: -1, three_year_price: 'invalid', reset_price: 800 };
  assert.deepEqual(availablePeriods(plan), ['month_price', 'year_price']);
  assert.deepEqual(availablePeriods(plan, true), ['month_price', 'year_price', 'reset_price']);
});
test('money uses cents and traffic uses bytes without rounding negative balances into traffic', () => {
  assert.equal(money(1500), '¥15.00'); assert.equal(money(1201, '$'), '$12.01');
  assert.equal(bytes(300 * 1024 ** 3), '300 GB'); assert.equal(bytes(-50), '0 GB');
});
test('links reject executable URL schemes and API rejects protocol-relative URLs', () => {
  for (const url of ['javascript:alert(1)', 'data:text/html,hello', 'file:///secret', 'vbscript:test']) assert.equal(safeURL(url), '');
  assert.equal(safeURL('https://example.com/terms'), 'https://example.com/terms');
  assert.equal(safeURL('/terms'), '/terms');
  assert.equal(normalizeBase('https://panel.example.com/api/v1/'), 'https://panel.example.com/api/v1');
  for (const url of ['//example.com/api/v1', 'javascript:alert(1)', 'https://u:pass@example.com/api/v1']) assert.throws(() => normalizeBase(url));
});
test('invalid landing configuration degrades to an empty section and user text is escaped', () => {
  assert.deepEqual(arrayConfig('{broken'), []); assert.deepEqual(arrayConfig('{"title":"x"}'), []);
  assert.deepEqual(arrayConfig('[null,1,"text",{"title":"valid"}]'), [{ title: 'valid' }]);
  assert.equal(escapeHTML('<img onerror="x">'), '&lt;img onerror=&quot;x&quot;&gt;');
});

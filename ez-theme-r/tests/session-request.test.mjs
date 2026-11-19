import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const { parse } = createRequire(import.meta.url)('@babel/parser');
const source = name => readFileSync(new URL(`../src/api/${name}.js`, import.meta.url), 'utf8');
const requestSource = source('request');
const authSource = source('auth');
const requestAst = parse(requestSource, { sourceType: 'module' });
const authAst = parse(authSource, { sourceType: 'module' });
const extract = (code, node) => code.slice(node.start, node.end);
const interceptor = (phase, index = 0) => {
  const node = requestAst.program.body.find(({expression}) => expression?.callee && extract(requestSource, expression.callee) === `request.interceptors.${phase}.use`);
  return extract(requestSource, node.expression.arguments[index]);
};
const revoke = extract(authSource, authAst.program.body.find(({declaration}) => declaration?.id?.name === 'revokeCurrentLogin').declaration);

function getRevocation(authorization) {
  let captured;
  new Function('request', 'localStorage', 'getCookie', `${revoke}; revokeCurrentLogin();`)(
    options => { captured = options; return Promise.resolve(); },
    {getItem: () => authorization},
    () => null,
  );
  return captured;
}

test('explicit sign-out sends only the captured Xboard session, even after another login', () => {
  const options = getRevocation('Bearer previous-account');
  const configure = new Function('window', 'getApiBaseUrl', 'isXiaoV2board', 'isXboard', 'localStorage', 'CUSTOM_HEADERS_CONFIG',
    `const isEncrypted = false; return (${interceptor('request')});`)(
    { EZ_CONFIG: {} }, () => '/api/v1', () => false, () => true,
    {getItem: () => 'Bearer newly-signed-in'}, {enabled:true, headers:{Authorization:'Bearer override'}},
  );
  const sent = configure({...options, baseURL: '/api/v1'});
  assert.equal(sent.url, '/user/removeActiveSession');
  assert.equal(sent.headers.Authorization, 'Bearer previous-account');
  assert.equal(sent.data.get('session_id'), 'current');
  assert.equal(getRevocation('previous-legacy-token'), undefined);
});

test('a late successful HTTP response saying expired on a revocation cannot sign out a new account', () => {
  const handle = new Function('require', 'window', `return (${interceptor('response')});`)(
    () => { assert.fail('background revocation cannot call forceLogout'); },
    { location: { set href(_) { assert.fail('background revocation cannot redirect'); } } },
  );
  const data = {message:'未登录或登陆已过期'};
  assert.equal(handle({data,config:{sessionRevocation:true}}), data);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeLoginSessions } from '../src/views/profile/login-sessions.mjs';

const oldAppUa = 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36';
const edgeUa = 'Mozilla/5.0 (Windows NT 10.0) Chrome/140.0.0.0 Safari/537.36 Edg/140.0.0.0';
const now = Date.parse('2026-11-20T10:00:00Z');

test('patched Xboard shows full IPv4/IPv6, client types and timestamps without token fields', () => {
  const rows = normalizeLoginSessions([
    {id: 5, ip: '2001:db8::50', client_type: 'app', ua: `${oldAppUa} WhaleNetworkApp/1.0 (windows)`, login_at: '1795168800', token: 'ignored'},
    {id: 6, ip: '203.0.113.50', client_type: 'web', ua: edgeUa, created_at: '2026-11-19T10:00:00.000000Z', is_current: true},
  ], now);
  assert.deepEqual(rows, [
    {id:'5', ip:'2001:db8::50', type:'app', platform:'Windows', browser:null, form:'desktop', loginTime:1795168800000, current:false},
    {id:'6', ip:'203.0.113.50', type:'web', platform:'Windows', browser:'Edge', form:'desktop', loginTime:now-86_400_000, current:true},
  ]);
});

test('stock Sanctum data uses the login creation time, not last activity, and hides unknown metadata', () => {
  const [row] = normalizeLoginSessions([{ id: 10, name: 'random', last_used_at: '2026-11-20T09:00:00Z', created_at: '2026-11-10 14:59:20', ip: ' ' }], now);
  assert.equal(row.id, '10');
  assert.equal(row.loginTime, Date.parse('2026-11-10T14:59:20Z'));
  assert.equal(row.ip, null);
  assert.equal(row.type, 'unknown');
  assert.equal(row.platform, null);
});

test('legacy keyed sessions retain ids and do not mislabel the old App UA or explicit unknown', () => {
  const rows = normalizeLoginSessions({
    webpage: {ip: '192.0.2.7', ua: edgeUa, login_at: 5},
    oldApp: {ua: oldAppUa, login_at: 8},
    explicit: {client_type: 'unknown', ua: edgeUa, login_at: 7},
    app: {ua: `${oldAppUa} WhaleNetworkApp/1.0 (ios)`, login_at: 9},
  }, now);
  assert.deepEqual(rows.map(({id,type}) => [id,type]), [['app','app'], ['oldApp','unknown'], ['explicit','unknown'], ['webpage','web']]);
  assert.equal(rows[0].platform, 'iOS');
  assert.equal(rows[1].platform, null);
});

test('filters expired sessions without capping the count or collapsing shared IPs', () => {
  const sessions = Array.from({length: 12}, (_, i) => ({id: i+1, ip:'192.0.2.2', expires_at: '2026-12-01T10:00:00+00:00', login_at: i+1}));
  sessions.push({id: 100, expires_at: now/1000}, {id: 101, expires_at: '2026-11-20T08:00:00Z'});
  const rows = normalizeLoginSessions(sessions, now);
  assert.equal(rows.length, 12);
  assert.equal(rows[0].id, '12');
  assert.equal(rows[11].id, '1');
});

test('empty legacy and modern results are distinct from a malformed response', () => {
  assert.deepEqual(normalizeLoginSessions([]), []);
  assert.deepEqual(normalizeLoginSessions({}), []);
  for (const value of [undefined, null, '', 0, [null], [{}], {count:3}]) {
    assert.throws(() => normalizeLoginSessions(value), TypeError);
  }
});

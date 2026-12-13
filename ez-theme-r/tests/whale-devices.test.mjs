import test from 'node:test';
import assert from 'node:assert/strict';
import { deviceDetails, deviceSummary } from '../src/utils/whale-devices.mjs';
import { loginSessionList, revokeLogins } from '../src/views/profile/login-sessions.mjs';

const sessions = [{ id: 12 }, { id: '13' }, { id: 14 }];
const time = 1795168800;
const online = { count: 1, updated_at: time, window_seconds: 300 };
const item = { ip: '2001:db8::5', nodes: ['HK 01', 'Tokyo'], last_seen_at: time - 300 };
const details = { version: 1, current_session_id: '13', online: { ...online, items: [item] } };

test('stock sessions allow explicit single removals without guessing which session is current', () => {
  const list = loginSessionList(sessions, null, true);
  assert.equal(list.canRemoveOthers, false);
  assert.equal(list.targets.length, 3);
  assert.equal(loginSessionList(sessions, null, false).targets.length, 0);
});

test('only explicit unique numeric Xboard IDs can be acted on, never indexes or keyed legacy sessions', () => {
  for (const data of [ { 4: {ip:'192.0.2.4'} }, [{id:1},{ip:'192.0.2.4'}], [{id:1},{id:'1'}], ...[0, '01', 'current', 1.5, {}, [5], Number.MAX_SAFE_INTEGER+1].map(id=>[{id}]) ]) {
    assert.equal(loginSessionList(data, null, true).targets.length, 0);
  }
});

test('a single consistent marker enables bulk sign-out and protects the current session', () => {
  const marked = [{ id: 12 }, { id: '13', is_current: true }, { id: 14 }];
  for (const [data, id] of [[sessions, '13'], [marked, null], [marked, '13']]) {
    const list = loginSessionList(data, id, true);
    assert.equal(list.canRemoveOthers, true);
    assert.deepEqual(list.targets.map(s=>s.id), ['12','14']);
    assert.equal(list.rows[1].current, true);
  }
  assert.equal(loginSessionList(marked, '14', true).targets.length, 0);
  assert.equal(loginSessionList(marked, '15', true).targets.length, 0);
  assert.equal(loginSessionList(marked.map(row=>({...row, is_current:true})), null, true).canRemoveOthers, false);
});

test('sign-out verifies a refreshed list rather than counting acknowledgements or targeting new logins', async () => {
  const {targets} = loginSessionList(sessions, '13', true);
  const called = [];
  const refresh = async () => loginSessionList([{id:13},{id:14},{id:15}], '13', true);
  const { removed } = await revokeLogins(targets, async id => { called.push(id); return { data: true }; }, refresh, () => true);
  assert.deepEqual(called, ['12', '14']);
  assert.equal(removed, 1);
  const partial = await revokeLogins(targets, async () => { throw Error('timeout'); }, refresh, () => true);
  assert.equal(partial.removed, 1);
  await assert.rejects(revokeLogins([{current:true}], assert.fail, assert.fail, () => true));
  let active = true;
  const aborted = await revokeLogins(targets, async () => { active = false; return {data:true}; }, assert.fail, () => active);
  assert.equal(aborted, null);
});

test('no plugin or unrecognised extension is invisible; unavailable is not zero', () => {
  for (const data of [null, undefined, {}, {...details, version:2}]) {
    assert.equal(deviceSummary(data), null);
    assert.equal(deviceDetails(data), null);
  }
  assert.deepEqual(deviceDetails({...details,online:null}), { currentId:'13', online:null });
  assert.deepEqual(deviceSummary({ version:1, online }), {count:1, updatedAt:time*1000});
  assert.equal(deviceDetails({version:1, online:{...online, count:0, items:[]}}).online.count, 0);
});

test('v1 details only project display fields and convert Unix seconds, including the 300s boundary', () => {
  assert.deepEqual(deviceDetails({...details, token:'ignored'}), { currentId:'13', online:{ count:1, updatedAt:time*1000,
    items:[{ip:item.ip, nodes:item.nodes, lastSeen:(time-300)*1000,location:''}] } });
  for(const bad of [{count:-1},{count:'1'},{window_seconds:1},{updated_at:Infinity},{items:null},{items:[]},{items:[{...item,last_seen_at:time-301}]},{items:[{...item,ip:'<img>'}]}]) {
    assert.equal(deviceDetails({...details, online:{...details.online,...bad}}).online, null);
  }
  assert.equal(deviceDetails({...details,current_session_id:'current'}).currentId, null);
  const items = Array.from({length:100}, (_,i)=>({...item, ip:`192.0.2.${i}`}));
  assert.equal(deviceDetails({...details,online:{...online, count:110,items}}).online.items.length, 100);
});

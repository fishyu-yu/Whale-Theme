import test from 'node:test';
import assert from 'node:assert/strict';
import { trafficUsage, cents } from '../src/views/dashboard/portal-data.mjs';
test('traffic includes upload and download, clamps exhausted quota',()=>{
  assert.deepEqual(trafficUsage({transfer_enable:100,u:10,d:25}),{total:100,used:35,remaining:65,percent:35});
  assert.deepEqual(trafficUsage({transfer_enable:100,u:10,d:120}),{total:100,used:130,remaining:0,percent:100});
});
test('no quota and malformed values do not render NaN or negative balances',()=>{
  assert.deepEqual(trafficUsage({transfer_enable:0,u:10,d:0}),{total:0,used:10,remaining:0,percent:0});
  assert.deepEqual(trafficUsage({transfer_enable:'invalid',u:-1,d:Infinity}),{total:0,used:0,remaining:0,percent:0});
  assert.equal(cents(12800),'128.00');assert.equal(cents(undefined),'0.00');assert.equal(cents(-1),'0.00');
});

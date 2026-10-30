import test from 'node:test';
import assert from 'node:assert/strict';
import { formatLandingPlans } from '../src/views/landing/landing-plans.mjs';

test('landing plans use public panel prices in cents and available periods', () => {
  assert.deepEqual(formatLandingPlans([
    { id: 1, name: '月付', show: true, sell: true, month_price: 1500, transfer_enable: 100, device_limit: 3 },
    { id: 2, name: '年付', show: true, sell: true, month_price: null, year_price: 12900, transfer_enable: 500, device_limit: null },
    { id: 3, name: '隐藏', show: false, sell: true, month_price: 100 },
    { id: 4, name: '停售', show: true, sell: false, month_price: 100 },
  ]), [
    { id: 1, name: '月付', price: '15.00', period: '月', traffic: '100 GB', devices: '3 台设备' },
    { id: 2, name: '年付', price: '129.00', period: '年', traffic: '500 GB', devices: '设备数以套餐说明为准' },
  ]);
});

test('landing plans omit unusable price data and accept an empty response', () => {
  assert.deepEqual(formatLandingPlans([{ id: 1, month_price: null }, { id: 2, month_price: 'invalid' }]), []);
  assert.deepEqual(formatLandingPlans(null), []);
});

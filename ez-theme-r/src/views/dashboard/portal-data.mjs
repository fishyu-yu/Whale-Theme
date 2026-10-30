const positive = value => Number.isFinite(Number(value)) ? Math.max(0, Number(value)) : 0;
export function trafficUsage(subscription) {
  const total=positive(subscription.transfer_enable), used=positive(subscription.u)+positive(subscription.d);
  return { total, used, remaining: Math.max(0,total-used), percent:total>0?Math.min(100,used/total*100):0 };
}
export const cents = value => (positive(value)/100).toFixed(2);

const pricePeriods = [
  ['month_price', '月'],
  ['quarter_price', '季'],
  ['half_year_price', '半年'],
  ['year_price', '年'],
  ['two_year_price', '两年'],
  ['three_year_price', '三年'],
  ['onetime_price', '一次性'],
];

export function formatLandingPlans(data) {
  if (!Array.isArray(data)) return [];
  return data.filter(plan => plan && plan.id != null && plan.show !== false && plan.show !== 0 && plan.sell !== false && plan.sell !== 0)
    .map(plan => {
      const period = pricePeriods.find(([key]) => Number.isFinite(Number(plan[key])) && Number(plan[key]) >= 0 && plan[key] !== null && plan[key] !== '');
      if (!period) return null;
      const traffic = Number(plan.transfer_enable);
      const deviceLimit = Number(plan.device_limit);
      return {
        id: plan.id,
        name: String(plan.name || '订阅套餐'),
        price: (Number(plan[period[0]]) / 100).toFixed(2),
        period: period[1],
        traffic: Number.isFinite(traffic) && traffic > 0 ? `${traffic} GB` : '以套餐说明为准',
        devices: Number.isFinite(deviceLimit) && deviceLimit > 0 ? `${deviceLimit} 台设备` : '设备数以套餐说明为准',
      };
    }).filter(Boolean);
}

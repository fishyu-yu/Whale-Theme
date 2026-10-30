// This file is only bundled into the LOCAL preview, never the deployable theme.
import { previewCaptchaType } from './captcha-demo.mjs';
const GB = 1024 ** 3;
const now = Math.floor(Date.now() / 1000);
const plans = [
  { id: 1, name: '轻量计划', transfer_enable: 100, speed_limit: 300, device_limit: 3, month_price: 1500, quarter_price: 4200, year_price: 15000, onetime_price: null, content: '<p>轻度浏览、邮件往来与日常沟通。</p>', sell: true, renew: true, capacity_limit: null },
  { id: 2, name: '标准计划', transfer_enable: 300, speed_limit: 1000, device_limit: 5, month_price: 3000, quarter_price: 8400, year_price: 30000, reset_price: 1200, content: '<p>适合远程协作、高清视频与日常办公。</p>', sell: true, renew: true, capacity_limit: null },
  { id: 3, name: '进阶计划', transfer_enable: 800, speed_limit: null, device_limit: 10, month_price: 6500, quarter_price: 18000, year_price: 65000, content: '<p>更多流量，为高频使用预留充足空间。</p>', sell: true, renew: true, capacity_limit: null }
];
const user = { email: 'hello@example.com', balance: 1280, commission_balance: 4500, created_at: now - 86400 * 126, remind_expire: 1, remind_traffic: 0 };
const orders = [{ trade_no: '202610250001', plan: plans[1], period: 'month_price', total_amount: 3000, status: 3, created_at: now - 86400 * 5 }];
const tickets = [{ id: 1, subject: 'Windows 客户端的订阅导入问题', status: 0, reply_status: 1, created_at: now - 7200, updated_at: now - 3600, message: [ { id: 1, is_me: true, message: '你好，请问 Windows 客户端如何导入订阅？', created_at: now - 7200 }, { id: 2, is_me: false, message: '你好，在总览页点击「复制订阅地址」，然后在客户端中选择从剪贴板导入即可。你也可以查看使用文档中的详细步骤。', created_at: now - 3600 } ] }];
const codes = [{ code: 'whale2026' }];
const usedCaptchaTokens = new Set();
const documents = [ { id: 1, category: '快速上手', title: '开始你的第一次连接', body: '<h2>只需要三个步骤</h2><ol><li>在总览页复制你的订阅地址。</li><li>打开兼容的客户端，选择导入订阅。</li><li>更新节点并连接。</li></ol><blockquote><p>订阅地址包含私人凭证，请妥善保管。</p></blockquote>' }, { id: 2, category: '快速上手', title: 'Windows / macOS 使用指南', body: '<h2>电脑端使用指南</h2><p>安装兼容的订阅客户端，复制用户中心的订阅链接并导入。完成更新后选择合适的节点。</p><h3>遇到连接问题？</h3><p>先确认系统时间准确，订阅未过期，再尝试重新更新配置。仍有问题时请创建工单。</p>' }, { id: 3, category: '常见问题', title: '流量用量和重置时间', body: '<h2>查看你的用量</h2><p>在总览页可以查看上传、下载及剩余流量。重置时间和有效期以实际套餐为准。</p>' } ];
function response(data, status = 200, raw = false) { return new Response(JSON.stringify(raw ? data : { data }), { status, headers: { 'Content-Type': 'application/json' } }); }
export async function previewFetch(input, options = {}) {
  const url = new URL(input, location.origin), path = url.pathname.split('/api/v1/')[1]; if (!path) return fetch(input, options);
  if (options.signal?.aborted) throw new DOMException('Aborted', 'AbortError');
  const data = options.body ? JSON.parse(options.body) : Object.fromEntries(url.searchParams);
  const captchaType = previewCaptchaType();
  if (captchaType && ['passport/auth/register', 'passport/comm/sendEmailVerify'].includes(path)) {
    const field = { turnstile: 'turnstile_token', recaptcha: 'recaptcha_data', 'recaptcha-v3': 'recaptcha_v3_token' }[captchaType];
    const token = data[field];
    if (!token?.startsWith('local-captcha-') || usedCaptchaTokens.has(token)) return response({ message: '本地演示需要一次新的验证结果。' }, 400, true);
    usedCaptchaTokens.add(token);
  }
  switch (path) {
    case 'guest/comm/config': return response({ tos_url: '', is_email_verify: 1, is_invite_force: 0, email_whitelist_suffix: 0, is_captcha: captchaType ? 1 : 0, is_recaptcha: captchaType ? 1 : 0, captcha_type: captchaType || 'recaptcha', turnstile_site_key: 'local-demo', recaptcha_site_key: 'local-demo', recaptcha_v3_site_key: 'local-demo' });
    case 'guest/plan/fetch': case 'user/plan/fetch': return response(data.id ? plans.find(p => p.id === Number(data.id)) : plans);
    case 'passport/auth/login': case 'passport/auth/register': case 'passport/auth/token2Login': return response({ auth_data: 'Bearer local-preview', token: 'local-preview' });
    case 'passport/auth/forget': case 'passport/comm/sendEmailVerify': return response(true);
    case 'user/info': return response({ ...user });
    case 'user/comm/config': return response({ currency_symbol: '¥', currency: 'CNY', withdraw_close: 0, withdraw_methods: ['支付宝', '微信'] });
    case 'user/getSubscribe': return response({ plan: plans[1], plan_id: 2, transfer_enable: 300 * GB, u: 4.2 * GB, d: 38.6 * GB, expired_at: now + 86400 * 26, reset_day: 12, device_limit: 5, speed_limit: 1000, subscribe_url: 'https://example.invalid/s/LOCAL-PREVIEW-ONLY' });
    case 'user/notice/fetch': return response([{ id: 1, title: '欢迎使用全新的 Whale Network 用户中心', created_at: now - 3600, content: '<p>更简洁的界面，更直接的操作。订阅、订单与帮助，现在都能轻松找到。</p>' }, { id: 2, title: '订阅使用与安全小提示', created_at: now - 86400 * 2, content: '<p>请勿公开分享订阅链接。如需帮助，请通过站内工单联系。</p>' }]);
    case 'user/order/fetch': return response(orders);
    case 'user/order/detail': return response(orders.find(o => o.trade_no === data.trade_no) || {}, orders.some(o => o.trade_no === data.trade_no) ? 200 : 404);
    case 'user/order/save': { if (orders.some(o => o.status === 0)) return response({ message: '你已有待支付订单，请先完成或取消。' }, 400, true); const plan = plans.find(p => p.id === Number(data.plan_id)); const trade = `PREVIEW${Date.now()}`; orders.unshift({ trade_no: trade, plan, period: data.period, total_amount: plan[data.period] ?? 0, status: 0, created_at: now }); return response(trade); }
    case 'user/order/getPaymentMethod': return response([{ id: 1, name: '演示支付（不产生真实交易）', payment: 'AlipayF2f', handling_fee_fixed: 0, handling_fee_percent: 0 }]);
    case 'user/order/checkout': { const order = orders.find(o => o.trade_no === data.trade_no); if (order.total_amount <= 0) { order.status = 3; return response({ type: -1, data: true }, 200, true); } order.previewPaid = true; return response({ type: 0, data: 'Whale Network 本地演示二维码，无需付款。此二维码不包含真实付款链接。' }, 200, true); }
    case 'user/order/check': { const order = orders.find(o => o.trade_no === data.trade_no); if (order.previewPaid) order.status = 3; return response(order.status); }
    case 'user/order/cancel': orders.find(o => o.trade_no === data.trade_no).status = 2; return response(true);
    case 'user/server/fetch': return response([{ name: '香港 · 01', type: 'shadowsocks', rate: 1, is_online: true }, { name: '香港 · 02', type: 'shadowsocks', rate: 1, is_online: true }, { name: '日本 · 东京', type: 'trojan', rate: 1, is_online: true }, { name: '新加坡 · 01', type: 'vless', rate: 1.5, is_online: true }, { name: '美国 · 洛杉矶', type: 'vmess', rate: 1, is_online: false }]);
    case 'user/knowledge/fetch': return response(data.id ? documents.find(d => d.id === Number(data.id)) : Object.groupBy(documents, d => d.category));
    case 'user/ticket/fetch': return response(data.id ? tickets.find(t => t.id === Number(data.id)) : tickets);
    case 'user/ticket/save': tickets.unshift({ id: Date.now(), subject: data.subject, level: data.level, status: 0, reply_status: 0, created_at: now, updated_at: now, message: [{ id: Date.now(), is_me: true, message: data.message, created_at: now }] }); return response(true);
    case 'user/ticket/reply': tickets.find(t => t.id === Number(data.id)).message.push({ id: Date.now(), is_me: true, message: data.message, created_at: now }); return response(true);
    case 'user/ticket/close': tickets.find(t => t.id === Number(data.id)).status = 1; return response(true);
    case 'user/invite/fetch': return response({ codes, stat: [8, 6800, 1200, 20, user.commission_balance] });
    case 'user/invite/save': codes.push({ code: `whale${Math.floor(Math.random() * 9999)}` }); return response(true);
    case 'user/update': Object.assign(user, data); return response(true);
    case 'user/transfer': user.balance += data.transfer_amount; user.commission_balance -= data.transfer_amount; return response(true);
    case 'user/ticket/withdraw': case 'user/changePassword': case 'user/resetSecurity': case 'user/gift-card/redeem': return response(true);
    default: return response({ message: '此接口未包含在本地演示中。' }, 404, true);
  }
}

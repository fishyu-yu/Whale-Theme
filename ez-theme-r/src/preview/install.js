// Imported only in development, and only with ?demo=1. No fixture enters production.
import axios from 'axios';
import portalLabels from '@/i18n/locales/index.js';
import authLabels from '@/i18n/locales/auth/index.js';
import { installThemeControls } from './theme-controls';
if (new URLSearchParams(location.search).get('theme-test') === '1') installThemeControls();
window.WHALE_DEMO = true;
// Guest preview also visits portal routes, so keep both sets of labels available.
function mergeLabels(target, source) {
  for (const [key,value] of Object.entries(source)) {
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      target[key] = mergeLabels({...target[key]}, value);
    } else target[key] = value;
  }
  return target;
}
for (const locale of Object.keys(authLabels)) {
  Object.assign(authLabels[locale], mergeLabels({...portalLabels[locale]},authLabels[locale]));
}
if (sessionStorage.getItem('token') === 'whale-local-preview') {
  sessionStorage.removeItem('token'); sessionStorage.removeItem('auth_data');
}
const GB=1024**3,now=Math.floor(Date.now()/1000);
const controlsPreview = new URLSearchParams(location.search).get('controls') === '1';
const plans=[
  {id:1,name:'轻量 · Lite',transfer_enable:100,month_price:1500,quarter_price:4200,year_price:15000,half_year_price:null,two_year_price:null,three_year_price:null,onetime_price:null,capacity_limit:null,speed_limit:200,device_limit:3,show:1,renew:1,content:'<p>适合日常浏览与轻量使用</p><ul><li>每月 100 GB 高速流量</li><li>全球多地区线路</li><li>支持 3 台设备</li><li>全平台客户端支持</li></ul>'},
  {id:2,name:'标准 · Standard',transfer_enable:300,month_price:2900,quarter_price:8100,year_price:29000,half_year_price:null,two_year_price:null,three_year_price:null,onetime_price:null,capacity_limit:null,speed_limit:500,device_limit:5,show:1,renew:1,content:'<p>从工作到生活，从容连接</p><ul><li>每月 300 GB 高速流量</li><li>全球多地区线路</li><li>支持 5 台设备</li><li>全平台客户端支持</li></ul>'},
  {id:3,name:'进阶 · Pro',transfer_enable:800,month_price:5900,quarter_price:16900,year_price:59000,half_year_price:null,two_year_price:null,three_year_price:null,onetime_price:null,capacity_limit:null,speed_limit:null,device_limit:10,show:1,renew:1,content:'<p>为更多设备和更大需求准备</p><ul><li>每月 800 GB 高速流量</li><li>全球多地区线路</li><li>支持 10 台设备</li><li>全平台客户端支持</li></ul>'},
];
const user={id:1,email:'hello@whale.network',balance:12800,commission_balance:3600,transfer_enable:300*GB,u:5.2*GB,d:37.4*GB,expired_at:now+86400*180,plan_id:2,uuid:'local-preview',remind_expire:1,remind_traffic:1};
const notices=[{id:1,title:'欢迎来到 Whale Network',content:'<h3>让每一次连接，都简单一点。</h3><p>在这里管理订阅、查看流量，并找到适合你设备的使用文档。</p><p>本地预览使用示例数据，实际套餐和服务以你的站点为准。</p>',created_at:now-86400}];
const docs=[{id:1,title:'从这里开始：三步完成首次连接',category:'快速开始',updated_at:now-86400,body:'<h2>开始使用</h2><p>选择并安装兼容的客户端，在仪表盘复制订阅链接，将链接导入客户端后选择节点并连接。</p>'},{id:2,title:'Windows / macOS 客户端使用指南',category:'客户端教程',updated_at:now-172800,body:'<p>在客户端的订阅管理中选择新增订阅，粘贴你的订阅地址并保存。</p>'},{id:3,title:'iOS / Android 订阅导入指南',category:'客户端教程',updated_at:now-259200,body:'<p>在仪表盘打开订阅导入，使用客户端扫描二维码，或复制链接到客户端。</p>'}];
const deviceMode = new URLSearchParams(location.search).get('devices');
const removed = new Set();
function demoDevices(mode) {
  if (!mode || deviceMode === 'stock') return undefined;
  const items = deviceMode === 'empty' ? [] : [
    { ip: '203.0.113.42', nodes: ['香港 01', '日本 02'], last_seen_at: now - 12, location: '广东 · 深圳' },
    { ip: '2001:db8:85a3:0000:0000:8a2e:0370:7334', nodes: ['新加坡 01'], last_seen_at: now - 75 },
  ];
  const online = { count: items.length, updated_at: now, window_seconds: 300 };
  const extension = { version: 1, online: deviceMode === 'unavailable' ? null : online };
  if (mode === 'detail') {
    online.items = items;
    extension.current_session_id = '10';
  }
  return extension;
}
axios.defaults.adapter=async config=>{
  const url=new URL(config.url,location.origin),path=url.pathname;
  let data;
  if(path==='/guest/comm/config')data={is_email_verify:1,is_invite_force:0,email_whitelist_suffix:controlsPreview?['gmail.com','qq.com','163.com','yahoo.com','sina.com','126.com']:[],is_recaptcha:0,is_turnstile:0,tos_url:'',app_name:'Whale Network'};
  else if(path==='/user/info')data=user;
  else if(path==='/user/getSubscribe')data={...user,plan:plans[1],subscribe_url:'https://example.invalid/subscribe?token=local-demo',device_limit:5,reset_day:12,whale_devices:demoDevices(config.params?.whale_devices)};
  else if(path==='/user/removeActiveSession') {
    const id = new URLSearchParams(config.data).get('session_id');
    if (deviceMode !== 'noop') removed.add(id);
    data = true;
  }
  else if(path==='/user/getActiveSession'){
    const mode = deviceMode;
    if (mode === 'error') throw new axios.AxiosError('Example login-session request failure', undefined, config);
    data = mode === 'empty' ? [] : [
      {id:10,client_type:'web',ip:'203.0.113.42',ua:'Mozilla/5.0 (Windows NT 10.0) Chrome/140.0.0.0',login_at:now-1200},
      {id:9,client_type:'app',ip:'2001:db8:85a3:0000:0000:8a2e:0370:7334',ua:'Mozilla/5.0 (Linux; Android 14) Chrome/120.0.0.0 WhaleNetworkApp/1.0 (android)',login_at:now-28800},
      {id:8,created_at:new Date((now-86400*3)*1000).toISOString()},
    ].filter(row => !removed.has(String(row.id))).map(row => mode === 'stock'
      ? { id: row.id, created_at: row.created_at || new Date(row.login_at * 1000).toISOString() }
      : row);
  }
  else if(path==='/user/notice/fetch')data=notices;
  else if(path==='/user/comm/config')data={currency:'CNY',currency_symbol:'¥',commission_withdraw_method:['支付宝'],commission_withdraw_limit:100};
  else if(path==='/user/telegram/getBotInfo')data=null;
  else if(path==='/user/plan/fetch'||path==='/guest/plan/fetch')data=controlsPreview?[]:url.searchParams.has('id')?plans.find(plan=>String(plan.id)===url.searchParams.get('id')):plans;
  else if(path==='/user/getStat')data=[0,0,0];
  else if(path==='/user/knowledge/fetch')data=url.searchParams.has('id')?docs.find(d=>String(d.id)===url.searchParams.get('id')):docs;
  else if(path==='/user/order/fetch')data=[];
  else if(path==='/user/order/detail'&&url.searchParams.get('trade_no')==='demo-order')data={trade_no:'demo-order',status:0,period:'month_price',total_amount:1500,created_at:now,plan:plans[0]};
  else if(path==='/user/order/getPaymentMethod')data=[{id:1,name:'示例付款方式 A'},{id:2,name:'示例付款方式 B'}];
  else if(path==='/user/ticket/fetch')data=[];
  else if(path==='/user/server/fetch')data=[];
  else if(path==='/user/coupon/fetch')data=[];
  else throw new Error('本地预览未连接服务器，此操作请在实际站点完成。');
  return {data:{data},status:200,statusText:'OK',headers:{},config};
};


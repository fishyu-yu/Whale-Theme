export const periods = { month_price: '月付', quarter_price: '季付', half_year_price: '半年付', year_price: '年付', two_year_price: '两年付', three_year_price: '三年付', onetime_price: '一次性', reset_price: '重置流量' };
export const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const enabled = value => value === true || value === 1 || value === '1';
export function safeURL(value) {
  if (typeof value !== 'string' || !value.trim()) return '';
  try { const url = new URL(value, 'https://theme.invalid'); return ['https:', 'http:'].includes(url.protocol) ? value.trim() : ''; } catch { return ''; }
}
export function arrayConfig(value, fallback = []) {
  try { const result = typeof value === 'string' ? JSON.parse(value) : value; return Array.isArray(result) ? result.filter(x => x && typeof x === 'object').slice(0, 30) : fallback; } catch { return fallback; }
}
export function availablePeriods(plan, includeReset = false) {
  return Object.keys(periods).filter(k => (includeReset || k !== 'reset_price') && plan[k] !== null && plan[k] !== undefined && plan[k] !== '' && Number.isFinite(Number(plan[k])) && Number(plan[k]) >= 0);
}
export const money = (cents, symbol = '¥') => `${symbol}${(Number(cents || 0) / 100).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export function bytes(value = 0) { const n = Math.max(0, Number(value) || 0); if (!n) return '0 GB'; const i = Math.min(4, Math.floor(Math.log(n) / Math.log(1024))); return `${(n / 1024 ** i).toLocaleString('zh-CN', { maximumFractionDigits: 2 })} ${['B', 'KB', 'MB', 'GB', 'TB'][i]}`; }
export function date(value, time = false) { if (!value) return '长期有效'; const d = new Date(typeof value === 'number' || /^\d+$/.test(value) ? Number(value) * 1000 : value); return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit', ...(time ? { hour: '2-digit', minute: '2-digit' } : {}) }); }
export function normalizeBase(value) {
  const base = String(value || '/api/v1').trim().replace(/\/+$/, '');
  if (/^\/(?!\/)[^?#]*$/.test(base)) return base;
  try { const url = new URL(base); if (['http:', 'https:'].includes(url.protocol) && !url.username && !url.password && !url.search && !url.hash) return base; } catch {}
  throw new Error('API 地址格式无效，请检查主题设置。');
}
function errorText(value) {
  const messages = Array.isArray(value) ? value.flat() : value && typeof value === 'object' ? Object.values(value).flat() : [value];
  return messages.filter(message => typeof message === 'string').map(message => message.trim()).filter(Boolean).join('；');
}
export function createAPI({ base = '/api/v1', getToken = () => '', onUnauthorized = () => {}, fetcher = (...args) => fetch(...args) } = {}) {
  return async function request(path, { method = 'GET', data, signal, raw = false, auth = true } = {}) {
    let url = `${normalizeBase(base)}/${path.replace(/^\//, '')}`;
    const headers = { Accept: 'application/json', 'Content-Language': 'zh-CN' };
    if (auth && getToken()) headers.Authorization = getToken();
    if (method === 'GET' && data) { const q = new URLSearchParams(Object.entries(data).filter(([,v]) => v !== undefined && v !== null)); url += `?${q}`; }
    if (method !== 'GET') headers['Content-Type'] = 'application/json';
    let response;
    try { response = await fetcher(url, { method, headers, body: method === 'GET' ? undefined : JSON.stringify(data ?? {}), signal: signal ?? AbortSignal.timeout(25000), credentials: 'omit', cache: 'no-store' }); }
    catch (error) { if (signal?.aborted) throw error; throw new Error(error.name === 'TimeoutError' ? '请求超时，请稍后重试。' : '无法连接服务器，请检查网络或 API 地址。'); }
    const fallback = response.status >= 500 ? `服务器暂时无法处理请求（HTTP ${response.status}），请稍后重试或联系管理员。` : `请求失败（HTTP ${response.status}）`;
    const failure = message => Object.assign(new Error(message), { status: response.status });
    let json; try { json = await response.json(); } catch { throw failure(response.status >= 500 ? fallback : `服务器未返回有效数据（HTTP ${response.status}），请检查 API 配置。`); }
    const payload = json && typeof json === 'object' ? json : {};
    if (response.status === 401 || response.status === 403 && /token|unauthor|登录/i.test(errorText(payload.message))) { if (auth) onUnauthorized(); }
    if (!response.ok || payload.status === 'fail' || payload.status === 'error' || payload.status === false || payload.code && Number(payload.code) >= 400) {
      throw failure(errorText(payload.errors) || errorText(payload.error) || errorText(payload.message) || fallback);
    }
    return raw ? json : (Object.hasOwn(payload, 'data') ? payload.data : json);
  };
}

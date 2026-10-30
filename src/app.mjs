import { config, state, name, api, token, saveToken, e, bindTheme, themeButton, brand, footer, loading, errorView, closeModal } from './runtime.mjs';
import { renderLanding } from './landing.mjs';
import { renderAuth } from './auth.mjs';
import { userShell, userPage } from './user.mjs';
import { disposeCaptcha } from './captcha.mjs';
import { enabled } from './core.mjs';
import { enterPage, withLoadingHandoff } from './motion.mjs';
import { enhanceSelects, closeSelectMenu } from './select.mjs';
const authRoutes = ['login', 'register', 'forget'];
const protectedRoutes = ['dashboard', 'plans', 'orders', 'servers', 'knowledge', 'ticket', 'invite', 'profile'];
let guestReady = false;
async function loadGuest() { try { state.guest = await api('guest/comm/config', { auth: false }); state.configError = ''; guestReady = true; } catch (error) { state.configError = error.message; } }
async function render() {
  closeSelectMenu({ immediate: true }); closeModal(); disposeCaptcha(); document.body.classList.remove('sidebar-open'); state.controller?.abort(); state.controller = new AbortController(); const signal = state.controller.signal;
  const hash = location.hash.replace(/^#\/?/, ''); const [path, search] = hash.split('?'); let route = path || (enabled(config.landing_enabled) ? '' : token() ? 'dashboard' : 'login'); const query = new URLSearchParams(search);
  state.route = route; const title = { login: '登录', register: '注册', forget: '重置密码', dashboard: '总览', plans: '订阅套餐', orders: '我的订单', servers: '节点状态', knowledge: '使用文档', ticket: '工单', invite: '邀请有礼', profile: '账户设置' }[route] || (route.startsWith('order/') ? '订单详情' : '首页');
  document.title = `${title} · ${name}`; window.scrollTo(0, 0);
  const app = document.getElementById('app');
  const showLoading = () => { if (!app.querySelector(':scope > .page-loader--full')) app.innerHTML = loading({ full: true }); };
  if (!guestReady) { showLoading(); await loadGuest(); if (signal.aborted) return; }
  if (!route) { withLoadingHandoff(app, () => renderLanding(signal), signal); enhanceSelects(app, { signal }); return; }
  if (authRoutes.includes(route)) {
    if (route === 'login' && query.get('verify')) {
      showLoading();
      try { const result = await api('passport/auth/token2Login', { auth: false, signal, data: { verify: query.get('verify') } }); if (signal.aborted) return; saveToken(result.auth_data, false); history.replaceState(null, '', `${location.pathname}${location.search}#/dashboard`); render(); } catch (error) { if (signal.aborted) return; document.getElementById('app').innerHTML = `<main class="standalone-error">${errorView(error)}<a href="#/login">返回登录</a></main>`; document.querySelector('[data-retry]').onclick = render; } return;
    }
    withLoadingHandoff(app, () => renderAuth(route), signal); enhanceSelects(app, { signal }); enterPage(app, 'auth', signal); return;
  }
  if (protectedRoutes.includes(route) || route.startsWith('order/')) {
    if (!token()) { if (window.MESL_IS_PREVIEW) saveToken('Bearer local-preview', false); else { location.hash = '/login'; return; } }
    try {
      if (!state.user) { showLoading(); const user = await api('user/info', { signal }); if (signal.aborted) return; state.user = user; try { const comm = await api('user/comm/config', { signal }); state.currency = comm.currency_symbol || config.currency_symbol; } catch {} }
      if (signal.aborted) return; withLoadingHandoff(app, () => userShell(route), signal); const content = document.getElementById('page-content'); await withLoadingHandoff(content, () => userPage(route, query, signal), signal); if (!signal.aborted) { enhanceSelects(content, { signal }); enterPage(content, 'workspace', signal); }
    } catch (error) { if (signal.aborted) return; const node = document.getElementById('page-content') || app; withLoadingHandoff(node, () => { node.innerHTML = errorView(error); node.querySelector('[data-retry]').onclick = render; }, signal); } return;
  }
  document.getElementById('app').innerHTML = `<div class="not-found"><header>${brand()}${themeButton()}</header><main><span class="section-label">404 / LOST CONNECTION</span><h1>这条路，暂时不通。</h1><p>页面不存在，回到熟悉的地方继续吧。</p><a class="btn btn-primary" href="#/">返回首页 →</a></main><footer>${footer()}</footer></div>`; bindTheme();
}
state.refresh = render;
window.addEventListener('hashchange', render);
window.addEventListener('storage', event => { if (event.key?.startsWith('mesl.auth:')) { state.user = null; render(); } });
render();

import DOMPurify from 'dompurify';
import { defaults } from '../theme-config.mjs';
import { createAPI, escapeHTML, safeURL, enabled } from './core.mjs';
import { icon } from './icons.mjs';
import { enterDialog, exitDialog } from './motion.mjs';
import { enhanceSelects, closeSelectMenu } from './select.mjs';
import { loadingMarkup } from './loading.mjs';
export const config = { ...defaults, ...(window.MESL_CONFIG || {}) };
export const site = window.MESL_SITE || {};
const configuredName = String(config.brand_name || '').trim() || String(site.title || '').trim();
export const name = configuredName && !/^mesl$/i.test(configuredName) ? configuredName : 'Whale Network';
export const state = { guest: {}, configError: '', currency: config.currency_symbol || '¥', route: '', controller: null, user: null, sent: {}, captcha: null };
const tokenKey = `mesl.auth:${config.api_base}`;
export const storage = {
  get(key, session = false) { try { return (session ? sessionStorage : localStorage).getItem(key); } catch { return null; } },
  set(key, value, session = false) { try { (session ? sessionStorage : localStorage).setItem(key, value); } catch {} },
  remove(key, session = false) { try { (session ? sessionStorage : localStorage).removeItem(key); } catch {} }
};
export const token = () => storage.get(tokenKey, true) || storage.get(tokenKey) || '';
export function saveToken(value, remember) { if (!value || typeof value !== 'string') throw new Error('登录响应缺少认证信息，请联系管理员。'); storage.remove(tokenKey); storage.remove(tokenKey, true); storage.set(tokenKey, value, !remember); }
export function logout() { storage.remove(tokenKey); storage.remove(tokenKey, true); state.user = null; closeModal(); location.hash = '/login'; }
export const api = createAPI({ base: config.api_base, getToken: token, onUnauthorized: () => { if (token()) { logout(); toast('登录已过期，请重新登录。'); } }, fetcher: (...args) => (window.MESL_PREVIEW_FETCH || fetch)(...args) });
export const e = escapeHTML;
export const html = value => DOMPurify.sanitize(String(value || ''), { USE_PROFILES: { html: true }, FORBID_TAGS: ['style', 'form', 'input', 'button', 'iframe', 'object', 'embed', 'video', 'audio'], FORBID_ATTR: ['style', 'id', 'name'], ALLOW_DATA_ATTR: false });
export function external(url, label, cls = '') { const safe = safeURL(url); return safe ? `<a class="${cls}" href="${e(safe)}" target="_blank" rel="noopener noreferrer">${label}</a>` : ''; }
export function brand(light = false) { const logo = safeURL(config.logo_url || site.logo); return `<a href="#/" class="brand ${light ? 'brand-light' : ''}" aria-label="${e(name)} 首页">${logo ? `<img src="${e(logo)}" alt="" class="brand-logo">` : '<span class="brand-mark" aria-hidden="true"><i></i><i></i><i></i></span>'}<span>${e(name)}</span></a>`; }
export const footer = () => e(config.copyright ? String(config.copyright).replace(/\bMESL\b/gi, 'Whale Network') : `© ${new Date().getFullYear()} ${name}. All rights reserved.`);
export function applyAppearance(value) { document.documentElement.dataset.theme = value; storage.set('mesl.appearance', value); }
const initialAppearance = storage.get('mesl.appearance') || config.appearance;
document.documentElement.dataset.theme = initialAppearance === 'system' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : initialAppearance;
document.documentElement.dataset.accent = ['blue', 'slate', 'forest'].includes(config.accent) ? config.accent : 'blue';
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', event => { if (!storage.get('mesl.appearance') && config.appearance === 'system') document.documentElement.dataset.theme = event.matches ? 'dark' : 'light'; });
export function themeButton() { return `<button type="button" class="icon-btn theme-toggle" aria-label="切换深浅色">${icon(document.documentElement.dataset.theme === 'dark' ? 'moon' : 'sun')}</button>`; }
export function bindTheme() { document.querySelectorAll('.theme-toggle').forEach(button => button.onclick = () => { applyAppearance(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'); button.innerHTML = icon(document.documentElement.dataset.theme === 'dark' ? 'moon' : 'sun'); }); }
let toastTimer;
export function toast(message) { const node = document.getElementById('toast'); node.textContent = message; node.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => node.classList.remove('show'), 4500); }
export const loading = (options = {}) => loadingMarkup({ brand: name, ...options });
export function empty(title, description = '', action = '') { return `<div class="empty">${icon('box')}<h3>${e(title)}</h3><p>${e(description)}</p>${action}</div>`; }
export function errorView(error) { return `<div class="error-state" role="alert"><h3>暂时无法加载</h3><p>${e(error.message || error)}</p><button type="button" class="btn btn-secondary" data-retry>重新加载 ${icon('refresh')}</button></div>`; }
export async function copy(value) { if (!value) return toast('当前没有可复制的内容。'); try { await navigator.clipboard.writeText(value); toast('已复制到剪贴板'); } catch { showModal('复制内容', `<p class="muted">请长按或选中下方内容复制。</p><textarea readonly rows="4">${e(value)}</textarea>`); document.querySelector('dialog textarea')?.select(); } }
let lastFocus;
export function closeModal({ animate = false } = {}) {
  closeSelectMenu({ immediate: true });
  const dialog = document.querySelector('#modal-root dialog'); if (!dialog) return;
  if (animate && dialog.dataset.closing) return;
  const previousFocus = lastFocus;
  const finish = () => {
    if (!dialog.isConnected) return;
    dialog.getAnimations().forEach(animation => animation.cancel());
    dialog.close(); dialog.remove();
    if (!document.querySelector('#modal-root dialog') && previousFocus?.isConnected) previousFocus.focus();
  };
  if (animate) { dialog.dataset.closing = 'true'; exitDialog(dialog, finish); } else finish();
}
export function showModal(title, content, onReady, { wide = false, onClose } = {}) {
  closeModal(); lastFocus = document.activeElement;
  document.getElementById('modal-root').innerHTML = `<dialog class="modal ${wide ? 'modal-wide' : ''}" aria-labelledby="dialog-title"><div class="modal-heading"><h2 id="dialog-title">${e(title)}</h2><button type="button" class="icon-btn" data-close aria-label="关闭">${icon('close')}</button></div><div class="modal-content">${content}</div></dialog>`;
  const dialog = document.querySelector('dialog'); dialog.showModal(); enterDialog(dialog); dialog.querySelector('[data-close]').onclick = () => closeModal({ animate: true });
  dialog.addEventListener('cancel', event => { event.preventDefault(); closeModal({ animate: true }); });
  dialog.addEventListener('click', event => { if (event.target === dialog && (event.offsetX < 0 || event.offsetX > dialog.offsetWidth || event.offsetY < 0 || event.offsetY > dialog.offsetHeight)) closeModal({ animate: true }); });
  dialog.addEventListener('close', () => onClose?.(), { once: true }); onReady?.(dialog); enhanceSelects(dialog, { signal: state.controller?.signal }); return dialog;
}
export function formError(form, error) { const node = form.querySelector('[data-error]'); if (node) { node.textContent = error.message || error; node.hidden = false; node.focus(); } else toast(error.message || error); }
export function bindForm(form, handler) {
  if (!form) return;
  form.addEventListener('submit', async event => { event.preventDefault(); if (form.dataset.busy) return; if (!form.reportValidity()) return;
    const submit = form.querySelector('[type="submit"]'); const original = submit?.innerHTML; form.dataset.busy = '1'; if (submit) { submit.disabled = true; submit.innerHTML = '<span class="spinner"></span> 处理中'; }
    const errorNode = form.querySelector('[data-error]'); if (errorNode) errorNode.hidden = true;
    try { await handler(Object.fromEntries(new FormData(form)), form); } catch (error) { formError(form, error); }
    finally { delete form.dataset.busy; if (submit?.isConnected) { submit.disabled = false; submit.innerHTML = original; } }
  });
}
export const errorSlot = () => '<div class="form-error" data-error tabindex="-1" role="alert" hidden></div>';
export const passwordField = (id, label, autocomplete = 'new-password', placeholder = '至少 8 位密码') => `<label class="field" for="${id}"><span>${label}</span><div class="password-wrap"><input id="${id}" name="${id}" type="password" autocomplete="${autocomplete}" minlength="${autocomplete === 'current-password' ? 1 : 8}" required placeholder="${placeholder}"><button class="icon-btn" type="button" data-eye="${id}" aria-label="显示${label}" aria-pressed="false">${icon('eye')}</button></div></label>`;
export function bindEyes(root = document) { root.querySelectorAll('[data-eye]').forEach(b => b.onclick = () => { const input = root.querySelector(`#${b.dataset.eye}`); input.type = input.type === 'password' ? 'text' : 'password'; b.setAttribute('aria-pressed', input.type === 'text'); b.setAttribute('aria-label', input.type === 'text' ? '隐藏密码' : '显示密码'); }); }
export const previewRibbon = () => window.MESL_IS_PREVIEW ? '<div class="preview-ribbon">本地预览 · 示例数据 <a href="/config.html">主题配置</a><a href="#/dashboard">用户中心</a><a href="#/register">注册页</a><a href="#/">落地页</a></div>' : '';
export const isLanding = () => enabled(config.landing_enabled);

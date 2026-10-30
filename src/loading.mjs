import { escapeHTML } from './core.mjs';

// Shared by the server boot screen, client routes and local preview. This is
// indeterminate activity: there is no made-up percentage or minimum wait time.
export function loadingMarkup({ full = false, brand = '', label = '正在载入页面' } = {}) {
  return `<div class="loading page-loader ${full ? 'page-loader--full' : 'page-loader--inline'}" data-page-loader role="status" aria-live="polite"><div class="loader-visual" aria-hidden="true"><span class="loader-halo"></span><svg class="loader-orbit" viewBox="0 0 96 96" fill="none"><circle class="loader-orbit-track" cx="48" cy="48" r="43"/><circle class="loader-orbit-line" cx="48" cy="48" r="43" pathLength="100"/></svg><span class="loader-glyph"><i></i><i></i><i></i></span></div>${full && brand ? `<strong class="loader-brand">${escapeHTML(brand)}</strong>` : ''}<span class="loader-caption">${escapeHTML(label)}</span><span class="loader-track" aria-hidden="true"><i></i></span></div>`;
}

import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { loadingMarkup } from '../src/loading.mjs';

const preference = new EventTarget(); preference.matches = false;
globalThis.matchMedia = () => preference;
const { withLoadingHandoff } = await import('../src/motion.mjs');
const flush = async () => { await Promise.resolve(); await Promise.resolve(); };

function fixture({ full = true, motion = true } = {}) {
  const dom = new JSDOM(`<!doctype html><main id="app">${loadingMarkup({ full, brand: 'Whale Network' })}</main>`);
  const root = dom.window.document.querySelector('#app'), loader = root.querySelector('[data-page-loader]');
  const controller = new AbortController(), animations = [];
  root.getBoundingClientRect = () => ({ left: 10, top: 20, width: 800, height: 400 });
  loader.getBoundingClientRect = () => ({ left: 34, top: 52, width: 752, height: 280 });
  if (motion) loader.animate = (frames, timing) => {
    const animation = new EventTarget(); animation.frames = frames; animation.timing = timing;
    animation.finished = new Promise((resolve, reject) => { animation.finish = () => { animation.dispatchEvent(new Event('finish')); resolve(); }; animation.cancel = () => { animation.dispatchEvent(new Event('cancel')); reject(new Error('cancelled')); }; });
    animations.push(animation); return animation;
  };
  return { dom, root, loader, controller, animations, close() { controller.abort(); dom.window.close(); } };
}

test('loading markup escapes branding, announces one status and does not invent percentage progress', () => {
  const dom = new JSDOM(loadingMarkup({ full: true, brand: '<img src=x onerror=alert(1)>', label: '正在载入 <页面>' }));
  try {
    const document = dom.window.document;
    assert.equal(document.querySelectorAll('[role=status]').length, 1);
    assert.equal(document.querySelector('img'), null);
    assert.equal(document.querySelector('.loader-brand').textContent, '<img src=x onerror=alert(1)>');
    assert.equal(document.querySelector('.loader-caption').textContent, '正在载入 <页面>');
    assert.equal(document.querySelector('[role=progressbar], [aria-valuenow]'), null);
    assert.equal(document.querySelector('.loader-visual').getAttribute('aria-hidden'), 'true');
  } finally { dom.window.close(); }
});

test('a loading handoff renders content immediately and removes only the old loader after its short dissolve', async () => {
  const f = fixture();
  try {
    const value = withLoadingHandoff(f.root, () => { f.root.innerHTML = '<h1>订阅总览</h1>'; return 42; }, f.controller.signal);
    assert.equal(value, 42); assert.equal(f.root.querySelector('h1').textContent, '订阅总览');
    assert.equal(f.loader.isConnected, true);
    assert.equal(f.loader.getAttribute('aria-hidden'), 'true'); assert.equal(f.loader.hasAttribute('role'), false);
    assert.equal(f.animations[0].timing.duration, 160);
    f.animations[0].finish(); await flush();
    assert.equal(f.loader.isConnected, false); assert.ok(f.root.querySelector('h1'));
  } finally { f.close(); }
});

test('async page data is not delayed and an inline loader keeps its previous position and size', async () => {
  const f = fixture({ full: false }); let ready;
  try {
    const pending = withLoadingHandoff(f.root, () => new Promise(resolve => { ready = () => { f.root.innerHTML = '<article>套餐已加载</article>'; resolve('ready'); }; }), f.controller.signal);
    assert.equal(f.animations.length, 0); assert.equal(f.loader.isConnected, true);
    ready(); assert.equal(await pending, 'ready');
    assert.ok(f.root.querySelector('article'));
    assert.equal(f.loader.style.left, '24px'); assert.equal(f.loader.style.top, '32px');
    assert.equal(f.loader.style.width, '752px'); assert.equal(f.loader.style.height, '280px');
    f.animations[0].finish(); await flush(); assert.equal(f.loader.isConnected, false);
  } finally { f.close(); }
});

test('route abort during a dissolve cannot remove or cover the next page', async () => {
  const f = fixture();
  try {
    withLoadingHandoff(f.root, () => { f.root.innerHTML = '<h1>第一页</h1>'; }, f.controller.signal);
    f.controller.abort(); f.root.innerHTML = '<h1>下一页</h1>';
    await flush(); assert.equal(f.root.textContent, '下一页'); assert.equal(f.loader.isConnected, false);
    let rendered = false;
    withLoadingHandoff(f.root, () => { rendered = true; }, f.controller.signal);
    assert.equal(rendered, false, 'an abandoned route must not render');
  } finally { f.close(); }
});

test('reduced motion skips the overlay and changing preference during handoff releases it', async () => {
  const f = fixture();
  try {
    withLoadingHandoff(f.root, () => { f.root.innerHTML = '<h1>页面</h1>'; }, f.controller.signal);
    preference.matches = true; preference.dispatchEvent(new Event('change')); await flush();
    assert.equal(f.loader.isConnected, false);
    const next = fixture();
    try {
      withLoadingHandoff(next.root, () => { next.root.innerHTML = '<h1>无动画</h1>'; }, next.controller.signal);
      assert.equal(next.animations.length, 0); assert.equal(next.loader.isConnected, false);
    } finally { next.close(); }
  } finally { preference.matches = false; f.close(); }
});

test('unavailable animation, unchanged placeholders and failed requests do not create stale overlays', async () => {
  const f = fixture({ motion: false });
  try {
    withLoadingHandoff(f.root, () => {}, f.controller.signal);
    assert.equal(f.loader.classList.contains('loader-leaving'), false);
    await assert.rejects(withLoadingHandoff(f.root, () => Promise.reject(new Error('network')), f.controller.signal), /network/);
    assert.equal(f.loader.getAttribute('role'), 'status');
    withLoadingHandoff(f.root, () => { f.root.innerHTML = '<p>正常显示</p>'; }, f.controller.signal);
    assert.equal(f.root.textContent, '正常显示');
    assert.equal(f.loader.isConnected, false);
  } finally { f.close(); }
});

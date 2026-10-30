import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { spherePoint, projectPoint, connectionPoint, landPoints, createGlobeRenderer } from '../src/globe.mjs';
import { networkGraphic, featureSketch, ambientMode, mountLandingArt } from '../src/landing-art.mjs';

test('the sphere and elevated routes have finite projections with continuous endpoints', () => {
  const from = spherePoint(51, 0), to = spherePoint(1, 104);
  assert.ok(Math.abs(Math.hypot(...from) - 1) < 1e-10);
  for (const progress of [0, .25, .5, .75, 1]) {
    const point = connectionPoint(from, to, progress);
    assert.ok(point.every(Number.isFinite));
    assert.ok(Math.hypot(...point) >= .999 && Math.hypot(...point) <= 1.201);
    const projected = projectPoint(point, .8);
    assert.ok(Object.values(projected).every(Number.isFinite));
  }
  assert.deepEqual(connectionPoint(from, to, 0), from);
  assert.deepEqual(connectionPoint(from, to, 1), to);
  assert.ok(landPoints(6).length > 150);
  assert.ok(landPoints(6).length < landPoints(4.5).length);
});

function fixture({ reduce = false, mode = 'standard', canvas = true } = {}) {
  const dom = new JSDOM(`<!doctype html><div class="landing"><section class="hero" data-ambient-section>${networkGraphic()}</section><section id="features" data-ambient-section>${featureSketch(0)}</section></div>`, { pretendToBeVisual: true });
  const { window } = dom, doc = window.document, root = doc.querySelector('.landing');
  const preference = new window.EventTarget(); preference.matches = reduce;
  const setReduce = value => { preference.matches = value; preference.dispatchEvent(new window.Event('change')); };
  window.matchMedia = query => query.includes('reduce') ? preference : { matches: false };
  let count = 0, observer, hidden = false;
  Object.defineProperty(doc, 'hidden', { get: () => hidden });
  const callbacks = new Map(), draws = [], colors = [];
  window.requestAnimationFrame = callback => { callbacks.set(++count, callback); return count; };
  window.cancelAnimationFrame = id => callbacks.delete(id);
  window.IntersectionObserver = class {
    constructor(callback) { this.callback = callback; this.targets = []; observer = this; }
    observe(target) { this.targets.push(target); }
    disconnect() { this.disconnected = true; }
  };
  const controller = new window.AbortController();
  const dispose = mountLandingArt(root, { mode, signal: controller.signal, rendererFactory: () => canvas ? { draw: t => draws.push(t), resize() {}, setColor: color => colors.push(color) } : null });
  return {
    dom, root, doc, window, draws, colors, callbacks, observer, controller, setReduce,
    button: root.querySelector('[data-ambient-toggle]'),
    visible(value = true) { observer.callback([{ target: root.querySelector('.hero'), isIntersecting: value }]); },
    hide(value) { hidden = value; doc.dispatchEvent(new window.Event('visibilitychange')); },
    advance(time) { const next = callbacks.entries().next().value; assert.ok(next, 'one pending animation callback expected'); callbacks.delete(next[0]); next[1](time); },
    close() { dispose(); dom.window.close(); }
  };
}

test('a failed canvas retains the SVG illustration, labels and usable animation control', () => {
  const f = fixture({ canvas: false });
  try {
    assert.equal(f.root.querySelector('.globe-fallback').hasAttribute('hidden'), false);
    assert.equal(f.root.querySelector('canvas').hidden, true);
    assert.ok(f.root.querySelector('.network-scene').getAttribute('aria-label').includes('示意图'));
    assert.equal(f.button.hidden, false);
    f.button.click(); assert.equal(f.root.dataset.ambientState, 'paused');
    assert.equal(f.callbacks.size, 0);
  } finally { f.close(); }
});

test('off-screen scenes and background tabs stop the clock; returning resumes without a time jump', () => {
  const f = fixture();
  try {
    assert.equal(f.callbacks.size, 0, 'wait for intersection before scheduling');
    f.visible(); f.advance(100); f.advance(140);
    assert.equal(f.draws.at(-1), .04);
    f.hide(true); assert.equal(f.callbacks.size, 0); assert.equal(f.root.dataset.ambientState, 'paused');
    f.hide(false); f.advance(5000); assert.equal(f.draws.at(-1), .04);
    f.advance(5040); assert.equal(f.draws.at(-1), .08);
    f.visible(false); assert.equal(f.callbacks.size, 0);
    f.visible(); assert.equal(f.callbacks.size, 1);
  } finally { f.close(); }
});

test('pause toggles all decorative animation and reduced motion cannot restart it', () => {
  const f = fixture();
  try {
    f.visible(); assert.equal(f.callbacks.size, 1);
    f.button.click(); assert.equal(f.callbacks.size, 0);
    assert.equal(f.root.dataset.ambientState, 'paused');
    assert.equal(f.button.getAttribute('aria-pressed'), 'true');
    assert.equal(f.button.textContent.trim(), '播放动画');
    f.hide(true); f.hide(false); assert.equal(f.callbacks.size, 0);
    f.button.click(); assert.equal(f.callbacks.size, 1);
    f.setReduce(true); assert.equal(f.callbacks.size, 0); assert.equal(f.button.hidden, true);
    f.visible(); assert.equal(f.callbacks.size, 0);
    f.setReduce(false); assert.equal(f.callbacks.size, 1);
  } finally { f.close(); }
});

test('backend off mode and initial reduced motion render a static scene without an animation clock', () => {
  for (const options of [{ mode: 'off' }, { reduce: true }]) {
    const f = fixture(options);
    try {
      f.visible(); assert.equal(f.callbacks.size, 0); assert.equal(f.button.hidden, true);
      assert.equal(f.root.dataset.ambientState, 'paused');
      assert.equal(f.draws.length, 1, 'a static illustration is still rendered');
    } finally { f.close(); }
  }
  assert.equal(ambientMode('<unsafe>'), 'standard');
});

test('subtle mode advances at half speed and route abort clears observers, listeners and frames', () => {
  const f = fixture({ mode: 'subtle' });
  try {
    f.visible(); f.advance(100); f.advance(140); assert.equal(f.draws.at(-1), .02);
    f.controller.abort(); assert.equal(f.callbacks.size, 0); assert.equal(f.observer.disconnected, true);
    f.button.click(); f.hide(true); f.hide(false); f.setReduce(true); f.setReduce(false);
    assert.equal(f.callbacks.size, 0); assert.equal(f.root.dataset.ambientState, 'paused');
  } finally { f.close(); }
});

test('the real renderer bounds pixel density, draws changing geometry and accepts theme color updates', () => {
  const priorWindow = globalThis.window;
  globalThis.window = { devicePixelRatio: 4 };
  try {
    const arcs = [], strokes = [];
    const ctx = { setTransform() {}, clearRect() { arcs.length = 0; }, beginPath() {}, arc(...args) { arcs.push(args); }, fill() {}, stroke() { strokes.push(this.strokeStyle); }, moveTo() {}, lineTo() {} };
    const canvas = { getContext: () => ctx, getBoundingClientRect: () => ({ width: 390 }) };
    const renderer = createGlobeRenderer(canvas, { compact: true });
    renderer.setColor('#456355'); renderer.draw(0);
    assert.equal(canvas.width, 780); assert.equal(canvas.height, 672);
    const first = JSON.stringify(arcs); renderer.draw(10);
    assert.notEqual(JSON.stringify(arcs), first, 'the sphere and route packets move continuously');
    assert.ok(strokes.every(color => color === '#456355'));
    assert.equal(createGlobeRenderer({ getContext: () => null }), null);
  } finally { globalThis.window = priorWindow; }
});

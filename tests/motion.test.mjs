import test from 'node:test';
import assert from 'node:assert/strict';

class Preference extends EventTarget {
  matches = false;
  set(reduce) { this.matches = reduce; this.dispatchEvent(new Event('change')); }
}
class Animation extends EventTarget {
  constructor(frames, timing) { super(); this.frames = frames; this.timing = timing; this.playState = 'running'; this.finished = new Promise((resolve, reject) => { this.resolve = resolve; this.reject = reject; }); }
  cancel() { if (this.playState === 'idle') return; this.playState = 'idle'; this.dispatchEvent(new Event('cancel')); this.reject(new Error('cancelled')); }
  finish() { if (this.playState !== 'running') return; this.playState = 'finished'; this.dispatchEvent(new Event('finish')); this.resolve(); }
}
const preference = new Preference();
globalThis.matchMedia = () => preference;
globalThis.getComputedStyle = element => element.computedStyle || ({ opacity: '1', translate: '0px 0px', scale: '1' });
const { enterPage, exitDialog, fadeBackdrop, animateMenuOpen, animateMenuClose } = await import('../src/motion.mjs');
function element() {
  const animations = [];
  return { isConnected: true, hidden: false, animations, animate(frames, timing) { const animation = new Animation(frames, timing); animation.finished.catch(() => {}); animations.push(animation); return animation; }, getAnimations() { return animations.filter(a => a.playState === 'running'); } };
}

test('page entry is cancelled when an asynchronous route is abandoned', () => {
  preference.set(false);
  const card = element(), controller = new AbortController();
  const root = { querySelector: () => card, querySelectorAll: () => [] };
  enterPage(root, 'auth', controller.signal);
  assert.equal(card.animations[0].playState, 'running');
  controller.abort();
  assert.equal(card.animations[0].playState, 'idle');
});
test('reduced motion skips entry and releases dialogs immediately', () => {
  preference.set(true);
  const card = element(); let closed = false;
  enterPage({ querySelector: () => card, querySelectorAll: () => [] }, 'auth');
  exitDialog(card, () => closed = true);
  assert.equal(card.animations.length, 0);
  assert.equal(closed, true);
  preference.set(false);
});
test('enabling reduced motion midway through exit still closes the dialog', async () => {
  const dialog = element(); let closeCount = 0;
  exitDialog(dialog, () => closeCount++);
  assert.equal(closeCount, 0);
  preference.set(true);
  await Promise.resolve();
  assert.equal(closeCount, 1);
  assert.equal(dialog.animations[0].playState, 'idle');
  preference.set(false);
});
test('rapid sidebar close then reopen cannot hide the new backdrop', async () => {
  const backdrop = element(); backdrop.hidden = true;
  fadeBackdrop(backdrop, true);
  backdrop.animations.at(-1).finish(); await Promise.resolve();
  assert.equal(backdrop.hidden, false);
  fadeBackdrop(backdrop, false);
  fadeBackdrop(backdrop, true);
  await Promise.resolve();
  assert.equal(backdrop.hidden, false);
  backdrop.animations.at(-1).finish(); await Promise.resolve();
  assert.equal(backdrop.hidden, false);
  fadeBackdrop(backdrop, false);
  backdrop.animations.at(-1).finish(); await Promise.resolve();
  assert.equal(backdrop.hidden, true);
});
test('reduced motion removes a closing backdrop instead of leaving it over controls', async () => {
  const backdrop = element();
  fadeBackdrop(backdrop, false);
  preference.set(true); await Promise.resolve();
  assert.equal(backdrop.hidden, true);
  preference.set(false);
});

test('workspace groups enter once, without transforming nested cards or the shell', () => {
  const heading = element(), stat = element(), outer = element(), nested = element();
  stat.matches = selector => selector === '.stat-card';
  outer.matches = nested.matches = () => false;
  nested.parentElement = { closest: () => outer };
  const root = { querySelector: () => heading, querySelectorAll: () => [stat, outer, nested], contains: item => item === outer };
  enterPage(root, 'workspace');
  assert.equal(stat.animations.length, 1);
  assert.equal(outer.animations.length, 1);
  assert.equal(nested.animations.length, 0);
  assert.ok(stat.animations[0].timing.delay < outer.animations[0].timing.delay);
  preference.set(true); preference.set(false);
});

test('large card lists do not keep increasing entry delays', () => {
  const cards = Array.from({ length: 30 }, () => Object.assign(element(), { matches: () => false }));
  enterPage({ querySelector: () => null, querySelectorAll: () => cards, contains: () => false }, 'workspace');
  assert.ok(cards.every(card => card.animations[0].timing.delay <= 115));
  preference.set(true); preference.set(false);
});

test('reopening a menu cancels a pending close without invoking its stale hide callback', async () => {
  const menu = element(); let hidden = 0;
  animateMenuOpen(menu).finish(); await Promise.resolve();
  const closing = animateMenuClose(menu, () => hidden++);
  menu.computedStyle = { get opacity() { return closing.playState === 'running' ? '.45' : '1'; }, translate: '0px -2px', scale: '.99' };
  const reopened = animateMenuOpen(menu);
  await Promise.resolve();
  assert.equal(hidden, 0);
  assert.equal(reopened.frames[0].opacity, '.45');
  reopened.finish(); await Promise.resolve();
  assert.equal(hidden, 0);
  assert.equal(reopened.playState, 'idle');
});

test('menu close interrupted by reduced motion invokes its cleanup exactly once', async () => {
  const menu = element(); let closed = 0;
  const animation = animateMenuClose(menu, () => closed++);
  preference.set(true); await Promise.resolve();
  assert.equal(animation.playState, 'idle');
  assert.equal(closed, 1);
  preference.set(false);
});

test('reduced motion and unavailable animation skip menu motion without delaying close', () => {
  preference.set(true);
  const menu = element(); let closed = 0;
  assert.equal(animateMenuOpen(menu), undefined);
  animateMenuClose(menu, () => closed++);
  assert.equal(menu.animations.length, 0);
  assert.equal(closed, 1);
  preference.set(false);
  animateMenuClose({ isConnected: true }, () => closed++);
  assert.equal(closed, 2);
});

test('route cancellation releases menu transitions and runs the active close cleanup', async () => {
  const controller = new AbortController(), menu = element(); let closed = 0;
  const animation = animateMenuClose(menu, () => closed++, { signal: controller.signal });
  controller.abort(); await Promise.resolve();
  assert.equal(animation.playState, 'idle');
  assert.equal(closed, 1);
  animateMenuOpen(menu, { signal: controller.signal });
  assert.equal(menu.animations.length, 1);
});

// Short, interruptible transitions. Content stays visible if motion is unavailable.
const preference = matchMedia('(prefers-reduced-motion: reduce)');
const active = new Set();
const backdropMotions = new WeakMap();
const menuMotions = new WeakMap();
const revealed = new WeakSet();
const ease = 'cubic-bezier(.22, 1, .36, 1)';
export const motionAllowed = () => !preference.matches;

// The data request determines when content is ready. Keep only the detached
// loader for a short dissolve; never delay the request or content rendering.
export function withLoadingHandoff(root, render, signal) {
  if (signal?.aborted) return;
  const loader = root && [...root.children].find(child => child.hasAttribute('data-page-loader') && !child.classList.contains('loader-leaving'));
  const rect = loader?.getBoundingClientRect(), parent = root?.getBoundingClientRect();
  const finish = () => {
    if (!loader || loader.isConnected || !root.isConnected || signal?.aborted || !motionAllowed() || !loader.animate) return;
    loader.removeAttribute('role'); loader.removeAttribute('aria-live'); loader.setAttribute('aria-hidden', 'true');
    if (!loader.classList.contains('page-loader--full')) Object.assign(loader.style, {
      left: `${rect.left - parent.left - root.clientLeft + root.scrollLeft}px`, top: `${rect.top - parent.top - root.clientTop + root.scrollTop}px`,
      width: `${rect.width}px`, height: `${rect.height}px`, right: 'auto', bottom: 'auto'
    });
    loader.classList.add('loader-leaving'); root.append(loader);
    const animation = track(loader.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: 'cubic-bezier(.4, 0, 1, 1)', fill: 'forwards' }));
    const cancel = () => animation.cancel();
    const remove = () => { signal?.removeEventListener('abort', cancel); loader.remove(); };
    signal?.addEventListener('abort', cancel, { once: true });
    animation.finished.then(remove, remove);
  };
  const result = render();
  if (result && typeof result.then === 'function') return result.then(value => { finish(); return value; });
  finish(); return result;
}

function track(animation) {
  active.add(animation);
  const release = () => active.delete(animation);
  animation.addEventListener('finish', release, { once: true });
  animation.addEventListener('cancel', release, { once: true });
  return animation;
}
preference.addEventListener('change', () => {
  if (preference.matches) for (const animation of [...active]) animation.cancel();
});

function enter(element, { delay = 0, duration = 400, x = 0, y = 10 } = {}) {
  if (!element?.isConnected || !motionAllowed() || !element.animate) return;
  return track(element.animate([
    { opacity: 0, translate: `${x}px ${y}px` },
    { opacity: 1, translate: '0px 0px' }
  ], { duration, delay, easing: ease, fill: 'backwards' }));
}

export function enterPage(root, type, signal) {
  if (!root || signal?.aborted || !motionAllowed()) return;
  const animations = [];
  const add = (element, options) => { const animation = enter(element, options); if (animation) animations.push(animation); };
  if (type === 'auth') {
    add(root.querySelector('.auth-card'), { duration: 420, y: 12 });
    root.querySelectorAll('.auth-story > *').forEach((element, index) => add(element, { delay: 30 + Math.min(index, 3) * 30, duration: 440, y: 8 }));
  } else if (type === 'landing') {
    root.querySelectorAll('.hero-copy > *').forEach((element, index) => add(element, { delay: Math.min(index, 3) * 35, duration: 480, y: 12 }));
    add(root.querySelector('.network-visual'), { delay: 70, duration: 540, x: 10, y: 0 });
  } else {
    add(root.querySelector('.page-heading'), { duration: 300, y: 6 });
    // Animate each visual group once: nested cards inherit their parent panel's
    // movement instead of being translated twice. The persistent shell stays put.
    const groups = { stats: 0, content: 0 };
    const selector = '.stat-card, .panel, .plan-card';
    root.querySelectorAll(selector).forEach(element => {
      const ancestor = element.parentElement?.closest(selector);
      if (ancestor && root.contains(ancestor)) return;
      const stats = element.matches('.stat-card');
      const index = groups[stats ? 'stats' : 'content']++;
      add(element, { delay: (stats ? 25 : 55) + Math.min(index, 3) * 20, duration: stats ? 360 : 400, y: stats ? 7 : 9 });
    });
  }
  signal?.addEventListener('abort', () => animations.forEach(animation => animation.cancel()), { once: true });
}

export function revealSections(root, signal) {
  if (!root || signal?.aborted || !motionAllowed() || !('IntersectionObserver' in window)) return;
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      if (signal?.aborted) continue;
      const animation = enter(entry.target, { delay: Number(entry.target.dataset.motionDelay || 0), duration: 440, y: 12 });
      if (animation) signal?.addEventListener('abort', () => animation.cancel(), { once: true });
    }
  }, { threshold: .1, rootMargin: '0px 0px -16px 0px' });
  root.querySelectorAll('.section-heading, .feature, .plan-card, .faq-list details, .bottom-cta').forEach(element => {
    if (revealed.has(element)) return;
    revealed.add(element);
    const siblings = element.parentElement?.children;
    const index = siblings ? [...siblings].indexOf(element) : 0;
    element.dataset.motionDelay = String(Math.min(index, 3) * 30);
    observer.observe(element);
  });
  signal?.addEventListener('abort', () => observer.disconnect(), { once: true });
}

export function enterDialog(dialog) { enter(dialog, { duration: 240, y: 8 }); }

export function exitDialog(dialog, finish) {
  if (!motionAllowed() || !dialog.animate) return finish();
  const current = getComputedStyle(dialog);
  const start = { opacity: current.opacity, translate: current.translate };
  dialog.getAnimations().forEach(animation => animation.cancel());
  const animation = track(dialog.animate([start, { opacity: 0, translate: '0px 8px' }], { duration: 170, easing: 'cubic-bezier(.4, 0, 1, 1)', fill: 'forwards' }));
  // Both a completed exit and a reduced-motion change must release the dialog.
  animation.finished.then(finish, finish);
}

export function fadeBackdrop(element, open) {
  const previous = backdropMotions.get(element);
  if (!open && element.hidden && !previous) return;
  const startOpacity = element.hidden ? 0 : Number(getComputedStyle(element).opacity);
  previous?.cancel();
  if (!motionAllowed() || !element.animate) { backdropMotions.delete(element); element.hidden = !open; return; }
  element.hidden = false;
  const animation = track(element.animate([{ opacity: startOpacity }, { opacity: open ? 1 : 0 }], { duration: open ? 220 : 180, easing: ease, fill: 'forwards' }));
  backdropMotions.set(element, animation);
  const finish = () => {
    if (backdropMotions.get(element) !== animation) return;
    backdropMotions.delete(element);
    element.hidden = !open;
    animation.cancel();
  };
  animation.finished.then(finish, finish);
}

// The caller shows/unhides the menu before opening and hides/removes it in the
// close callback. A new operation on the same element supersedes the old one,
// so a cancelled close can never hide a menu that has just been reopened.
function animateMenu(element, open, finish, { signal } = {}) {
  const previous = element && menuMotions.get(element);
  const style = previous && element.isConnected ? getComputedStyle(element) : null;
  // Computed styles are live in browsers. Snapshot before cancelling the old
  // animation, otherwise a reversal would jump back to the unanimated values.
  const interrupted = style && { opacity: style.opacity, translate: style.translate || 'none', scale: style.scale || 'none' };
  previous?.animation.cancel();
  if (!element?.isConnected || signal?.aborted || !motionAllowed() || !element.animate) {
    if (element) menuMotions.delete(element);
    if (!open) finish();
    return;
  }
  const current = interrupted || getComputedStyle(element);
  const start = open && !previous
    ? { opacity: 0, translate: '0px -4px', scale: '.985' }
    : { opacity: current.opacity, translate: current.translate || 'none', scale: current.scale || 'none' };
  const end = open
    ? { opacity: 1, translate: '0px 0px', scale: '1' }
    : { opacity: 0, translate: '0px -3px', scale: '.99' };
  const animation = track(element.animate([start, end], { duration: open ? 180 : 130, easing: open ? ease : 'cubic-bezier(.4, 0, 1, 1)', fill: 'forwards' }));
  const record = { animation };
  menuMotions.set(element, record);
  const cancel = () => animation.cancel();
  const settle = () => {
    signal?.removeEventListener('abort', cancel);
    if (menuMotions.get(element) !== record) return;
    menuMotions.delete(element);
    try { if (!open) finish(); } finally { animation.cancel(); }
  };
  signal?.addEventListener('abort', cancel, { once: true });
  animation.finished.then(settle, settle);
  return animation;
}

export function animateMenuOpen(element, options = {}) {
  return animateMenu(element, true, () => {}, options);
}

export function animateMenuClose(element, finish = () => {}, options = {}) {
  return animateMenu(element, false, finish, options);
}

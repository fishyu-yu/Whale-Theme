import { globeFallback, createGlobeRenderer } from './globe.mjs';

export function networkGraphic() {
  return `<div class="network-visual"><div class="network-caption"><span class="status-dot"></span> THE CONNECTED WORLD <span aria-hidden="true">↗</span></div><div class="network-scene" role="img" aria-label="地球与跨地区连接轨迹，装饰性示意图"><div class="globe-orbit globe-orbit-one" aria-hidden="true"></div><div class="globe-orbit globe-orbit-two" aria-hidden="true"></div>${globeFallback()}<canvas class="network-canvas" aria-hidden="true" hidden></canvas><div class="network-tag network-tag-upper" aria-hidden="true"><span class="tag-signal"><i></i><i></i><i></i><i></i></span><span>跨越距离<small>BEYOND THE DISTANCE</small></span></div><div class="network-tag network-tag-lower" aria-hidden="true"><span class="tag-orbit"><i></i></span><span>连接你的日常<small>ALWAYS WITH YOU</small></span></div></div><div class="network-note"><span>一个世界，无限可能。<small>连接示意 · 非实时状态</small></span><button type="button" class="ambient-toggle" data-ambient-toggle aria-pressed="false" hidden><svg viewBox="0 0 16 16" aria-hidden="true"><path class="ambient-pause-icon" d="M5 3v10M11 3v10"/><path class="ambient-play-icon" d="m5 3 8 5-8 5Z"/></svg><span>暂停动画</span></button></div></div>`;
}

export function featureSketch(index) {
  const kind = index % 3;
  const art = kind === 0
    ? '<path class="sketch-guide" d="M8 40H252"/><path class="sketch-wave" d="M8 40h45l8-12 10 25 12-37 13 48 13-34 10 10h31l9-12 11 25 12-37 13 48 13-34 10 10h23"/>'
    : kind === 1
      ? '<path class="sketch-guide" d="M45 40H215"/><path class="sketch-flow" d="M45 40H215"/><circle class="sketch-point" cx="45" cy="40" r="7"/><circle class="sketch-center" cx="130" cy="40" r="13"/><path d="m124 40 4 4 8-8"/><circle class="sketch-point" cx="215" cy="40" r="7"/>'
      : '<path class="sketch-guide" d="M57 40H203"/><path class="sketch-flow" d="M57 40H203"/><rect x="30" y="24" width="42" height="28" rx="5"/><path d="M42 58h18M51 52v6"/><rect class="sketch-device" x="116" y="17" width="29" height="44" rx="5"/><rect x="192" y="23" width="34" height="34" rx="6"/><path d="M126 55h9M203 51h12"/>';
  return `<div class="feature-art" aria-hidden="true"><svg viewBox="0 0 260 80" fill="none">${art}</svg></div>`;
}

export function ambientMode(value) { return ['standard', 'subtle', 'off'].includes(value) ? value : 'standard'; }

// One lifecycle owns both the canvas and decorative CSS animations. Hidden
// tabs and off-screen scenes stop scheduling work; route abort releases it all.
export function mountLandingArt(root, { signal, mode = 'standard', rendererFactory = createGlobeRenderer } = {}) {
  if (!root || signal?.aborted) return () => {};
  const doc = root.ownerDocument, win = doc.defaultView;
  const preference = win.matchMedia('(prefers-reduced-motion: reduce)');
  const compact = win.matchMedia('(max-width: 760px)').matches;
  mode = ambientMode(mode); root.dataset.motion = mode;
  let renderer = null;
  const canvas = root.querySelector('.network-canvas');
  if (canvas) renderer = rendererFactory(canvas, { compact });
  if (renderer) { canvas.hidden = false; root.querySelector('.globe-fallback')?.setAttribute('hidden', ''); }
  const buttons = [...root.querySelectorAll('[data-ambient-toggle]')];
  const sections = [...root.querySelectorAll('[data-ambient-section]')];
  const scene = root.querySelector('.hero');
  const events = new win.AbortController();
  let paused = false, disposed = false, frame = 0, previousTime = null, elapsed = 0, lastPaint = -Infinity;

  const allowed = () => !disposed && mode !== 'off' && !preference.matches && !paused && !doc.hidden;
  const stop = () => { if (frame) win.cancelAnimationFrame(frame); frame = 0; previousTime = null; };
  const visibleScene = () => !scene || scene.dataset.ambientVisible !== 'false';
  const paint = () => renderer?.draw(elapsed);
  const tick = time => {
    frame = 0;
    if (!allowed() || !visibleScene() || !root.isConnected) { previousTime = null; return; }
    if (previousTime !== null) elapsed += Math.min(80, Math.max(0, time - previousTime)) / 1000 * (mode === 'subtle' ? .5 : 1);
    previousTime = time;
    if (time - lastPaint >= (compact ? 50 : 32)) { paint(); lastPaint = time; }
    frame = win.requestAnimationFrame(tick);
  };
  function update() {
    const running = allowed();
    root.dataset.ambientState = running ? 'running' : 'paused';
    for (const button of buttons) {
      button.hidden = mode === 'off' || preference.matches;
      button.setAttribute('aria-pressed', String(paused));
      button.setAttribute('aria-label', paused ? '播放装饰动画' : '暂停装饰动画');
      button.querySelector('span').textContent = paused ? '播放动画' : '暂停动画';
    }
    if (running && visibleScene() && renderer) { if (!frame) frame = win.requestAnimationFrame(tick); }
    else stop();
  }
  const recolor = () => { renderer?.setColor(win.getComputedStyle(root).getPropertyValue('--accent').trim()); paint(); };
  for (const button of buttons) button.addEventListener('click', () => { paused = !paused; update(); }, { signal: events.signal });
  doc.addEventListener('visibilitychange', update, { signal: events.signal });
  win.addEventListener('resize', () => { renderer?.resize(); paint(); }, { signal: events.signal });
  preference.addEventListener('change', update);
  let observer;
  if (win.IntersectionObserver) {
    for (const section of sections) section.dataset.ambientVisible = 'false';
    observer = new win.IntersectionObserver(entries => {
      for (const entry of entries) entry.target.dataset.ambientVisible = String(entry.isIntersecting);
      update();
    }, { threshold: 0, rootMargin: '40px' });
    sections.forEach(section => observer.observe(section));
  } else for (const section of sections) section.dataset.ambientVisible = 'true';
  const colorObserver = new win.MutationObserver(recolor);
  colorObserver.observe(doc.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-accent'] });
  recolor(); update();
  const dispose = () => {
    if (disposed) return;
    disposed = true; stop(); events.abort(); observer?.disconnect(); colorObserver.disconnect();
    preference.removeEventListener('change', update);
    signal?.removeEventListener('abort', dispose);
    root.dataset.ambientState = 'paused';
  };
  signal?.addEventListener('abort', dispose, { once: true });
  return dispose;
}

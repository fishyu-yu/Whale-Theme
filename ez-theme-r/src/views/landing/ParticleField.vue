<template>
  <div class="particle-field" aria-hidden="true">
    <canvas ref="canvas"></canvas>
    <div ref="halo" class="particle-halo"></div>
  </div>
</template>

<script setup>
import { onMounted, onBeforeUnmount, ref } from 'vue';

const canvas = ref(null);
const halo = ref(null);
let dispose;

onMounted(() => {
  const surface = canvas.value;
  const ctx = surface.getContext('2d');
  if (!ctx) return;

  const hidden = matchMedia('(forced-colors: active), (prefers-contrast: more)');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const compact = matchMedia('(max-width: 767px), (pointer: coarse)');
  const mouse = matchMedia('(hover: hover) and (pointer: fine)');
  let width, height, frame, lastTime;
  let targetX, targetY, x, y;
  const points = Array.from({ length: 70 }, () => {
    const angle = Math.random() * Math.PI * 2;
    const speed = .2 + Math.random() * .3;
    return {
      x: Math.random(), y: Math.random(), radius: .5 + Math.random() ** 2 * 1.8,
      alpha: .18 + Math.random() * .46, dx: Math.cos(angle) * speed, dy: Math.sin(angle) * speed,
    };
  });

  function draw(time) {
    // Velocity is in CSS pixels per 60 Hz frame, independent of pixel density and refresh rate.
    const step = Math.min(3, (time - lastTime) * .06);
    lastTime = time;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#fff';
    const count = compact.matches ? points.length / 2 : points.length;
    for (let i = 0; i < count; i++) {
      const p = points[i];
      p.x = (1 + p.x + p.dx * step / width) % 1;
      p.y = (1 + p.y + p.dy * step / height) % 1;
      ctx.globalAlpha = p.alpha;
      ctx.beginPath();
      ctx.arc(p.x * width, p.y * height, p.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    if (x !== targetX || y !== targetY) {
      const ease = 1 - .88 ** step;
      x += (targetX - x) * ease;
      y += (targetY - y) * ease;
      if (Math.abs(x - targetX) + Math.abs(y - targetY) < .2) {
        x = targetX;
        y = targetY;
      }
      halo.value.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    }
    if (!reduce.matches && !document.hidden) frame = requestAnimationFrame(draw);
  }

  function move(event) {
    if (event.pointerType !== 'mouse' || !mouse.matches || reduce.matches) return;
    targetX = event.clientX - width / 2;
    targetY = event.clientY - height / 2;
  }

  function reset() {
    cancelAnimationFrame(frame);
    if (document.hidden || hidden.matches) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    width = Math.max(1, surface.clientWidth);
    height = Math.max(1, surface.clientHeight);
    surface.width = Math.round(width * ratio);
    surface.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    x = y = targetX = targetY = 0;
    halo.value.style.transform = '';
    lastTime = performance.now();
    draw(lastTime);
  }

  reset();
  window.addEventListener('resize', reset);
  document.addEventListener('visibilitychange', reset);
  window.addEventListener('pointermove', move, { passive: true });
  const media = [reduce, mouse, compact, hidden];
  media.forEach(query => {
    if (query.addEventListener) query.addEventListener('change', reset);
    else query.addListener?.(reset);
  });
  dispose = () => {
    cancelAnimationFrame(frame);
    window.removeEventListener('resize', reset);
    document.removeEventListener('visibilitychange', reset);
    window.removeEventListener('pointermove', move);
    media.forEach(query => {
      if (query.removeEventListener) query.removeEventListener('change', reset);
      else query.removeListener?.(reset);
    });
  };
});

onBeforeUnmount(() => dispose?.());
</script>

<style scoped>
.particle-field, canvas, .particle-halo { pointer-events: none; }
.particle-field { position: fixed; inset: 0; z-index: -1; overflow: clip; }
canvas { display: block; width: 100%; height: 100%; }
.particle-halo {
  position: absolute;
  width: min(840px, 115vw);
  aspect-ratio: 1;
  top: 50%; left: 50%; translate: -50% -50%;
  background: radial-gradient(closest-side, rgb(255 255 255 / .08), transparent);
}
:global(body:not(.dark-theme) .particle-field) { filter: invert(1); opacity: .55; }
@media (forced-colors: active), (prefers-contrast: more) { .particle-field { display: none; } }
</style>

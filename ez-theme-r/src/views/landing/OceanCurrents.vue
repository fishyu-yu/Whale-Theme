<template>
  <svg class="ocean-currents" viewBox="0 0 1440 400" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="ocean-current-ink">
        <stop stop-color="currentColor" stop-opacity=".46" />
        <stop offset=".14" stop-color="currentColor" stop-opacity=".8" />
        <stop offset=".37" stop-color="currentColor" stop-opacity=".09" />
        <stop offset=".55" stop-color="currentColor" stop-opacity=".04" />
        <stop offset=".86" stop-color="currentColor" stop-opacity=".84" />
        <stop offset="1" stop-color="currentColor" stop-opacity=".55" />
      </linearGradient>
    </defs>
    <g fill="none" stroke="url(#ocean-current-ink)" stroke-width=".8">
      <path v-for="(line, i) in currents" :key="i" :d="line" :opacity=".68 - i * .012" />
    </g>
  </svg>
</template>

<script setup>
// Interpolate the folds of one continuous ribbon; no per-frame path updates.
const currents = Array.from({ length: 42 }, (_, i) => {
  const t = i / 41;
  return `M-10 ${100 + 230 * t}
    C210 ${-42 + 360 * t} 245 ${335 - 240 * t} 490 ${268 + 28 * t}
    S865 ${290 + 122 * t} 1050 ${235 + 26 * t}
    S1270 ${-25 + 448 * t} 1450 ${135 - 72 * t}`;
});
</script>

<style scoped>
.ocean-currents {
  position: absolute;
  z-index: -1;
  pointer-events: none;
  inset-inline: 0;
  bottom: -62px;
  width: 100%;
  height: clamp(265px, 28vw, 460px);
  opacity: .83;
}
@media (max-width: 767px) {
  .ocean-currents { height: 200px; bottom: -42px; opacity: .55; }
}
@media (forced-colors: active), (prefers-contrast: more) { .ocean-currents { display: none; } }
</style>

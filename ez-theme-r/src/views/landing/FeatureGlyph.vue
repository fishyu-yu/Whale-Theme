<template>
  <svg viewBox="0 0 64 56" width="56" height="49" fill="none" stroke="currentColor"
    stroke-width="1.35" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient :id="`silver-${kind}`" x1="0" y1="0" x2=".3" y2="1">
        <stop stop-color="currentColor" stop-opacity=".45" />
        <stop offset="1" stop-color="currentColor" stop-opacity=".025" />
      </linearGradient>
    </defs>
    <g :fill="`url(#silver-${kind})`">
      <template v-if="kind === 'plans'">
        <path d="M5 38 32 24 59 38 32 52Z" opacity=".4" />
        <path d="M5 28 32 14 59 28 32 42Z" opacity=".7" />
        <path d="M5 18 32 4 59 18 32 32Z" />
        <path d="m19 18 13-7 13 7-13 7Z" opacity=".7" />
      </template>
      <template v-else-if="kind === 'import'">
        <path d="M5 38 32 25 59 38 32 51Z" opacity=".42" />
        <path d="m5 32 16-8m22 0 16 8-27 13L5 32" fill="none" />
        <path d="M27 5h10v16h8L32 35 19 21h8Z" />
        <path d="M32 6v27" opacity=".42" />
      </template>
      <template v-else>
        <g v-for="(height, i) in [14, 24, 35]" :key="height" :transform="`translate(${i * 16} ${-i * 4})`">
          <path :d="`M8 46v-${height}l7-4 7 4v${height}l-7 4Z`" />
          <path :d="`M8 ${46-height}l7 4 7-4m-7 4v${height}`" fill="none" />
        </g>
      </template>
    </g>
  </svg>
</template>

<script setup>
defineProps({ kind: { type: String, required: true } });
</script>

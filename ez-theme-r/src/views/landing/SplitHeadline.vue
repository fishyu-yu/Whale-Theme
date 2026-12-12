<template>
  <h1 class="split-headline" :aria-label="lines.join('')">
    <span v-for="(line, row) in lines" :key="line" class="phrase" aria-hidden="true">
      <span v-for="(char, index) in line" :key="index" class="letter"
        :style="{ '--order': row * lines[0].length + index, '--column': index }">{{ char }}</span>
    </span>
  </h1>
</template>

<script setup>
const lines = ['连接世界，', '自在巡游。'];
</script>

<style scoped>
.split-headline {
  display: flex;
  justify-content: center;
  flex-wrap: wrap;
  font-size: clamp(40px, 8vw, 74px);
  font-weight: 800;
  line-height: 1.1;
  letter-spacing: -.02em;
  text-align: center;
}
.phrase { white-space: nowrap; }
.letter {
  display: inline-block;
  animation: letter-in .7s cubic-bezier(.22, 1, .36, 1) calc(var(--order) * 45ms) backwards;
}
/* Leave the punctuation visible, but keep its trailing space out of the optical center. */
.letter:last-child { width: .55em; text-align: left; }
@supports (background-clip: text) or (-webkit-background-clip: text) {
  .phrase:last-child .letter {
    --ink: #d6d3d1;
    --shade: #a8a29e;
    --start: calc(-.98em * var(--column));
    background: linear-gradient(105deg, var(--ink), var(--shade), var(--ink)) var(--start) 0 / 5em 100% repeat-x;
    background-clip: text;
    -webkit-background-clip: text;
    color: transparent;
    animation-name: letter-in, silver-current;
    animation-duration: .7s, 5s;
    animation-delay: calc(var(--order) * 45ms), 0s;
    animation-timing-function: cubic-bezier(.22, 1, .36, 1), linear;
    animation-iteration-count: 1, infinite;
  }
  :global(body:not(.dark-theme) .split-headline .phrase:last-child .letter) { --ink: #404040; --shade: #737373; }
}
@keyframes letter-in {
  from { opacity: 0; transform: translateY(34px) rotate(6deg); }
  to { opacity: 1; transform: none; }
}
@keyframes silver-current { to { background-position: calc(var(--start) + 5em) 0; } }
@media (max-width: 520px) { .phrase { width: 100%; } }
@media (prefers-reduced-motion: reduce) { .split-headline .phrase .letter { animation: none; } }
@media (forced-colors: active) { .phrase:last-child .letter { background: none; color: CanvasText; } }
</style>

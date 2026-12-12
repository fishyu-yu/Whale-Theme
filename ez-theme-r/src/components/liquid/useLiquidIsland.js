import { onMounted, onBeforeUnmount, shallowRef } from 'vue';
import { mountLiquid } from './runtime';

const fallbackMedia = [
  '(prefers-reduced-transparency: reduce)',
  '(prefers-contrast: more)',
  '(forced-colors: active)',
];

export function useLiquidIsland(host, beforeReset) {
  const island = shallowRef(null);
  let queries = [];

  function reset() {
    if (!island.value) return;
    beforeReset?.();
    island.value.unmount();
    island.value = null;
  }

  function sync() {
    if (queries.some(query => query.matches)) return reset();
    if (!island.value && host.value) island.value = mountLiquid(host.value);
  }

  onMounted(() => {
    if (!beforeReset) return sync();
    if (typeof ResizeObserver !== 'function' || typeof matchMedia !== 'function') return;
    if (!window.CSS?.supports?.('backdrop-filter', 'blur(1px)') &&
        !window.CSS?.supports?.('-webkit-backdrop-filter', 'blur(1px)')) return;
    queries = fallbackMedia.map(query => matchMedia(query));
    queries.forEach(query => {
      if (query.addEventListener) query.addEventListener('change', sync);
      else query.addListener?.(sync);
    });
    sync();
  });
  onBeforeUnmount(() => {
    queries.forEach(query => {
      if (query.removeEventListener) query.removeEventListener('change', sync);
      else query.removeListener?.(sync);
    });
    reset();
  });

  return island;
}

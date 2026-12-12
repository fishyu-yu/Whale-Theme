<template>
  <component :is="as" class="liquid-surface">
    <div class="liquid-surface__fallback" v-show="!ready" aria-hidden="true"></div>
    <div ref="host" class="liquid-surface__render" aria-hidden="true"></div>
    <div class="liquid-surface__content"><slot /></div>
  </component>
</template>

<script setup>
import { ref, watchEffect } from 'vue';
import { useLiquidIsland } from './useLiquidIsland';

const props = defineProps({
  as: { type: String, default: 'div' },
  intensity: { type: Number, default: 4 },
});
const host = ref(null);
const ready = ref(false);
const island = useLiquidIsland(host, () => { ready.value = false; });
function committed(element) { if (element) ready.value = true; }

watchEffect(() => island.value?.render('card', {
  ref: committed,
  intensity: props.intensity,
  padding: '0',
  radius: 'inherit',
}));
</script>

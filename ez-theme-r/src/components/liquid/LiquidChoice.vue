<template>
  <div ref="host" class="whale-glass-choice" />
</template>

<script setup>
import { computed, ref, watchEffect } from 'vue';
import { renderIcon } from './runtime';
import { useLiquidIsland } from './useLiquidIsland';

const props = defineProps({
  options: { type: Array, required: true },
  modelValue: { type: [String, Number], required: true },
  ariaLabel: { type: String, required: true },
  navigation: Boolean,
});
const emit = defineEmits(['update:modelValue']);
const host = ref(null);
const island = useLiquidIsland(host);
const items = computed(() => props.options.map(({ label, icon }) => ({ label, icon: renderIcon(icon) })));

watchEffect(() => {
  const index = props.options.findIndex(option => option.value === props.modelValue);
  const selection = props.navigation
    ? { items: items.value, activeIndex: index }
    : { options: items.value, value: Math.max(0, index) };
  island.value?.render(props.navigation ? 'nav' : 'segmented', {
    ...selection,
    'aria-label': props.ariaLabel,
    intensity: 4,
    onChange(index) {
      const item = props.options[index];
      if (item) emit('update:modelValue', item.value);
    },
  });
});
</script>

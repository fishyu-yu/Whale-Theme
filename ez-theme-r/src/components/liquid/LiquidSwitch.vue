<template>
  <span ref="host" class="whale-glass-switch" />
</template>

<script setup>
import { ref, watchEffect } from 'vue';
import { useLiquidIsland } from './useLiquidIsland';

const props = defineProps({
  modelValue: Boolean,
  disabled: Boolean,
  ariaLabel: { type: String, required: true },
});
const emit = defineEmits(['update:modelValue', 'change']);
const host = ref(null);
const island = useLiquidIsland(host);

watchEffect(() => island.value?.render('switch', {
  'aria-label': props.ariaLabel,
  checked: props.modelValue,
  disabled: props.disabled,
  tint: 'var(--whale-fill)',
  intensity: 4,
  onChange(checked) {
    emit('update:modelValue', checked);
    emit('change', checked);
  },
}));
</script>

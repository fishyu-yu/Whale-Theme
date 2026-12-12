<template>
  <div ref="host" class="whale-glass-field" :class="[className, { 'whale-glass-field--no-clear': hideClear || readonly || type !== 'search' }]" />
</template>

<script setup>
import { ref, useAttrs, watchEffect } from 'vue';
import { useLiquidIsland } from './useLiquidIsland';

defineOptions({ inheritAttrs: false });

const props = defineProps({
  modelValue: [String, Number],
  type: { type: String, default: 'text' },
  readonly: Boolean,
  required: Boolean,
  disabled: Boolean,
  hideClear: Boolean,
  className: String,
});
const emit = defineEmits(['update:modelValue', 'input', 'focus', 'blur']);
const attrs = useAttrs();
const host = ref(null);
const island = useLiquidIsland(host);
const getValue = () => String(props.modelValue ?? '');

watchEffect(() => {
  const { class: hostClass, style, autocomplete, inputmode, maxlength, minlength, tabindex, ...inputAttrs } = attrs;
  island.value?.render('input', {
    ...inputAttrs,
    className: hostClass,
    style,
    autoComplete: autocomplete,
    inputMode: inputmode,
    maxLength: maxlength,
    minLength: minlength,
    tabIndex: tabindex,
    type: props.type,
    readOnly: props.readonly,
    required: props.required,
    disabled: props.disabled,
    value: getValue(),
    getValue,
    tint: 'var(--whale-focus)',
    intensity: 3,
    onValue: value => emit('update:modelValue', value),
    onInput: event => emit('input', event),
    onFocus: event => emit('focus', event),
    onBlur: event => emit('blur', event),
  });
});

defineExpose({ focus: options => host.value?.querySelector('input')?.focus(options) });
</script>

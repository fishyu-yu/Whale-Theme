<template>
  <span class="liquid-action" :style="tint ? { '--liquid-button-tint': tint } : undefined">
    <component
      :is="link ? 'a' : 'button'"
      v-show="!ready"
      ref="fallback"
      class="liquid-control"
      :class="controlClass"
      :href="link"
      :type="link ? undefined : type"
      :disabled="link ? undefined : disabled"
      :aria-label="ariaLabel"
      :data-size="size"
      @click="activate"
    ><slot name="fallback-icon" />{{ label }}</component>
    <span v-show="ready" ref="host" class="liquid-action__render"></span>
  </span>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watchEffect } from 'vue';
import { useLiquidIsland } from './useLiquidIsland';
import { renderIcon } from './runtime';

const props = defineProps({
  label: String,
  href: String,
  disabled: Boolean,
  primary: Boolean,
  destructive: Boolean,
  variant: String,
  tint: String,
  size: { type: String, default: 'md' },
  type: { type: String, default: 'button' },
  ariaLabel: String,
  icon: [Function, Object],
});
const emit = defineEmits(['activate']);
const link = computed(() => props.disabled ? undefined : props.href);
const host = ref(null);
const fallback = ref(null);
const ready = ref(false);
const variant = computed(() => props.variant || (props.primary ? 'filled' : 'glass'));
const controlClass = computed(() => [
  'liquid-control',
  variant.value === 'filled' && !props.destructive && 'liquid-control--primary',
  props.destructive && 'liquid-control--destructive',
  'liquid-control--' + variant.value,
].filter(Boolean).join(' '));
let disposing = false;
onBeforeUnmount(() => { disposing = true; });

function setReady(value) {
  if (disposing || ready.value === value) return;
  const active = document.activeElement;
  const transferFocus = value ? active === fallback.value : host.value?.contains(active);
  ready.value = value;
  if (transferFocus) nextTick(() => {
    if (disposing || ready.value !== value || (document.activeElement !== active && document.activeElement !== document.body)) return;
    const control = value ? host.value?.querySelector('button, a') : fallback.value;
    control?.focus({ preventScroll: true });
  });
}
function committed(element) { if (element) setReady(true); }
function activate(event) {
  if (props.disabled || event.defaultPrevented) return;
  if (link.value && (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)) return;
  emit('activate', event);
}

const island = useLiquidIsland(host, () => setReady(false));
watchEffect(() => island.value?.render('button', {
  ref: committed,
  href: link.value,
  disabled: link.value ? undefined : props.disabled,
  type: props.type,
  className: controlClass.value,
  variant: variant.value,
  tint: props.tint || (variant.value === 'filled' && !props.destructive ? 'var(--whale-fill)' : undefined),
  destructive: props.destructive,
  size: props.size,
  'data-size': props.size,
  icon: renderIcon(props.icon),
  'aria-label': props.ariaLabel,
  intensity: 4,
  onClick: event => activate(event.nativeEvent),
}, props.label));
</script>

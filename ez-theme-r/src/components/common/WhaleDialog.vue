<template>
  <Teleport to="body">
    <dialog ref="dialog" class="whale-dialog" :aria-label="ariaLabel"
      @cancel.prevent="dismiss" @click.self="dismiss">
      <div v-if="open" class="whale-dialog-content">
        <slot />
      </div>
    </dialog>
  </Teleport>
</template>

<script setup>
import { onBeforeUnmount, ref, watchPostEffect } from 'vue';

const props = defineProps({
  open: Boolean,
  dismissible: { type: Boolean, default: true },
  ariaLabel: { type: String, required: true },
});
const emit = defineEmits(['close']);
const dialog = ref(null);

function dismiss() {
  if (props.dismissible && props.open) emit('close');
}

// Native modal dialogs contain keyboard focus and return it to the opener on close.
watchPostEffect(() => {
  const element = dialog.value;
  if (!element || props.open === element.open) return;
  if (props.open) element.showModal();
  else element.close();
});
onBeforeUnmount(() => dialog.value?.close());
</script>

<style scoped>
.whale-dialog {
  position: fixed;
  inset: 0;
  width: min(480px, calc(100% - 32px));
  max-height: 85vh;
  max-height: 85dvh;
  margin: auto;
  padding: 0;
  border: 1px solid var(--border-color);
  border-radius: var(--whale-radius);
  color: var(--text-color);
  background: var(--card-background);
  overscroll-behavior: contain;
}
.whale-dialog::backdrop { background: rgb(0 0 0 / .64); }
.whale-dialog-content { padding: clamp(18px, 4vw, 28px); }
:global(html:has(.whale-dialog[open])) { overflow: hidden; }
</style>

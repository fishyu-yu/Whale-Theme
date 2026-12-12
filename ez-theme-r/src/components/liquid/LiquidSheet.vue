<template>
  <Teleport to="body">
    <dialog
      ref="dialog"
      class="whale-sheet-dialog"
      :aria-label="ariaLabel"
      @cancel.prevent="requestClose"
    >
      <div ref="host" class="whale-sheet-host" />
    </dialog>
  </Teleport>
  <Teleport v-if="content" :to="content">
    <slot />
  </Teleport>
</template>

<script setup>
import { onBeforeUnmount, ref, shallowRef, watchPostEffect } from 'vue';
import { sheetContent } from './runtime';
import { useLiquidIsland } from './useLiquidIsland';

const props = defineProps({
  open: Boolean,
  dismissible: { type: Boolean, default: true },
  ariaLabel: { type: String, required: true },
});
const emit = defineEmits(['close']);
const dialog = ref(null);
const host = ref(null);
const content = shallowRef(null);
const island = useLiquidIsland(host);
let trigger;

function finishClose() {
  if (!dialog.value?.open) return;
  dialog.value.close();
  if (trigger?.isConnected && document.activeElement === document.body) trigger.focus({ preventScroll: true });
  trigger = undefined;
}

function commitContent(element) {
  const panel = element?.closest('.lg-sheet');
  if (panel) {
    panel.removeAttribute('role');
    panel.removeAttribute('aria-modal');
    panel.removeAttribute('aria-label');
  }
  content.value = element;
  if (!element && !props.open) finishClose();
}

function requestClose() {
  if (props.dismissible && props.open && dialog.value?.open) emit('close');
}

watchPostEffect(() => {
  if (!island.value || !dialog.value) return;
  if (props.open && !dialog.value.open) {
    trigger = document.activeElement;
    dialog.value.showModal();
  }
  if (!props.open && (!content.value || window.matchMedia('(prefers-reduced-motion: reduce)').matches)) finishClose();
  island.value.render('sheet', {
    open: props.open,
    onClose: requestClose,
    container: dialog.value,
    intensity: 4,
  }, sheetContent(commitContent));
});

onBeforeUnmount(finishClose);
</script>

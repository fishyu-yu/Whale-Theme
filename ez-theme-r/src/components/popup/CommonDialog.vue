<template>
  <LiquidSheet :open="visible" :aria-label="accessibleTitle" :dismissible="clickOverlayToClose" @close="close">
    <div class="whale-dialog-heading">
      <h2 v-html="title"></h2>
      <LiquidButton v-if="showCloseIcon" variant="clear" :icon="CloseIcon" :aria-label="$t('common.close')" @activate="close">
        <template #fallback-icon><IconX :size="19" aria-hidden="true" /></template>
      </LiquidButton>
    </div>
    <div class="whale-prose" v-html="content"></div>
    <div v-if="showCancelButton || showConfirmButton" class="dialog-actions">
      <LiquidButton v-if="showCancelButton" :label="cancelButtonText || $t(cancelButtonI18nKey)" @activate="close" />
      <LiquidButton v-if="showConfirmButton" variant="filled" :label="confirmButtonText || $t(confirmButtonI18nKey)" @activate="confirm" />
    </div>
  </LiquidSheet>
</template>

<script setup>
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { IconX } from '@tabler/icons-vue';
import CloseIcon from '@tabler/icons-react/icons/IconX';
import LiquidButton from '@/components/liquid/LiquidButton.vue';
import LiquidSheet from '@/components/liquid/LiquidSheet.vue';

const props = defineProps({
  showDialog: Boolean,
  title: { type: String, default: '' },
  content: { type: String, default: '' },
  showCloseIcon: { type: Boolean, default: true },
  showCancelButton: { type: Boolean, default: true },
  showConfirmButton: { type: Boolean, default: true },
  cancelButtonText: String,
  confirmButtonText: String,
  cancelButtonI18nKey: { type: String, default: 'common.cancel' },
  confirmButtonI18nKey: { type: String, default: 'common.confirm' },
  clickOverlayToClose: { type: Boolean, default: true },
});
const emit = defineEmits(['close', 'confirm']);
const { t } = useI18n();
const visible = ref(false);
const accessibleTitle = computed(() => props.title.replace(/<[^>]*>/g, '').trim() || t('common.confirm'));

function close() {
  if (!visible.value) return;
  visible.value = false;
  emit('close');
}
function confirm() {
  if (!visible.value) return;
  visible.value = false;
  emit('confirm');
}

watch(() => props.showDialog, value => { visible.value = value; }, { immediate: true });
</script>

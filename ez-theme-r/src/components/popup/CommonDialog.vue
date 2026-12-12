<template>
  <WhaleDialog :open="visible" :aria-label="accessibleTitle" :dismissible="clickOverlayToClose" @close="close">
    <div class="whale-dialog-heading">
      <h2 v-html="title"></h2>
      <button class="whale-icon-button" type="button" v-if="showCloseIcon" :aria-label="$t('common.close')" @click="close"><IconX :size="19" aria-hidden="true" /></button>
    </div>
    <div class="whale-prose" v-html="content"></div>
    <div v-if="showCancelButton || showConfirmButton" class="dialog-actions">
      <button class="whale-button" type="button" v-if="showCancelButton" @click="close">{{ cancelButtonText || $t(cancelButtonI18nKey) }}</button>
      <button class="whale-button whale-button-primary" type="button" v-if="showConfirmButton" @click="confirm">{{ confirmButtonText || $t(confirmButtonI18nKey) }}</button>
    </div>
  </WhaleDialog>
</template>

<script setup>
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { IconX } from '@tabler/icons-vue';
import WhaleDialog from '@/components/common/WhaleDialog.vue';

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

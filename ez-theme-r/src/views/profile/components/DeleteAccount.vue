<template>
  <LiquidSurface class="profile-card delete-account-panel">
    <div class="card-header"><h3>删除账户</h3></div>
    <div class="settings-content">
      <LiquidButton label="删除" :icon="TrashIcon" destructive @activate="showModal = true">
        <template #fallback-icon><IconTrash :size="19" aria-hidden="true" /></template>
      </LiquidButton>
    </div>
  </LiquidSurface>

  <LiquidSheet :open="showModal" :dismissible="!loading" aria-label="删除账户" @close="showModal = false">
    <div class="whale-dialog-heading"><h2>删除账户</h2></div>
    <p class="whale-prose">删除账户是不可逆操作，所有数据将被彻底移除。请再次确认是否删除？</p>
    <div class="dialog-actions">
      <LiquidButton :label="$t('common.cancel')" :disabled="loading" @activate="showModal = false" />
      <LiquidButton
        variant="filled"
        destructive
        :label="loading ? $t('common.loading') : $t('common.confirm')"
        :disabled="loading"
        @activate="confirmDelete"
      />
    </div>
  </LiquidSheet>
</template>

<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { IconTrash } from '@tabler/icons-vue';
import TrashIcon from '@tabler/icons-react/icons/IconTrash';
import { deleteUser } from '@/api/user';
import { forceLogout } from '@/api/auth';
import { useToast } from '@/composables/useToast';
import LiquidButton from '@/components/liquid/LiquidButton.vue';
import LiquidSheet from '@/components/liquid/LiquidSheet.vue';
import LiquidSurface from '@/components/liquid/LiquidSurface.vue';

const props = defineProps({ userInfo: Object });
const router = useRouter();
const { showToast } = useToast();
const showModal = ref(false);
const loading = ref(false);

async function confirmDelete() {
  if (loading.value) return;
  loading.value = true;
  try {
    const result = await deleteUser({ id: props.userInfo.id });
    if (result.data) {
      showModal.value = false;
      forceLogout();
      showToast('您的账户已成功删除', 'success', 3000);
      router.push('/login');
    }
  } catch {
    showToast('删除账户失败，请稍后重试', 'error');
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
body#whale-portal .delete-account-panel {
  background: none;
  border-color: transparent;
  box-shadow: none;
}
.delete-account-panel .card-header { padding: 15px 20px; border-bottom: 1px solid var(--border-color); }
.delete-account-panel .settings-content { padding: 16px 20px; }
</style>

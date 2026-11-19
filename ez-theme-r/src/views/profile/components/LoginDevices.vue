<template>
  <section class="profile-card login-devices" aria-labelledby="login-devices-title">
    <div class="card-header devices-header">
      <div>
        <h3 id="login-devices-title">{{ t('profile.recentDevices') }}</h3>
        <p v-if="sessions" class="session-count" role="status">
          {{ t('profile.activeSessionCount', { count: n(sessions.length) }) }}
        </p>
      </div>
      <button type="button" class="devices-refresh" :disabled="loading" @click="load">
        <IconRefresh :size="16" aria-hidden="true" />
        {{ t(failed ? 'common.retry' : 'common.refresh') }}
      </button>
    </div>

    <div class="settings-content" :aria-busy="loading">
      <p v-if="loading" class="session-message" role="status">{{ t('common.loading') }}</p>
      <p v-else-if="failed" class="session-message" role="status">{{ t('profile.sessionError') }}</p>
      <p v-else-if="!sessions?.length" class="session-message">{{ t('profile.noActiveSessions') }}</p>
      <ul v-else class="device-list" role="list">
        <li v-for="session in sessions" :key="session.id" class="device-item">
          <span class="device-icon" aria-hidden="true"><component :is="icons[session.form]" :size="22" /></span>
          <div class="device-info">
            <div class="device-heading">
              <span class="device-name">{{ deviceLabel(session) }}</span>
              <span class="client-type">{{ session.type === 'unknown' ? t('profile.unknownClientType') : session.type === 'web' ? 'Web' : 'App' }}</span>
              <span v-if="session.current" class="current-session">{{ t('profile.currentSession') }}</span>
            </div>
            <div class="device-meta">
              <span v-if="session.ip">IP <bdi dir="ltr">{{ session.ip }}</bdi></span>
              <span v-else>{{ t('profile.unrecordedLoginIP') }}</span>
              <time v-if="session.loginTime !== null" :datetime="new Date(session.loginTime).toISOString()">
                {{ formatLoginTime(session.loginTime) }}
              </time>
            </div>
          </div>
        </li>
      </ul>
    </div>
  </section>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { IconBrowser, IconDeviceDesktop, IconDeviceMobile, IconRefresh } from '@tabler/icons-vue';
import { getActiveSession } from '@/api/user';
import { normalizeLoginSessions } from '../login-sessions.mjs';

const { t, n, locale } = useI18n();
const sessions = ref(null);
const loading = ref(false);
const failed = ref(false);
let request;
const icons = { browser: IconBrowser, desktop: IconDeviceDesktop, mobile: IconDeviceMobile };
const formatter = computed(() => new Intl.DateTimeFormat(locale.value, { dateStyle: 'medium', timeStyle: 'short' }));
const formatLoginTime = time => formatter.value.format(time);
const deviceLabel = ({ platform, browser }) => [platform, browser].filter(Boolean).join(' / ') || t('profile.unknownDevice');

async function load() {
  if (loading.value) return;
  request = new AbortController();
  const { signal } = request;
  loading.value = true;
  failed.value = false;
  sessions.value = null;
  try {
    const response = await getActiveSession({ signal });
    if (!signal.aborted) sessions.value = normalizeLoginSessions(response?.data);
  } catch {
    if (!signal.aborted) failed.value = true;
  } finally {
    if (!signal.aborted) loading.value = false;
  }
}

onMounted(load);
onBeforeUnmount(() => request?.abort());
</script>

<style scoped>
.devices-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px 16px;
  padding: 16px 20px;
  border-bottom: 1px solid var(--border-color);
  background-color: rgba(var(--theme-color-rgb), .03);
}
.devices-header h3 { margin: 0; font-size: 16px; font-weight: 600; }
.settings-content { padding: 16px 20px; }
.session-count, .session-message {
  margin: 4px 0 0;
  color: var(--text-color);
  opacity: .8;
  font-size: 13px;
}
.session-message { margin: 0; }
.devices-refresh {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 10px;
  background: transparent;
  color: var(--text-color);
  border: 1px solid var(--border-color);
  border-radius: 8px;
}
.devices-refresh:hover:not(:disabled) { background: rgba(var(--theme-color-rgb), .07); }
.device-list {
  display: grid;
  gap: 8px;
  list-style: none;
  padding: 0;
  margin: 0;
}
.device-item {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 12px;
  background: rgba(var(--theme-color-rgb), .05);
  border-radius: 10px;
}
.device-icon {
  display: grid;
  place-items: center;
  flex: 0 0 36px;
  height: 36px;
  border-radius: 50%;
  background: rgba(var(--theme-color-rgb), .09);
  color: var(--text-color);
}
.device-info { min-width: 0; }
.device-heading, .device-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 4px 12px;
  color: var(--text-color);
}
.device-name { font-size: 15px; font-weight: 600; }
.client-type {
  padding: 1px 7px;
  background: rgba(var(--theme-color-rgb), .09);
  border-radius: 6px;
  font-size: 12px;
}
.current-session { font-size: 12px; opacity: .8; }
.device-meta {
  margin-top: 5px;
  font-size: 13px;
  font-variant-numeric: tabular-nums;
  opacity: .8;
  overflow-wrap: anywhere;
}
</style>

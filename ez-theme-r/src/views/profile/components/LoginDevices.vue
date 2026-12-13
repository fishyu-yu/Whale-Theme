<template>
  <section ref="panel" class="profile-card login-devices" tabindex="-1" aria-labelledby="login-devices-title">
    <div class="devices-header">
      <div>
        <h3 id="login-devices-title">{{ t('profile.recentDevices') }}</h3>
        <p v-if="list" class="device-meta" role="status">{{ t('profile.activeSessionCount', { count: n(list.rows.length) }) }}</p>
      </div>
      <button ref="refreshButton" type="button" class="whale-button" :disabled="busy" @click="load(true)">
        <IconRefresh :size="16" aria-hidden="true" />{{ t(failed ? 'common.retry' : 'common.refresh') }}
      </button>
    </div>
    <div class="devices-body" :aria-busy="busy">
      <p v-if="busy && !list" role="status">{{ t('common.loading') }}</p>
      <p v-else-if="failed" role="alert">{{ t('profile.sessionError') }}</p>
      <p v-else-if="!list?.rows.length">{{ t('profile.noActiveSessions') }}</p>
      <template v-else>
        <ul class="device-list">
          <li v-for="session in list.rows" :key="session.id" class="device-item">
            <span class="device-icon"><component :is="icons[session.form]" :size="21" aria-hidden="true" /></span>
            <div class="device-info">
              <strong>{{ deviceLabel(session) }}</strong>
              <span v-if="session.type !== 'unknown'" class="client-type">{{ session.type === 'web' ? 'Web' : 'App' }}</span>
              <div class="device-meta">
                <bdi v-if="session.ip" dir="ltr">{{ session.ip }}</bdi>
                <span v-else>{{ t('profile.unrecordedLoginIP') }}</span>
                <time v-if="session.loginTime !== null" :datetime="new Date(session.loginTime).toISOString()">{{ formatTime(session.loginTime) }}</time>
              </div>
            </div>
            <span v-if="session.current" class="current-session"><IconCheck :size="15" aria-hidden="true" />{{ t('profile.currentSession') }}</span>
            <button v-else-if="list.targets.includes(session)" type="button" class="whale-button" :disabled="busy" :aria-label="`${t('profile.logout')} · ${deviceLabel(session)}`" @click="selection = [session]">{{ t('profile.logout') }}</button>
          </li>
        </ul>
        <div class="devices-footer">
          <p class="device-meta">{{ t('profile.sessionScope') }}</p>
          <button v-if="list.canRemoveOthers" class="whale-button" type="button" :disabled="busy" @click="selection = list.targets">{{ t('profile.logoutOthers') }}</button>
        </div>
      </template>
      <p v-if="busy && list" role="status" class="device-result">{{ t('common.loading') }}</p>
      <p v-else-if="result" role="status" class="device-result">{{ result }}</p>
    </div>

    <section v-if="details" ref="onlinePanel" class="online-section" tabindex="-1" aria-labelledby="online-title">
      <div class="devices-header">
        <div>
          <h3 id="online-title">{{ t('profile.activeIPs') }}<span v-if="online"> · {{ n(online.count) }}</span></h3>
          <p class="device-meta">{{ t('profile.ipScope') }}</p>
        </div>
        <button class="whale-button" type="button" :disabled="busy" @click="load(true)"><IconRefresh :size="16" aria-hidden="true" />{{ t('common.refresh') }}</button>
      </div>
      <div class="devices-body" :aria-busy="busy">
        <p v-if="!online" role="status">{{ t('profile.ipUnavailable') }}</p>
        <template v-else>
          <p v-if="!online.count">{{ t('profile.noActiveIPs') }}</p>
          <ul v-else class="device-list">
            <li v-for="entry in online.items" :key="entry.ip" class="device-item">
              <span class="device-icon"><IconWorld :size="21" aria-hidden="true" /></span>
              <div class="device-info">
                <strong><bdi dir="ltr">{{ entry.ip }}</bdi></strong>
                <span v-if="entry.location" class="client-type">{{ entry.location }}</span>
                <div v-if="entry.nodes.length" class="device-meta">{{ entry.nodes.join(' / ') }}</div>
              </div>
              <time class="device-meta" :datetime="new Date(entry.lastSeen).toISOString()">{{ t('profile.ipLastSeen', { time: formatTime(entry.lastSeen) }) }}</time>
            </li>
          </ul>
          <div class="devices-footer device-meta">
            <span>{{ t('profile.ipUpdated', { time: formatTime(online.updatedAt) }) }}</span>
            <span v-if="online.count > online.items.length">{{ t('profile.ipTruncated') }}</span>
          </div>
        </template>
      </div>
    </section>

    <WhaleDialog :open="!!selection" :aria-label="t('profile.confirmLogout')" @close="selection = null">
      <template v-if="selection">
        <div class="whale-dialog-heading"><h2>{{ t('profile.confirmLogout') }}</h2></div>
        <p v-if="selection.length > 1" class="selection">{{ t('profile.confirmOthers', { count: n(selection.length) }) }}</p>
        <p v-else class="selection">
          <strong>{{ deviceLabel(selection[0]) }}</strong>
          <bdi v-if="selection[0].ip" dir="ltr">{{ selection[0].ip }}</bdi>
          <span v-if="selection[0].loginTime !== null">{{ formatTime(selection[0].loginTime) }}</span>
        </p>
        <p v-if="!list.canRemoveOthers" class="warning">{{ t('profile.currentUnknown') }}</p>
        <p class="whale-muted">{{ t('profile.sessionScope') }}</p>
        <div class="dialog-actions">
          <button class="whale-button" type="button" autofocus @click="selection = null">{{ t('common.cancel') }}</button>
          <button class="whale-button whale-button-primary whale-button-danger" type="button" @click="revoke">{{ t('profile.logout') }}</button>
        </div>
      </template>
    </WhaleDialog>
  </section>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute, useRouter } from 'vue-router';
import { IconBrowser, IconCheck, IconDeviceDesktop, IconDeviceMobile, IconRefresh, IconWorld } from '@tabler/icons-vue';
import WhaleDialog from '@/components/common/WhaleDialog.vue';
import { getActiveSession, getUserSubscribe, removeActiveSession } from '@/api/user';
import { forceLogout } from '@/api/auth';
import { isXboard } from '@/utils/baseConfig';
import { deviceDetails } from '@/utils/whale-devices.mjs';
import { loginSessionList, revokeLogins } from '../login-sessions.mjs';

const props = defineProps({ initialDevices: Object, sameLogin: { type: Function, required: true } });
const { t, n, locale } = useI18n();
const route = useRoute(), router = useRouter();
const panel = ref(null), onlinePanel = ref(null), refreshButton = ref(null);
const details = ref(props.initialDevices);
const online = computed(() => details.value?.online);
const list = ref(null), selection = ref(null), busy = ref(false), failed = ref(false), result = ref('');
const controller = new AbortController();
const { signal } = controller;
const stillActive = () => !signal.aborted && props.sameLogin();
const icons = { browser: IconBrowser, desktop: IconDeviceDesktop, mobile: IconDeviceMobile };
const formatter = computed(() => new Intl.DateTimeFormat(locale.value, { dateStyle: 'short', timeStyle: 'medium' }));
const formatTime = time => formatter.value.format(time);
const deviceLabel = ({ platform, browser, id }) => [platform, browser].filter(Boolean).join(' / ') ||
  (/^[1-9]\d*$/.test(id) ? t('profile.sessionName', { id }) : t('profile.unknownDevice'));

async function readSessions() {
  const response = await getActiveSession({ signal });
  return loginSessionList(response?.data, details.value?.currentId, isXboard());
}

function unavailable() {
  list.value = null;
  failed.value = true;
  if (!props.sameLogin()) details.value = null;
}

async function load(refresh = false) {
  if (busy.value || selection.value) return;
  if (!stillActive()) return unavailable();
  failed.value = false;
  busy.value = true;
  result.value = '';
  try {
    if (refresh && isXboard()) {
      try {
        const response = await getUserSubscribe({ devices: 'detail', signal });
        details.value = deviceDetails(response?.data?.whale_devices);
      } catch {
        if (details.value) details.value = { online: null, currentId: details.value.currentId };
      }
    }
    if (!stillActive()) return unavailable();
    const updated = await readSessions();
    if (!stillActive()) return unavailable();
    list.value = updated;
    failed.value = false;
  } catch {
    unavailable();
  } finally {
    busy.value = false;
  }
}

async function revoke() {
  if (busy.value || !selection.value) return;
  const targets = selection.value;
  selection.value = null;
  busy.value = true;
  result.value = '';
  try {
    const checked = await revokeLogins(targets, id => removeActiveSession(id, { signal }), readSessions, stillActive);
    if (!checked) return unavailable();
    list.value = checked.list;
    result.value = t(checked.removed === targets.length ? 'profile.logoutDone' : 'profile.logoutIncomplete', {
      count: n(checked.removed), total: n(targets.length)
    });
  } catch (err) {
    unavailable();
    if (stillActive() && err.response?.status === 401) {
      forceLogout();
      router.replace('/login');
    }
  } finally {
    busy.value = false;
    await nextTick();
    refreshButton.value?.focus({ preventScroll: true });
  }
}

defineExpose({ reload: () => load() });
onMounted(async () => {
  await load();
  await nextTick();
  if (route.query.section === 'devices') {
    const target = onlinePanel.value || panel.value;
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: 'start', behavior: 'instant' });
  }
});
onBeforeUnmount(() => controller.abort());
</script>

<style scoped>
.login-devices, .online-section { scroll-margin-block-start: 90px; overflow-wrap: anywhere; }
.online-section { border-top: 1px solid var(--border-color); }
.devices-header, .devices-footer, .device-item, .selection {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 14px;
}
.devices-header, .devices-footer { justify-content: space-between; }
.devices-header {
  padding: 14px 20px;
  border-bottom: 1px solid var(--border-color);
  background: rgba(var(--theme-color-rgb), .03);
}
.devices-header > div { flex: 1 1 160px; }
.devices-header h3 { font-size: 16px; font-weight: 600; }
.devices-body { padding: 12px 20px; }
.device-list { list-style: none; margin: 0; padding: 0; }
.device-item { padding-block: 12px; }
.device-item + .device-item { border-top: 1px solid var(--border-color); }
.device-icon {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: var(--whale-tint);
}
.device-info { flex: 1 1 150px; min-width: 0; font-variant-numeric: tabular-nums; }
.client-type, .device-meta { font-size: 13px; color: var(--secondary-text-color); }
.client-type { margin-inline-start: 8px; }
.device-meta { display: flex; gap: 2px 12px; flex-wrap: wrap; font-variant-numeric: tabular-nums; }
.device-info .device-meta { margin-top: 3px; }
.devices-footer { padding-block: 12px 4px; border-top: 1px solid var(--border-color); }
.devices-footer > p { flex: 1 1 240px; }
.current-session { display: inline-flex; gap: 4px; align-items: center; font-size: 13px; }
.login-devices .whale-button { font-size: 13px; padding: 6px 12px; }
.device-result, .warning { margin-top: 12px; font-weight: 600; }
.selection { margin-block: 15px; overflow-wrap: anywhere; }
@media (max-width: 540px) {
  .devices-header, .devices-body { padding-inline: 14px; }
  .device-icon { display: none; }
  .device-item { gap: 6px 10px; }
  .device-info { flex-basis: 125px; }
  .device-item > time { flex-basis: 100%; }
}
</style>

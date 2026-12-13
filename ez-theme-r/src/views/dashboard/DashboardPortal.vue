<template>
  <div class="whale-dashboard">
    <header class="whale-page-heading">
      <div><h1>仪表盘</h1><p>{{ user.email || '管理你的订阅、用量和账户。' }}</p></div>
      <router-link class="whale-button" to="/profile"><IconUser :size="17" aria-hidden="true" />账户设置</router-link>
    </header>

    <div v-if="error" class="whale-error" role="alert">
      <span>{{ error }}</span><button type="button" class="whale-button" @click="load">重新加载</button>
    </div>
    <div v-if="busy" class="whale-dashboard-grid" aria-label="加载账户信息" aria-busy="true">
      <div v-for="n in 2" :key="n" class="whale-card whale-skeleton" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
    </div>
    <div v-else-if="!error" class="whale-dashboard-grid">
      <section class="whale-card whale-plan-detail" aria-labelledby="plan-heading">
        <div class="whale-card-top">
          <div><h2 id="plan-heading">当前订阅</h2><p>{{ sub.plan?.name || '尚未开通套餐' }}</p></div>
          <span class="whale-status" :class="{ expired, pending: !sub.plan }"><i aria-hidden="true"></i>{{ sub.plan ? expired ? '已到期' : '使用中' : '待开通' }}</span>
        </div>
        <template v-if="sub.plan">
          <div class="whale-usage-head">
            <div><span>剩余流量</span><strong>{{ formatTraffic(usage.remaining) }}</strong></div>
            <span class="whale-usage-percent">已用 {{ usage.percent.toFixed(1) }}%</span>
          </div>
          <meter class="whale-progress" min="0" max="100" :value="usage.percent" aria-label="已用流量比例"></meter>
          <dl class="whale-totals">
            <div><dt>已用流量</dt><dd>{{ formatTraffic(usage.used) }}</dd></div>
            <div><dt>总流量</dt><dd>{{ formatTraffic(usage.total) }}</dd></div>
          </dl>
          <dl class="whale-details">
            <div><dt><IconCalendar :size="17" aria-hidden="true" />到期日期</dt><dd>{{ expiryLabel }}</dd></div>
            <div><dt><IconClock :size="17" aria-hidden="true" />流量重置</dt><dd>{{ sub.reset_day == null ? '以套餐规则为准' : `${sub.reset_day} 天后` }}</dd></div>
            <div><dt><IconDevices :size="17" aria-hidden="true" />设备限制</dt><dd>{{ Number(sub.device_limit) > 0 ? `${sub.device_limit} 台设备` : '不限设备' }}</dd></div>
            <div v-if="online"><dt><IconWorld :size="17" aria-hidden="true" />近 5 分钟活跃 IP</dt>
              <dd><router-link class="device-link" to="/profile?section=devices">{{ online.count }} 个 · 查看详情 <IconArrowUpRight :size="15" aria-hidden="true" /></router-link></dd>
            </div>
          </dl>
          <router-link class="whale-detail-link" to="/trafficlog">查看流量明细 <IconArrowUpRight :size="16" aria-hidden="true" /></router-link>
        </template>
        <div v-else class="whale-no-plan">
          <IconPackage :size="34" aria-hidden="true" />
          <p>选择套餐后，就能导入订阅并在这里查看剩余流量。</p>
          <router-link class="whale-button whale-button-primary" to="/shop">浏览套餐 <IconArrowUpRight :size="16" aria-hidden="true" /></router-link>
        </div>
      </section>

      <section class="whale-card whale-action-card" aria-labelledby="quick-heading">
        <h2 id="quick-heading">订阅和账户</h2>
        <button type="button" class="whale-import-action" :disabled="!sub.subscribe_url" @click="openImport">
          <span class="whale-action-icon"><IconDownload :size="21" aria-hidden="true" /></span>
          <span><strong>导入订阅</strong><small>复制链接或扫码导入客户端</small></span>
          <IconChevronRight class="action-arrow" :size="18" aria-hidden="true" />
        </button>
        <div class="whale-action-list">
          <router-link to="/shop" class="whale-action"><IconRefresh :size="19" aria-hidden="true" /><span>续费订阅</span><IconChevronRight class="action-arrow" :size="16" aria-hidden="true" /></router-link>
          <router-link to="/orders" class="whale-action"><IconWallet :size="19" aria-hidden="true" /><span>账户余额</span><strong>{{ currency }} {{ cents(user.balance) }}</strong></router-link>
          <router-link to="/invite" class="whale-action"><IconUsers :size="19" aria-hidden="true" /><span>佣金余额</span><strong>{{ currency }} {{ cents(user.commission_balance) }}</strong></router-link>
          <router-link to="/docs" class="whale-action"><IconBook :size="19" aria-hidden="true" /><span>使用文档</span><IconChevronRight class="action-arrow" :size="16" aria-hidden="true" /></router-link>
          <a v-if="settings.supportUrl" :href="settings.supportUrl" target="_blank" rel="noopener noreferrer" class="whale-action"><IconLifebuoy :size="19" aria-hidden="true" /><span>客户支持</span><IconArrowUpRight class="action-arrow" :size="16" aria-hidden="true" /></a>
          <router-link v-else to="/tickets" class="whale-action"><IconLifebuoy :size="19" aria-hidden="true" /><span>客户支持</span><IconChevronRight class="action-arrow" :size="16" aria-hidden="true" /></router-link>
        </div>
      </section>
    </div>

    <section v-if="bannerVisible || notices.length || noticeError" class="whale-notices" aria-labelledby="notices-heading">
      <h2 id="notices-heading">站点动态</h2>
      <div v-if="bannerVisible" class="whale-banner">
        <div class="whale-banner-caption">
          <div class="whale-banner-message"><strong>{{ settings.noticeTitle }}</strong><p>{{ settings.noticeText }}</p></div>
          <button type="button" class="whale-icon-button" aria-label="收起公告横幅" @click="dismissBanner"><IconX :size="18" aria-hidden="true" /></button>
        </div>
      </div>
      <p v-if="noticeError" class="whale-muted">公告暂时无法加载，请稍后刷新。</p>
      <button v-for="notice in notices.slice(0, 3)" :key="notice.id" type="button" class="whale-notice-row" @click="openNotice(notice)">
        <IconBell :size="18" aria-hidden="true" /><strong>{{ notice.title }}</strong><time>{{ formatDate(notice.created_at) }}</time><IconArrowUpRight class="action-arrow" :size="17" aria-hidden="true" />
      </button>
    </section>
    <footer class="whale-footer">{{ SITE_CONFIG.copyright }}</footer>

    <WhaleDialog :open="importOpen" aria-label="导入订阅" @close="importOpen = false">
      <div class="whale-dialog-heading"><h2>导入订阅</h2><button class="whale-icon-button" type="button" aria-label="关闭" @click="importOpen = false"><IconX :size="19" aria-hidden="true" /></button></div>
      <p class="whale-muted">复制订阅链接到客户端，或用客户端扫描二维码。</p>
      <div class="whale-qr"><img v-if="qr" :src="qr" alt="私人订阅二维码" /><p v-else role="status">{{ qrError || '正在生成二维码…' }}</p></div>
      <div class="whale-copy-row">
        <input class="whale-input" readonly :value="sub.subscribe_url" aria-label="订阅地址" @focus="$event.target.select()" />
        <button class="whale-button whale-button-primary" type="button" @click="copySubscription">复制</button>
      </div>
      <p class="whale-private-note"><IconLock :size="15" aria-hidden="true" />订阅地址包含私人凭证，请妥善保管。</p>
      <router-link class="whale-detail-link" to="/docs" @click="importOpen = false">还没有客户端？查看使用文档 <IconArrowUpRight :size="15" aria-hidden="true" /></router-link>
    </WhaleDialog>
    <WhaleDialog :open="noticeOpen" :aria-label="activeNotice?.title || '站点公告'" @close="noticeOpen = false">
      <div class="whale-dialog-heading"><h2>{{ activeNotice?.title }}</h2><button class="whale-icon-button" type="button" aria-label="关闭" @click="noticeOpen = false"><IconX :size="19" aria-hidden="true" /></button></div>
      <article class="whale-prose" v-html="noticeHTML"></article>
    </WhaleDialog>
  </div>
</template>

<script setup>
import { nextTick, ref, computed, onMounted, onBeforeUnmount } from 'vue';
import { IconWorld, IconX, IconArrowUpRight, IconChevronRight, IconPackage, IconCalendar, IconClock, IconDevices, IconDownload, IconWallet, IconUsers, IconRefresh, IconBook, IconLifebuoy, IconLock, IconUser, IconBell } from '@tabler/icons-vue';
import QRCode from 'qrcode';
import DOMPurify from 'dompurify';
import { getUserInfo, getNotices, getUserConfig } from '@/api/dashboard';
import { formatTraffic, formatDate } from '@/utils/formatters';
import { SITE_CONFIG, PROFILE_CONFIG, isXboard } from '@/utils/baseConfig';
import { getUserSubscribe } from '@/api/user';
import { deviceSummary } from '@/utils/whale-devices.mjs';
import { useToast } from '@/composables/useToast';
import WhaleDialog from '@/components/common/WhaleDialog.vue';
import { trafficUsage, cents } from './portal-data.mjs';

const settings = window.EZ_CONFIG.WHALE_CONFIG;
const user = ref({}), sub = ref({}), notices = ref([]), busy = ref(true), error = ref(''), noticeError = ref(false);
const currency = ref('¥'), bannerVisible = ref(true);
const importOpen = ref(false), noticeOpen = ref(false), qr = ref(''), qrError = ref(''), activeNotice = ref(null);
const { showToast } = useToast();
const includeDevices = isXboard() && PROFILE_CONFIG.showRecentDevices;
const online = computed(() => includeDevices ? deviceSummary(sub.value.whale_devices) : null);
const usage = computed(() => trafficUsage(sub.value));
const expired = computed(() => !!sub.value.expired_at && sub.value.expired_at * 1000 < Date.now());
const expiryLabel = computed(() => sub.value.expired_at ? formatDate(sub.value.expired_at) : '长期有效');
const noticeHTML = computed(() => DOMPurify.sanitize(activeNotice.value?.content || '', { USE_PROFILES: { html: true }, FORBID_TAGS: ['style', 'form', 'input', 'iframe'], FORBID_ATTR: ['style'] }));
let live = true, revision = 0;

async function load() {
  const current = ++revision;
  busy.value = true;
  error.value = '';
  const results = await Promise.allSettled([getUserInfo(), getUserSubscribe({ devices: includeDevices ? 'summary' : undefined }), getNotices(), getUserConfig()]);
  if (!live || current !== revision) return;
  if (results[0].status === 'rejected' || results[1].status === 'rejected') {
    error.value = '账户信息暂时无法加载，请检查网络后重试。';
  } else {
    user.value = results[0].value.data || {};
    sub.value = results[1].value.data || {};
  }
  noticeError.value = results[2].status === 'rejected';
  if (!noticeError.value) {
    const value = results[2].value.data;
    notices.value = Array.isArray(value) ? value : Array.isArray(value?.data) ? value.data : [];
  }
  if (results[3].status === 'fulfilled') currency.value = results[3].value.data?.currency_symbol || '¥';
  busy.value = false;
}
async function openImport() {
  if (!sub.value.subscribe_url) return;
  importOpen.value = true;
  if (qr.value) return;
  qrError.value = '';
  try {
    const image = await QRCode.toDataURL(sub.value.subscribe_url, { width: 240, margin: 2 });
    if (live) qr.value = image;
  } catch { qrError.value = '二维码生成失败，请复制下方链接。'; }
}
async function copySubscription() {
  try {
    await navigator.clipboard.writeText(sub.value.subscribe_url);
    showToast('订阅地址已复制', 'success');
  } catch { showToast('请选中订阅地址手动复制', 'info'); }
}
function openNotice(notice) { activeNotice.value = notice; noticeOpen.value = true; }
function dismissBanner() {
  bannerVisible.value = false;
  nextTick(() => (document.querySelector('.whale-notice-row') || document.getElementById('portal-content'))?.focus({ preventScroll: true }));
}
onMounted(load);
onBeforeUnmount(() => { live = false; });
</script>

<style scoped>
.device-link { display: inline-flex; align-items: center; gap: 4px; color: var(--whale-link); text-decoration: underline; text-underline-offset: 3px; }
</style>

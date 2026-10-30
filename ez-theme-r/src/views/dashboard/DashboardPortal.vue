<template>
  <div class="whale-dashboard">
    <div class="whale-page-heading"><div><h1>仪表盘</h1><p>{{ user.email || '你的连接，从这里开始。' }}</p></div><span class="whale-heading-note"><span></span> 你的账户概览</span></div>
    <section v-if="bannerVisible" class="whale-banner" :style="{backgroundImage:`url(${settings.artwork})`}" aria-label="站点公告">
      <span class="whale-banner-eyebrow">CONNECTED. EVERYWHERE.</span>
      <button class="whale-banner-close" aria-label="收起公告横幅" @click="bannerVisible=false"><IconX :size="16" /></button>
      <div class="whale-banner-caption"><div><strong>{{ settings.noticeTitle }}</strong><span>{{ settings.noticeText }}</span></div><IconArrowUpRight :size="23" /></div>
    </section>
    <div v-if="error" class="whale-error" role="alert"><span>{{ error }}</span><button @click="load" class="whale-button">重新加载</button></div>
    <div v-if="busy" class="whale-dashboard-grid" aria-label="加载账户信息" aria-busy="true"><div v-for="n in 3" :key="n" class="whale-card whale-skeleton"><i></i><i></i><i></i><i></i><i></i></div></div>
    <div v-else-if="!error" class="whale-dashboard-grid">
      <section class="whale-card whale-plan-detail">
        <div class="whale-card-top"><div><h2>套餐详情</h2><p>{{ sub.plan?.name || '还没有订阅' }}</p></div><span class="whale-status" :class="{expired}">{{ sub.plan ? expired ? '已到期' : '使用中' : '待开通' }}</span></div>
        <template v-if="sub.plan">
          <div class="whale-usage-label"><span>已用比例</span><strong>{{ usage.percent.toFixed(1) }}<small>%</small></strong></div>
          <div class="whale-progress" role="progressbar" aria-label="已用流量" :aria-valuenow="usage.percent" aria-valuemin="0" aria-valuemax="100"><i :style="{width:usage.percent+'%'}"></i></div>
          <dl class="whale-details">
            <div><dt><IconDatabase :size="15" />总流量</dt><dd>{{ formatTraffic(usage.total) }}</dd></div>
            <div><dt><IconActivity :size="15" />已用流量</dt><dd>{{ formatTraffic(usage.used) }}</dd></div>
            <div><dt><IconGauge :size="15" />剩余流量</dt><dd>{{ formatTraffic(usage.remaining) }}</dd></div>
            <div><dt><IconPackage :size="15" />套餐名称</dt><dd>{{ sub.plan.name }}</dd></div>
            <div><dt><IconCalendar :size="15" />到期日期</dt><dd>{{ expiryLabel }}</dd></div>
            <div><dt><IconClock :size="15" />重置时间</dt><dd>{{ sub.reset_day == null ? '以套餐规则为准' : `${sub.reset_day} 天后` }}</dd></div>
            <div><dt><IconDevices :size="15" />设备限制</dt><dd>{{ sub.device_limit ? `${sub.device_limit} 台设备` : '不限设备' }}</dd></div>
          </dl>
        </template>
        <div v-else class="whale-no-plan"><IconPackage :size="36" /><p>选择一份适合自己的套餐，<br>开始连接更大的世界。</p><router-link class="whale-button whale-button-primary" to="/shop">浏览套餐 <IconArrowUpRight :size="16" /></router-link></div>
        <router-link v-if="sub.plan" class="whale-detail-link" to="/trafficlog">查看使用详情 <IconArrowUpRight :size="14" /></router-link>
      </section>
      <section class="whale-card whale-action-card" aria-label="订阅与账户">
        <button class="whale-action" :disabled="!sub.subscribe_url" @click="openImport"><span class="whale-action-icon blue"><IconDownload :size="21" /></span><span><small>链接与二维码</small><strong>订阅导入</strong><p>复制链接或扫码导入客户端</p></span><IconChevronRight class="action-arrow" :size="16" /></button>
        <router-link to="/orders" class="whale-action"><span class="whale-action-icon green"><IconWallet :size="21" /></span><span><small>账户余额</small><strong>{{ currency }} {{ cents(user.balance) }}</strong><p>查看订单与消费记录</p></span><IconChevronRight class="action-arrow" :size="16" /></router-link>
        <router-link to="/invite" class="whale-action"><span class="whale-action-icon purple"><IconCreditCard :size="21" /></span><span><small>佣金余额</small><strong>{{ currency }} {{ cents(user.commission_balance) }}</strong><p>邀请好友，分享每一次连接</p></span><IconChevronRight class="action-arrow" :size="16" /></router-link>
      </section>
      <section class="whale-card whale-action-card" aria-label="快捷入口">
        <router-link to="/shop" class="whale-action"><span class="whale-action-icon blue"><IconRefresh :size="21" /></span><span><strong>续费订阅</strong><p>续费当前套餐，或探索更多选择</p><small>当前订阅 · {{ sub.plan?.name || '暂无' }}</small></span><IconChevronRight class="action-arrow" :size="16" /></router-link>
        <router-link to="/docs" class="whale-action"><span class="whale-action-icon green"><IconBook :size="21" /></span><span><strong>文档</strong><p>浏览技术文档和使用教程</p></span><IconChevronRight class="action-arrow" :size="16" /></router-link>
        <a v-if="settings.supportUrl" :href="settings.supportUrl" target="_blank" rel="noopener noreferrer" class="whale-action"><span class="whale-action-icon amber"><IconLifebuoy :size="21" /></span><span><strong>客户支持</strong><p>有任何问题，随时联系我们</p></span><IconArrowUpRight class="action-arrow" :size="16" /></a>
        <router-link v-else to="/tickets" class="whale-action"><span class="whale-action-icon amber"><IconLifebuoy :size="21" /></span><span><strong>客户支持</strong><p>提交工单或联系我们，获取一对一帮助</p></span><IconChevronRight class="action-arrow" :size="16" /></router-link>
      </section>
    </div>
    <section v-if="notices.length || noticeError" class="whale-notices"><div class="whale-section-heading"><h2>最新动态</h2><span>来自 {{ SITE_CONFIG.siteName }}</span></div><p v-if="noticeError" class="whale-muted">公告暂时无法加载，请稍后刷新。</p><button v-for="notice in notices.slice(0,3)" :key="notice.id" class="whale-notice-row" @click="openNotice(notice)"><span class="whale-notice-tag">公告</span><strong>{{ notice.title }}</strong><time>{{ formatDate(notice.created_at) }}</time><IconArrowUpRight :size="17" /></button></section>
    <footer class="whale-footer"><span>{{ SITE_CONFIG.copyright }}</span><span>简单连接，自在每一天。</span></footer>
    <dialog ref="importDialog" class="whale-dialog" aria-labelledby="import-title" @click="backdropClose">
      <div class="whale-dialog-heading"><div><span class="whale-overline">YOUR CONNECTION</span><h2 id="import-title">导入你的订阅</h2></div><button class="whale-icon-button" aria-label="关闭" @click="importDialog.close()"><IconX :size="19" /></button></div>
      <p class="whale-muted">复制订阅链接到客户端，或使用客户端扫描二维码。</p>
      <div class="whale-qr"><img v-if="qr" :src="qr" alt="私人订阅二维码" /><p v-else>{{ qrError || '正在生成二维码…' }}</p></div>
      <div class="whale-copy-row"><input readonly :value="sub.subscribe_url" aria-label="订阅地址" @focus="$event.target.select()" /><button class="whale-button whale-button-primary" @click="copySubscription"><IconCopy :size="16" />复制</button></div>
      <p class="whale-private-note"><IconLock :size="13" />订阅地址包含私人凭证，请妥善保管。</p>
      <router-link class="whale-detail-link" to="/docs" @click="importDialog.close()">还没有客户端？查看使用文档 <IconArrowUpRight :size="15" /></router-link>
    </dialog>
    <dialog ref="noticeDialog" class="whale-dialog" aria-labelledby="notice-title" @click="backdropClose"><div class="whale-dialog-heading"><h2 id="notice-title">{{ activeNotice?.title }}</h2><button class="whale-icon-button" aria-label="关闭" @click="noticeDialog.close()"><IconX :size="19" /></button></div><article class="whale-prose" v-html="noticeHTML"></article></dialog>
  </div>
</template>
<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue';
import { IconX, IconArrowUpRight, IconChevronRight, IconPackage, IconActivity, IconGauge, IconDatabase, IconCalendar, IconClock, IconDevices, IconDownload, IconWallet, IconCreditCard, IconRefresh, IconBook, IconLifebuoy, IconCopy, IconLock } from '@tabler/icons-vue';
import QRCode from 'qrcode';
import DOMPurify from 'dompurify';
import { getUserInfo, getSubscribe, getNotices, getUserConfig } from '@/api/dashboard';
import { formatTraffic, formatDate } from '@/utils/formatters';
import { SITE_CONFIG } from '@/utils/baseConfig';
import { useToast } from '@/composables/useToast';
import { trafficUsage, cents } from './portal-data.mjs';
const settings=window.EZ_CONFIG.WHALE_CONFIG;
const user=ref({}),sub=ref({}),notices=ref([]),busy=ref(true),error=ref(''),noticeError=ref(false),currency=ref('¥'),bannerVisible=ref(true);
const importDialog=ref(null),noticeDialog=ref(null),qr=ref(''),qrError=ref(''),activeNotice=ref(null);
const { showToast }=useToast();
const usage=computed(()=>trafficUsage(sub.value));
const expired=computed(()=>!!sub.value.expired_at && sub.value.expired_at*1000<Date.now());
const expiryLabel=computed(()=>sub.value.expired_at ? formatDate(sub.value.expired_at) : '长期有效');
const noticeHTML=computed(()=>DOMPurify.sanitize(activeNotice.value?.content||'',{USE_PROFILES:{html:true},FORBID_TAGS:['style','form','input','iframe'],FORBID_ATTR:['style']}));
let live=true, revision=0;
async function load(){
  const current=++revision; busy.value=true;error.value='';
  const results=await Promise.allSettled([getUserInfo(),getSubscribe(),getNotices(),getUserConfig()]);
  if(!live||current!==revision)return;
  if(results[0].status==='rejected'||results[1].status==='rejected')error.value='账户信息暂时无法加载，请检查网络后重试。';
  else {user.value=results[0].value.data||{};sub.value=results[1].value.data||{};}
  noticeError.value=results[2].status==='rejected';
  if(!noticeError.value){const value=results[2].value.data;notices.value=Array.isArray(value)?value:Array.isArray(value?.data)?value.data:[];}
  if(results[3].status==='fulfilled')currency.value=results[3].value.data?.currency_symbol||'¥';
  busy.value=false;
}
async function openImport(){
  if(!sub.value.subscribe_url)return;
  importDialog.value.showModal();
  if(qr.value)return;
  qrError.value='';
  try {const image=await QRCode.toDataURL(sub.value.subscribe_url,{width:240,margin:2});if(live)qr.value=image;}
  catch {qrError.value='二维码生成失败，请复制下方链接。';}
}
async function copySubscription(){try {await navigator.clipboard.writeText(sub.value.subscribe_url);showToast('订阅地址已复制','success');}catch {showToast('请选中订阅地址手动复制','info');}}
function openNotice(notice){activeNotice.value=notice;noticeDialog.value.showModal();}
function backdropClose(event){if(event.target!==event.currentTarget)return;const r=event.currentTarget.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)event.currentTarget.close();}
onMounted(load);
onBeforeUnmount(()=>{live=false;importDialog.value?.close();noticeDialog.value?.close();});
</script>

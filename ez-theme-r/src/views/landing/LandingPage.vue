<template>
  <div class="whale-landing">
    <a class="lp-skip" href="#/landing#main" @click.prevent="scrollToSection('main')">跳到主要内容</a>
    <header class="lp-header lp-shell">
      <router-link class="lp-brand" to="/landing" :aria-label="SITE_CONFIG.siteName + ' 首页'">
        <BrandLogo :src="SITE_CONFIG.logoUrl" />
        <span>{{ SITE_CONFIG.siteName }}</span>
      </router-link>
      <nav class="lp-nav" aria-label="首页导航">
        <a :href="sectionHref('experience')" @click.prevent="scrollToSection('experience')">连接体验</a>
        <a :href="sectionHref('getting-started')" @click.prevent="scrollToSection('getting-started')">开始使用</a>
        <a :href="sectionHref('questions')" @click.prevent="scrollToSection('questions')">常见问题</a>
      </nav>
      <div class="lp-tools">
        <ThemeToggle />
        <router-link class="lp-button lp-header-login" :to="accountPath">{{ signedIn ? '进入控制台' : '登录账户' }}<IconArrowUpRight :size="15" /></router-link>
      </div>
    </header>

    <main id="main" class="lp-shell" tabindex="-1">
      <section class="lp-hero" aria-labelledby="lp-hero-title">
        <div class="lp-hero-copy">
          <p class="lp-eyebrow"><span></span> WHALE NETWORK · STAY CONNECTED</p>
          <h1 id="lp-hero-title">连接世界，<br /><span>从容一点。</span></h1>
          <p class="lp-intro">让每一次连接，都简单一点。<br />从选择订阅到导入客户端，把更多时间留给生活。</p>
          <div class="lp-hero-actions">
            <router-link class="lp-button lp-button-primary" :to="startPath">{{ signedIn ? '我的控制台' : '开始使用' }}<IconArrowUpRight :size="19" /></router-link>
            <a class="lp-button" :href="sectionHref('experience')" @click.prevent="scrollToSection('experience')">了解连接体验<IconArrowDown :size="17" /></a>
          </div>
          <div class="lp-platforms" aria-label="客户端平台">
            <span><IconDeviceDesktop :size="17" />Windows / macOS</span>
            <i aria-hidden="true"></i>
            <span><IconDeviceMobile :size="17" />iOS / Android</span>
          </div>
        </div>
        <div class="lp-art" aria-label="Whale Network 青蓝纹理品牌插画" role="img">
          <img class="lp-art-texture" :src="artwork" alt="" fetchpriority="high" />
          <div class="lp-art-top" aria-hidden="true"><span>MORE POSSIBILITIES.</span><IconArrowUpRight :size="26" :stroke-width="1.25" /></div>
          <div class="lp-art-word" aria-hidden="true">A little closer.<br />A little simpler.</div>
          <div class="lp-art-caption" aria-hidden="true"><span class="lp-art-symbol"><IconWorld :size="24" :stroke-width="1.5" /></span><div><strong>更大的世界，更简单的连接。</strong><span>从你的日常，连接到更多可能。</span></div></div>
        </div>
      </section>

      <section id="experience" class="lp-experience lp-section" tabindex="-1" aria-labelledby="lp-experience-title">
        <div class="lp-section-heading"><p class="lp-eyebrow">01 / THE EXPERIENCE</p><h2 id="lp-experience-title">把连接的事，<br />安排得明明白白。</h2></div>
        <div class="lp-experience-layout">
          <div class="lp-feature-copy">
            <p class="lp-section-description">一个清楚、顺手的账户中心。<br />订阅、客户端与用量，都有各自的位置。</p>
            <LiquidList class="lp-tabs" :selected="activeExperience" role="tablist" aria-label="探索账户功能" aria-orientation="vertical">
              <button v-for="(item,index) in experiences" :id="'lp-tab-' + item.id" :key="item.id" :ref="el => tabButtons[index] = el" type="button" role="tab" :aria-selected="activeExperience === index" :aria-controls="'lp-panel-' + item.id" :tabindex="activeExperience === index ? 0 : -1" class="lp-tab" :data-liquid-option="index" @click="activeExperience = index" @keydown="handleTabKey($event,index)">
                <component :is="item.icon" :size="21" :stroke-width="1.6" /><span><strong>{{ item.title }}</strong><small>{{ item.note }}</small></span><IconArrowUpRight :size="17" />
              </button>
            </LiquidList>
          </div>
          <div v-for="(item,index) in experiences" v-show="activeExperience === index" :id="'lp-panel-' + item.id" :key="item.id" class="lp-preview" role="tabpanel" :aria-labelledby="'lp-tab-' + item.id" tabindex="0">
            <div class="lp-preview-top"><span class="lp-preview-brand"><BrandLogo style="width:23px;height:23px" />{{ SITE_CONFIG.siteName }}</span><span class="lp-preview-label">功能预览</span></div>
            <div class="lp-preview-title"><span class="lp-preview-icon"><component :is="item.icon" :size="27" :stroke-width="1.5" /></span><h3>{{ item.previewTitle }}</h3><p>{{ item.description }}</p></div>
            <div class="lp-preview-rows"><div v-for="row in item.rows" :key="row.title"><component :is="row.icon" :size="19" :stroke-width="1.6" /><span><strong>{{ row.title }}</strong><small>{{ row.note }}</small></span><IconCheck :size="17" /></div></div>
            <div class="lp-preview-bottom"><IconLayoutDashboard :size="15" /><span>你的连接，一处打理。</span><span>{{ String(index + 1).padStart(2,'0') }} / 03</span></div>
          </div>
        </div>
      </section>

      <section id="getting-started" class="lp-section lp-getting-started" tabindex="-1" aria-labelledby="lp-steps-title">
        <div class="lp-section-heading lp-heading-row"><div><p class="lp-eyebrow">02 / GET STARTED</p><h2 id="lp-steps-title">简单三步，<br class="lp-mobile-break" />开始你的连接。</h2></div><p class="lp-section-description">从第一次使用，到日常管理，<br />每一步都清清楚楚。</p></div>
        <div class="lp-steps">
          <article v-for="(step,index) in steps" :key="step.title"><div class="lp-step-top"><span>{{ String(index + 1).padStart(2,'0') }}</span><component :is="step.icon" :size="23" :stroke-width="1.5" /></div><h3>{{ step.title }}</h3><p>{{ step.description }}</p></article>
        </div>
      </section>

      <section id="questions" class="lp-section lp-faq" tabindex="-1" aria-labelledby="lp-faq-title">
        <div class="lp-section-heading"><p class="lp-eyebrow">03 / GOOD TO KNOW</p><h2 id="lp-faq-title">开始之前，<br />你可能想知道。</h2><p class="lp-section-description">一些常见问题，<br />先在这里找到答案。</p></div>
        <div class="lp-faq-list"><details v-for="faq in faqs" :key="faq.question"><summary>{{ faq.question }}<IconPlus :size="19" :stroke-width="1.6" /></summary><p>{{ faq.answer }}</p></details></div>
      </section>

      <section class="lp-start" aria-labelledby="lp-start-title"><div><p class="lp-eyebrow">YOUR NEXT CONNECTION</p><h2 id="lp-start-title">世界很大，<br class="lp-mobile-break" />从这里开始。</h2><p>准备好了吗？把下一次连接，交给更简单的方式。</p></div><router-link class="lp-button lp-button-primary" :to="startPath">{{ signedIn ? '进入我的控制台' : '创建你的账户' }}<IconArrowUpRight :size="20" /></router-link></section>
    </main>

    <footer class="lp-footer lp-shell"><span>{{ SITE_CONFIG.copyright }}</span><div><router-link :to="accountPath">{{ signedIn ? '账户中心' : '登录账户' }}</router-link><button type="button" @click="scrollToSection('main')">回到顶部<IconArrowUp :size="14" /></button></div></footer>
  </div>
</template>

<script setup>
import LiquidList from '@/components/liquid/LiquidList.vue';
import { ref, nextTick, onMounted, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { IconArrowUpRight, IconArrowDown, IconArrowUp, IconWorld, IconDeviceDesktop, IconDeviceMobile, IconPackage, IconDownload, IconActivity, IconCheck, IconLink, IconQrcode, IconDevices, IconCalendar, IconReceipt, IconDatabase, IconChartBar, IconLayoutDashboard, IconUserPlus, IconPlus } from '@tabler/icons-vue';
import ThemeToggle from '@/components/common/ThemeToggle.vue';
import { SITE_CONFIG } from '@/utils/baseConfig';
import { checkLoginStatus } from '@/api/auth';
import artwork from '@/assets/images/whale-network.svg';
import BrandLogo from '@/components/common/BrandLogo.vue';

const route = useRoute(), router = useRouter();
const signedIn = checkLoginStatus();
const accountPath = signedIn ? '/dashboard' : '/login';
const startPath = signedIn ? '/dashboard' : '/register';
const activeExperience = ref(0), tabButtons = ref([]);
const experiences = [
  {id:'subscription',icon:IconPackage,title:'订阅，井井有条',note:'选择套餐，管理每一份订阅',previewTitle:'适合自己的，就是好的。',description:'查看套餐内容、有效期与订单，在需要时续费。',rows:[{icon:IconPackage,title:'套餐详情',note:'流量、设备限制与周期，清楚列明'},{icon:IconCalendar,title:'订阅周期',note:'查看到期日期，安排下一次续费'},{icon:IconReceipt,title:'订单记录',note:'每一次订阅，都有迹可循'}]},
  {id:'import',icon:IconDownload,title:'导入，轻松上手',note:'链接或二维码，选择顺手的方式',previewTitle:'从一个入口，到你的设备。',description:'在账户中心获取订阅，用兼容的客户端导入。',rows:[{icon:IconLink,title:'订阅链接',note:'复制链接，在客户端添加订阅'},{icon:IconQrcode,title:'订阅二维码',note:'通过客户端扫码导入订阅'},{icon:IconDevices,title:'跨设备使用',note:'按套餐限制，在你的设备上配置'}]},
  {id:'usage',icon:IconActivity,title:'用量，心中有数',note:'使用了多少，还剩多少，一目了然',previewTitle:'每一份用量，都看得见。',description:'在仪表盘了解使用情况，按需安排你的订阅。',rows:[{icon:IconDatabase,title:'流量额度',note:'查看当前套餐的总流量与剩余额度'},{icon:IconChartBar,title:'用量概览',note:'上传与下载用量，集中查看'},{icon:IconCalendar,title:'重置时间',note:'结合账户显示的周期安排使用'}]},
];
const steps = [
  {icon:IconUserPlus,title:'创建账户',description:'使用邮箱注册并登录，进入你的账户中心。'},
  {icon:IconPackage,title:'选择适合的订阅',description:'对照套餐说明，选择符合自己流量和设备需求的方案。'},
  {icon:IconDownload,title:'导入客户端',description:'按使用文档配置兼容的客户端，导入订阅后开始使用。'},
];
const faqs = [
  {question:'第一次使用，应该从哪里开始？',answer:'先创建账户并登录，再查看套餐内容与使用文档。选择适合的订阅后，按文档安装兼容的客户端并导入订阅。'},
  {question:'可以在电脑和手机上使用吗？',answer:'你可以在电脑或手机的兼容客户端中导入订阅。具体支持的客户端、可用设备数量与配置方式，请以站点使用文档和所选套餐说明为准。'},
  {question:'在哪里查看套餐价格和使用限制？',answer:'登录后进入套餐页面，即可查看当前可用方案。价格、流量额度、周期和设备限制以该页面及订单确认页显示的信息为准。'},
  {question:'已有订阅，怎样在新设备上配置？',answer:'登录账户中心，复制订阅链接或打开订阅二维码，在新设备的兼容客户端中导入。配置过程中遇到问题，可以先查阅使用文档，再通过账户内的客户支持入口寻求帮助。'},
];
function sectionHref(id) { return router.resolve({path:'/landing',hash:'#' + id}).href; }
function scrollToSection(id) {
  const section = document.getElementById(id);
  if (!section) return;
  const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
  if (id === 'main') {
    document.body.scrollTo({top:0,behavior});
    window.scrollTo({top:0,behavior});
  }
  else section.scrollIntoView({behavior,block:'start'});
  section.focus({preventScroll:true});
}
function handleTabKey(event,index) {
  const keys = ['ArrowDown','ArrowUp','ArrowRight','ArrowLeft','Home','End'];
  if (!keys.includes(event.key)) return;
  event.preventDefault();
  const count = experiences.length;
  activeExperience.value = event.key === 'Home' ? 0 : event.key === 'End' ? count - 1 : (index + (['ArrowDown','ArrowRight'].includes(event.key) ? 1 : -1) + count) % count;
  nextTick(() => tabButtons.value[activeExperience.value]?.focus());
}
function scrollToRouteHash() { if (route.hash) nextTick(() => scrollToSection(route.hash.slice(1))); }
onMounted(scrollToRouteHash);
watch(() => route.hash, scrollToRouteHash, {flush:'post'});
</script>

<style scoped>
.whale-landing { --lp-muted:#626970; --lp-soft:#f5f7f8; --lp-control-border:#89929b; --lp-rule:#dfe3e6; --lp-icon-bg:#e8f3f5; --lp-icon-ink:#245c6b; color:var(--text-color); background:var(--background-color); overflow:clip; }
:global(body.dark-theme .whale-landing) { --lp-muted:#adb4bd; --lp-soft:#1b1f23; --lp-control-border:#68717c; --lp-rule:#3c434a; --lp-icon-bg:#22383e; --lp-icon-ink:#a0dce8; }
.lp-shell { width:min(calc(100% - 72px),1168px); margin-inline:auto; }
.lp-section:focus,main:focus { outline:none; }
.lp-skip { position:fixed; left:20px; top:12px; transform:translateY(-200%); z-index:100; padding:12px 18px; border-radius:12px; color:var(--btn-text-color); background:var(--theme-color); }
.lp-skip:focus { transform:none; }
.lp-header { min-height:108px; display:flex; align-items:center; justify-content:space-between; gap:24px; }
.lp-brand { display:flex; align-items:center; gap:10px; min-width:0; font-size:16px; font-weight:700; letter-spacing:-.4px; }
.lp-brand img { flex-shrink:0; object-fit:contain; border-radius:10px; }
.lp-brand span { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.lp-nav { display:flex; align-items:center; gap:30px; }
.lp-nav a { font-size:12px; color:var(--lp-muted); padding-block:12px; }
.lp-nav a:hover,.lp-footer a:hover,.lp-footer button:hover { color:var(--text-color); text-decoration:underline; text-underline-offset:5px; }
.lp-tools { display:flex; align-items:center; gap:14px; flex-shrink:0; }
.lp-tools :deep(.theme-toggle) { width:38px; height:38px; background:transparent; border-color:var(--lp-control-border); box-shadow:none; color:var(--text-color); }
.lp-button { display:inline-flex; justify-content:center; align-items:center; gap:16px; min-height:48px; padding:12px 23px; border:1px solid var(--lp-control-border); border-radius:999px; font-size:13px; font-weight:500; line-height:1.4; color:var(--text-color); background:transparent; transition:background .18s,border-color .18s; }
.lp-button svg { flex-shrink:0; color:inherit; }
.lp-button:hover { background:var(--lp-soft); border-color:var(--text-color); }
.lp-button-primary { background:var(--theme-color); color:var(--btn-text-color); border-color:var(--theme-color); }
.lp-button-primary:hover { background:var(--theme-hover-color); color:var(--btn-text-color); border-color:var(--theme-hover-color); }
.lp-header-login { min-height:39px; padding:9px 16px; font-size:11px; gap:10px; }
.lp-hero { display:grid; grid-template-columns:1fr 1fr; gap:70px; align-items:center; padding:34px 0 80px; }
.lp-eyebrow { display:flex; align-items:center; gap:8px; font-size:10px; font-weight:500; line-height:1.8; letter-spacing:.1em; color:var(--lp-muted); margin:0 0 22px; }
.lp-eyebrow>span { width:5px; height:5px; flex-shrink:0; border-radius:50%; background:currentColor; }
.lp-hero h1 { font-size:clamp(45px,5.1vw,70px); line-height:1.22; font-weight:650; letter-spacing:-3.5px; margin:0 0 27px; }
.lp-hero h1>span { color:var(--lp-muted); }
.lp-intro { font-size:14px; line-height:2; color:var(--lp-muted); margin:0 0 31px; }
.lp-hero-actions { display:flex; flex-wrap:wrap; gap:12px; }
.lp-platforms { display:flex; flex-wrap:wrap; gap:15px; align-items:center; color:var(--lp-muted); margin-top:28px; font-size:10px; }
.lp-platforms>span { display:flex; align-items:center; gap:7px; }
.lp-platforms i { height:10px; width:1px; background:var(--lp-control-border); }
.lp-art { height:500px; position:relative; overflow:hidden; border-radius:28px; isolation:isolate; background:#8dbdc8; color:#173b48; }
.lp-art-texture { width:100%; height:100%; position:absolute; inset:0; z-index:-2; object-fit:cover; object-position:60% 45%; }
.lp-art::before { content:""; position:absolute; inset:0; z-index:-1; background:linear-gradient(150deg,#e9f3f590,transparent 55%,#264d5a10); }
.lp-art-top { display:flex; align-items:center; justify-content:space-between; gap:14px; padding:28px; font-size:9px; letter-spacing:.13em; font-weight:600; }
.lp-art-word { position:absolute; left:31px; top:38%; font-size:clamp(31px,3.5vw,48px); font-weight:600; line-height:1.15; letter-spacing:-1.6px; }
.lp-art-caption { position:absolute; left:23px; right:23px; bottom:23px; display:flex; align-items:center; gap:13px; padding:19px 17px; background:#f1f8faeb; border:1px solid #ffffffb0; border-radius:18px; color:#214451; }
.lp-art-symbol { display:grid; place-items:center; flex-shrink:0; width:38px; height:38px; border:1px solid #799daa; border-radius:50%; }
.lp-art-caption strong { display:block; font-size:13px; font-weight:600; }
.lp-art-caption div>span { display:block; font-size:10px; margin-top:5px; color:#43616d; }
.lp-section { padding:76px 0; border-top:1px solid var(--lp-rule); scroll-margin-top:24px; }
.lp-section-heading h2,.lp-start h2 { font-size:34px; font-weight:600; letter-spacing:-1.5px; line-height:1.4; margin:0; }
.lp-section-heading .lp-eyebrow { margin-bottom:18px; }
.lp-section-description { color:var(--lp-muted); font-size:13px; line-height:1.95; margin:23px 0 0; }
.lp-experience-layout { display:grid; grid-template-columns:1fr 1fr; align-items:start; gap:95px; margin-top:9px; }
.lp-tabs { display:flex; flex-direction:column; gap:12px; margin-top:30px; }
.lp-tab { display:flex; align-items:center; gap:17px; padding:18px 20px; width:100%; border:1px solid var(--lp-control-border); border-radius:18px; text-align:left; color:var(--text-color); background:transparent; transition:background .18s; }
.lp-tab>svg { flex-shrink:0; color:inherit; }
.lp-tab>svg:last-child { margin-left:auto; }
.lp-tab strong { display:block; font-size:13px; line-height:1.6; font-weight:550; }
.lp-tab small { display:block; font-size:11px; line-height:1.6; margin-top:3px; color:var(--lp-muted); }
.lp-tab:hover { background:var(--lp-soft); }
.lp-tab[aria-selected="true"] { background:var(--theme-color); border-color:var(--theme-color); color:var(--btn-text-color); }
.lp-tab[aria-selected="true"] small { color:inherit; }
.lp-preview { margin-top:-114px; background:var(--card-background); border:1px solid var(--lp-rule); border-radius:26px; padding:25px; min-height:445px; box-shadow:0 15px 60px #00000004; }
.lp-preview:focus-visible { outline:2px solid #2497b5; outline-offset:4px; }
.lp-preview-top { display:flex; align-items:center; justify-content:space-between; gap:12px; border-bottom:1px solid var(--lp-rule); padding-bottom:20px; }
.lp-preview-brand { display:flex; align-items:center; gap:8px; font-size:11px; font-weight:600; min-width:0; overflow-wrap:anywhere; }
.lp-preview-brand img { flex-shrink:0; }
.lp-preview-label { color:var(--lp-muted); padding:4px 7px; border:1px solid var(--lp-rule); border-radius:6px; font-size:9px; white-space:nowrap; }
.lp-preview-title { padding-top:25px; }
.lp-preview-icon { display:grid; place-items:center; width:48px; height:48px; border-radius:15px; color:var(--lp-icon-ink); background:var(--lp-icon-bg); }
.lp-preview-title h3 { font-size:20px; line-height:1.5; font-weight:600; letter-spacing:-.5px; margin:17px 0 7px; }
.lp-preview-title p { font-size:11px; line-height:1.9; color:var(--lp-muted); margin:0; }
.lp-preview-rows { margin-top:15px; }
.lp-preview-rows>div { display:flex; align-items:center; gap:12px; padding:15px 0; border-bottom:1px solid var(--lp-rule); }
.lp-preview-rows>div>svg { flex-shrink:0; color:var(--lp-muted); }
.lp-preview-rows>div>svg:last-child { margin-left:auto; color:var(--lp-icon-ink); }
.lp-preview-rows strong { display:block; font-size:12px; font-weight:500; }
.lp-preview-rows small { display:block; font-size:10px; color:var(--lp-muted); margin-top:5px; line-height:1.7; }
.lp-preview-bottom { display:flex; align-items:center; gap:7px; font-size:9px; color:var(--lp-muted); margin-top:21px; }
.lp-preview-bottom>span:last-child { margin-left:auto; }
.lp-heading-row { display:flex; align-items:flex-end; justify-content:space-between; gap:30px; }
.lp-heading-row .lp-section-description { margin-bottom:4px; }
.lp-steps { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); margin-top:38px; }
.lp-steps article { padding:25px 33px; border-left:1px solid var(--lp-rule); }
.lp-steps article:first-child { padding-left:0; border-left:0; }
.lp-steps article:last-child { padding-right:0; }
.lp-step-top { display:flex; justify-content:space-between; align-items:center; color:var(--lp-muted); font-size:12px; margin-bottom:26px; }
.lp-steps h3 { font-size:17px; font-weight:550; margin:0 0 12px; }
.lp-steps p { color:var(--lp-muted); font-size:12px; line-height:1.95; margin:0; max-width:270px; }
.lp-faq { display:grid; grid-template-columns:1fr 1.25fr; gap:90px; }
.lp-faq-list details { border-bottom:1px solid var(--lp-rule); }
.lp-faq-list details:first-child { border-top:1px solid var(--lp-rule); }
.lp-faq-list summary { display:flex; align-items:center; justify-content:space-between; gap:20px; padding:24px 0; list-style:none; font-size:13px; font-weight:500; cursor:pointer; line-height:1.7; }
.lp-faq-list summary::-webkit-details-marker { display:none; }
.lp-faq-list summary svg { flex-shrink:0; color:inherit; transition:transform .2s; }
.lp-faq-list details[open] summary svg { transform:rotate(45deg); }
.lp-faq-list details p { color:var(--lp-muted); font-size:12px; line-height:2; margin:0; padding:0 35px 24px 0; }
.lp-faq-list summary:focus-visible { outline:2px solid #2497b5; outline-offset:4px; border-radius:4px; }
.lp-start { display:flex; align-items:center; justify-content:space-between; gap:35px; background:var(--lp-soft); border:1px solid var(--lp-rule); padding:48px; border-radius:26px; margin-bottom:30px; }
.lp-start .lp-eyebrow { margin-bottom:12px; }
.lp-start p:last-child { font-size:12px; line-height:1.9; color:var(--lp-muted); margin:15px 0 0; }
.lp-start .lp-button { flex-shrink:0; }
.lp-footer { min-height:100px; display:flex; align-items:center; justify-content:space-between; gap:20px; font-size:10px; color:var(--lp-muted); }
.lp-footer>div { display:flex; align-items:center; gap:26px; }
.lp-footer button { display:flex; align-items:center; gap:6px; color:inherit; font-size:inherit; background:none; border:0; padding:10px 0; }
.lp-mobile-break { display:none; }
@media(min-width:1500px) { .lp-hero { padding-top:50px; padding-bottom:95px; }.lp-art { height:550px; } }
@media(max-width:1100px) { .lp-nav { gap:18px; }.lp-hero { gap:36px; }.lp-hero h1 { letter-spacing:-2.5px; }.lp-art { height:465px; }.lp-experience-layout { gap:48px; }.lp-preview { margin-top:-108px; }.lp-faq { gap:48px; } }
@media(max-width:800px) { .lp-nav { display:none; }.lp-hero { gap:26px; }.lp-hero h1 { font-size:45px; }.lp-hero-actions .lp-button { padding-inline:17px; gap:12px; }.lp-art { height:430px; }.lp-art-word { left:24px; font-size:35px; }.lp-art-caption { left:15px; right:15px; padding:16px 12px; gap:10px; }.lp-art-symbol { display:none; }.lp-art-caption strong { font-size:12px; }.lp-experience-layout { gap:30px; }.lp-preview { padding:20px; }.lp-section-heading h2,.lp-start h2 { font-size:30px; }.lp-steps article { padding-inline:22px; }.lp-faq { gap:35px; }.lp-start { padding:32px; } }
@media(max-width:650px) {
  .lp-shell { width:calc(100% - 44px); }.lp-header { min-height:84px; gap:16px; }.lp-brand { font-size:13px; gap:7px; }.lp-brand img { width:27px; height:27px; }.lp-tools { gap:9px; }.lp-tools :deep(.theme-toggle) { width:33px; height:33px; }.lp-header-login { padding:8px 12px; min-height:35px; font-size:10px; gap:6px; }.lp-header-login svg { display:none; }
  .lp-hero { grid-template-columns:1fr; gap:35px; padding:35px 0 45px; }.lp-hero h1 { font-size:clamp(44px,12vw,64px); letter-spacing:-2.5px; margin-bottom:23px; }.lp-eyebrow { font-size:8px; letter-spacing:.08em; margin-bottom:20px; }.lp-intro { font-size:12px; margin-bottom:26px; }.lp-hero-actions .lp-button { flex:1; min-width:140px; font-size:12px; padding-inline:15px; gap:12px; }.lp-platforms { font-size:9px; gap:12px; margin-top:24px; }.lp-art { height:365px; border-radius:23px; }.lp-art-top { padding:23px; }.lp-art-word { left:24px; top:35%; font-size:38px; }.lp-art-caption { left:18px; right:18px; bottom:18px; padding:18px 14px; }.lp-art-symbol { display:grid; width:34px; height:34px; }.lp-art-caption strong { font-size:11px; }.lp-art-caption div>span { font-size:9px; }
  .lp-section { padding:44px 0; }.lp-section-heading h2,.lp-start h2 { font-size:28px; letter-spacing:-1px; }.lp-section-heading .lp-eyebrow { margin-bottom:14px; }.lp-section-description { font-size:12px; line-height:1.9; margin-top:17px; }.lp-experience-layout { grid-template-columns:1fr; gap:25px; margin-top:0; }.lp-tabs { margin-top:24px; gap:9px; }.lp-tab { padding:15px 17px; gap:14px; border-radius:15px; }.lp-tab strong { font-size:12px; }.lp-tab small { font-size:10px; }.lp-preview { margin-top:0; padding:22px; min-height:0; border-radius:22px; }.lp-preview-title h3 { font-size:19px; }.lp-preview-title p { font-size:11px; }.lp-preview-rows small { font-size:10px; }
  .lp-heading-row { display:block; }.lp-heading-row .lp-section-description { margin-bottom:0; }.lp-mobile-break { display:block; }.lp-steps { grid-template-columns:1fr; margin-top:21px; }.lp-steps article,.lp-steps article:first-child,.lp-steps article:last-child { border-left:0; padding:22px 0; border-bottom:1px solid var(--lp-rule); }.lp-steps article:last-child { border-bottom:0; padding-bottom:0; }.lp-step-top { margin-bottom:17px; }.lp-steps h3 { font-size:16px; margin-bottom:9px; }.lp-steps p { max-width:none; font-size:12px; }.lp-faq { grid-template-columns:1fr; gap:27px; }.lp-faq-list summary { padding:21px 0; font-size:12px; gap:14px; }.lp-faq-list details p { padding-right:10px; font-size:12px; }
  .lp-start { flex-direction:column; align-items:stretch; gap:25px; padding:28px 24px; margin-bottom:15px; border-radius:22px; }.lp-start p:last-child { font-size:11px; }.lp-footer { flex-direction:column; align-items:flex-start; justify-content:center; gap:8px; padding-block:22px; font-size:9px; min-height:100px; }.lp-footer>div { gap:23px; }
}
@media(prefers-reduced-motion:reduce) { .whale-landing * { transition:none; scroll-behavior:auto; } }
</style>

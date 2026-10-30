<template>
  <div class="ocean-landing">
    <a class="ocean-skip" href="#main" @click.prevent="scrollTo('main')">跳到主要内容</a>
    <header class="ocean-header" :class="{'ocean-header-scrolled':headerScrolled}">
      <router-link class="ocean-brand" to="/landing" :aria-label="`${SITE_CONFIG.siteName} 首页`">
        <BrandLogo :src="SITE_CONFIG.logoUrl" />
        <span>{{ SITE_CONFIG.siteName }}</span>
      </router-link>
      <nav class="ocean-nav" aria-label="首页导航">
        <a :href="sectionHref('experience')" @click.prevent="scrollTo('experience')">连接体验</a>
        <a :href="sectionHref('plans')" @click.prevent="scrollTo('plans')">订阅套餐</a>
        <a :href="sectionHref('guide')" @click.prevent="scrollTo('guide')">开始使用</a>
        <a :href="sectionHref('faq')" @click.prevent="scrollTo('faq')">常见问题</a>
      </nav>
      <div class="ocean-header-actions">
        <ThemeToggle />
        <router-link class="ocean-login" :to="accountPath">{{ signedIn ? '控制台' : '登录' }}</router-link>
        <router-link class="ocean-header-start" :to="startPath">{{ signedIn ? '立即进入' : '免费注册' }} <IconArrowUpRight :size="16" /></router-link>
      </div>
    </header>

    <main id="main" tabindex="-1">
      <section class="ocean-hero" aria-labelledby="ocean-title">
        <div class="ocean-hero-glow" aria-hidden="true"></div>
        <div class="ocean-shell ocean-hero-inner">
          <div class="ocean-kicker"><span class="ocean-pulse"></span> WHALE NETWORK <span class="ocean-kicker-divider">/</span> 探索版</div>
          <h1 id="ocean-title">连接世界。<br /><em>一切，尽在掌握。</em></h1>
          <p class="ocean-hero-copy">从选择套餐到导入客户端，再到查看用量。<br />让每一步都简单清晰，让连接自然发生。</p>
          <div class="ocean-hero-cta">
            <router-link class="ocean-button ocean-button-light" :to="startPath">{{ signedIn ? '进入控制台' : '即刻启程' }} <IconArrowUpRight :size="18" /></router-link>
            <a class="ocean-button ocean-button-outline" :href="sectionHref('plans')" @click.prevent="scrollTo('plans')">查看订阅套餐 <IconArrowDown :size="17" /></a>
          </div>
          <div class="ocean-preview" aria-label="Whale Network 控制台界面预览">
            <div class="ocean-preview-toolbar"><span class="ocean-window-dots" aria-hidden="true"><i></i><i></i><i></i></span><span>Whale Network · 控制台预览</span><span class="ocean-preview-toolbar-end">SECURE CONNECTION <span></span></span></div>
            <div class="ocean-preview-body">
              <aside class="ocean-preview-sidebar" aria-hidden="true"><div class="ocean-preview-sidebar-brand"><BrandLogo :src="SITE_CONFIG.logoUrl" /><strong>Whale Network</strong></div><span class="active">◈ &nbsp; 总览</span><span>▣ &nbsp; 订阅套餐</span><span>↗ &nbsp; 使用文档</span><div class="ocean-preview-sidebar-foot">YOUR SPACE<br /><b>连接，自在发生。</b></div></aside>
              <div class="ocean-preview-content"><div class="ocean-preview-heading"><div><small>WELCOME ABOARD</small><strong>你的连接，一目了然。</strong></div><span class="ocean-preview-avatar">W</span></div><div class="ocean-preview-cards"><div class="ocean-preview-main-card"><small>当前订阅</small><strong>选一个适合自己的节奏</strong><p>套餐、周期与流量信息，在这里清楚呈现。</p><div class="ocean-preview-track"><i></i></div><span>轻松查看 · 随时管理</span></div><div class="ocean-preview-side-cards"><div><IconDownload :size="22" /><strong>一键导入</strong><span>链接与二维码，触手可及</span></div><div><IconActivity :size="22" /><strong>用量总览</strong><span>了解每一段连接旅程</span></div></div></div><div class="ocean-preview-footer"><span><i></i> DESIGNED FOR EVERY DEVICE</span><span>Windows &nbsp; · &nbsp; macOS &nbsp; · &nbsp; iOS &nbsp; · &nbsp; Android</span></div></div>
            </div>
          </div>
          <p class="ocean-preview-caption">一个清晰的控制台，陪你从容连接。</p>
        </div>
      </section>

      <section id="experience" class="ocean-story" tabindex="-1" aria-labelledby="experience-title">
        <div class="ocean-shell ocean-story-head">
          <p class="ocean-overline">01 / THE EXPERIENCE</p>
          <h2 id="experience-title">为每一次连接，<br /><span>留出更多从容。</span></h2>
          <p>把需要的功能放在顺手的位置。<br />从出发到日常使用，每一步都清晰可见。</p>
        </div>
        <div class="ocean-shell ocean-feature-grid">
          <article v-for="(feature, index) in features" :key="feature.title" class="ocean-feature">
            <div class="ocean-feature-top"><span>0{{ index + 1 }} / WHALE NETWORK</span><component :is="feature.icon" :size="23" :stroke-width="1.5" /></div>
            <h3>{{ feature.title }}</h3><p>{{ feature.description }}</p>
            <div class="ocean-feature-art" aria-hidden="true">
              <div v-if="index === 0" class="ocean-art-plan"><span>YOUR PLAN <IconArrowUpRight :size="14" /></span><strong>适合你的订阅</strong><div><i></i><i></i><i></i></div><small>灵活选择 · 清晰管理</small></div>
              <div v-else-if="index === 1" class="ocean-art-import"><span>订阅导入</span><div><IconDownload :size="20" /><i></i><b>复制链接</b></div><small>复制或扫码，便捷配置客户端</small></div>
              <div v-else-if="index === 2" class="ocean-art-usage"><span>USAGE OVERVIEW</span><div><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><small>使用情况，清晰呈现</small></div>
              <div v-else class="ocean-art-help"><span>需要帮助？</span><div><IconLifebuoy :size="23" /><strong>文档与工单支持</strong><IconArrowUpRight :size="15" /></div><small>问题来了，也有方向可循</small></div>
            </div>
          </article>
        </div>
      </section>

      <section id="plans" class="ocean-plans" tabindex="-1" aria-labelledby="plans-title">
        <div class="ocean-shell">
          <div class="ocean-section-head">
            <div><p class="ocean-overline">02 / FIND YOUR FIT</p><h2 id="plans-title">选择你的节奏。</h2></div>
            <p>套餐来自当前面板，价格和额度随配置更新。<br />选择适合自己的节奏，随时出发。</p>
          </div>
          <div v-if="plansLoading" class="ocean-plan-status" role="status">正在读取面板套餐…</div>
          <div v-else-if="plansError" class="ocean-plan-status" role="status">暂时无法读取套餐。<button type="button" @click="loadPlans">重新尝试</button><router-link to="/shop">前往套餐页</router-link></div>
          <div v-else-if="!plans.length" class="ocean-plan-status" role="status">目前暂无公开在售套餐。<router-link :to="planPath">{{ signedIn ? '查看套餐页' : '注册后查看' }}</router-link></div>
          <div v-else class="ocean-plan-grid">
            <article v-for="(plan, index) in plans" :key="plan.id" class="ocean-plan-card" :class="{'ocean-plan-featured':index === 1}">
              <div class="ocean-plan-number"><span>PLAN / {{ String(index + 1).padStart(2, '0') }}</span><IconWaveSine :size="29" :stroke-width="1.3" /></div>
              <h3>{{ plan.name }}</h3>
              <div class="ocean-plan-price"><span>{{ currencySymbol }}</span><strong>{{ plan.price }}</strong><small>/ {{ plan.period }}</small></div>
              <div class="ocean-plan-facts"><span><IconDatabase :size="18" />{{ plan.traffic }} 流量</span><span><IconDevices :size="18" />{{ plan.devices }}</span></div>
              <router-link class="ocean-plan-link" :to="planPath">{{ signedIn ? '查看并购买' : '注册后选择' }} <IconArrowUpRight :size="18" /></router-link>
            </article>
          </div>
          <p class="ocean-price-note">实际可购周期、价格与限制以套餐页和订单确认页为准。</p>
          <router-link class="ocean-all-plans" :to="planPath">{{ signedIn ? '查看全部套餐与周期' : '注册后查看全部套餐' }} <IconArrowUpRight :size="17" /></router-link>
        </div>
      </section>

      <section id="guide" class="ocean-guide" tabindex="-1" aria-labelledby="guide-title">
        <div class="ocean-shell ocean-guide-layout">
          <div><p class="ocean-overline">03 / GET STARTED</p><h2 id="guide-title">简单三步，<br />即刻启程。</h2><p class="ocean-guide-intro">从注册到使用，跟着清晰的指引向前。</p></div>
          <div class="ocean-steps"><article v-for="(step, index) in steps" :key="step.title"><span>0{{ index + 1 }}</span><div><h3>{{ step.title }}</h3><p>{{ step.description }}</p></div><component :is="step.icon" :size="24" :stroke-width="1.4" /></article></div>
        </div>
      </section>

      <section id="faq" class="ocean-faq" tabindex="-1" aria-labelledby="faq-title">
        <div class="ocean-shell ocean-faq-layout"><div><p class="ocean-overline">04 / GOOD TO KNOW</p><h2 id="faq-title">还有疑问？<br />从这里开始。</h2></div><div class="ocean-faq-list"><details v-for="item in faqs" :key="item.question"><summary>{{ item.question }}<IconPlus :size="19" /></summary><p>{{ item.answer }}</p></details></div></div>
      </section>

      <section class="ocean-final" aria-labelledby="final-title"><div class="ocean-shell"><p class="ocean-overline">YOUR NEXT CONNECTION STARTS HERE</p><h2 id="final-title">下一程，<br />从这里开始。</h2><p>选择适合自己的连接方式，去更远的地方。</p><div class="ocean-final-actions"><router-link class="ocean-button ocean-button-light" :to="startPath">{{ signedIn ? '进入我的控制台' : '创建账户' }} <IconArrowUpRight :size="18" /></router-link><a class="ocean-button ocean-button-outline" :href="sectionHref('plans')" @click.prevent="scrollTo('plans')">浏览套餐 <IconArrowUpRight :size="17" /></a></div></div></section>
    </main>
    <footer class="ocean-footer"><div class="ocean-shell"><span>{{ SITE_CONFIG.copyright }}</span><div><router-link :to="accountPath">{{ signedIn ? '账户中心' : '登录账户' }}</router-link><button type="button" @click="scrollTo('main')">回到顶部 ↑</button></div></div></footer>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch, nextTick } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { IconArrowUpRight, IconArrowDown, IconPackage, IconDownload, IconActivity, IconDatabase, IconDevices, IconWaveSine, IconUserPlus, IconPlus, IconLifebuoy } from '@tabler/icons-vue';
import ThemeToggle from '@/components/common/ThemeToggle.vue';
import BrandLogo from '@/components/common/BrandLogo.vue';
import { SITE_CONFIG } from '@/utils/baseConfig';
import { checkLoginStatus } from '@/api/auth';
import { fetchGuestPlans, getCommConfig } from '@/api/shop';
import { formatLandingPlans } from './landing-plans.mjs';

const route = useRoute(), router = useRouter();
const signedIn = checkLoginStatus();
const accountPath = signedIn ? '/dashboard' : '/login';
const startPath = signedIn ? '/dashboard' : '/register';
const planPath = signedIn ? '/shop' : '/register';
const plans = ref([]), plansLoading = ref(true), plansError = ref(false);
const currencySymbol = ref(String(window.WHALE_THEME_CONFIG?.currency_symbol || '¥').trim().slice(0, 12) || '¥');
const headerScrolled = ref(false);

const features = [
  { icon: IconPackage, title: '订阅，一目了然', description: '方案、周期和订单集中管理，随时看清自己的选择。' },
  { icon: IconDownload, title: '导入，顺手即用', description: '通过订阅链接或二维码，在兼容客户端中快速配置。' },
  { icon: IconActivity, title: '用量，心中有数', description: '在控制台查看流量与到期信息，安排下一段旅程。' },
  { icon: IconLifebuoy, title: '帮助，随时可达', description: '使用文档和工单入口集中呈现，遇到问题也能从容应对。' },
];
const steps = [
  { icon: IconUserPlus, title: '创建账户', description: '注册并登录，进入你的专属控制台。' },
  { icon: IconPackage, title: '选择套餐', description: '对照面板中的价格、流量和周期，选定合适的方案。' },
  { icon: IconDownload, title: '导入订阅', description: '按使用文档配置兼容客户端，导入后即可开始使用。' },
];
const faqs = [
  { question: '第一次使用，从哪里开始？', answer: '先注册并登录，查看套餐与使用文档。购买订阅后，按文档安装兼容客户端并导入订阅。' },
  { question: '套餐价格会和面板保持一致吗？', answer: '此页从面板公开接口读取当前在售套餐。实际可购周期、最终金额及限制以套餐页和订单确认页为准。' },
  { question: '可以在电脑和手机上使用吗？', answer: '可以在电脑或手机的兼容客户端导入订阅。具体客户端与设备数量以使用文档和所购套餐为准。' },
  { question: '已有订阅，怎样在新设备上使用？', answer: '登录控制台，复制订阅链接或打开二维码，在新设备的兼容客户端导入。遇到问题可以查看使用文档。' },
];

async function loadPlans() {
  plansLoading.value = true;
  plansError.value = false;
  try {
    const response = await fetchGuestPlans();
    if (!Array.isArray(response?.data)) throw new Error('Invalid plan response');
    plans.value = formatLandingPlans(response.data);
  } catch (error) {
    plans.value = [];
    plansError.value = true;
  } finally {
    plansLoading.value = false;
  }
}
async function loadCurrency() {
  if (!signedIn) return;
  try {
    const response = await getCommConfig();
    const symbol = String(response?.data?.currency_symbol || '').trim().slice(0, 12);
    if (symbol) currencySymbol.value = symbol;
  } catch (error) {
    // The public price list remains available if account configuration fails.
  }
}
function sectionHref(id) { return router.resolve({ path: '/landing', hash: `#${id}` }).href; }
function scrollTo(id) {
  const target = document.getElementById(id);
  if (!target) return;
  const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
  target.scrollIntoView({ behavior, block: 'start' });
  target.focus({ preventScroll: true });
}
function scrollToRouteHash() { if (route.hash) nextTick(() => scrollTo(route.hash.slice(1))); }
function updateHeader() { headerScrolled.value = (document.body.scrollTop || window.scrollY) > 80; }
onMounted(() => { loadPlans(); loadCurrency(); scrollToRouteHash(); updateHeader(); document.body.addEventListener('scroll', updateHeader, { passive: true }); window.addEventListener('scroll', updateHeader, { passive: true }); });
onUnmounted(() => { document.body.removeEventListener('scroll', updateHeader); window.removeEventListener('scroll', updateHeader); });
watch(() => route.hash, scrollToRouteHash, { flush: 'post' });
</script>

<style src="./navy-glow-landing.css"></style>

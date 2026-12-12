<template>
  <div class="ocean-landing">
    <ParticleField />
    <a class="whale-skip" href="#main" @click.prevent="scrollTo('main')">跳到主要内容</a>
    <header class="ocean-header">
      <LiquidSurface class="ocean-dock" :intensity="5">
        <router-link class="ocean-brand" to="/landing" :aria-label="`${SITE_CONFIG.siteName} 首页`">
          <BrandLogo :src="SITE_CONFIG.logoUrl" />
          <span>{{ SITE_CONFIG.siteName }}</span>
        </router-link>
        <nav class="ocean-nav" aria-label="首页导航">
          <a v-for="section in sections" :key="section.id" :href="sectionHref(section.id)" @click="navigateSection($event, section.id)">{{ section.label }}</a>
        </nav>
        <div class="ocean-header-actions">
          <ThemeToggle />
          <router-link class="ocean-login" :to="accountPath">{{ signedIn ? '控制台' : '登录' }}</router-link>
          <router-link v-if="!signedIn" class="ocean-header-start" to="/register">注册 <IconArrowUpRight :size="15" aria-hidden="true" /></router-link>
        </div>
      </LiquidSurface>
    </header>

    <main id="main" tabindex="-1">
      <section class="ocean-hero" aria-labelledby="ocean-title">
        <OceanCurrents />
        <div class="ocean-shell">
          <p class="ocean-badge"><IconDevices :size="17" aria-hidden="true" />一份订阅，随你换设备</p>
          <SplitHeadline id="ocean-title" />
          <p class="ocean-hero-copy">选好套餐，导入订阅，就能开始连接。<br />用量、续费与设备，在同一个控制台管理。</p>
          <div class="ocean-hero-cta">
            <LiquidButton primary :label="signedIn ? '进入控制台' : '创建账户'" :icon="ArrowRight"
              :href="router.resolve(startPath).href" @activate="navigateTo($event, startPath)">
              <template #fallback-icon><IconArrowRight :size="19" aria-hidden="true" /></template>
            </LiquidButton>
            <LiquidButton variant="clear" label="查看套餐" :icon="ArrowDown" :href="sectionHref('plans')" @activate="navigateSection($event, 'plans')">
              <template #fallback-icon><IconArrowDown :size="19" aria-hidden="true" /></template>
            </LiquidButton>
          </div>
          <p class="ocean-platforms">适用 Windows、macOS、iOS 与 Android 客户端</p>
        </div>
      </section>

      <section id="experience" class="ocean-story ocean-shell" tabindex="-1" aria-labelledby="experience-title">
        <div ref="featureGrid" class="ocean-feature-grid">
          <article v-for="(feature, index) in features" :key="feature.title" class="ocean-feature" :style="{ '--order': index }">
            <FeatureGlyph :kind="feature.kind" />
            <h3>{{ feature.title }}</h3>
            <p>{{ feature.description }}</p>
          </article>
        </div>
        <div class="ocean-overview">
          <div><h2 id="experience-title">连接之后，也能轻松管理。</h2><p>从配置第一台设备到查看剩余流量，常用操作都在控制台里。</p></div>
          <aside class="ocean-help">
            <IconLifebuoy :size="23" aria-hidden="true" />
            <div><h3>获取帮助</h3><p>查看不同设备的使用文档，或提交工单。</p></div>
          </aside>
        </div>
      </section>

      <section id="plans" class="ocean-plans" tabindex="-1" aria-labelledby="plans-title">
        <div class="ocean-shell">
          <div class="ocean-section-head"><h2 id="plans-title">订阅套餐</h2><p>比较当前在售套餐的价格、流量和设备数，按实际需求选择。</p></div>
          <div v-if="plansLoading" class="ocean-plan-status" role="status">正在读取在售套餐…</div>
          <div v-else-if="plansError" class="ocean-plan-status" role="status">
            <span>暂时无法读取套餐。</span><button type="button" @click="loadPlans">重试</button><router-link :to="planPath">{{ signedIn ? '前往套餐页' : '注册后查看' }}</router-link>
          </div>
          <div v-else-if="!plans.length" class="ocean-plan-status" role="status">
            <span>目前暂无公开在售套餐。</span><router-link :to="planPath">{{ signedIn ? '查看套餐页' : '注册后查看' }}</router-link>
          </div>
          <div v-else class="ocean-plan-grid">
            <LiquidSurface as="article" v-for="plan in plans" :key="plan.id" class="ocean-plan-card" :intensity="3">
              <h3>{{ plan.name }}</h3>
              <div class="ocean-plan-price"><span>{{ currencySymbol }}</span><strong>{{ plan.price }}</strong><small>/ {{ plan.period }}</small></div>
              <div class="ocean-plan-facts"><span><IconDatabase :size="18" aria-hidden="true" />{{ plan.traffic }} 流量</span><span><IconDevices :size="18" aria-hidden="true" />{{ plan.devices }}</span></div>
              <router-link class="ocean-plan-link" :to="planPath">{{ signedIn ? '查看并购买' : '注册后选择' }} <IconArrowUpRight :size="17" aria-hidden="true" /></router-link>
            </LiquidSurface>
          </div>
          <p class="ocean-price-note">实际可购周期、价格与限制以套餐页和订单确认页为准。</p>
        </div>
      </section>

      <section id="guide" class="ocean-guide" tabindex="-1" aria-labelledby="guide-title">
        <div class="ocean-shell ocean-guide-layout">
          <div><h2 id="guide-title">三步开始连接</h2><p class="ocean-guide-intro">从创建账户到在客户端连上你的第一台设备。</p></div>
          <ol class="ocean-steps" role="list">
            <li v-for="(step, index) in steps" :key="step.title"><span class="ocean-step-number" aria-hidden="true">{{ index + 1 }}</span><div><h3>{{ step.title }}</h3><p>{{ step.description }}</p></div></li>
          </ol>
        </div>
      </section>

      <section id="faq" class="ocean-faq" tabindex="-1" aria-labelledby="faq-title">
        <div class="ocean-shell ocean-guide-layout">
          <h2 id="faq-title">常见问题</h2>
          <div class="ocean-faq-list">
            <details v-for="item in faqs" :key="item.question"><summary>{{ item.question }}<IconPlus :size="19" aria-hidden="true" /></summary><p>{{ item.answer }}</p></details>
          </div>
        </div>
      </section>

      <section class="ocean-final" aria-labelledby="final-title">
        <div class="ocean-shell ocean-final-inner">
          <div><h2 id="final-title">下一程，从这里开始。</h2><p>准备好连接了吗？</p></div>
          <LiquidButton primary :label="signedIn ? '进入控制台' : '创建账户'" :href="router.resolve(startPath).href" @activate="navigateTo($event, startPath)" />
        </div>
      </section>
    </main>
    <footer class="ocean-footer"><div class="ocean-shell"><span>{{ SITE_CONFIG.copyright }}</span><div><router-link :to="accountPath">{{ signedIn ? '控制台' : '登录账户' }}</router-link><button type="button" @click="scrollTo('main')">回到顶部</button></div></div></footer>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount, watch, nextTick } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { IconArrowUpRight, IconArrowRight, IconArrowDown, IconDatabase, IconDevices, IconPlus, IconLifebuoy } from '@tabler/icons-vue';
import ArrowRight from '@tabler/icons-react/icons/IconArrowRight';
import ArrowDown from '@tabler/icons-react/icons/IconArrowDown';
import ParticleField from './ParticleField.vue';
import OceanCurrents from './OceanCurrents.vue';
import SplitHeadline from './SplitHeadline.vue';
import FeatureGlyph from './FeatureGlyph.vue';
import ThemeToggle from '@/components/common/ThemeToggle.vue';
import BrandLogo from '@/components/common/BrandLogo.vue';
import LiquidButton from '@/components/liquid/LiquidButton.vue';
import LiquidSurface from '@/components/liquid/LiquidSurface.vue';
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

const sections = [
  { id: 'experience', label: '连接体验' },
  { id: 'plans', label: '订阅套餐' },
  { id: 'guide', label: '开始使用' },
  { id: 'faq', label: '常见问题' },
];
const features = [
  { kind: 'plans', title: '管理套餐', description: '随时查看套餐周期、到期日与订单。' },
  { kind: 'import', title: '导入订阅', description: '复制订阅地址或扫描二维码，给兼容客户端添加订阅。' },
  { kind: 'usage', title: '查看用量', description: '了解已使用和剩余流量，以及下一次重置时间。' },
];
const steps = [
  { title: '创建账户', description: '注册后登录，打开控制台。' },
  { title: '选择套餐', description: '按所需的价格、流量与设备数选择订阅。' },
  { title: '导入订阅', description: '按文档安装兼容客户端，复制链接或扫码导入。' },
];
const faqs = [
  { question: '第一次使用，从哪里开始？', answer: '先注册并登录，查看套餐与使用文档。购买订阅后，按文档安装兼容客户端并导入订阅。' },
  { question: '套餐价格会和面板保持一致吗？', answer: '此页从面板公开接口读取当前在售套餐。实际可购周期、最终金额及限制以套餐页和订单确认页为准。' },
  { question: '可以在电脑和手机上使用吗？', answer: '可以在电脑或手机的兼容客户端导入订阅。具体客户端与设备数量以使用文档和所购套餐为准。' },
  { question: '已有订阅，怎样在新设备上使用？', answer: '登录控制台，复制订阅链接或打开二维码，在新设备的兼容客户端导入。遇到问题可以查看使用文档。' },
];

const featureGrid = ref(null);
let observer;
onMounted(() => {
  if (!window.IntersectionObserver || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const grid = featureGrid.value;
  observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    grid.classList.replace('is-waiting', 'is-entering');
    observer.disconnect();
  });
  grid.classList.add('is-waiting');
  observer.observe(grid);
});
onBeforeUnmount(() => observer?.disconnect());

async function loadPlans() {
  plansLoading.value = true;
  plansError.value = false;
  try {
    const response = await fetchGuestPlans();
    if (!Array.isArray(response?.data)) throw new Error('Invalid plan response');
    plans.value = formatLandingPlans(response.data);
  } catch {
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
  } catch {
    // A private currency preference must not block the public price list.
  }
}
function sectionLocation(id) { return { path: '/landing', query: route.query, hash: `#${id}` }; }
function sectionHref(id) { return router.resolve(sectionLocation(id)).href; }
function navigateTo(event, path) {
  event.preventDefault();
  router.push(path);
}
function navigateSection(event, id) {
  if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  if (route.hash === `#${id}`) scrollTo(id);
  else router.push(sectionLocation(id));
}
function scrollTo(id) {
  const target = document.getElementById(id);
  if (!target) return;
  const behavior = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ? 'instant' : 'smooth';
  target.scrollIntoView({ behavior, block: 'start' });
  target.focus({ preventScroll: true });
}
function scrollToRouteHash() {
  const id = route.hash.slice(1);
  if (sections.some(section => section.id === id)) nextTick(() => scrollTo(id));
}
onMounted(() => { loadPlans(); loadCurrency(); scrollToRouteHash(); });
watch(() => route.hash, scrollToRouteHash, { flush: 'post' });
</script>

<style src="./navy-glow-landing.css"></style>

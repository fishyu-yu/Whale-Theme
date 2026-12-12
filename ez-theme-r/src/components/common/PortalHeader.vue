<template>
  <header class="portal-header">
    <a class="whale-skip" href="#portal-content" @click.prevent="skipToContent">跳到主要内容</a>
    <LiquidSurface class="portal-dock" :intensity="5">
      <router-link to="/dashboard" class="portal-brand" :aria-label="SITE_CONFIG.siteName + ' 仪表盘'">
        <BrandLogo :src="SITE_CONFIG.logoUrl" />
        <span>{{ SITE_CONFIG.siteName }}</span>
      </router-link>
      <nav class="portal-quick" aria-label="常用入口">
        <LiquidList class="portal-quick__options" :selected="activeTab">
          <router-link v-for="item in links.slice(0, 3)" :key="item.path" :to="item.path" :data-liquid-option="item.path" draggable="false">
            <component :is="item.icon" :size="17" aria-hidden="true" />{{ item.label }}
          </router-link>
        </LiquidList>
      </nav>
      <div class="portal-tools">
        <ThemeToggle />
        <LanguageSelector />
        <div ref="menuRoot" class="portal-navigation" @keydown.esc="closeMenu">
          <button ref="menuButton" type="button" class="portal-menu-button" :aria-controls="open ? 'portal-navigation' : undefined" :aria-expanded="open" @click="open = !open">
            <IconMenu2 :size="18" aria-hidden="true" /><span>菜单</span>
          </button>
          <LiquidSurface v-if="open" as="nav" id="portal-navigation" class="portal-menu" aria-label="用户中心导航">
            <LiquidList :selected="activeTab">
              <router-link v-for="item in links" :key="item.path" :to="item.path" :data-liquid-option="item.path" draggable="false" @click="open = false">
                <component :is="item.icon" :size="18" aria-hidden="true" /><span>{{ item.label }}</span>
              </router-link>
            </LiquidList>
            <button type="button" class="portal-logout" @click="leave"><IconLogout :size="18" aria-hidden="true" />退出登录</button>
          </LiquidSurface>
        </div>
      </div>
    </LiquidSurface>
  </header>
  <LiquidChoice
    class="portal-tab-bar"
    navigation
    :options="mobileLinks"
    :model-value="activeTab"
    aria-label="用户中心"
    @update:model-value="router.push"
  />
</template>

<script setup>
import { computed, ref, watch, onMounted, onBeforeUnmount } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { IconMenu2, IconLogout, IconUser, IconLayoutDashboard, IconShoppingBag, IconFileText, IconReceipt, IconWorld, IconHelp, IconUsers } from '@tabler/icons-vue';
import IconDots from '@tabler/icons-react/icons/IconDots';
import DocsDockIcon from '@tabler/icons-react/icons/IconFileText';
import DashboardDockIcon from '@tabler/icons-react/icons/IconLayoutDashboard';
import ShopDockIcon from '@tabler/icons-react/icons/IconShoppingBag';
import { SITE_CONFIG } from '@/utils/baseConfig';
import { forceLogout, revokeCurrentLogin } from '@/api/auth';
import LiquidSurface from '@/components/liquid/LiquidSurface.vue';
import LiquidChoice from '@/components/liquid/LiquidChoice.vue';
import LiquidList from '@/components/liquid/LiquidList.vue';
import ThemeToggle from './ThemeToggle.vue';
import LanguageSelector from './LanguageSelector.vue';
import BrandLogo from './BrandLogo.vue';

const open = ref(false), menuRoot = ref(null), menuButton = ref(null);
const route = useRoute(), router = useRouter();
const { t } = useI18n();
const links = [
  { path: '/dashboard', label: '仪表盘', icon: IconLayoutDashboard },
  { path: '/shop', label: '套餐订阅', icon: IconShoppingBag },
  { path: '/docs', label: '使用文档', icon: IconFileText },
  { path: '/orders', label: '我的订单', icon: IconReceipt },
  { path: '/nodes', label: '节点状态', icon: IconWorld },
  { path: '/tickets', label: '客户支持', icon: IconHelp },
  { path: '/invite', label: '邀请有礼', icon: IconUsers },
  { path: '/profile', label: '账户设置', icon: IconUser },
];
const mobileLinks = computed(() => [
  { value: '/dashboard', label: t('menu.dashboard'), icon: DashboardDockIcon },
  { value: '/shop', label: t('menu.shop'), icon: ShopDockIcon },
  { value: '/docs', label: t('menu.docs'), icon: DocsDockIcon },
  { value: '/more', label: t('menu.more'), icon: IconDots },
]);
const activeTab = computed(() => route.path);
function skipToContent() { document.getElementById('portal-content')?.focus(); }
function closeMenu() {
  if (!open.value) return;
  open.value = false;
  menuButton.value?.focus();
}
function outside(event) {
  if (open.value && !menuRoot.value?.contains(event.target)) open.value = false;
}
function leave() {
  revokeCurrentLogin();
  forceLogout();
  open.value = false;
  router.push('/login');
}
watch(() => route.fullPath, () => { open.value = false; });
onMounted(() => document.addEventListener('pointerdown', outside));
onBeforeUnmount(() => document.removeEventListener('pointerdown', outside));
</script>

<template>
  <header class="portal-header">
    <router-link to="/dashboard" class="portal-brand" :aria-label="SITE_CONFIG.siteName + ' 仪表盘'">
      <BrandLogo :src="SITE_CONFIG.logoUrl" />
      <span>{{ SITE_CONFIG.siteName }}</span>
    </router-link>
    <div class="portal-navigation" ref="menuRoot" @keydown.esc="closeMenu">
      <button ref="menuButton" class="portal-menu-button" aria-controls="portal-navigation" :aria-expanded="open" @click="open = !open"><IconMenu2 :size="17" /> <span>菜单</span><IconChevronDown :size="13" :class="{rotated:open}" /></button>
      <nav v-if="open" id="portal-navigation" class="portal-menu" aria-label="用户中心导航">
        <span class="portal-menu-label">你的工作空间</span>
        <router-link v-for="item in links" :key="item.path" :to="item.path" @click="open=false"><component :is="item.icon" :size="18" /><span>{{ item.label }}</span><IconArrowUpRight :size="14" /></router-link>
        <div class="portal-menu-preferences"><ThemeToggle /><LanguageSelector /></div>
        <button class="portal-logout" @click="leave"><IconLogout :size="18" />退出登录</button>
      </nav>
    </div>
    <div class="portal-tools"><ThemeToggle /><LanguageSelector /><router-link to="/profile" class="portal-account" aria-label="账户设置"><IconUser :size="18" /></router-link></div>
  </header>
</template>
<script setup>
import { ref, watch, onMounted, onBeforeUnmount } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { IconMenu2, IconChevronDown, IconArrowUpRight, IconLogout, IconUser, IconLayoutDashboard, IconShoppingBag, IconFileText, IconReceipt, IconWorld, IconHelp, IconUsers } from '@tabler/icons-vue';
import { SITE_CONFIG } from '@/utils/baseConfig';
import { forceLogout, revokeCurrentLogin } from '@/api/auth';
import ThemeToggle from './ThemeToggle.vue';
import LanguageSelector from './LanguageSelector.vue';
import BrandLogo from './BrandLogo.vue';
const open = ref(false), menuRoot = ref(null), menuButton = ref(null);
const route = useRoute(), router = useRouter();
const links = [
  {path:'/dashboard', label:'仪表盘', icon:IconLayoutDashboard}, {path:'/shop', label:'套餐订阅', icon:IconShoppingBag},
  {path:'/docs', label:'使用文档', icon:IconFileText}, {path:'/orders', label:'我的订单', icon:IconReceipt},
  {path:'/nodes', label:'节点状态', icon:IconWorld}, {path:'/tickets', label:'客户支持', icon:IconHelp},
  {path:'/invite', label:'邀请有礼', icon:IconUsers}, {path:'/profile', label:'账户设置', icon:IconUser},
];
function closeMenu() { open.value = false; menuButton.value?.focus(); }
function outside(event) { if (open.value && !menuRoot.value?.contains(event.target)) open.value=false; }
function leave() { revokeCurrentLogin(); forceLogout(); open.value=false; router.push('/login'); }
watch(() => route.fullPath, () => { open.value=false; });
onMounted(() => document.addEventListener('pointerdown', outside));
onBeforeUnmount(() => document.removeEventListener('pointerdown', outside));
</script>

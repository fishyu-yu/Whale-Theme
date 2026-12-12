<template>
  <div class="main-board">
    <PortalHeader />
    <main class="content-area" id="portal-content" tabindex="-1">
      <router-view v-slot="{ Component, route }">
        <div class="view-wrapper" :key="route.path">
          <component :is="Component" />
        </div>
      </router-view>
    </main>
  </div>
</template>

<script setup>
import PortalHeader from '@/components/common/PortalHeader.vue';
</script>

<style scoped>
.main-board {
  min-height: 100vh;
  min-height: 100svh;
  position: relative;
}
.content-area {
  width: var(--whale-shell-width);
  min-width: 0;
  margin-inline: auto;
  padding-block: 26px 48px;
}
@media (max-width: 850px) {
  .content-area { padding-bottom: calc(100px + env(safe-area-inset-bottom)); }
}
</style>

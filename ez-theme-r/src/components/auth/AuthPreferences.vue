<template>
  <LiquidSurface class="auth-preferences" :intensity="4">
    <ThemeToggle />
    <LanguageSelector />
  </LiquidSurface>
</template>

<script setup>
import LiquidSurface from '@/components/liquid/LiquidSurface.vue';
import ThemeToggle from '@/components/common/ThemeToggle.vue';
import LanguageSelector from '@/components/common/LanguageSelector.vue';
</script>

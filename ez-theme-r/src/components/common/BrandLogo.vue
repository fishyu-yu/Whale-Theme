<template>
  <img v-if="customLogo && !failed" class="whale-brand-logo" :src="src" alt="" @error="failed = true" />
  <span v-else class="whale-brand-logo whale-brand-symbol" :style="maskStyle" aria-hidden="true"></span>
</template>

<script setup>
import { computed, ref, watch } from 'vue';
import logo from '@/assets/images/whale-logo.svg';

const props = defineProps({ src: { type: String, default: '' } });
const failed = ref(false);
const customLogo = computed(() => props.src && props.src !== logo);
const maskStyle = { maskImage: `url("${logo}")`, WebkitMaskImage: `url("${logo}")` };
watch(() => props.src, () => { failed.value = false; });
</script>

<style scoped>
.whale-brand-logo { display:inline-block; width:32px; height:32px; flex-shrink:0; vertical-align:middle; object-fit:contain; }
.whale-brand-symbol { background-color:currentColor; mask-position:center; mask-size:contain; mask-repeat:no-repeat; -webkit-mask-position:center; -webkit-mask-size:contain; -webkit-mask-repeat:no-repeat; }
</style>

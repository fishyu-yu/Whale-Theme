<template>
  <span class="theme-preference">
    <button ref="trigger" class="theme-toggle" id="theme-toggle" type="button" :class="{ 'theme-toggle-dark': theme === 'dark' }" :title="label" :aria-label="label" aria-haspopup="menu" :aria-expanded="open" :aria-controls="menuId" @click="toggleMenu">
      <IconSun v-if="theme === 'dark'" :size="20" :stroke-width="1.6" aria-hidden="true" />
      <IconMoon v-else :size="20" :stroke-width="1.6" aria-hidden="true" />
    </button>
    <Teleport to="body">
      <div v-if="open" :id="menuId" ref="menu" class="theme-menu" :style="position" role="menu" aria-label="选择外观" @keydown="handleKey">
        <LiquidList :selected="appearance" role="none">
          <button v-for="(option,index) in options" :key="option.value" :ref="el => items[index] = el" class="theme-option" type="button" role="menuitemradio" :data-liquid-option="option.value" :aria-checked="appearance === option.value" @click="choose(option.value)"><component :is="option.icon" :size="18" :stroke-width="1.7" aria-hidden="true" /><span>{{ option.label }}</span><IconCheck v-if="appearance === option.value" :size="17" aria-hidden="true" /></button>
        </LiquidList>
      </div>
    </Teleport>
  </span>
</template>

<script setup>
import { ref, computed, nextTick, onMounted, onBeforeUnmount, getCurrentInstance } from 'vue';
import { IconSun, IconMoon, IconDeviceDesktop, IconCheck } from '@tabler/icons-vue';
import { useTheme } from '@/composables/useTheme';
import LiquidList from '@/components/liquid/LiquidList.vue';
const {theme,appearance,setAppearance} = useTheme();
const open = ref(false), trigger = ref(null), menu = ref(null), items = ref([]), position = ref({});
const menuId = 'theme-menu-' + getCurrentInstance().uid;
const options = [
  {value:'system',label:'跟随系统',icon:IconDeviceDesktop},
  {value:'light',label:'浅色',icon:IconSun},
  {value:'dark',label:'深色',icon:IconMoon},
];
const label = computed(() => '外观设置：' + options.find(item => item.value === appearance.value).label);
function closeMenu(restoreFocus=true) {
  open.value = false;
  if (restoreFocus) trigger.value?.focus();
}
function toggleMenu() {
  if (open.value) return closeMenu();
  const bounds = trigger.value.getBoundingClientRect();
  position.value = {left:Math.max(8,Math.min(bounds.right - 184,window.innerWidth - 192)) + 'px',top:Math.max(8,Math.min(bounds.bottom + 9,window.innerHeight - 154)) + 'px'};
  open.value = true;
  nextTick(() => items.value[options.findIndex(item => item.value === appearance.value)]?.focus());
}
function choose(value) { setAppearance(value); closeMenu(); }
function outside(event) {
  if (open.value && !trigger.value?.contains(event.target) && !menu.value?.contains(event.target)) closeMenu(false);
}
function viewportChanged() { if (open.value) closeMenu(false); }
function handleKey(event) {
  if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); closeMenu(); return; }
  if (event.key === 'Tab') { closeMenu(); return; }
  if (!['ArrowDown','ArrowUp','Home','End'].includes(event.key)) return;
  event.preventDefault();
  const current = items.value.indexOf(document.activeElement);
  const next = event.key === 'Home' ? 0 : event.key === 'End' ? 2 : (current + (event.key === 'ArrowDown' ? 1 : -1) + 3) % 3;
  items.value[next]?.focus();
}
onMounted(() => {
  document.addEventListener('pointerdown',outside);
  window.addEventListener('resize',viewportChanged);
  window.addEventListener('scroll',viewportChanged,true);
});
onBeforeUnmount(() => {
  document.removeEventListener('pointerdown',outside);
  window.removeEventListener('resize',viewportChanged);
  window.removeEventListener('scroll',viewportChanged,true);
});
</script>

<style scoped>
.theme-preference { display:inline-flex; align-items:center; }
.theme-toggle { display:flex; align-items:center; justify-content:center; width:40px; height:40px; padding:0; border:1px solid var(--border-color); border-radius:50%; background:var(--card-background); color:var(--text-color); cursor:pointer; }
.theme-toggle:hover { background:rgba(var(--theme-color-rgb),.08); }
.theme-toggle svg { color:inherit; flex-shrink:0; }
.theme-menu { position:fixed; z-index:1100; width:184px; padding:6px; border:1px solid #89929b; border-radius:15px; background:var(--card-background); color:var(--text-color); box-shadow:0 12px 35px #00000025; }
:global(body.dark-theme .theme-menu) { border-color:#68717c; }
.theme-option { display:flex; align-items:center; gap:11px; width:100%; min-height:44px; border:0; border-radius:9px; padding:10px 12px; text-align:left; color:var(--text-color); background:transparent; }
.theme-option span { font-size:12px; line-height:1.6; }
.theme-option svg { flex-shrink:0; color:inherit; }
.theme-option svg:last-child:not(:first-child) { margin-left:auto; }
.theme-option[aria-checked="true"] { color:var(--whale-link); }
</style>

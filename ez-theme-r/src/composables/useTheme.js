import { computed, onMounted, onUnmounted } from 'vue';
import store, { themeController } from '@/store';

let consumers = 0;
export function useTheme() {
  onMounted(() => {
    consumers += 1;
    themeController.start();
  });
  onUnmounted(() => {
    consumers -= 1;
    if (consumers === 0) themeController.stop();
  });
  return {
    theme:computed(() => store.getters.currentTheme),
    appearance:computed(() => store.state.appearance),
    toggleTheme:themeController.toggleTheme,
    setAppearance:themeController.setAppearance,
    applyTheme:themeController.setAppearance,
  };
}

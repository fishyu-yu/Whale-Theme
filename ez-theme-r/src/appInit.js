window.__VUE_OPTIONS_API__ = true;
window.__VUE_PROD_DEVTOOLS__ = false;
window.__VUE_PROD_HYDRATION_MISMATCH_DETAILS__ = false;

import { createApp } from 'vue';
import '@zakisheriff/liquid-glass/styles.css';
import App from './App.vue';
import router from './router';
import store from './store';
import i18n from './i18n';
import { MotionPlugin } from '@vueuse/motion';
import { useToast } from './composables/useToast';
import initPageTitle from './utils/exposeConfig';
import { handleUnauthorizedDomain } from './utils/domainChecker';
import VueLuckyCanvas from '@lucky-canvas/vue'


if (!handleUnauthorizedDomain()) {
  throw new Error('Unauthorized domain');
}

const initApp = async () => {
  try {
    document.body.id = 'whale-portal';
    initPageTitle();

    await import('./assets/styles/index.scss');
    await import('./assets/styles/whale.scss');

    const app = createApp(App);

    const toast = useToast();

    app.provide('$toast', toast);

    app.use(router)
       .use(store)
       .use(i18n)
       .use(MotionPlugin)
       .use(VueLuckyCanvas);

    app.mount('#app');

    store.dispatch('initUserInfo');
  } catch (error) {
    console.error('应用初始化失败:', error);
  }
};

initApp();

window.router = router;

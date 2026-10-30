
import { createStore } from 'vuex';
import { THEME_CONFIG } from '@/utils/baseConfig';
import { forceLogout } from '@/api/auth';
import { createThemeController } from '@/composables/theme-controller.mjs';

export const themeController = createThemeController({
  config:THEME_CONFIG, window, document,
  storage:{getItem:key=>localStorage.getItem(key),setItem:(key,value)=>localStorage.setItem(key,value)},
  onChange:snapshot=>store.commit('SET_APPEARANCE',snapshot),
});
const initialAppearance = themeController.getSnapshot();

const store = createStore({
  state: {
    user: null,
    token: localStorage.getItem('token') || '',
    
    theme: initialAppearance.theme,
    appearance: initialAppearance.appearance,
    
    loading: false,
    error: null
  },
  
  getters: {
    isLoggedIn: state => !!state.token,
    
    userInfo: state => state.user,
    
    currentTheme: state => state.theme,
    
    isDarkTheme: state => state.theme === 'dark'
  },
  
  mutations: {
    SET_USER(state, user) {
      state.user = user;
    },
    
    SET_TOKEN(state, token) {
      state.token = token;
      localStorage.setItem('token', token);
    },
    
    CLEAR_USER(state) {
      state.user = null;
      state.token = '';
      localStorage.removeItem('token');
      localStorage.removeItem('userInfo');
    },
    
    SET_APPEARANCE(state, snapshot) {
      state.theme = snapshot.theme;
      state.appearance = snapshot.appearance;
    },
    
    SET_LOADING(state, status) {
      state.loading = status;
    },
    
    SET_ERROR(state, error) {
      state.error = error;
    }
  },
  
  actions: {
    login({ commit }, token) {
      commit('SET_TOKEN', token);
    },
    
    logout({ commit }) {
      commit('CLEAR_USER');
      try {
        if (typeof forceLogout === 'function') {
          forceLogout();
        }
      } catch (error) {
        console.error('在Store中调用forceLogout失败:', error);
      }
    },
    
    setUser({ commit }, user) {
      commit('SET_USER', user);
      localStorage.setItem('userInfo', JSON.stringify(user));
    },
    
    toggleTheme() {
      themeController.toggleTheme();
    },
    
    initUserInfo({ commit }) {
      const userInfo = localStorage.getItem('userInfo');
      if (userInfo) {
        try {
          commit('SET_USER', JSON.parse(userInfo));
        } catch (err) {
          console.error('解析用户信息失败:', err);
          localStorage.removeItem('userInfo');
        }
      }
    }
  },
  
  modules: {
  }
}); 

export default store;

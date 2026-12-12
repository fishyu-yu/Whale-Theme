import artwork from '@/assets/images/whale-immersive-hero.jpg';
import logo from '@/assets/images/whale-logo.svg';

// Run before importing the router or API modules: both read EZ_CONFIG at import time.
export function configureWhale(base) {
  const saved = window.WHALE_THEME_CONFIG || {};
  const site = window.WHALE_SITE || {};
  const brand = saved.brand_name || site.title || 'Whale Network';
  const appearance = ['system','light','dark'].includes(saved.appearance) ? saved.appearance : 'dark';
  const initialTheme = appearance === 'system' ? (window.matchMedia?.('(prefers-color-scheme: dark)')?.matches ? 'dark' : 'light') : appearance;
  base.PANEL_TYPE = 'Xboard';
  base.API_MIDDLEWARE_ENABLED = false;
  base.API_MIDDLEWARE_URL = '';
  base.API_MIDDLEWARE_KEY = '';
  base.API_CONFIG.urlMode = saved.api_base && saved.api_base !== '/api/v1' ? 'static' : 'auto';
  base.API_CONFIG.staticBaseUrl = saved.api_base || '/api/v1';
  Object.assign(base.SITE_CONFIG, {
    siteName: brand, siteDescription: '连接世界，从容一点。',
    copyright: saved.copyright || `© ${new Date().getFullYear()} ${brand}. All rights reserved.`,
    showLogo: true, logoUrl: saved.logo_url || site.logo || logo,
  });
  Object.assign(base.DEFAULT_CONFIG, { primaryColor: initialTheme === 'dark' ? '#fafafa' : '#171717', defaultTheme: initialTheme, defaultAppearance: appearance, enableLandingPage: true });
  base.SITE_CONFIG.landingText = { ...base.SITE_CONFIG.landingText,
    'zh-CN': '连接世界，从容一点。', 'en-US': 'A simpler way to connect.',
  };
  base.AUTH_CONFIG.autoAgreeTerms = false;
  base.AUTH_CONFIG.showThirdPartyLogin = false;
  base.AUTH_CONFIG.popup.enabled = false;
  base.AUTH_LAYOUT_CONFIG.layoutType = 'split';
  base.AUTH_LAYOUT_CONFIG.splitLayout.leftContent.backgroundImage = artwork;
  base.AUTH_LAYOUT_CONFIG.splitLayout.leftContent.siteName.color = 'black';
  base.AUTH_LAYOUT_CONFIG.splitLayout.leftContent.greeting.color = 'white';
  base.SHOP_CONFIG.showPlanFeatureCards = false;
  base.SHOP_CONFIG.enableDiscountCalculation = false;
  base.SHOP_CONFIG.popup.enabled = false;
  base.DASHBOARD_CONFIG.showCheckIn = false;
  base.DASHBOARD_CONFIG.showUserEmail = true;
  base.CUSTOMER_SERVICE_CONFIG.enabled = false;
  base.TICKET_CONFIG.isImageHosting = false;
  base.TICKET_CONFIG.imgbbApiKey = '';
  base.TICKET_CONFIG.popup.enabled = false;
  base.THEME_CONFIG = {
    defaultTheme: base.DEFAULT_CONFIG.defaultTheme,
    defaultAppearance: appearance,
    light: {
      primaryColor: '#171717', primaryColorRgb: '23, 23, 23', primaryColorHover: '#404040',
      backgroundColor: '#f5f5f5', cardBackground: '#ffffff', textColor: '#171717',
      secondaryTextColor: '#525252', borderColor: 'rgba(0,0,0,0.12)', shadowColor: 'rgba(0,0,0,0.06)',
    },
    dark: {
      primaryColor: '#fafafa', primaryColorRgb: '250, 250, 250', primaryColorHover: '#d6d3d1',
      backgroundColor: '#0a0a0a', cardBackground: '#171717', textColor: '#fafafa',
      secondaryTextColor: '#a3a3a3', borderColor: 'rgba(255,255,255,0.12)', shadowColor: 'rgba(0,0,0,0.2)',
    },
  };
  base.WHALE_CONFIG = {
    noticeTitle: saved.dashboard_notice || '好的连接，让一切更简单。',
    noticeText: saved.dashboard_notice_text || '你的订阅、用量与账户信息，在这里一目了然。',
    supportUrl: /^https?:\/\//i.test(saved.support_url || '') ? saved.support_url : '',
  };
  return base;
}

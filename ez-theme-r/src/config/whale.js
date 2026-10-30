import artwork from '@/assets/images/whale-network.svg';
import logo from '@/assets/images/whale-logo.svg';

// Run before importing the router or API modules: both read EZ_CONFIG at import time.
export function configureWhale(base) {
  const saved = window.WHALE_THEME_CONFIG || {};
  const site = window.WHALE_SITE || {};
  const brand = saved.brand_name || site.title || 'Whale Network';
  const appearance = ['light','dark'].includes(saved.appearance) ? saved.appearance : 'system';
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
  Object.assign(base.DEFAULT_CONFIG, { primaryColor: '#17191c', defaultTheme: initialTheme, defaultAppearance: appearance, enableLandingPage: true });
  base.SITE_CONFIG.landingText = { ...base.SITE_CONFIG.landingText,
    'zh-CN': '连接世界，从容一点。', 'en-US': 'A simpler way to connect.',
  };
  base.AUTH_CONFIG.autoAgreeTerms = false;
  base.AUTH_CONFIG.showThirdPartyLogin = false;
  base.AUTH_CONFIG.popup.enabled = false;
  base.AUTH_LAYOUT_CONFIG.layoutType = 'split';
  base.AUTH_LAYOUT_CONFIG.splitLayout.leftContent.backgroundImage = artwork;
  base.AUTH_LAYOUT_CONFIG.splitLayout.leftContent.siteName.color = 'black';
  base.AUTH_LAYOUT_CONFIG.splitLayout.leftContent.greeting.color = 'black';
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
    light: { primaryColor: '#17191c', primaryColorRgb: '23, 25, 28', primaryColorHover: '#363a40', backgroundColor: '#ffffff', cardBackground: '#ffffff', textColor: '#17191c', secondaryTextColor: '#85888e', borderColor: '#eceef0', shadowColor: 'rgba(0,0,0,0.025)' },
    dark: { primaryColor: '#f0f1f3', primaryColorRgb: '240, 241, 243', primaryColorHover: '#d6d9df', backgroundColor: '#121416', cardBackground: '#191c1f', textColor: '#f0f1f3', secondaryTextColor: '#9ca1a8', borderColor: '#2c3035', shadowColor: 'rgba(0,0,0,0.1)' },
  };
  base.WHALE_CONFIG = {
    noticeTitle: saved.dashboard_notice || '好的连接，让一切更简单。',
    noticeText: saved.dashboard_notice_text || '你的订阅、用量与账户信息，在这里一目了然。',
    supportUrl: /^https?:\/\//i.test(saved.support_url || '') ? saved.support_url : '',
    artwork,
  };
  return base;
}

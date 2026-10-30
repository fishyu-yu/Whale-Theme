import { previewFetch } from './fixtures.mjs';
import { installPreviewCaptcha } from './captcha-demo.mjs';
window.MESL_IS_PREVIEW = true;
window.MESL_PREVIEW_FETCH = previewFetch;
window.MESL_SITE = { title: 'Whale Network', logo: '', description: '全球网络，重新定义' };
try { window.MESL_CONFIG = { landing_recommended_plan: '2', ...JSON.parse(localStorage.getItem('mesl.preview-config') || '{}') }; } catch { window.MESL_CONFIG = { landing_recommended_plan: '2' }; }
installPreviewCaptcha();
await import('../src/app.mjs');

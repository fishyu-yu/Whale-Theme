import disableDevtool from "disable-devtool";

const isProd = process.env.NODE_ENV === "production";
const enableConfigJS = process.env.VUE_APP_CONFIGJS == "true";
const enableAntiDebugging = process.env.VUE_APP_DEBUGGING == "true";

(async () => {
  try {
    if (!isProd || !enableConfigJS) {
      const res = await import('./config/index.js');
      if (typeof window !== 'undefined') {
        const { configureWhale } = await import("./config/whale");
        window.EZ_CONFIG = configureWhale(res.config || res.default || res);
      }
    }
    
    // 反调试逻辑
    if (isProd && enableAntiDebugging) {
      disableDevtool()
    }
    
    // ⚠️ 确保在 config 加载后再初始化应用
    if (process.env.NODE_ENV === 'development' && new URLSearchParams(location.search).get('demo') === '1') await import('@whale-preview');
    await import('./appInit.js');
  } catch (error) {
    console.error(error);
  }
})();


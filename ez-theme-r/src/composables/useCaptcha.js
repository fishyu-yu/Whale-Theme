import { onBeforeUnmount, onDeactivated } from 'vue';
import { requestCaptcha, resolveCaptchaConfig } from '@/utils/captchaChallenge.js';

export function useCaptcha(config, fallbackType) {
  let controller;
  const cancel = () => controller?.abort();
  onBeforeUnmount(cancel);
  onDeactivated(cancel);
  return action => {
    controller = new AbortController();
    return requestCaptcha({ ...resolveCaptchaConfig(config, fallbackType), action, signal: controller.signal });
  };
}

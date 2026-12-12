<template>

  <div class="auth-container">

    <!-- 域名授权验证提示 -->


    <!-- 背景装饰 -->

    <div class="background-decoration">

      <div class="floating-ball ball-1"></div>

      <div class="floating-ball ball-2"></div>

      <div class="floating-ball ball-3"></div>

    </div>


    <!-- 顶部工具栏：语言选择器和主题切换 -->

    <div class="top-toolbar">

      <ThemeToggle />

      <LanguageSelector />

    </div>


    <LiquidSurface class="auth-card">

      <div class="auth-header">

        <div class="auth-logo">

          <img

            :src="logoPath"

            alt="Logo"

            @error="handleLogoError"

            @click="goTo('/')"

          />

        </div>

        <h1 class="auth-title">{{ $t('auth.forgotPasswordTitle') }}</h1>

        <p class="auth-subtitle">{{ $t('auth.forgotPasswordSubtitle') }}</p>

      </div>


      <form class="auth-form" @submit.prevent="handleSubmit">

        <div class="form-group">

          <label for="email">{{ $t('common.email') }} <span class="required">*</span></label>

          <div class="input-with-icon">

            <IconMail class="input-icon" />

            <LiquidInput

              type="email"

              id="email"

              class-name="auth-glass-field"

              v-model="formData.email"

              :placeholder="$t('auth.emailPlaceholder')"

            />

          </div>

          <div v-if="errors.email" class="error-message">{{ errors.email }}</div>

        </div>


        <div class="form-group">

          <label for="verificationCode">{{ $t('common.verificationCode') }} <span class="required">*</span></label>

          <div class="input-with-button">

            <div class="input-with-icon verification-input">

              <IconCode class="input-icon" />

              <LiquidInput

                type="text"

                id="verificationCode"

                class-name="auth-glass-field"

                v-model="formData.verificationCode"

                :placeholder="$t('auth.codePlaceholder')"

              />

            </div>

            <button

              class="send-code-btn"

              @click="sendVerificationCode"

              :disabled="!isValidEmail(formData.email) || cooldown > 0 || loading || !configLoaded"

              type="button"

            >

              <IconSend v-if="cooldown === 0" class="icon-left" />

              <span>{{ cooldown > 0 ? `${cooldown}s` : $t('common.sendCode') }}</span>

            </button>

          </div>

          <div v-if="errors.verificationCode" class="error-message">{{ errors.verificationCode }}</div>

        </div>


        <div class="form-group">

          <label for="newPassword">{{ $t('auth.newPassword') }} <span class="required">*</span></label>

          <div class="input-with-icon">

            <IconLock class="input-icon" />

            <LiquidInput

              :type="showPassword ? 'text' : 'password'"

              id="newPassword"

              class-name="auth-glass-field"

              v-model="formData.newPassword"

              :placeholder="$t('auth.newPasswordPlaceholder')"

            />

            <div class="password-toggle" @click="showPassword = !showPassword">

              <IconEye v-if="!showPassword" />

              <IconEyeOff v-else />

            </div>

          </div>

          <div v-if="errors.newPassword" class="error-message">{{ errors.newPassword }}</div>

        </div>


        <div class="form-group">

          <label for="confirmPassword">{{ $t('common.confirmPassword') }} <span class="required">*</span></label>

          <div class="input-with-icon">

            <IconLock class="input-icon" />

            <LiquidInput

              :type="showConfirmPassword ? 'text' : 'password'"

              id="confirmPassword"

              class-name="auth-glass-field"

              v-model="formData.confirmPassword"

              :placeholder="$t('auth.confirmPasswordPlaceholder')"

            />

            <div class="password-toggle" @click="showConfirmPassword = !showConfirmPassword">

              <IconEye v-if="!showConfirmPassword" />

              <IconEyeOff v-else />

            </div>

          </div>

          <div v-if="errors.confirmPassword" class="error-message">{{ errors.confirmPassword }}</div>

        </div>


        <LiquidButton
          class="auth-submit"
          type="submit"
          variant="filled"
          :label="$t(loading ? 'common.loading' : 'common.resetPassword')"
          :disabled="loading || !formData.email || !formData.verificationCode || !formData.newPassword || !formData.confirmPassword || !configLoaded"
        />

      </form>


      <div class="auth-footer">

        <div class="auth-divider">

          <span class="auth-divider-text">{{ $t('auth.rememberPassword') }}</span>

        </div>


        <router-link to="/login" class="btn btn-secondary btn-block">

          {{ $t('common.login') }}

        </router-link>

      </div>

    </LiquidSurface>


    <!-- 验证码弹窗 -->


    <!-- 自定义弹窗 -->

    <AuthPopup

      :show-popup="showAuthPopup"

      :title="authPopupConfig.title"

      :content="authPopupConfig.content"

      :cooldown-hours="authPopupConfig.cooldownHours"

      :close-wait-seconds="authPopupConfig.closeWaitSeconds"

      @close="handleAuthPopupClose"

    />

  </div>

</template>


<script>
import LiquidSurface from '@/components/liquid/LiquidSurface.vue';
import LiquidButton from '@/components/liquid/LiquidButton.vue';
import LiquidInput from '@/components/liquid/LiquidInput.vue';

import { reactive, ref, onMounted } from 'vue';
import { useCaptcha } from '@/composables/useCaptcha';
import { isCaptchaCancel } from '@/utils/captchaChallenge.js';

import { useRouter } from 'vue-router';

import { useI18n } from 'vue-i18n';

import ThemeToggle from '@/components/common/ThemeToggle.vue';

import LanguageSelector from '@/components/common/LanguageSelector.vue';

import { isValidEmail } from '@/utils/validators';

import { useToast } from '@/composables/useToast';

import IconMail from '@/components/icons/IconMail.vue';

import IconCode from '@/components/icons/IconCode.vue';

import IconLock from '@/components/icons/IconLock.vue';


import IconSend from '@/components/icons/IconSend.vue';

import IconEye from '@/components/icons/IconEye.vue';

import IconEyeOff from '@/components/icons/IconEyeOff.vue';

import { resetPassword, sendEmailVerify, checkLoginStatus, getWebsiteConfig } from '@/api/auth';


import DomainAuthAlert from '@/components/common/DomainAuthAlert.vue';

import { CAPTCHA_CONFIG, AUTH_CONFIG } from '@/utils/baseConfig';

import AuthPopup from '@/components/auth/AuthPopup.vue';

import { shouldShowAuthPopup } from '@/utils/authPopupState';
import { useNavigator } from "@/composables/useNavigator";


export default {

  name: 'ForgotPasswordView',

  components: {
    LiquidSurface,
    LiquidButton,
    LiquidInput,

    ThemeToggle,

    LanguageSelector,

    IconMail,

    IconCode,

    IconLock,


    IconSend,

    IconEye,

    IconEyeOff,

    DomainAuthAlert,

    AuthPopup

  },

  setup() {

    const router = useRouter();

    const { t } = useI18n();

    const { showToast } = useToast();

    const { goTo } = useNavigator()


    const loading = ref(false);

    const cooldown = ref(0);

    const configLoaded = ref(false);


    const showAuthPopup = ref(false);

    const authPopupConfig = reactive({

      title: AUTH_CONFIG.popup?.title || '',

      content: AUTH_CONFIG.popup?.content || '',

      cooldownHours: AUTH_CONFIG.popup?.cooldownHours || 24,

      closeWaitSeconds: AUTH_CONFIG.popup?.closeWaitSeconds || 0

    });


    const handleAuthPopupClose = () => {

      showAuthPopup.value = false;

    };


    const logoPath = ref('./images/logo.png');

    const handleLogoError = () => {

      logoPath.value = '/images/logo.png';

    };


    const config = reactive({

      is_email_verify: 1,

      is_recaptcha: 0,

      recaptcha_site_key: ''

    });
    const verifyCaptcha = useCaptcha(config, CAPTCHA_CONFIG.captchaType);


    const formData = reactive({

      email: '',

      verificationCode: '',

      newPassword: '',

      confirmPassword: ''

    });


    const errors = reactive({

      email: '',

      verificationCode: '',

      newPassword: '',

      confirmPassword: ''

    });


    const showPassword = ref(false);

    const showConfirmPassword = ref(false);


    const fetchWebsiteConfig = async () => {

      try {

        const response = await getWebsiteConfig();

        if (response && response.data) {

          Object.assign(config, response.data);


          configLoaded.value = true;


          showAuthPopup.value = shouldShowAuthPopup(AUTH_CONFIG.popup);

        }

      } catch (error) {

        showToast(t('messages.configLoadFailed'), 'error');

      }

    };


    const sendVerificationCode = async () => {
      if (loading.value || !configLoaded.value || cooldown.value > 0) return;
      errors.email = '';
      if (!formData.email) {
        errors.email = t('auth.emailRequired');
        return;
      }
      if (!isValidEmail(formData.email)) {
        errors.email = t('auth.emailInvalid');
        return;
      }
      loading.value = true;
      try {
        const sendData = { email: formData.email, isForgetPassword: true };
        Object.assign(sendData, await verifyCaptcha('send_email_verify'));
        const response = await sendEmailVerify(sendData);
        if (!response || response.data !== true) throw new Error(response?.message || t('auth.sendCodeFailed'));
        startCooldown();
        showToast(response.message || t('auth.codeSent'), 'success');
        if (AUTH_CONFIG.verificationCode?.showCheckSpamTip) {
          setTimeout(() => showToast(t('auth.checkSpam'), 'info'), AUTH_CONFIG.verificationCode.checkSpamTipDelay || 1000);
        }
      } catch (error) {
        if (!isCaptchaCancel(error)) showToast(error.response?.message || error.message || t('auth.sendCodeFailed'), 'error');
      } finally {
        loading.value = false;
      }
    };


    const startCooldown = () => {

      cooldown.value = 60;

      const timer = setInterval(() => {

        cooldown.value--;

        if (cooldown.value <= 0) {

          clearInterval(timer);

        }

      }, 1000);

    };


    const handleSubmit = async () => {
      if (loading.value || !configLoaded.value) return;

      errors.email = '';

      errors.verificationCode = '';

      errors.newPassword = '';

      errors.confirmPassword = '';


      let isValid = true;


      if (!formData.email) {

        errors.email = t('auth.emailRequired');

        isValid = false;

      } else if (!isValidEmail(formData.email)) {

        errors.email = t('auth.emailInvalid');

        isValid = false;

      }


      if (!formData.verificationCode) {

        errors.verificationCode = t('auth.codeRequired');

        isValid = false;

      }


      if (!formData.newPassword) {

        errors.newPassword = t('auth.passwordRequired');

        isValid = false;

      } else if (formData.newPassword.length < 8) {

        errors.newPassword = t('auth.passwordTooShort');

        isValid = false;

      }


      if (!formData.confirmPassword) {

        errors.confirmPassword = t('auth.confirmPasswordRequired');

        isValid = false;

      } else if (formData.newPassword !== formData.confirmPassword) {

        errors.confirmPassword = t('auth.passwordsDoNotMatch');

        isValid = false;

      }


      if (!isValid) return;


      try {

        loading.value = true;


        const resetData = {

          email: formData.email,

          password: formData.newPassword,

          email_code: parseInt(formData.verificationCode)

        };


        const response = await resetPassword(resetData);


        if (response.data === true) {

          showToast(response.message || t('auth.passwordResetSuccess'), 'success');


          router.push('/login');

        } else {

          throw new Error(response.message || t('auth.passwordResetFailed'));

        }

      } catch (error) {

        showToast(error.response?.message || error.message || t('auth.passwordResetFailed'), 'error');

      } finally {

        loading.value = false;

      }

    };


    onMounted(() => {


      fetchWebsiteConfig();


      const urlParams = new URLSearchParams(window.location.search);

      const isJustLoggedOut = urlParams.get('logout') === 'true';


      if (isJustLoggedOut) {

        showToast(t('auth.logoutSuccess'), 'success');


        if (window.history && window.history.replaceState) {

          const newUrl = window.location.href.replace('?logout=true', '').replace('&logout=true', '');

          window.history.replaceState({}, document.title, newUrl);

        }


        return;

      }


      try {

        if (window._isLoggingOut === true) {

          return;

        }


        const loginStatus = checkLoginStatus();


        if (loginStatus) {

          showToast(t('auth.alreadyLoggedIn'), 'info');

          setTimeout(() => {

            router.push('/dashboard');

          }, 500);

        }

      } catch (error) {

      }

    });


    return {
      formData,
      errors,
      loading,
      cooldown,
      sendVerificationCode,
      handleSubmit,
      isValidEmail,
      showPassword,
      showConfirmPassword,
      logoPath,
      handleLogoError,
      config,
      showAuthPopup,
      authPopupConfig,
      handleAuthPopupClose,
      goTo,
      configLoaded
    };

  }

};

</script>


<style lang="scss" scoped>

.top-toolbar {

  position: fixed;

  top: 20px;

  right: 20px;

  display: flex;

  gap: 10px;

  z-index: 10;

}


.required {

  color: #ff4d4f;

  margin-left: 4px;

  font-size: 16px;

  vertical-align: middle;

}


.input-with-icon {

  position: relative;

  width: 100%;


  .input-icon {

    position: absolute;

    left: 12px;

    top: 50%;

    transform: translateY(-50%);

    color: var(--secondary-text-color);

    width: 20px;

    height: 20px;

  }


  .password-toggle {

    position: absolute;

    right: 12px;

    top: 50%;

    transform: translateY(-50%);

    color: var(--secondary-text-color);

    cursor: pointer;

    padding: 4px;

    display: flex;

    align-items: center;

    justify-content: center;

    transition: color 0.2s ease;


    &:hover {

      color: var(--theme-color);

    }

  }


  .form-control {

    padding-left: 40px;

    height: 45px;

    border-radius: 8px;

    border: 1px solid var(--input-border-color, transparent);

    background-color: var(--input-bg-color, #f9f9f9);

    transition: all 0.3s ease;

    color: var(--primary-text-color);


    &[type="password"],

    &[type="text"] {

      padding-right: 40px;

    }


    &:focus {

      outline: none;

      border-color: var(--theme-color);

      box-shadow: 0 0 0 2px var(--primary-color-focus);

      background-color: var(--input-focus-bg-color, #fff);

    }


    &::placeholder {

      color: var(--placeholder-color, #aaa);

    }

  }

}


.input-with-button {

  display: flex;

  align-items: stretch;

  height: 45px;

  width: 100%;


  .verification-input {

    flex: 1;


    .form-control {

      border-top-right-radius: 0;

      border-bottom-right-radius: 0;

      height: 100%;

    }

  }


  .send-code-btn {

    border-top-left-radius: 0;

    border-bottom-left-radius: 0;

    border-top-right-radius: 8px;

    border-bottom-right-radius: 8px;

    padding: 0 15px;

    min-width: 100px;

    white-space: nowrap;

    font-size: 0.875rem;

    border: none;

    background-color: var(--theme-color) !important;

    color: var(--btn-text-color, #fff) !important;

    margin: 0;

    height: 100%;

    display: flex;

    align-items: center;

    justify-content: center;

    cursor: pointer;

    transition: background-color 0.3s, opacity 0.3s, transform 0.3s;


    &:hover:not(:disabled) {

      background-color: var(--primary-color-hover) !important;

      transform: translateY(-2px);

    }


    &:disabled {

      opacity: 0.6;

      cursor: not-allowed;

      transform: translateY(0);

    }


    &:not(:disabled) {

      transform: translateY(0);

      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.1);


      &:hover {

        transform: translateY(-2px);

        box-shadow: 0 4px 10px rgba(0, 0, 0, 0.15);

      }

    }


    .icon-left {

      margin-right: 5px;

    }

  }

}


.btn {

  height: 45px;

  border-radius: 8px;

  transition: all 0.3s;

  display: flex;

  align-items: center;

  justify-content: center;


  &.btn-primary {

    background-color: var(--theme-color);

    border: none;

    color: var(--btn-text-color, #fff);

    font-weight: 600;


    &:hover:not(:disabled) {

      background-color: var(--primary-color-hover);

    }


    &:disabled {

      opacity: 0.6;

      cursor: not-allowed;

    }


    .icon-right {

      margin-left: 8px;

    }

  }

}


@keyframes modalFadeIn {

  from { opacity: 0; }

  to { opacity: 1; }

}


@keyframes modalFadeOut {

  from { opacity: 1; }

  to { opacity: 0; }

}


@keyframes modalSlideIn {

  from { transform: translateY(20px); opacity: 0; }

  to { transform: translateY(0); opacity: 1; }

}


@keyframes modalSlideOut {

  from { transform: translateY(0); opacity: 1; }

  to { transform: translateY(20px); opacity: 0; }

}


.auth-footer {

  margin-top: 24px;


  a.btn {

    display: flex !important;

    align-items: center !important;

    justify-content: center !important;

    text-decoration: none;

    height: 45px !important;

    line-height: normal !important;

  }

}


.forgot-password, .auth-footer a, a {

  color: var(--theme-color);

  font-size: 0.875rem;

  text-decoration: none;

  transition: color 0.3s, opacity 0.3s, transform 0.3s;

  position: relative;

  display: inline-block;


  &:hover {

    opacity: 0.8;

    transform: translateY(-1px);

  }

}


.btn.btn-secondary.btn-block {

  height: 45px !important;

  display: flex !important;

  align-items: center !important;

  justify-content: center !important;

  line-height: normal !important;

  color: var(--text-color) !important;

  border: 1px solid var(--border-color) !important;

  background-color: transparent !important;

  transition: all 0.3s ease !important;


  &:hover {

    border-color: var(--theme-color) !important;

    background-color: rgba(var(--theme-color-rgb), 0.05) !important;

    color: var(--theme-color) !important;

    -webkit-text-fill-color: var(--theme-color) !important;

    background-image: none !important;

  }

}


@media (max-width: 576px) {

  .auth-card {

    padding: 1.5rem;

  }


  .auth-header {

    .auth-logo img {

      height: 50px;

    }


    .auth-title {

      font-size: 1.5rem;

    }

  }

}


@media (min-width: 576px) and (max-width: 992px) {

  .auth-container {

    padding: 2rem;

  }

}


.dark-theme {

  .input-with-icon {

    .input-icon {

      color: var(--secondary-text-color);

    }


    .form-control {

      background-color: var(--input-bg-color, #333);

      border-color: var(--input-border-color, #444);


      &:focus {

        background-color: var(--input-focus-bg-color, #3a3a3a);

        border-color: var(--theme-color);

      }


      &::placeholder {

        color: var(--placeholder-color, #777);

      }

    }

  }


  .input-with-button {

    .send-code-btn {

      background-color: var(--theme-color);


      &:hover:not(:disabled) {

        background-color: var(--primary-color-hover);

      }

    }

  }


  .btn-primary {

    background-color: var(--theme-color);


    &:hover:not(:disabled) {

      background-color: var(--primary-color-hover);

    }

  }

}


.loading-wrapper {

  display: flex;

  align-items: center;

  justify-content: center;

  gap: 8px;

  transition: all 0.3s ease;


  svg {

    display: none;

  }


  &::before {

    content: "";

    width: 16px;

    height: 16px;

    border: 2px solid rgba(255, 255, 255, 0.3);

    border-radius: 50%;

    border-top-color: white;

    animation: spin 1s linear infinite;

    margin-right: 8px;

  }


  span {

    display: inline-block;

    animation: pulse 1.5s infinite ease-in-out;

  }

}


@keyframes pulse {

  0%, 100% { opacity: 1; }

  50% { opacity: 0.7; }

}


@keyframes spin {

  from { transform: rotate(0deg); }

  to { transform: rotate(360deg); }

}


.auth-logo {

  margin-bottom: 1.5rem;

  text-align: center;


  img {

    width: 60px;

    height: 60px;

    min-width: 60px;

    min-height: 60px;

    border-radius: 12px;

    object-fit: cover;

    cursor: pointer;

    user-select: none;

  }

}

</style>

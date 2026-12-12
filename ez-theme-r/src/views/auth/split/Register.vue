<template>

  <div class="register-view-container">

    <div class="auth-split-container">

      <!-- 域名授权验证提示 -->


      <!-- 左侧背景区域 -->

      <div class="auth-split-left" :style="leftSideStyles">

        <div class="left-content-overlay"></div>

        <router-link class="site-name" v-if="showSiteName" :class="siteNameColorClass" to="/landing" aria-label="返回首页">

          <BrandLogo :src="SITE_CONFIG.logoUrl" />{{ SITE_CONFIG.siteName }}

        </router-link>

        <div class="greeting-text" v-if="showGreeting" :class="greetingColorClass">

          {{ greetingMessage }}

        </div>

      </div>


      <!-- 右侧表单区域 -->

      <div class="auth-split-right">

        <!-- 顶部工具栏：语言选择器和主题切换 -->

        <div class="top-toolbar"><AuthPreferences /></div>


        <div class="auth-form-container" v-if="configLoading">

          <div class="loading-container">

            <div class="loading-spinner"></div>

            <p class="">{{ $t('common.loading') }}</p>

          </div>

        </div>


        <LiquidSurface class="auth-form-container" v-else>

          <div class="auth-header">

            <router-link class="auth-logo" to="/landing" aria-label="返回首页">

              <BrandLogo :src="SITE_CONFIG.logoUrl" />

            </router-link>

            <h1 class="auth-title">{{ $t('auth.registerTitle') }}</h1>

            <p class="auth-subtitle">{{ config.app_description || $t('auth.registerSubtitle') }}</p>

          </div>


          <form class="auth-form" @submit.prevent="handleRegister">

            <div class="form-group">

              <label for="email" class="form-label">{{ $t('common.email') }} <span class="required">*</span></label>


              <!-- 有邮箱白名单的情况 -->

              <div class="input-with-suffix" v-if="config.email_whitelist_suffix && config.email_whitelist_suffix.length > 0">

                <div class="input-with-icon email-prefix">

                  <IconMail class="input-icon" />

                  <input

                    type="text"

                    id="emailPrefix"

                    class="form-control"

                    v-model="emailPrefix"

                    :placeholder="$t('auth.emailPrefixPlaceholder')"

                    @input="handleEmailPrefixChange"

                    :disabled="codeSent"

                    required

                  />

                </div>

                <div class="email-suffix-separator">@</div>

                <div class="email-suffix" @click="toggleSuffixDropdown" :class="{ disabled: codeSent }">

                  <div class="suffix-text">{{ selectedSuffix }}</div>

                  <IconChevronDown class="suffix-icon" :class="{ 'rotate-180': showSuffixDropdown }" />


                  <div class="suffix-dropdown" v-if="showSuffixDropdown">
                    <LiquidList :selected="selectedSuffix">
                      <button
                        type="button"
                        :data-liquid-option="suffix"
                        :aria-pressed="suffix === selectedSuffix"
                        v-for="suffix in config.email_whitelist_suffix"
                        :key="suffix"
                        class="suffix-option"
                        :class="{ active: suffix === selectedSuffix }"
                        @click.stop="selectSuffix(suffix)"
                      >{{ suffix }}</button>
                    </LiquidList>
                  </div>

                </div>

              </div>


              <!-- 无邮箱白名单的情况 -->

              <div class="input-with-icon" v-else>

                <IconMail class="input-icon" />

                <LiquidInput

                  type="email"

                  id="email"

                  class-name="auth-glass-field"

                  v-model="formData.email"

                  :placeholder="$t('auth.emailPlaceholder')"

                  :disabled="codeSent"

                  required

                />

              </div>

              <span v-if="errors.email" class="error-message">{{ errors.email }}</span>

            </div>


            <!-- 验证码输入框 (仅当is_email_verify为1时显示) -->

            <div class="form-group" v-if="config.is_email_verify === 1">

              <label for="verificationCode" class="form-label">{{ $t('common.verificationCode') }} <span class="required">*</span></label>

              <div class="input-with-button">

                <div class="input-with-icon verification-input">

                  <IconCode class="input-icon" />

                  <LiquidInput

                    type="text"

                    id="verificationCode"

                    class-name="auth-glass-field"

                    v-model="formData.verificationCode"

                    :placeholder="$t('auth.codePlaceholder')"

                    required

                  />

                </div>

                <button

                  type="button"

                  class="send-code-btn"

                  @click="sendVerificationCode"

                  :disabled="!isValidEmail(formData.email) || cooldown > 0 || loading || !configLoaded"

                >

                  <IconSend v-if="cooldown === 0" class="icon-left" />

                  <span v-if="cooldown > 0" class="">{{ cooldown }}s</span>

                  <span v-else class="">{{ $t('common.sendCode') }}</span>

                </button>

              </div>

              <span v-if="errors.verificationCode" class="error-message">{{ errors.verificationCode }}</span>

            </div>


            <div class="form-group">

              <label for="password" class="form-label">{{ $t('common.password') }} <span class="required">*</span></label>

              <div class="input-with-icon">

                <IconLock class="input-icon" />

                <LiquidInput

                  :type="showPassword ? 'text' : 'password'"

                  id="password"

                  class-name="auth-glass-field"

                  v-model="formData.password"

                  :placeholder="$t('auth.passwordPlaceholder')"

                  required

                />

                <div class="password-toggle" @click="showPassword = !showPassword">

                  <IconEye v-if="!showPassword" />

                  <IconEyeOff v-else />

                </div>

              </div>

              <span v-if="errors.password" class="error-message">{{ errors.password }}</span>

            </div>


            <div class="form-group">

              <label for="confirmPassword" class="form-label">{{ $t('common.confirmPassword') }} <span class="required">*</span></label>

              <div class="input-with-icon">

                <IconLock class="input-icon" />

                <LiquidInput

                  :type="showConfirmPassword ? 'text' : 'password'"

                  id="confirmPassword"

                  class-name="auth-glass-field"

                  v-model="formData.confirmPassword"

                  :placeholder="$t('auth.confirmPasswordPlaceholder')"

                  required

                />

                <div class="password-toggle" @click="showConfirmPassword = !showConfirmPassword">

                  <IconEye v-if="!showConfirmPassword" />

                  <IconEyeOff v-else />

                </div>

              </div>

              <span v-if="errors.confirmPassword" class="error-message">{{ errors.confirmPassword }}</span>

            </div>


            <!-- 邀请码输入框 (显示在所有情况下，但根据is_invite_force决定是否必填) -->

            <div class="form-group">

              <label for="inviteCode" class="form-label">

                {{ $t('auth.inviteCode') }}

                <span class="required" v-if="config.is_invite_force === 1">*</span>

                <span class="optional" v-else>{{ $t('common.optional') }}</span>

              </label>

              <div class="input-with-icon">

                <IconTicket class="input-icon" />

                <LiquidInput

                  type="text"

                  id="inviteCode"

                  class-name="auth-glass-field"

                  v-model="formData.inviteCode"

                  :placeholder="$t('auth.inviteCodePlaceholder')"

                  :required="config.is_invite_force === 1"

                  :disabled="inviteCodeFromUrl"

                  :readonly="inviteCodeFromUrl"

                />

              </div>

              <span v-if="errors.inviteCode" class="error-message">{{ errors.inviteCode }}</span>

            </div>


            <!-- 验证码组件 -->


            <div class="form-group agreement-checkbox">

              <label class="checkbox-container">

                <input type="checkbox" v-model="formData.agreeTerms" />

                <span class="checkmark"></span>

                <span class="checkbox-label">

                  {{ $t('auth.agreeToTerms') }}

                  <a :href="config.tos_url || '#'" target="_blank" class="">{{ $t('auth.termsOfService') }}</a>

                  <span class="required">*</span>

                </span>

              </label>

              <span v-if="errors.agreeTerms" class="error-message">{{ errors.agreeTerms }}</span>

            </div>


            <div class="form-group">

              <LiquidButton
                class="auth-submit"
                type="submit"
                variant="filled"
                :label="$t(loading ? 'common.loading' : 'auth.createAccount')"
                :disabled="loading || !formData.agreeTerms || !configLoaded"
              />

            </div>

          </form>


          <div class="auth-footer">

            <template v-if="AUTH_CONFIG.showThirdPartyLogin">
            <div class="auth-divider">
              <span class="auth-divider-text">{{ $t('auth.thirdPartyLogin') }}</span>
            </div>

            <ThirdPartyLogin :config="config" />
            </template>

            <div class="auth-divider">

              <span class="auth-divider-text">{{ $t('auth.alreadyHaveAccount') }}</span>

            </div>


            <router-link to="/login" class="btn btn-secondary btn-block">

              {{ $t('common.login') }}

            </router-link>

          </div>

        </LiquidSurface>

      </div>

    </div>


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
import LiquidList from '@/components/liquid/LiquidList.vue';
import LiquidSurface from '@/components/liquid/LiquidSurface.vue';
import LiquidButton from '@/components/liquid/LiquidButton.vue';
import LiquidInput from '@/components/liquid/LiquidInput.vue';

import { reactive, ref, onMounted, onBeforeUnmount, computed } from 'vue';
import { useCaptcha } from '@/composables/useCaptcha';
import { isCaptchaCancel } from '@/utils/captchaChallenge.js';

import { useRouter } from 'vue-router';

import { useI18n } from 'vue-i18n';

import { useToast } from '@/composables/useToast';

import BrandLogo from '@/components/common/BrandLogo.vue';
import AuthPreferences from '@/components/auth/AuthPreferences.vue';

import { isValidEmail } from '@/utils/validators';

import IconMail from '@/components/icons/IconMail.vue';

import IconCode from '@/components/icons/IconCode.vue';

import IconLock from '@/components/icons/IconLock.vue';

import IconTicket from '@/components/icons/IconTicket.vue';

import IconSend from '@/components/icons/IconSend.vue';


import IconEye from '@/components/icons/IconEye.vue';

import IconEyeOff from '@/components/icons/IconEyeOff.vue';

import IconChevronDown from '@/components/icons/IconChevronDown.vue';

import { register, checkLoginStatus, getWebsiteConfig, sendEmailVerify } from '@/api/auth';


import DomainAuthAlert from '@/components/common/DomainAuthAlert.vue';

import { CAPTCHA_CONFIG, AUTH_LAYOUT_CONFIG, SITE_CONFIG, AUTH_CONFIG } from '@/utils/baseConfig';

import AuthPopup from '@/components/auth/AuthPopup.vue';

import { shouldShowAuthPopup } from '@/utils/authPopupState';

import { useNavigator } from "@/composables/useNavigator";

import ThirdPartyLogin from '../components/ThirdPartyLogin.vue';


const getTimeBasedGreeting = () => {

  const hour = new Date().getHours();


  if (hour >= 5 && hour < 12) {

    return 'Good Morning';

  } else if (hour >= 12 && hour < 18) {

    return 'Good Afternoon';

  } else if (hour >= 18 && hour < 22) {

    return 'Good Evening';

  } else {

    return 'Good Night';

  }

};


export default {

  name: 'RegisterView',

  components: {
    LiquidList,
    LiquidSurface,
    LiquidButton,
    LiquidInput,
    BrandLogo,

    AuthPreferences,

    IconMail,

    IconCode,

    IconLock,

    IconTicket,

    IconSend,


    IconEye,

    IconEyeOff,

    IconChevronDown,

    DomainAuthAlert,

    AuthPopup,

    ThirdPartyLogin,

  },

  setup() {

    const { t } = useI18n();

    const router = useRouter();

    const { showToast } = useToast();

    const { goTo } = useNavigator()


    const loading = ref(false);
    const configLoaded = ref(false);

    const configLoading = ref(false);

    const codeSent = ref(false);

    const cooldown = ref(0);

    const inviteCodeFromUrl = ref(false);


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


    // 监听来自验证窗口的消息
    const handleMessage = (event) => {
      console.log('收到消息:', event);
      // 验证消息来源
      if (event.origin !== window.location.origin) {
        console.log('消息来源不匹配:', event.origin, window.location.origin);
        return;
      }

      if (event.data && event.data.type === 'oauth_login_success') {
        console.log('收到OAuth登录成功消息:', event.data);
        const { token, is_admin, auth_data } = event.data.data;
        if (token) {
          localStorage.setItem('token', token);
          localStorage.setItem('is_admin', is_admin);
          localStorage.setItem('auth_data', auth_data);

          window.location.reload();
        }
      }
    };


    const leftSideStyles = computed(() => {

      const backgroundImage = AUTH_LAYOUT_CONFIG?.splitLayout?.leftContent?.backgroundImage || '';


      if (backgroundImage) {

        return {

          'background-image': `url(${backgroundImage})`,

          'background-position': 'center',

          'background-size': 'cover',

          'background-repeat': 'no-repeat'

        };

      } else {

        return { background: 'var(--theme-color)' };

      }

    });


    const showSiteName = computed(() => {

      return AUTH_LAYOUT_CONFIG?.splitLayout?.leftContent?.siteName?.show !== false;

    });


    const siteNameColorClass = computed(() => {

      const color = AUTH_LAYOUT_CONFIG?.splitLayout?.leftContent?.siteName?.color || 'white';

      return color.toLowerCase() === 'black' ? 'black' : 'white';

    });


    const config = reactive({

      tos_url: '',

      is_email_verify: 0,

      is_invite_force: 0,

      email_whitelist_suffix: [],

      is_recaptcha: 0,

      recaptcha_site_key: '',

      app_description: '',

      app_url: ''

    });
    const verifyCaptcha = useCaptcha(config, CAPTCHA_CONFIG.captchaType);


    const emailPrefix = ref('');

    const selectedSuffix = ref('');

    const showSuffixDropdown = ref(false);


    const formData = reactive({

      email: '',

      verificationCode: '',

      password: '',

      confirmPassword: '',

      inviteCode: '',

      agreeTerms: AUTH_CONFIG.autoAgreeTerms

    });


    const errors = reactive({

      email: '',

      verificationCode: '',

      password: '',

      confirmPassword: '',

      inviteCode: '',

      agreeTerms: ''

    });


    const showPassword = ref(false);

    const showConfirmPassword = ref(false);


    const fetchWebsiteConfig = async () => {

      try {

        if(window.EZ_CONFIG.API_CONFIG.showCheckBackend) {
          configLoading.value = true;
        }

        const response = await getWebsiteConfig();

        if (response && response.data) {

          Object.assign(config, response.data);
          configLoaded.value = true;


          if (Array.isArray(config.email_whitelist_suffix) && config.email_whitelist_suffix.length > 0) {

            selectedSuffix.value = config.email_whitelist_suffix[0];

          }


        }

      } catch (error) {

        showToast(t('messages.configLoadFailed'), 'error');

      } finally {

        configLoading.value = false;

      }

    };


    const handleClickOutside = (event) => {

      const suffixDropdown = document.querySelector('.email-suffix');

      if (suffixDropdown && !suffixDropdown.contains(event.target)) {

        showSuffixDropdown.value = false;

      }

    };


    const toggleSuffixDropdown = (event) => {

      event.stopPropagation();

      showSuffixDropdown.value = !showSuffixDropdown.value;

    };


    const selectSuffix = (suffix) => {

      selectedSuffix.value = suffix;

      showSuffixDropdown.value = false;

      updateEmail();

    };


    const updateEmail = () => {

      if (emailPrefix.value && selectedSuffix.value) {

        formData.email = `${emailPrefix.value}@${selectedSuffix.value}`;

      } else {

        formData.email = emailPrefix.value;

      }

    };


    const handleEmailPrefixChange = () => {

      updateEmail();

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
        const sendData = { email: formData.email, isForgetPassword: false };
        Object.assign(sendData, await verifyCaptcha('send_email_verify'));
        const response = await sendEmailVerify(sendData);
        if (!response || response.data !== true) throw new Error(response?.message || t('auth.sendCodeFailed'));
        codeSent.value = true;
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


    const validateForm = () => {

      let isValid = true;


      errors.email = '';

      errors.verificationCode = '';

      errors.password = '';

      errors.confirmPassword = '';

      errors.inviteCode = '';

      errors.agreeTerms = '';


      if (config.is_email_verify !== 1) {

        formData.verificationCode = '';

      }


      if (!formData.email) {

        errors.email = t('auth.emailRequired');

        isValid = false;

      } else if (!isValidEmail(formData.email)) {

        errors.email = t('auth.emailInvalid');

        isValid = false;

      }


      if (config.is_email_verify === 1) {

        if (!formData.verificationCode) {

          errors.verificationCode = t('auth.codeRequired');

          isValid = false;

        }

      }


      if (!formData.password) {

        errors.password = t('auth.passwordRequired');

        isValid = false;

      } else if (formData.password.length < 8) {

        errors.password = t('auth.passwordTooShort');

        isValid = false;

      }


      if (!formData.confirmPassword) {

        errors.confirmPassword = t('auth.confirmPasswordRequired');

        isValid = false;

      } else if (formData.password !== formData.confirmPassword) {

        errors.confirmPassword = t('auth.passwordsDoNotMatch');

        isValid = false;

      }


      if (config.is_invite_force === 1 && !formData.inviteCode) {

        errors.inviteCode = t('auth.inviteCodeRequired');

        isValid = false;

      }


      if (!formData.agreeTerms) {

        errors.agreeTerms = t('auth.mustAgreeToTerms');

        isValid = false;

      }


      return isValid;

    };


    const handleRegister = async () => {

      if (loading.value || !configLoaded.value || !validateForm()) return;


      try {

        loading.value = true;


        const registerData = {

          email: formData.email,

          password: formData.password

        };


        if (config.is_email_verify === 1) {

          registerData.email_code = parseInt(formData.verificationCode);

        }


        if (formData.inviteCode) {

          registerData.invite_code = formData.inviteCode;

        }


        Object.assign(registerData, await verifyCaptcha('register'));


        const response = await register(registerData);


        showToast(response.message || t('auth.registerSuccess'), 'success');


        setTimeout(() => {

          router.push('/dashboard');

        }, 300);

      } catch (error) {

        if (!isCaptchaCancel(error)) showToast(error.response?.message || error.message || t('auth.registerFailed'), 'error');


      } finally {

        loading.value = false;

      }

    };


    onMounted(() => {
      // 监听来自验证窗口的消息
      window.addEventListener('message', handleMessage);
      const urlParams = new URLSearchParams(window.location.search);

      const hashParams = new URLSearchParams(window.location.hash.replace('#', '?'));


      if (urlParams.has('logout') === true || hashParams.has('logout') === true) {

        showToast(t('auth.logoutSuccess'), 'success');


        if (window.history && window.history.replaceState) {

          const newUrl = window.location.href.replace('?logout=true', '').replace('&logout=true', '');

          window.history.replaceState({}, document.title, newUrl);

        }


        fetchWebsiteConfig();

        document.addEventListener('click', handleClickOutside);

        return;

      }


      try {

        if (window._isLoggingOut === true) {

          fetchWebsiteConfig();

          document.addEventListener('click', handleClickOutside);

          return;

        }


        const loginStatus = checkLoginStatus();


        if (loginStatus) {

          showToast(t('auth.alreadyLoggedIn'), 'info');

          setTimeout(() => {

            router.push('/dashboard');

          }, 500);

          return;

        }


        if (urlParams.has('code')) {

          formData.inviteCode = urlParams.get('code');

          inviteCodeFromUrl.value = true;

        } else if (hashParams.has('code')) {

          formData.inviteCode = hashParams.get('code');

          inviteCodeFromUrl.value = true;

        } else {

          const fullUrl = window.location.href;

          const codeMatch = fullUrl.match(/[?&]code=([^&]+)/);

          if (codeMatch && codeMatch[1]) {

            formData.inviteCode = codeMatch[1];

            inviteCodeFromUrl.value = true;

          }

        }

      } catch (error) {

      }


      fetchWebsiteConfig().then(() => {


        showAuthPopup.value = shouldShowAuthPopup(AUTH_CONFIG.popup);

      });


      document.addEventListener('click', handleClickOutside);


    });


    onBeforeUnmount(() => {
      window.removeEventListener('message', handleMessage);
      document.removeEventListener('click', handleClickOutside);
    });


    const showGreeting = computed(() => {

      return AUTH_LAYOUT_CONFIG?.splitLayout?.leftContent?.greeting?.show !== false;

    });


    const greetingMessage = computed(() => {

      return getTimeBasedGreeting();

    });


    const greetingColorClass = computed(() => {

      const color = AUTH_LAYOUT_CONFIG?.splitLayout?.leftContent?.greeting?.color || 'white';

      return color.toLowerCase() === 'black' ? 'black' : 'white';

    });


    return {
      formData,
      errors,
      loading,
      configLoading,
      codeSent,
      cooldown,
      sendVerificationCode,
      handleRegister,
      isValidEmail,
      showPassword,
      showConfirmPassword,
      config,
      emailPrefix,
      selectedSuffix,
      showSuffixDropdown,
      toggleSuffixDropdown,
      selectSuffix,
      handleEmailPrefixChange,
      inviteCodeFromUrl,
      leftSideStyles,
      showSiteName,
      siteNameColorClass,
      SITE_CONFIG,
      showGreeting,
      greetingMessage,
      greetingColorClass,
      showAuthPopup,
      authPopupConfig,
      handleAuthPopupClose,
      goTo,
      handleMessage,
      AUTH_CONFIG,
      configLoaded
    };

  }

};

</script>


<style lang="scss" scoped>


.register-view-container {

  width: 100%;

  height: 100%;

  display: flex;

  flex-direction: column;

  position: absolute;

  top: 0;

  left: 0;

  right: 0;

  bottom: 0;

  overflow: hidden;


  @media (max-width: 992px) {

    overflow-y: auto;

    position: relative;

    min-height: 100vh;

    display: flex;

    flex-direction: column;

  }

}


.auth-split-container {

  display: flex;

  width: 100%;

  height: 100%;

  position: relative;

  overflow: hidden;

}


.auth-split-left {

  flex: 1;

  min-width: 500px;

  position: relative;

  display: flex;

  align-items: center;

  justify-content: center;

  height: 100%;


  @media (max-width: 992px) {

    display: none;

  }


  .left-content-overlay {

    position: absolute;

    top: 0;

    left: 0;

    right: 0;

    bottom: 0;

    background: rgba(0, 0, 0, 0.2);

    z-index: 1;

  }


  .site-name {

    position: absolute;

    top: 30px;

    left: 30px;

    font-size: 1.5rem;

    font-weight: 700;

    z-index: 2;

    cursor: pointer;

    user-select: none;


    &.white {

      color: #ffffff;

      text-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);

    }


    &.black {

      color: #000000;

      text-shadow: 0 2px 4px rgba(255, 255, 255, 0.3);

    }

  }

  .greeting-text {

    position: absolute;

    bottom: 30px;

    left: 30px;

    font-size: 1.5rem;

    font-weight: 600;

    z-index: 2;


    &.white {

      color: #ffffff;

      text-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);

    }


    &.black {

      color: #000000;

      text-shadow: 0 2px 4px rgba(255, 255, 255, 0.3);

    }

  }

}


.auth-split-right {

  flex: 0.8;

  min-width: 320px;

  max-width: 520px;

  display: flex;

  flex-direction: column;


  justify-content: center;

  position: relative;

  background-color: var(--background-color);

  overflow-y: auto;

  height: 100%;


  @media (max-width: 992px) {

    width: 100%;

    max-width: none;

    flex: 1;

    justify-content: center;

    overflow-y: visible;

    display: flex;

    padding: 60px 0;

    min-height: 100vh;

  }

}


@media (min-width: 993px) and (max-height: 1050px) {

  .auth-split-right {

    justify-content: flex-start;

  }

}


.top-toolbar {

  position: absolute;

  top: 20px;

  right: 20px;

  display: flex;

  gap: 10px;

  z-index: 10;


  @media (max-width: 992px) {

    top: 10px;

    right: 10px;

  }

}


.auth-form-container {

  padding: 40px 40px;

  width: 100%;

  max-width: 420px;

  margin: 0 auto;

  display: flex;

  flex-direction: column;

  justify-content: center;


  @media (max-width: 992px) {

    padding: 20px;

    margin: auto;

    width: 100%;

  }

}


.auth-header {

  margin-bottom: 2rem;

  text-align: center;


  @media (min-width: 993px) {

    text-align: left;

  }


  .auth-title {

    font-size: 1.75rem;

    font-weight: 700;

    margin-bottom: 0.5rem;

    color: var(--primary-text-color);


    @media (min-width: 993px) {

      text-align: left;

    }

  }


  .auth-subtitle {

    font-size: 1rem;

    color: var(--secondary-text-color);

    margin-bottom: 1.5rem;


    @media (min-width: 993px) {

      text-align: left;

    }

  }

}


.loading-container {

  display: flex;

  flex-direction: column;

  align-items: center;

  justify-content: center;

  height: 100%;

  min-height: 100vh;


  .loading-spinner {

    width: 40px;

    height: 40px;

    border: 3px solid rgba(var(--theme-color-rgb), 0.3);

    border-radius: 50%;

    border-top-color: var(--theme-color);

    animation: spin 1s linear infinite;

    margin-bottom: 16px;

  }


  p {

    color: var(--secondary-text-color);

    font-size: 1rem;

  }

}


@keyframes spin {

  from { transform: rotate(0deg); }

  to { transform: rotate(360deg); }

}


.required {

  color: var(--error-color, #ff4d4f);

  margin-left: 4px;

  font-size: 16px;

  vertical-align: middle;

}


.optional {

  color: var(--text-muted, #999);

  margin-left: 4px;

  font-size: 12px;

  font-weight: normal;

  vertical-align: baseline;

}


.input-with-suffix {

  display: flex;

  align-items: stretch;

  width: 100%;

  border-radius: 8px;

  background-color: var(--input-bg-color, #f9f9f9);

  border: 1px solid var(--input-border-color, transparent);

  transition: all 0.3s ease;

  position: relative;


  &:hover {

    background-color: var(--input-hover-bg-color, #f5f5f5);

  }


  &:focus-within {

    border-color: var(--theme-color);

    box-shadow: 0 0 0 2px rgba(var(--theme-color-rgb), 0.2);

    background-color: var(--input-focus-bg-color, #fff);

  }


  .email-prefix {

    flex: 1;

    margin: 0;


    .form-control {

      border: none;

      border-radius: 8px 0 0 8px;

      height: 45px;

      font-size: 14px;

      letter-spacing: 0.2px;

      background-color: transparent;


      &:focus {

        box-shadow: none;

      }

    }

  }


  .email-suffix-separator {

    display: flex;

    align-items: center;

    justify-content: center;

    padding: 0 4px;

    color: var(--secondary-text-color);

    font-size: 14px;

    background-color: transparent;

    opacity: 0.8;

  }


  .email-suffix {

    position: relative;

    display: flex;

    align-items: center;

    padding: 0 12px;

    min-width: 130px;

    cursor: pointer;

    border-left: 1px solid var(--input-border-color, rgba(0, 0, 0, 0.08));

    background-color: transparent;

    transition: all 0.3s ease;

    border-radius: 0 8px 8px 0;


    &.disabled {

      opacity: 0.7;

      cursor: not-allowed;

    }


    &:hover:not(.disabled) {

      background-color: var(--input-hover-bg-color, #f5f5f5);

    }


    .suffix-text {

      flex: 1;

      white-space: nowrap;

      overflow: hidden;

      text-overflow: ellipsis;

      color: var(--primary-text-color);

      font-size: 14px;

      padding: 0 4px;

      font-weight: 500;

    }


    .suffix-icon {

      width: 16px;

      height: 16px;

      margin-left: 8px;

      transition: transform 0.3s ease;

      color: var(--secondary-text-color);

      opacity: 0.8;


      &.rotate-180 {

        transform: rotate(180deg);

      }

    }


    .suffix-dropdown {

      position: absolute;

      top: calc(100% + 8px);

      left: -1px;

      right: -1px;

      background-color: var(--card-background);

      border-radius: 8px;

      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);

      z-index: 100;

      max-height: 240px;

      overflow-y: auto;

      animation: dropdownFadeIn 0.2s ease;

      border: 1px solid var(--input-border-color, rgba(0, 0, 0, 0.08));

      min-width: 160px;


      &::-webkit-scrollbar {

        width: 6px;

        height: 6px;

      }


      &::-webkit-scrollbar-track {

        background: transparent;

        border-radius: 3px;

      }


      &::-webkit-scrollbar-thumb {

        background-color: var(--scrollbar-thumb-color, rgba(0, 0, 0, 0.2));

        border-radius: 3px;


        &:hover {

          background-color: var(--scrollbar-thumb-hover-color, rgba(0, 0, 0, 0.3));

        }

      }


      .suffix-option {

        padding: 10px 16px;

        cursor: pointer;

        transition: all 0.2s;

        color: var(--primary-text-color);

        font-size: 14px;

        display: flex;

        align-items: center;


        &:hover, &.active {

          background-color: rgba(var(--theme-color-rgb), 0.1);

          color: var(--theme-color);

        }


        &:first-child {

          border-top-left-radius: 8px;

          border-top-right-radius: 8px;

        }


        &:last-child {

          border-bottom-left-radius: 8px;

          border-bottom-right-radius: 8px;

        }

      }

    }

  }

}


@keyframes dropdownFadeIn {

  from {

    opacity: 0;

    transform: translateY(-10px);

  }

  to {

    opacity: 1;

    transform: translateY(0);

  }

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

      box-shadow: 0 0 0 2px rgba(var(--theme-color-rgb), 0.2);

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

    background-color: var(--theme-color);

    color: var(--btn-text-color, #fff);

    margin: 0;

    height: 100%;

    display: flex;

    align-items: center;

    justify-content: center;

    cursor: pointer;

    transition: background-color 0.3s, opacity 0.3s, transform 0.3s;


    &:hover:not(:disabled) {

      background-color: var(--primary-color-hover);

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


  &.btn-secondary {

    position: relative;

    overflow: hidden;


    &.btn-block {

      transition: all 0.3s ease;


      &:hover {

        color: var(--theme-color) !important;

        border-color: var(--theme-color) !important;

        background-color: rgba(var(--theme-color-rgb), 0.05) !important;

        -webkit-text-fill-color: var(--theme-color) !important;

        background-image: none !important;

      }

    }

  }

}


.agreement-checkbox {

  margin-top: 1.5rem;


  .checkbox-container {

    display: flex;

    align-items: flex-start;

    position: relative;

    padding-left: 30px;

    cursor: pointer;

    font-size: 0.9rem;

    user-select: none;


    input {

      position: absolute;

      opacity: 0;

      cursor: pointer;

      height: 0;

      width: 0;


      &:checked ~ .checkmark {

        background-color: var(--theme-color);

        border-color: var(--theme-color);


        &:after {

          display: block;

        }

      }

    }


    .checkmark {

      position: absolute;

      top: 0;

      left: 0;

      height: 20px;

      width: 20px;

      background-color: transparent;

      border: 2px solid var(--border-color);

      border-radius: 4px;

      transition: all 0.2s ease;


      &:after {

        content: "";

        position: absolute;

        display: none;

        left: 5px;

        top: 0.5px;

        width: 5px;

        height: 10px;

        border: solid white;

        border-width: 0 2px 2px 0;

        transform: rotate(45deg);

      }

    }


    .checkbox-label {

      color: var(--secondary-text-color);

      font-size: 0.875rem;

      line-height: 1.5;


      a {

        position: relative;

        color: var(--theme-color);

        text-decoration: none;

        background: linear-gradient(90deg, var(--theme-color) 0%, var(--theme-hover-color, #4bc8a2) 100%);

        background-size: 200% 100%;

        -webkit-background-clip: text;

        background-clip: text;

        -webkit-text-fill-color: transparent;

        transition: all 0.3s ease-in-out;


        &:hover {

          background-position: 100% 0;

        }

      }

    }

  }

}


.error-message {

  display: block;

  color: var(--error-color, #ff4d4f);

  font-size: 0.8rem;

  margin-top: 0.3rem;

}


@media (max-width: 576px) {

  .auth-split-right {

    padding: 20px 0;

  }


  .auth-form-container {

    padding: 30px 20px;

    margin: auto;

  }


  .auth-header {

    margin-bottom: 1.5rem;


    .auth-logo img {

      height: 50px;

    }


    .auth-title {

      font-size: 1.5rem;

    }

  }


  .input-with-button {

    flex-direction: row;

    height: 45px;

    gap: 0;


    .verification-input .form-control {

      border-top-right-radius: 0;

      border-bottom-right-radius: 0;

    }


    .send-code-btn {

      width: auto;

      min-width: 100px;

      border-top-left-radius: 0;

      border-bottom-left-radius: 0;

      border-top-right-radius: 8px;

      border-bottom-right-radius: 8px;

      height: 100%;

    }

  }

}


@media (min-width: 576px) and (max-width: 992px) {

  .auth-split-right {

    padding: 2rem;

  }

}


.dark-theme {

  .loading-container .loading-spinner {

    color: var(--theme-color);

  }


  .input-with-suffix {

    background-color: var(--input-bg-color, #333);

    border-color: var(--input-border-color, #444);


    &:hover {

      background-color: var(--input-hover-bg-color, #383838);

    }


    &:focus-within {

      border-color: var(--theme-color);

      background-color: var(--input-focus-bg-color, #3a3a3a);

    }


    .email-suffix {

      border-left-color: var(--input-border-color, #444);


      &:hover:not(.disabled) {

        background-color: var(--input-hover-bg-color, #383838);

      }


      .suffix-dropdown {

        background-color: var(--card-background);

        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);

        border-color: var(--input-border-color, #444);


        &:before {

          background-color: var(--card-background);

          border-color: var(--input-border-color, #444);

        }


        .suffix-option {

          &:hover {

            background-color: rgba(var(--theme-color-rgb), 0.15);

          }

        }

      }

    }

  }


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


  .checkbox-container {

    .checkbox-label {

      color: var(--secondary-text-color);

    }


    .checkmark {

      background-color: transparent;

      border-color: var(--border-color, #555);

    }

  }


  .btn-primary {

    background-color: var(--theme-color);


    &:hover:not(:disabled) {

      background-color: var(--primary-color-hover);

    }

  }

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


.auth-form-container {

  opacity: 0;

  animation: fadeIn 0.3s ease forwards;

}


@keyframes fadeIn {

  from {

    opacity: 0;

  }

  to {

    opacity: 1;

  }

}


@keyframes gradient-shift {

  0% {

    background-position: 0% 50%;

  }

  50% {

    background-position: 100% 50%;

  }

  100% {

    background-position: 0% 50%;

  }

}


.auth-logo {

  margin-bottom: 1.5rem;

  text-align: center;


  @media (min-width: 993px) {

    text-align: left;

  }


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


@keyframes modalFadeIn {

  from {

    opacity: 0;

    transform: translateY(-20px);

  }

  to {

    opacity: 1;

    transform: translateY(0);

  }

}

</style>

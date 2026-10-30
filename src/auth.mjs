import { enabled } from './core.mjs';
import { icon } from './icons.mjs';
import { config, state, name, api, e, brand, footer, themeButton, bindTheme, errorSlot, passwordField, bindEyes, bindForm, saveToken, formError, toast, external, showModal, previewRibbon } from './runtime.mjs';
import { requestCaptcha, captchaCancelled } from './captcha.mjs';
let countdown;
function suffixes() { const whitelist = state.guest.email_whitelist_suffix; return (Array.isArray(whitelist) ? whitelist : String(config.email_suffixes).split(',')).map(s => String(s).trim().replace(/^@/, '')).filter(Boolean); }
export function renderAuth(route) {
  clearInterval(countdown); const register = route === 'register', forget = route === 'forget';
  const query = new URLSearchParams(location.hash.split('?')[1] || location.search); const invite = query.get('code') || query.get('invite_code') || '';
  const suffix = suffixes(); const whitelist = Array.isArray(state.guest.email_whitelist_suffix) && state.guest.email_whitelist_suffix.length > 0;
  const email = register && suffix.length ? `<label class="field" for="email"><span>邮箱</span><div class="email-row"><input id="email" name="email" autocomplete="username" placeholder="邮箱前缀" required aria-label="邮箱前缀"><select name="suffix" id="email-suffix" aria-label="邮箱后缀">${suffix.map(s => `<option value="${e(s)}">@${e(s)}</option>`).join('')}${!whitelist ? '<option value="">其他邮箱</option>' : ''}</select></div></label>` : '<label class="field" for="email"><span>邮箱</span><input id="email" type="email" name="email" autocomplete="username" placeholder="请输入邮箱地址" required></label>';
  const needsEmailCode = forget || register && enabled(state.guest.is_email_verify);
  document.getElementById('app').innerHTML = `${previewRibbon()}<main class="auth-layout"><aside class="auth-aside">${brand(true)}<div class="auth-story"><span class="eyebrow light-eyebrow">CONNECTED. EVERYWHERE.</span><h1>${e(config.auth_title)}</h1><p>${e(config.auth_description)}</p><ul>${String(config.auth_features).split('\n').filter(Boolean).map(s => `<li>${icon('circleCheck')}<span>${e(s)}</span></li>`).join('')}</ul></div><footer>${footer()}</footer></aside><section class="auth-main"><div class="auth-top">${brand()}<div class="auth-tools"><a class="small-link" href="#/">返回首页</a>${themeButton()}</div></div><div class="auth-card"><div class="auth-card-heading"><span class="section-label">${forget ? 'RESET PASSWORD' : register ? 'GET STARTED' : 'WELCOME BACK'}</span><h2>${forget ? '重置密码' : register ? '创建账号' : '欢迎回来'}</h2><p>${forget ? '验证邮箱，重新设置你的登录密码' : register ? `注册 ${e(name)}，几分钟即可开始使用` : `登录 ${e(name)}，继续你的连接`}</p></div><form id="auth-form">${errorSlot()}${state.configError ? `<div class="form-error">${e(state.configError)} <button type="button" class="text-link" data-config-retry>重试</button></div>` : ''}${email}${needsEmailCode ? '<label class="field" for="email_code"><span>邮箱验证码</span><div class="code-row"><input id="email_code" name="email_code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" required aria-label="六位邮箱验证码"><button type="button" class="btn btn-secondary" id="send-code">发送验证码</button></div></label>' : ''}<div class="${register ? 'password-row' : ''}">${passwordField('password', forget ? '新密码' : '密码', register || forget ? 'new-password' : 'current-password', register || forget ? '至少 8 位密码' : '请输入密码')}${register || forget ? passwordField('password_confirm', '确认密码', 'new-password', '再次输入密码') : ''}</div>${register ? `<label class="field" for="invite_code"><span>邀请码${enabled(state.guest.is_invite_force) ? '' : '（选填）'}</span><input id="invite_code" name="invite_code" value="${e(invite)}" ${enabled(state.guest.is_invite_force) ? 'required' : ''} placeholder="请输入邀请码"></label>` : ''}${!forget && !register ? '<div class="form-options"><label class="check-label"><input type="checkbox" name="remember">记住登录</label><a href="#/forget">忘记密码？</a></div>' : ''}${register ? `<label class="check-label terms"><input type="checkbox" name="terms" required><span>我已阅读并同意 ${external(config.terms_url || state.guest.tos_url, '服务条款') || '<button class="text-link" type="button" id="terms-info">服务条款</button>'}</span></label>` : ''}<button class="btn btn-primary auth-submit" type="submit" ${state.configError ? 'disabled' : ''}>${forget ? '重置密码' : register ? '注册' : '登录'} ${icon('arrow')}</button></form><div class="auth-bottom">${register ? '已有账号？ <a href="#/login">登录</a>' : forget ? '想起密码了？ <a href="#/login">返回登录</a>' : '还没有账号？ <a href="#/register">立即注册</a>'}</div></div><div class="auth-safe">${icon('shield')} 安心连接，从这里开始</div><footer class="mobile-copyright">${footer()}</footer></section></main>`;
  bindTheme(); bindEyes(); document.querySelector('[data-config-retry]')?.addEventListener('click', () => location.reload());
  document.getElementById('terms-info')?.addEventListener('click', () => showModal('服务条款', '<p>站点尚未配置服务条款链接。请联系管理员了解服务规则后再注册。</p>'));
  const form = document.getElementById('auth-form'), signal = state.controller?.signal;
  const emailInput = form.elements.namedItem('email');
  const live = () => form.isConnected && !signal?.aborted;
  document.getElementById('email-suffix')?.addEventListener('change', event => { const custom = !event.target.value; emailInput.type = custom ? 'email' : 'text'; emailInput.placeholder = custom ? '完整邮箱地址' : '邮箱前缀'; emailInput.setAttribute('aria-label', custom ? '完整邮箱地址' : '邮箱前缀'); });
  const getEmail = () => { const prefix = emailInput.value.trim(); const suffixValue = form.querySelector('[name="suffix"]')?.value; const value = suffixValue ? `${prefix}@${suffixValue}` : prefix; if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) throw new Error('请输入有效的邮箱地址。'); return value; };
  const sendButton = document.getElementById('send-code');
  const updateCooldown = () => { if (!sendButton?.isConnected || sendButton.dataset.busy) return; let email; try { email = getEmail(); } catch {} const left = Math.max(0, Math.ceil(((state.sent[email] || 0) - Date.now()) / 1000)); sendButton.disabled = !!left; sendButton.textContent = left ? `${left} 秒后重发` : '发送验证码'; };
  if (sendButton) { countdown = setInterval(() => { if (!sendButton.isConnected) return clearInterval(countdown); updateCooldown(); }, 1000); emailInput.addEventListener('input', updateCooldown); form.querySelector('[name="suffix"]')?.addEventListener('change', updateCooldown);
    sendButton.onclick = async () => {
      if (sendButton.disabled || !live()) return;
      sendButton.disabled = true; sendButton.dataset.busy = '1'; sendButton.textContent = '处理中…';
      const errorNode = form.querySelector('[data-error]'); if (errorNode) errorNode.hidden = true;
      try {
        if (state.configError) throw new Error('请先重新加载站点配置。');
        const email = getEmail();
        const verification = await requestCaptcha({ action: 'send_email_verify', guest: state.guest, signal });
        if (!live()) return;
        await api('passport/comm/sendEmailVerify', { method: 'POST', auth: false, signal, data: { email, ...verification } });
        state.sent[email] = Date.now() + 60000;
        if (live()) toast('验证码发送请求已受理，请稍后查收邮箱。');
      } catch (error) {
        if (!captchaCancelled(error) && live()) {
          const limited = error.status === 400 && /验证码已发送，请过一会儿再请求|Email verification code has been sent, please request again later/i.test(error.message);
          formError(form, limited ? new Error('发送请求过于频繁，请稍后重试。未收到验证码请检查垃圾邮件或联系管理员。') : error);
        }
      }
      finally { delete sendButton.dataset.busy; updateCooldown(); }
    };
  }
  bindForm(form, async data => {
    if (state.configError) throw new Error('请先重新加载站点配置。');
    const email = getEmail(); if ((register || forget) && data.password !== data.password_confirm) throw new Error('两次输入的密码不一致。');
    try {
      const verification = register ? await requestCaptcha({ action: 'register', guest: state.guest, signal }) : {};
      if (!live()) return;
      if (forget) {
        await api('passport/auth/forget', { method: 'POST', auth: false, signal, data: { email, email_code: data.email_code, password: data.password } });
        if (!live()) return;
        toast('密码已重置，请使用新密码登录。'); location.hash = '/login';
      } else {
        const result = await api(`passport/auth/${register ? 'register' : 'login'}`, { method: 'POST', auth: false, signal, data: { email, password: data.password, ...(register ? { email_code: data.email_code, invite_code: data.invite_code, ...verification } : {}) } });
        if (!live()) return;
        saveToken(result.auth_data, !!data.remember); let pending; try { pending = JSON.parse(sessionStorage.getItem('mesl.pending-plan')); } catch {}
        location.hash = pending?.id ? `/plans?plan=${encodeURIComponent(pending.id)}&period=${encodeURIComponent(pending.period || '')}` : '/dashboard';
      }
    } catch (error) { if (!captchaCancelled(error) && live()) throw error; }
  });
}

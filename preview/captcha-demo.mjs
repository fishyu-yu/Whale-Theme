// Local UI fixtures only. Never imported by the production app entry.
const supported = ['turnstile', 'recaptcha', 'recaptcha-v3'];
export function previewCaptchaType() { const value = new URLSearchParams(location.search).get('captcha'); return supported.includes(value) ? value : ''; }
export function installPreviewCaptcha() {
  const type = previewCaptchaType(); if (!type) return;
  const widgets = new Map(); let sequence = 0;
  const token = () => `local-captcha-${Date.now()}-${++sequence}`;
  const style = document.createElement('style');
  style.textContent = '.demo-captcha{width:100%;max-width:304px;padding:10px;text-align:center}.demo-captcha strong{font-size:12px;display:block;color:var(--text);margin-bottom:6px}.demo-captcha p{font-size:10px;line-height:1.8;color:var(--muted);margin:0 0 14px}.demo-captcha .btn{font-size:12px;width:100%;margin-top:6px}.demo-captcha .text-link{font-size:10px;margin-top:12px}';
  document.head.append(style);
  function render(stage, options) {
    const id = ++sequence, widget = document.createElement('div'); widget.className = 'demo-captcha';
    const title = document.createElement('strong'); title.textContent = `${type === 'turnstile' ? 'Turnstile' : 'reCAPTCHA'} · 本地演示`;
    const note = document.createElement('p'); note.textContent = '仅演示弹出、取消和继续操作的流程，不连接真实验证服务。';
    const complete = document.createElement('button'); complete.type = 'button'; complete.className = 'btn btn-primary'; complete.textContent = '完成本地演示验证';
    complete.onclick = () => options.callback(token());
    const failure = document.createElement('button'); failure.type = 'button'; failure.className = 'text-link'; failure.textContent = '模拟验证连接失败'; failure.onclick = () => options['error-callback']?.();
    widget.append(title, note, complete, failure); stage.append(widget); widgets.set(id, widget); return id;
  }
  const remove = id => { widgets.get(id)?.remove(); widgets.delete(id); };
  if (type === 'turnstile') window.turnstile = { render, remove, reset: remove };
  else window.grecaptcha = { render, reset: remove, ready: callback => queueMicrotask(callback), execute: () => new Promise(resolve => setTimeout(() => resolve(token()), 650)) };
}

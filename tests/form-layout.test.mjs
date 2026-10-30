import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { JSDOM } from 'jsdom';

const css = (await Promise.all(['styles.css', 'design.css'].map(file => readFile(new URL(`../src/${file}`, import.meta.url), 'utf8')))).join('\n');

test('the terms checkbox is vertically centered with the text and has no offset margin', () => {
  const dom = new JSDOM(`<!doctype html><style>${css}</style><div class="auth-card"><label class="check-label terms"><input type="checkbox" required><span>我已阅读并同意 <button type="button" class="text-link">服务条款</button></span></label></div>`);
  try {
    const { document, getComputedStyle } = dom.window;
    const label = getComputedStyle(document.querySelector('.terms'));
    const checkbox = getComputedStyle(document.querySelector('input'));
    assert.equal(label.display, 'flex');
    assert.equal(label.alignItems, 'center');
    assert.equal(checkbox.marginTop, '0px');
    assert.equal(checkbox.marginBottom, '0px');
    assert.equal(checkbox.width, '16px');
    assert.equal(checkbox.height, '16px');
  } finally { dom.window.close(); }
});

test('auth inputs, suffix trigger, code action and submit use one explicit height without vertical padding inflation', () => {
  const dom = new JSDOM(`<!doctype html><style>${css}</style><div class="auth-card"><input id="email"><div class="select-control"><button class="select-trigger" type="button">@qq.com</button></div><div class="code-row"><input id="code"><button class="btn" type="button">发送验证码</button></div><div class="password-wrap"><input type="password"><button class="icon-btn" type="button">显示</button></div><button class="btn auth-submit" type="submit">注册</button></div>`);
  try {
    const { document, getComputedStyle } = dom.window;
    for (const control of document.querySelectorAll('input, .select-trigger, .btn')) {
      const style = getComputedStyle(control);
      assert.ok(style.height === '44px' || style.height === 'var(--control-height)', `${control.outerHTML} needs an explicit shared height; got ${style.height}`);
      assert.equal(style.paddingTop, '0px');
      assert.equal(style.paddingBottom, '0px');
    }
    const eye = getComputedStyle(document.querySelector('.password-wrap .icon-btn'));
    assert.equal(eye.top, '0px');
    assert.equal(eye.bottom, '0px');
    assert.equal(eye.marginTop, 'auto');
    assert.equal(eye.marginBottom, 'auto');
  } finally { dom.window.close(); }
});

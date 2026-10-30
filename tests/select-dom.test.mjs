import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

// Exercise the real component DOM and form behavior. Motion and positioning
// clocks are deterministic here; no browser or external network is involved.
globalThis.matchMedia = () => ({ matches: true, addEventListener() {} });
const { enhanceSelects, closeSelectMenu } = await import('../src/select.mjs');
let environment;
function setup(html) {
  const dom = new JSDOM(`<!doctype html><html><body>${html}</body></html>`, { pretendToBeVisual: true, url: 'https://theme.test/' });
  const win = dom.window;
  for (const key of ['window', 'document', 'Event', 'KeyboardEvent', 'AbortController', 'MutationObserver', 'HTMLElement']) globalThis[key] = key === 'window' ? win : win[key];
  globalThis.getComputedStyle = win.getComputedStyle.bind(win);
  globalThis.requestAnimationFrame = () => 1;
  globalThis.cancelAnimationFrame = () => {};
  Object.defineProperty(win.document.documentElement, 'clientWidth', { configurable: true, value: 1280 });
  win.HTMLElement.prototype.getBoundingClientRect = () => ({ left: 20, top: 80, right: 260, bottom: 124, width: 240, height: 44, x: 20, y: 80 });
  win.HTMLElement.prototype.getAnimations = () => [];
  win.HTMLElement.prototype.showPopover = function () { this.dataset.testPopoverOpen = 'true'; };
  win.HTMLElement.prototype.hidePopover = function () { delete this.dataset.testPopoverOpen; };
  const controller = new win.AbortController();
  enhanceSelects(win.document, { signal: controller.signal });
  environment = { dom, win, controller, document: win.document };
  return environment;
}
afterEach(() => {
  closeSelectMenu({ immediate: true });
  environment?.controller.abort();
  environment?.dom.window.close();
  environment = null;
});
const flush = async () => { await Promise.resolve(); await Promise.resolve(); };
function key(element, name, options = {}) { element.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...options })); }
function choose(text) { const item = [...document.querySelectorAll('[role=option]')].find(node => node.querySelector('.select-option-label').textContent === text); assert.ok(item, `Missing option: ${text}`); item.click(); }

function assertSingleCheck(label) {
  const items = [...document.querySelectorAll('[role=option]')];
  const selected = items.filter(item => item.getAttribute('aria-selected') === 'true');
  const checks = items.flatMap(item => [...item.querySelectorAll('.select-check')]);
  assert.equal(selected.length, label === null ? 0 : 1);
  assert.equal(checks.length, selected.length, 'only the committed selection may contain a checkmark');
  if (label !== null) {
    assert.equal(selected[0].querySelector('.select-option-label').textContent, label);
    assert.equal(checks[0].closest('[role=option]'), selected[0]);
    assert.equal(checks[0].hasAttribute('hidden'), false);
  }
}

test('a single-choice email menu shows one checkmark after pointer and keyboard selection, never on hover alone', () => {
  const { document } = setup('<form><select name="suffix"><option value="qq.com">@qq.com</option><option value="163.com">@163.com</option><option value="foxmail.com">@foxmail.com</option><option value="f1shyu.com" selected>@f1shyu.com</option></select></form>');
  const select = document.querySelector('select'), trigger = document.querySelector('[role=combobox]');
  trigger.click(); assertSingleCheck('@f1shyu.com');
  document.querySelector('[data-index="0"]').dispatchEvent(new Event('pointermove', { bubbles: true }));
  assertSingleCheck('@f1shyu.com');
  key(trigger, 'Home'); assertSingleCheck('@f1shyu.com');
  choose('@163.com'); trigger.click(); assertSingleCheck('@163.com');
  key(trigger, 'End'); assertSingleCheck('@163.com');
  key(trigger, 'Enter'); trigger.click(); assertSingleCheck('@f1shyu.com');
  assert.equal(select.value, 'f1shyu.com');
});

test('checkmarks follow programmatic selection, no selection and form reset while the menu is reopened', async () => {
  const { document } = setup('<form><select name="period"><option value="month" selected>月付</option><option value="year">年付</option></select></form>');
  const select = document.querySelector('select'), trigger = document.querySelector('[role=combobox]');
  trigger.click(); assertSingleCheck('月付');
  select.value = 'year'; select.dispatchEvent(new Event('change', { bubbles: true })); assertSingleCheck('年付');
  select.selectedIndex = -1; select.dispatchEvent(new Event('change', { bubbles: true })); assertSingleCheck(null);
  document.querySelector('form').reset(); await flush();
  trigger.click(); assertSingleCheck('月付');
});

test('choosing a custom option preserves FormData and existing input/change handlers without submitting', () => {
  const { win, document, controller } = setup('<form><label><span>付款周期</span><select name="period" required><option value="month">月付</option><option value="quarter">季付</option></select></label><button type="submit">提交</button></form>');
  const select = document.querySelector('select'), form = document.querySelector('form'), trigger = document.querySelector('[role=combobox]');
  let changed = 0, input = 0, submitted = 0;
  select.addEventListener('change', () => changed++);
  select.addEventListener('input', () => input++);
  form.addEventListener('submit', event => { event.preventDefault(); submitted++; });
  enhanceSelects(document, { signal: controller.signal });
  assert.equal(document.querySelectorAll('.select-control').length, 1, 'enhancement must be idempotent');
  assert.equal(trigger.getAttribute('aria-label'), '付款周期');
  trigger.click(); choose('季付');
  assert.deepEqual([...new win.FormData(form)], [['period', 'quarter']]);
  assert.equal(select.value, 'quarter');
  assert.equal(trigger.querySelector('.select-value').textContent, '季付');
  assert.equal(changed, 1); assert.equal(input, 1); assert.equal(submitted, 0);
  assert.equal(document.querySelector('[role=listbox]'), null);
});

test('arrow navigation, Home/End, Enter and Escape use enabled options and commit only on selection', () => {
  const { document } = setup('<select name="region" aria-label="地区"><option value="a">Asia</option><option value="b" disabled>Blocked</option><option value="c" hidden>Hidden</option><option value="d">Europe</option></select>');
  const select = document.querySelector('select'), trigger = document.querySelector('[role=combobox]');
  trigger.focus(); key(trigger, 'ArrowDown'); key(trigger, 'ArrowDown');
  assert.equal(document.getElementById(trigger.getAttribute('aria-activedescendant')).textContent, 'Europe');
  assert.equal(select.value, 'a', 'highlight must not change the submitted value');
  key(trigger, 'Enter'); assert.equal(select.value, 'd');
  key(trigger, 'Home');
  assert.equal(document.getElementById(trigger.getAttribute('aria-activedescendant')).textContent, 'Asia');
  key(trigger, 'Escape');
  assert.equal(select.value, 'd'); assert.equal(trigger.getAttribute('aria-expanded'), 'false');
  key(trigger, 'End'); key(trigger, 'Tab');
  assert.equal(document.querySelector('[role=listbox]'), null);
});

test('required native validation focuses the visible trigger and clears after a valid choice', () => {
  const { document } = setup('<form><label><span>套餐</span><select name="plan" required><option value="" hidden>请选择套餐</option><option value="standard">标准计划</option></select></label></form>');
  const form = document.querySelector('form'), select = document.querySelector('select'), trigger = document.querySelector('[role=combobox]');
  assert.equal(form.reportValidity(), false);
  assert.equal(document.activeElement, trigger);
  assert.equal(trigger.getAttribute('aria-invalid'), 'true');
  assert.equal(document.querySelector('.select-validation').hidden, false);
  assert.ok(document.querySelector('.select-validation').textContent.length > 0);
  trigger.click(); choose('标准计划');
  assert.equal(select.validity.valid, true);
  assert.equal(trigger.getAttribute('aria-invalid'), 'false');
  assert.equal(document.querySelector('.select-validation').hidden, true);
});

test('form reset restores the native default and the visible selected text', async () => {
  const { document } = setup('<form><select name="period"><option value="month" selected>月付</option><option value="year">年付</option></select></form>');
  const select = document.querySelector('select'), trigger = document.querySelector('[role=combobox]');
  trigger.click(); choose('年付');
  assert.equal(select.value, 'year');
  document.querySelector('form').reset(); await flush();
  assert.equal(select.value, 'month');
  assert.equal(trigger.querySelector('.select-value').textContent, '月付');
});

test('disabled select and disabled fieldset state synchronize with the custom trigger', async () => {
  const { document } = setup('<fieldset><select name="period"><option value="a">A</option><option value="b">B</option></select></fieldset>');
  const select = document.querySelector('select'), fieldset = document.querySelector('fieldset'), trigger = document.querySelector('[role=combobox]');
  select.disabled = true; await flush(); assert.equal(trigger.disabled, true);
  trigger.click(); assert.equal(document.querySelector('[role=listbox]'), null);
  select.disabled = false; await flush(); assert.equal(trigger.disabled, false);
  trigger.click(); assert.ok(document.querySelector('[role=listbox]'));
  fieldset.disabled = true; await flush();
  assert.equal(trigger.disabled, true); assert.equal(document.querySelector('[role=listbox]'), null);
  fieldset.disabled = false; await flush(); assert.equal(trigger.disabled, false);
});

test('dynamic option insertion, selection and removal update an already-open menu', async () => {
  const { win, document } = setup('<select name="provider"><option value="alpha">Alpha</option><option value="beta">Beta</option></select>');
  const select = document.querySelector('select'), trigger = document.querySelector('[role=combobox]');
  trigger.click();
  const gamma = new win.Option('Gamma', 'gamma', false, true); select.append(gamma); await flush();
  assert.equal(trigger.querySelector('.select-value').textContent, 'Gamma');
  assert.deepEqual([...document.querySelectorAll('[role=option]')].map(item => item.textContent), ['Alpha', 'Beta', 'Gamma']);
  assert.equal(document.querySelector('[role=option][aria-selected=true]').textContent, 'Gamma');
  select.options[0].remove(); await flush();
  assert.deepEqual([...document.querySelectorAll('[role=option]')].map(item => item.textContent), ['Beta', 'Gamma']);
  select.value = 'beta'; select.dispatchEvent(new Event('change', { bubbles: true }));
  assert.equal(trigger.querySelector('.select-value').textContent, 'Beta');
});

test('native-dialog menus portal inside the dialog and immediate cleanup leaves no detached popup', () => {
  const { document, controller } = setup('<dialog open><form><label><span>订阅周期</span><select name="period"><option value="a">A</option><option value="b">B</option></select></label></form></dialog>');
  const dialog = document.querySelector('dialog'), select = document.querySelector('select'), trigger = document.querySelector('[role=combobox]');
  trigger.click(); const menu = document.querySelector('[role=listbox]');
  assert.equal(menu.parentElement, dialog);
  assert.equal(menu.getAttribute('popover'), 'manual');
  closeSelectMenu({ immediate: true });
  assert.equal(document.querySelector('[role=listbox]'), null);
  assert.equal(trigger.getAttribute('aria-expanded'), 'false');
  trigger.click(); controller.abort();
  assert.equal(document.querySelector('[role=listbox]'), null);
  assert.equal(document.querySelector('.select-control'), null);
  assert.equal(select.getAttribute('aria-hidden'), null);
  assert.equal(select.getAttribute('tabindex'), null);
});

test('only one dropdown opens and outside pointer actions close it without changing either value', () => {
  const { document } = setup('<select name="one"><option value="a">A</option><option value="b">B</option></select><select name="two"><option value="x">X</option><option value="y">Y</option></select><button id="outside">外部按钮</button>');
  const triggers = document.querySelectorAll('[role=combobox]');
  triggers[0].click(); const firstMenu = document.querySelector('[role=listbox]');
  triggers[1].click();
  assert.equal(document.querySelectorAll('[role=listbox]').length, 1);
  assert.equal(firstMenu.isConnected, false);
  assert.equal(triggers[0].getAttribute('aria-expanded'), 'false');
  document.querySelector('#outside').dispatchEvent(new Event('pointerdown', { bubbles: true }));
  assert.equal(document.querySelector('[role=listbox]'), null);
  assert.equal(document.querySelector('[name=one]').value, 'a');
  assert.equal(document.querySelector('[name=two]').value, 'x');
});

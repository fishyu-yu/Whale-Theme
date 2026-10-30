import { animateMenuOpen, animateMenuClose } from './motion.mjs';

const instances = new WeakMap();
let sequence = 0;
let activeMenu = null;

const selectable = option => !!option && !option.disabled && !option.hidden && !(option.parentElement?.tagName === 'OPTGROUP' && option.parentElement.disabled);

export function nextSelectableIndex(options, from, step = 1, wrap = true) {
  if (!options.length) return -1;
  let index = from;
  for (let count = 0; count < options.length; count++) {
    index += step;
    if (!wrap && (index < 0 || index >= options.length)) return -1;
    index = (index + options.length) % options.length;
    if (selectable(options[index])) return index;
  }
  return -1;
}

export function findSelectText(options, text, from = -1) {
  const query = text.trim().toLocaleLowerCase();
  if (!query) return -1;
  for (let offset = 1; offset <= options.length; offset++) {
    const index = (from + offset + options.length) % options.length;
    if (selectable(options[index]) && String(options[index].label || options[index].textContent || '').trim().toLocaleLowerCase().startsWith(query)) return index;
  }
  return -1;
}

export function selectMenuPlacement(rect, viewport, naturalHeight) {
  const margin = 8, gap = 6, leftEdge = viewport.left || 0, topEdge = viewport.top || 0;
  const width = Math.max(0, Math.min(Math.max(rect.width, 180), viewport.width - margin * 2));
  const below = topEdge + viewport.height - margin - rect.bottom - gap;
  const above = rect.top - topEdge - margin - gap;
  const aboveTrigger = below < Math.min(140, naturalHeight) && above > below;
  const maxHeight = Math.max(0, Math.min(320, aboveTrigger ? above : below));
  const height = Math.min(naturalHeight, maxHeight);
  const left = Math.max(leftEdge + margin, Math.min(rect.left, leftEdge + viewport.width - margin - width));
  const top = Math.max(topEdge + margin, aboveTrigger ? rect.top - gap - height : rect.bottom + gap);
  return { width, left, top, maxHeight, placement: aboveTrigger ? 'top' : 'bottom' };
}

function svg(className, path) {
  const element = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  element.setAttribute('viewBox', '0 0 24 24');
  element.setAttribute('fill', 'none');
  element.setAttribute('stroke', 'currentColor');
  element.setAttribute('stroke-width', '1.7');
  element.setAttribute('stroke-linecap', 'round');
  element.setAttribute('stroke-linejoin', 'round');
  element.setAttribute('aria-hidden', 'true');
  element.setAttribute('class', className);
  const line = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  line.setAttribute('d', path); element.append(line); return element;
}

function selectName(select) {
  const explicit = select.getAttribute('aria-label'); if (explicit) return explicit;
  const ids = select.getAttribute('aria-labelledby');
  if (ids) { const text = ids.split(/\s+/).map(id => document.getElementById(id)?.textContent?.trim() || '').join(' ').trim(); if (text) return text; }
  const label = select.labels?.[0];
  if (label) {
    const span = [...label.children].find(child => child.tagName === 'SPAN');
    if (span?.textContent?.trim()) return span.textContent.trim();
    const clone = label.cloneNode(true); clone.querySelectorAll('select,button,input,textarea,.select-control').forEach(child => child.remove());
    if (clone.textContent.trim()) return clone.textContent.trim();
  }
  return select.title || select.name || '选择选项';
}

export function closeSelectMenu({ restoreFocus = false, immediate = false } = {}) {
  const current = activeMenu; if (!current) return;
  if (current.closing && !immediate) return;
  current.closing = true;
  current.owner.trigger.setAttribute('aria-expanded', 'false');
  current.owner.trigger.removeAttribute('aria-activedescendant');
  current.owner.trigger.removeAttribute('aria-controls');
  current.owner.wrapper.classList.remove('is-open');
  current.menu.dataset.closing = 'true'; current.menu.style.pointerEvents = 'none';
  current.events.abort(); cancelAnimationFrame(current.frame);
  if (restoreFocus && current.owner.trigger.isConnected && !current.owner.trigger.disabled) current.owner.trigger.focus({ preventScroll: true });
  const finish = () => {
    if (current.menu.isConnected) { try { if (current.popover) current.menu.hidePopover(); } catch {} current.menu.remove(); }
    if (activeMenu === current) activeMenu = null;
  };
  if (immediate) { current.menu.getAnimations?.().forEach(animation => animation.cancel()); finish(); }
  else animateMenuClose(current.menu, finish);
}

function enhance(select, signal) {
  if (select.multiple || select.size > 1 || select.dataset.nativeSelect === 'true') return;
  const existing = instances.get(select); if (existing) { existing.sync(); return; }
  const id = `mesl-select-${++sequence}`, events = new AbortController();
  const original = { tabindex: select.getAttribute('tabindex'), ariaHidden: select.getAttribute('aria-hidden') };
  const wrapper = document.createElement('span'); wrapper.className = 'select-control';
  if (select.classList.contains('plan-period')) wrapper.dataset.variant = 'plan';
  select.before(wrapper); wrapper.append(select);
  select.classList.add('select-native'); select.setAttribute('aria-hidden', 'true'); select.tabIndex = -1;
  const trigger = document.createElement('button'); trigger.type = 'button'; trigger.className = 'select-trigger'; trigger.id = `${id}-trigger`;
  trigger.setAttribute('role', 'combobox'); trigger.setAttribute('aria-haspopup', 'listbox'); trigger.setAttribute('aria-expanded', 'false');
  const value = document.createElement('span'); value.className = 'select-value';
  trigger.append(value, svg('select-chevron', 'm6 9 6 6 6-6')); wrapper.append(trigger);
  const validation = document.createElement('span'); validation.className = 'select-validation'; validation.id = `${id}-validation`; validation.setAttribute('role', 'alert'); validation.hidden = true; wrapper.append(validation);
  let activeIndex = -1, search = '', searchUntil = 0, invalidShown = false;
  const owner = { select, wrapper, trigger, sync };
  instances.set(select, owner);
  const disabled = () => select.matches(':disabled');

  function sync() {
    const chosen = select.options[select.selectedIndex];
    value.textContent = chosen?.label || chosen?.textContent || '请选择';
    trigger.title = value.textContent;
    trigger.disabled = disabled();
    trigger.setAttribute('aria-label', selectName(select));
    trigger.setAttribute('aria-required', String(select.required));
    const invalid = !select.validity.valid;
    trigger.setAttribute('aria-invalid', String(select.getAttribute('aria-invalid') === 'true' || invalidShown && invalid));
    wrapper.dataset.disabled = String(trigger.disabled);
    wrapper.dataset.placeholder = String(select.required && !select.value);
    validation.hidden = !invalidShown || !invalid;
    validation.textContent = validation.hidden ? '' : select.validationMessage;
    const description = [select.getAttribute('aria-describedby'), !validation.hidden ? validation.id : ''].filter(Boolean).join(' ');
    if (description) trigger.setAttribute('aria-describedby', description); else trigger.removeAttribute('aria-describedby');
    if (activeMenu?.owner === owner && !activeMenu.closing) {
      if (trigger.disabled || !select.isConnected) closeSelectMenu({ immediate: true });
      else { renderOptions(activeMenu.menu); if (!selectable(select.options[activeIndex])) activeIndex = initialIndex(); highlight(activeMenu.menu); }
    }
  }

  function initialIndex() { return selectable(select.options[select.selectedIndex]) ? select.selectedIndex : nextSelectableIndex([...select.options], -1); }

  function renderOptions(menu) {
    menu.replaceChildren();
    let group = null, groupTarget = menu;
    [...select.options].forEach((option, index) => {
      if (option.hidden) return;
      const parent = option.parentElement?.tagName === 'OPTGROUP' ? option.parentElement : null;
      if (parent !== group) {
        group = parent; groupTarget = menu;
        if (parent) {
          groupTarget = document.createElement('div'); groupTarget.setAttribute('role', 'group'); groupTarget.setAttribute('aria-label', parent.label);
          const heading = document.createElement('div'); heading.className = 'select-group'; heading.setAttribute('aria-hidden', 'true'); heading.textContent = parent.label; groupTarget.append(heading); menu.append(groupTarget);
        }
      }
      const item = document.createElement('div'); item.className = 'select-option'; item.id = `${id}-option-${index}`; item.dataset.index = String(index); item.setAttribute('role', 'option');
      item.setAttribute('aria-selected', String(index === select.selectedIndex)); item.setAttribute('aria-disabled', String(!selectable(option)));
      const label = document.createElement('span'); label.className = 'select-option-label'; label.textContent = option.label || option.textContent;
      item.append(label);
      // SVG does not reflect the HTMLElement.hidden property. Only render the
      // committed selection's check so hover and keyboard focus cannot imply multiselect.
      if (index === select.selectedIndex) item.append(svg('select-check', 'm5 12 4 4L19 6'));
      groupTarget.append(item);
    });
    if (!menu.children.length) { const empty = document.createElement('div'); empty.className = 'select-empty'; empty.textContent = '暂无可选项'; menu.append(empty); }
  }

  function highlight(menu, scroll = false) {
    for (const item of menu.querySelectorAll('[data-index]')) item.dataset.active = String(Number(item.dataset.index) === activeIndex);
    const current = menu.querySelector(`[data-index="${activeIndex}"]`);
    if (current) {
      trigger.setAttribute('aria-activedescendant', current.id);
      if (scroll) { const top = current.offsetTop, bottom = top + current.offsetHeight; if (top < menu.scrollTop) menu.scrollTop = Math.max(0, top - 6); else if (bottom > menu.scrollTop + menu.clientHeight) menu.scrollTop = bottom - menu.clientHeight + 6; }
    } else trigger.removeAttribute('aria-activedescendant');
  }

  function commit(index) {
    const option = select.options[index]; if (!option || !selectable(option)) return;
    const changed = select.selectedIndex !== index;
    select.selectedIndex = index; invalidShown = false;
    closeSelectMenu({ restoreFocus: true }); sync();
    if (changed) { select.dispatchEvent(new Event('input', { bubbles: true })); select.dispatchEvent(new Event('change', { bubbles: true })); }
  }

  function open(index = initialIndex()) {
    sync(); if (trigger.disabled || !select.isConnected) return;
    closeSelectMenu({ immediate: true });
    const menu = document.createElement('div'); menu.className = 'select-menu'; menu.id = `${id}-menu`; menu.setAttribute('role', 'listbox'); menu.setAttribute('aria-label', selectName(select));
    Object.assign(menu.style, { position: 'fixed', margin: '0', right: 'auto', bottom: 'auto', overflowY: 'auto', boxSizing: 'border-box' });
    const portal = trigger.closest('dialog[open]') || document.body;
    const current = { owner, menu, closing: false, events: new AbortController(), frame: 0, popover: false };
    activeMenu = current; renderOptions(menu); portal.append(menu);
    if (typeof menu.showPopover === 'function') { try { menu.setAttribute('popover', 'manual'); menu.showPopover(); current.popover = true; } catch { menu.removeAttribute('popover'); } }
    activeIndex = index; wrapper.classList.add('is-open'); trigger.setAttribute('aria-expanded', 'true'); trigger.setAttribute('aria-controls', menu.id);
    const position = () => {
      if (activeMenu !== current || current.closing) return;
      if (!trigger.isConnected || trigger.disabled) { closeSelectMenu({ immediate: true }); return; }
      const visual = window.visualViewport;
      const viewport = { width: visual?.width || document.documentElement.clientWidth, height: visual?.height || window.innerHeight, left: visual?.offsetLeft || 0, top: visual?.offsetTop || 0 };
      const rect = trigger.getBoundingClientRect();
      if (rect.bottom < viewport.top || rect.top > viewport.top + viewport.height) { closeSelectMenu({ immediate: true }); return; }
      const placement = selectMenuPlacement(rect, viewport, menu.scrollHeight || 200);
      const style = { left: `${placement.left}px`, top: `${placement.top}px`, width: `${placement.width}px`, maxHeight: `${placement.maxHeight}px` };
      if (!current.popover && portal.tagName === 'DIALOG') {
        const computed = getComputedStyle(portal);
        if (computed.transform !== 'none' || computed.translate && computed.translate !== 'none' || computed.filter && computed.filter !== 'none') {
          const parentRect = portal.getBoundingClientRect(); style.left = `${placement.left - parentRect.left - portal.clientLeft + portal.scrollLeft}px`; style.top = `${placement.top - parentRect.top - portal.clientTop + portal.scrollTop}px`;
        }
      }
      for (const [key, next] of Object.entries(style)) if (menu.style[key] !== next) menu.style[key] = next;
      menu.dataset.placement = placement.placement;
      current.frame = requestAnimationFrame(position);
    };
    position(); highlight(menu, true); animateMenuOpen(menu);
    menu.addEventListener('pointerdown', event => { if (event.pointerType !== 'touch') event.preventDefault(); }, { signal: current.events.signal });
    menu.addEventListener('pointermove', event => { const option = event.target.closest('[data-index]'); if (option && option.getAttribute('aria-disabled') !== 'true') { activeIndex = Number(option.dataset.index); highlight(menu); } }, { signal: current.events.signal });
    menu.addEventListener('click', event => { event.preventDefault(); event.stopPropagation(); const option = event.target.closest('[data-index]'); if (option) commit(Number(option.dataset.index)); }, { signal: current.events.signal });
    document.addEventListener('pointerdown', event => { if (!trigger.contains(event.target) && !menu.contains(event.target)) closeSelectMenu(); }, { capture: true, signal: current.events.signal });
    document.addEventListener('focusin', event => { if (!trigger.contains(event.target) && !menu.contains(event.target)) closeSelectMenu(); }, { signal: current.events.signal });
  }

  trigger.addEventListener('click', event => { event.preventDefault(); event.stopPropagation(); if (activeMenu?.owner === owner && !activeMenu.closing) closeSelectMenu(); else open(); }, { signal: events.signal });
  trigger.addEventListener('keydown', event => {
    const current = activeMenu?.owner === owner && !activeMenu.closing ? activeMenu : null;
    const options = [...select.options];
    if (event.altKey && event.key === 'ArrowUp' && current) { event.preventDefault(); event.stopPropagation(); closeSelectMenu({ restoreFocus: true }); return; }
    if (event.key === 'Tab') { if (current) closeSelectMenu({ immediate: true }); return; }
    if (event.key === 'Escape' && current) { event.preventDefault(); event.stopPropagation(); closeSelectMenu({ restoreFocus: true }); return; }
    if (['Enter', ' '].includes(event.key)) { event.preventDefault(); event.stopPropagation(); if (current) commit(activeIndex); else open(); return; }
    if (['ArrowDown', 'ArrowUp', 'Home', 'End', 'PageDown', 'PageUp'].includes(event.key)) {
      event.preventDefault(); event.stopPropagation();
      let index;
      if (event.key === 'Home') index = nextSelectableIndex(options, -1, 1, false);
      else if (event.key === 'End') index = nextSelectableIndex(options, options.length, -1, false);
      else if (!current) index = initialIndex();
      else { const step = event.key.endsWith('Up') ? -1 : 1; index = nextSelectableIndex(options, activeIndex, step); if (event.key.startsWith('Page')) for (let n = 0; n < 4 && index >= 0; n++) index = nextSelectableIndex(options, index, step); }
      if (!current) open(index); else { activeIndex = index; highlight(current.menu, true); } return;
    }
    if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault(); const now = Date.now(); search = now > searchUntil ? event.key : search + event.key; searchUntil = now + 650;
      const query = [...search].every(char => char === search[0]) ? search[0] : search;
      const index = findSelectText(options, query, current ? activeIndex : select.selectedIndex);
      if (index >= 0) { if (current) { activeIndex = index; highlight(current.menu, true); } else commit(index); }
    }
  }, { signal: events.signal });
  select.addEventListener('change', () => { invalidShown = false; sync(); }, { signal: events.signal });
  select.addEventListener('input', sync, { signal: events.signal });
  select.addEventListener('focus', () => trigger.focus({ preventScroll: true }), { signal: events.signal });
  select.addEventListener('invalid', event => { event.preventDefault(); invalidShown = true; sync(); trigger.focus(); }, { signal: events.signal });
  select.form?.addEventListener('reset', () => queueMicrotask(() => { if (select.isConnected) { invalidShown = false; closeSelectMenu({ immediate: true }); sync(); } }), { signal: events.signal });
  for (const label of select.labels || []) label.addEventListener('click', event => { if (event.target.closest('button,input,select,textarea,a,[contenteditable]')) return; event.preventDefault(); trigger.focus(); open(); }, { signal: events.signal });
  const observer = new MutationObserver(sync);
  observer.observe(select, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['disabled', 'required', 'selected', 'label', 'value', 'hidden', 'aria-label', 'aria-labelledby', 'aria-describedby', 'aria-invalid'] });
  const fieldset = select.closest('fieldset'); const fieldsetObserver = fieldset ? new MutationObserver(sync) : null;
  if (fieldsetObserver) fieldsetObserver.observe(fieldset, { attributes: true, attributeFilter: ['disabled'] });
  signal?.addEventListener('abort', () => {
    if (activeMenu?.owner === owner) closeSelectMenu({ immediate: true });
    observer.disconnect(); fieldsetObserver?.disconnect(); events.abort(); instances.delete(select);
    if (wrapper.isConnected) { wrapper.before(select); wrapper.remove(); }
    select.classList.remove('select-native');
    for (const [attribute, previous] of [['tabindex', original.tabindex], ['aria-hidden', original.ariaHidden]]) if (previous === null) select.removeAttribute(attribute); else select.setAttribute(attribute, previous);
  }, { once: true });
  sync();
}

export function enhanceSelects(root = document, { signal } = {}) {
  if (!root || signal?.aborted) return;
  if (root.matches?.('select')) enhance(root, signal);
  for (const select of root.querySelectorAll('select')) enhance(select, signal);
}

'use client';

import { createElement as h, Fragment, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { createRoot } from 'react-dom/client';
import {
  GlassButton, GlassCard, GlassInput, GlassNav, GlassSegmented, GlassSheet, GlassSwitch, useRefraction,
} from '@zakisheriff/liquid-glass';

function Input({ value, getValue, onValue, onInput, ...props }) {
  const [text, setText] = useState(value);
  const composing = useRef(false);

  useLayoutEffect(() => {
    if (!composing.current) setText(value);
  }, [value]);

  function update(next, event) {
    setText(next);
    if (composing.current) return;
    onValue(next);
    if (event) onInput?.(event);
    // The view can normalize or reject the value without changing its model.
    queueMicrotask(() => {
      if (!composing.current) setText(getValue());
    });
  }

  return h(GlassInput, {
    ...props,
    value: text,
    onChange: event => update(event.target.value, event),
    onClear: () => update(''),
    onCompositionStart: () => { composing.current = true; },
    onCompositionEnd: event => {
      composing.current = false;
      update(event.target.value, event);
    },
  });
}

function Navigation({ activeIndex, ...props }) {
  const host = useRef(null);
  useLayoutEffect(() => {
    const firstTab = host.current.querySelector('.lg-nav > [role="tab"]');
    // Keep a keyboard entry point when a deep link has no selected tab.
    if (firstTab) firstTab.tabIndex = activeIndex <= 0 ? 0 : -1;
  }, [activeIndex, props.items.length]);
  return h('div', { ref: host, className: 'whale-glass-nav' },
    h(GlassNav, { ...props, activeIndex, className: activeIndex < 0 ? 'whale-glass-nav--unselected' : undefined }));
}

function ListOptics({ track, rail }) {
  const railRef = useRef(null);
  const lensRef = useRef(null);
  const source = useRef(track);
  useRefraction(railRef, { kind: 'surface', strength: 0.8 });
  useRefraction(lensRef, {
    kind: 'lens', strength: 1, stretch: 1, bezel: 16, zoom: 1.1,
    dispersion: 1, copy: 'refract', copyOnly: true,
  }, true, source, () => track.hasAttribute('data-lifted'));

  return h(Fragment, null,
    createPortal(h('div', { ref: railRef, className: 'lg-glass lg-track__glass' }), rail),
    h('div', { ref: lensRef, className: 'lg-glass lg-track__lens', 'data-lg-mirror-bare': '' }));
}

const controls = {
  button: GlassButton,
  card: GlassCard,
  input: Input,
  nav: Navigation,
  listOptics: ListOptics,
  segmented: GlassSegmented,
  sheet: GlassSheet,
  switch: GlassSwitch,
};

const portals = new Map();
let root;
let pending = false;

function renderPortals() {
  if (pending) return;
  pending = true;
  queueMicrotask(() => {
    pending = false;
    if (!root && !portals.size) return;
    root ??= createRoot(document.createDocumentFragment());
    root.render(Array.from(portals.values(), ({ host, node, key }) => createPortal(node, host, key)));
  });
}

let nextKey = 0;

// Each host belongs to Vue, while a single React root owns all glass controls.
export function mountLiquid(host) {
  const key = String(++nextKey);
  return {
    render(kind, props, ...children) {
      portals.set(key, { host, key, node: h(controls[kind], props, ...children) });
      renderPortals();
    },
    unmount() {
      portals.delete(key);
      renderPortals();
    },
  };
}

export function renderIcon(Icon) {
  return Icon ? h(Icon, { size: 19, stroke: 1.8, 'aria-hidden': true }) : undefined;
}

export function sheetContent(ref) {
  return h('div', { ref, className: 'whale-sheet-body' });
}

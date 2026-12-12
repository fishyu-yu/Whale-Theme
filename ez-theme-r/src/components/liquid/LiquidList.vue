<template>
  <div
    ref="track"
    class="liquid-list"
    @pointerdown="start"
    @click.capture="skipDragClick"
    @focusin="showFocus"
    @focusout="restoreFocus"
    @dragstart="preventNativeDrag"
  >
    <div ref="rail" class="liquid-list__rail" aria-hidden="true" data-lg-mirror-skip />
    <div ref="lens" class="liquid-list__lens" aria-hidden="true" data-lg-mirror-skip>
      <div class="liquid-list__selection" />
      <div ref="optic" class="liquid-list__optic" />
    </div>
    <slot />
  </div>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref, watch, watchEffect } from 'vue';
import { createSpring, SPRINGS } from '@zakisheriff/liquid-glass';
import { useLiquidIsland } from './useLiquidIsland';

const props = defineProps({ selected: [String, Number] });
const track = ref(null);
const lens = ref(null);
const rail = ref(null);
const optic = ref(null);
const optics = useLiquidIsland(optic, clearCutouts);
const horizontal = createSpring(0, SPRINGS.snap, paint);
const vertical = createSpring(0, SPRINGS.snap, paint);
const lift = createSpring(0, SPRINGS.lift, paint);
const optionSelector = '[data-liquid-option]:not(:disabled, [aria-disabled="true"])';
const masked = new Set();
let size = { width: 0, height: 0, expandedWidth: 0, expandedHeight: 0 };
let scrollPanel;
let gesture;
let suppressClick = false;
let resizeObserver;

watchEffect(() => {
  if (track.value && rail.value) optics.value?.render('listOptics', { track: track.value, rail: rail.value });
});

function option(target) {
  const item = target?.closest?.(optionSelector);
  return item?.parentElement === track.value ? item : null;
}

function selectedOption() {
  if (props.selected == null) return null;
  return Array.from(track.value?.children || []).find(item =>
    item.dataset.liquidOption === String(props.selected) && item.matches(optionSelector));
}

function clearCutouts() {
  for (const item of masked) item.style.removeProperty('--liquid-list-cutout');
  masked.clear();
}

function cutout(box, item, opacity) {
  const x = box.left - item.offsetLeft;
  const y = box.top - item.offsetTop;
  if (x > item.offsetWidth || x + box.width < 0 || y > item.offsetHeight || y + box.height < 0) return '';
  const r = box.height / 2;
  const middle = box.width - 2 * r;
  const ink = `rgb(0 0 0 / ${opacity})`;
  // The glass mirror draws refracted labels above the undistorted copy.
  return [
    'linear-gradient(#000 0 0)',
    `linear-gradient(${ink} 0 0) ${x + r}px ${y}px / ${middle}px ${box.height}px no-repeat`,
    `radial-gradient(circle ${r}px at 100% 50%, ${ink} 98%, transparent) ${x}px ${y}px / ${r}px ${box.height}px no-repeat`,
    `radial-gradient(circle ${r}px at 0 50%, ${ink} 98%, transparent) ${x + r + middle}px ${y}px / ${r}px ${box.height}px no-repeat`,
  ].join(', ');
}

function paint() {
  if (!lens.value || !track.value || !optic.value) return;
  const x = horizontal.value;
  const y = vertical.value;
  const amount = Math.max(0, Math.min(lift.value, 1.08));
  const width = size.width + (size.expandedWidth - size.width) * amount;
  const height = size.height + (size.expandedHeight - size.height) * amount;
  lens.value.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  track.value.style.setProperty('--lg-lift', String(Math.min(1, amount)));
  track.value.toggleAttribute('data-lifted', !!gesture || amount > 0.025);
  if (!size.width || !size.height) return;
  optic.value.style.scale = `${width / size.expandedWidth} ${height / size.expandedHeight}`;
  if (amount < 0.025 || !optic.value.querySelector('.lg-mirror')) return clearCutouts();
  const box = { left: x + (size.width - width) / 2, top: y + (size.height - height) / 2, width, height };
  for (const item of track.value.querySelectorAll(':scope > [data-liquid-option]')) {
    const mask = cutout(box, item, Math.min(1, amount * 3));
    if (mask) {
      item.style.setProperty('--liquid-list-cutout', mask);
      masked.add(item);
    } else if (masked.delete(item)) {
      item.style.removeProperty('--liquid-list-cutout');
    }
  }
}

function show(item, { immediate = false, velocityX = 0, velocityY = 0 } = {}) {
  if (!lens.value) return;
  const visible = lens.value.hasAttribute('data-visible');
  lens.value.toggleAttribute('data-visible', !!item);
  if (!item) return;
  const width = item.offsetWidth;
  const height = item.offsetHeight;
  const expandedHeight = height + 20;
  const expandedWidth = Math.max(width + 20, expandedHeight);
  size = { width, height, expandedWidth, expandedHeight };
  lens.value.style.width = `${width}px`;
  lens.value.style.height = `${height}px`;
  optic.value.style.width = `${expandedWidth}px`;
  optic.value.style.height = `${expandedHeight}px`;
  horizontal.tune(SPRINGS.snap);
  vertical.tune(SPRINGS.snap);
  if (velocityX) horizontal.impulse(velocityX);
  if (velocityY) vertical.impulse(velocityY);
  horizontal.set(item.offsetLeft, immediate || !visible);
  vertical.set(item.offsetTop, immediate || !visible);
}

function showFocus(event) {
  if (!gesture && event.target.matches(':focus-visible')) show(option(event.target), { immediate: true });
}

function restoreFocus(event) {
  if (!gesture && !event.currentTarget.contains(event.relatedTarget)) show(selectedOption());
}

function start(event) {
  if (gesture || !event.isPrimary || event.button !== 0) return;
  suppressClick = false;
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const item = option(event.target);
  if (!item || (event.pointerType !== 'mouse' && track.value.hasAttribute('data-scrollable') && item !== selectedOption())) return;
  // Stop the spring at its current painted position so the glass can be caught in flight.
  horizontal.stop();
  vertical.stop();
  show(item, { immediate: true });
  const box = track.value.getBoundingClientRect();
  gesture = {
    id: event.pointerId,
    capture: item,
    startX: event.clientX,
    startY: event.clientY,
    grabX: event.clientX - box.left - horizontal.value,
    grabY: event.clientY - box.top - vertical.value,
    lastX: event.clientX,
    lastY: event.clientY,
    time: event.timeStamp,
    velocityX: 0,
    velocityY: 0,
    dragging: false,
  };
  track.value.setAttribute('data-lifted', '');
  lift.tune(SPRINGS.lift);
  lift.set(1);
  item.setPointerCapture(event.pointerId);
  window.addEventListener('pointermove', move, true);
  window.addEventListener('pointerup', finish, true);
  window.addEventListener('pointercancel', cancel, true);
  window.addEventListener('blur', cancelOnBlur);
}

function resist(value, max) {
  const edge = Math.max(0, Math.min(value, max));
  return edge + Math.max(-12, Math.min(12, (value - edge) * 0.2));
}

function move(event) {
  if (event.pointerId !== gesture?.id) return;
  if (!gesture.dragging) {
    if (Math.hypot(event.clientX - gesture.startX, event.clientY - gesture.startY) < 5) return;
    gesture.dragging = true;
    track.value.setAttribute('data-dragging', '');
  }
  const box = track.value.getBoundingClientRect();
  horizontal.set(resist(event.clientX - box.left - gesture.grabX, track.value.clientWidth - size.width), true);
  vertical.set(resist(event.clientY - box.top - gesture.grabY, track.value.clientHeight - size.height), true);
  const elapsed = event.timeStamp - gesture.time;
  if (elapsed > 0) {
    gesture.velocityX = (event.clientX - gesture.lastX) * 1000 / elapsed;
    gesture.velocityY = (event.clientY - gesture.lastY) * 1000 / elapsed;
    gesture.lastX = event.clientX;
    gesture.lastY = event.clientY;
    gesture.time = event.timeStamp;
  }
}

function clearGesture() {
  const released = gesture;
  gesture = undefined;
  window.removeEventListener('pointermove', move, true);
  window.removeEventListener('pointerup', finish, true);
  window.removeEventListener('pointercancel', cancel, true);
  window.removeEventListener('blur', cancelOnBlur);
  track.value?.removeAttribute('data-dragging');
  if (released?.capture.hasPointerCapture(released.id)) released.capture.releasePointerCapture(released.id);
  return released;
}

function end(event, target) {
  if (event.pointerId !== gesture?.id) return;
  const released = clearGesture();
  const freshVelocity = released.dragging && event.timeStamp - released.time < 70;
  const limit = value => Math.max(-600, Math.min(600, value));
  lift.tune(SPRINGS.settle);
  lift.set(0);
  show(target || selectedOption(), {
    velocityX: freshVelocity ? limit(released.velocityX) : 0,
    velocityY: freshVelocity ? limit(released.velocityY) : 0,
  });
  if (!released.dragging) return;
  suppressClick = true;
  target?.click();
}

function finish(event) {
  if (!gesture?.dragging) return end(event, option(event.target));
  const target = option(document.elementFromPoint(event.clientX, event.clientY));
  end(event, target);
}

function cancel(event) { end(event, null); }

function cancelOnBlur() {
  clearGesture();
  lift.set(0, true);
  show(selectedOption());
}

function preventNativeDrag(event) {
  if (option(event.target)) event.preventDefault();
}

function skipDragClick(event) {
  if (!suppressClick || !event.detail) return;
  suppressClick = false;
  event.preventDefault();
  event.stopPropagation();
}

watch(() => props.selected, () => {
  if (!gesture) show(selectedOption());
}, { flush: 'post' });

function measure() {
  if (!track.value) return;
  track.value.toggleAttribute('data-scrollable', !!scrollPanel && scrollPanel.scrollHeight > scrollPanel.clientHeight + 1);
  if (!gesture) show(selectedOption(), { immediate: true });
}

onMounted(() => {
  scrollPanel = track.value.closest('.liquid-surface__content, .language-dropdown, .suffix-dropdown, .select-dropdown');
  if (scrollPanel && !/auto|scroll/.test(getComputedStyle(scrollPanel).overflowY)) scrollPanel = undefined;
  measure();
  if (typeof ResizeObserver !== 'function') return;
  resizeObserver = new ResizeObserver(measure);
  resizeObserver.observe(track.value);
  if (scrollPanel) resizeObserver.observe(scrollPanel);
});

onBeforeUnmount(() => {
  resizeObserver?.disconnect();
  if (gesture) clearGesture();
  horizontal.stop();
  vertical.stop();
  lift.stop();
});
</script>

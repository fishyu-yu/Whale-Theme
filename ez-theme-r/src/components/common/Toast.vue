<template>
  <Teleport to="body">
    <transition-group tag="div" name="toast-list" class="toast-container">
      <div
          v-for="toast in toasts"
          :key="toast.id"
          class="toast"
          :class="`toast-${toast.type}`"
          :data-id="toast.id"
          @click="removeToast(toast.id)"
          @mouseenter="pauseToastTimer(toast.id)"
          @mouseleave="resumeToastTimer(toast.id)"
      >
        <div class="toast-icon">
          <svg class="icon" :class="getIconClass(toast.type)">
            <use :xlink:href="getIconPath(toast.type)"></use>
          </svg>
        </div>
        <div class="toast-content" v-html="toast.message"></div>
        <div class="toast-close">
          <button type="button" class="close-btn" :aria-label="$t('common.close')" @click.stop="removeToast(toast.id)">
            &times;
          </button>
        </div>
        <div class="toast-progress-bar" :data-id="toast.id" :style="{ animationDuration: `${toast.duration}ms` }"></div>
      </div>
    </transition-group>
  </Teleport>
</template>
<script>
import { useToast } from '@/composables/useToast';
export default {
  name: 'ToastNotification',
  setup() {
    const { toasts, removeToast, pauseToastTimer, resumeToastTimer } = useToast();
    const getIconClass = (type) => {
      return `icon-${type}`;
    };
    const getIconPath = (type) => {
      switch (type) {
        case 'success':
          return '#icon-check-circle';
        case 'error':
          return '#icon-error-circle';
        case 'warning':
          return '#icon-warning';
        default:
          return '#icon-info-circle';
      }
    };
    return {
      toasts,
      removeToast,
      pauseToastTimer,
      resumeToastTimer,
      getIconClass,
      getIconPath
    };
  }
};
</script>
<style lang="scss" scoped>
.toast-container {
  position: fixed;
  bottom: max(20px, env(safe-area-inset-bottom));
  right: 20px;
  z-index: 55;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 12px;
  pointer-events: none;
  width: 400px;
  @media (max-width: 576px) {
    bottom: env(safe-area-inset-bottom);
    left: 0;
    right: 0;
    padding: 16px;
    width: 100%;
    align-items: stretch;
  }
}
@media (max-width: 850px) {
  :global(body:has(.portal-tab-bar) .toast-container) {
    bottom: calc(80px + env(safe-area-inset-bottom));
  }
}
.toast {
  min-width: 300px;
  max-width: 380px;
  background-color: var(--card-background);
  color: var(--text-color);
  border-radius: 12px;
  padding: 14px 16px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
  display: flex;
  align-items: center;
  gap: 12px;
  pointer-events: auto;
  cursor: pointer;
  overflow: hidden;
  position: relative;
  border: 1px solid var(--border-color);
  @media (max-width: 576px) {
    min-width: 0;
    width: 100%;
    max-width: none;
  }
  &.toast-success {
    border-left: 4px solid var(--success-color);
    .toast-icon {
      color: var(--success-color);
    }
    .toast-progress-bar {
      background-color: var(--success-color);
    }
  }
  &.toast-error {
    border-left: 4px solid var(--error-color);
    .toast-icon {
      color: var(--error-color);
    }
    .toast-progress-bar {
      background-color: var(--error-color);
    }
  }
  &.toast-warning {
    border-left: 4px solid var(--warning-color);
    .toast-icon {
      color: var(--warning-color);
    }
    .toast-progress-bar {
      background-color: var(--warning-color);
    }
  }
  &.toast-info {
    border-left: 4px solid var(--info-color);
    .toast-icon {
      color: var(--info-color);
    }
    .toast-progress-bar {
      background-color: var(--info-color);
    }
  }
}
.toast-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.25rem;
  .icon {
    width: 24px;
    height: 24px;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
    fill: none;
    &.icon-success {
      stroke: var(--success-color);
    }
    &.icon-error {
      stroke: var(--error-color);
    }
    &.icon-warning {
      stroke: var(--warning-color);
    }
    &.icon-info {
      stroke: var(--info-color);
    }
  }
}
.toast-content {
  flex: 1;
  overflow-wrap: anywhere;
  font-size: 14px;
  font-weight: 500;
}
.toast-close {
  display: flex;
  align-items: center;
  .close-btn {
    min-width: 32px;
    min-height: 32px;
    background: none;
    border: none;
    font-size: 1.25rem;
    line-height: 1;
    color: var(--secondary-text-color);
    cursor: pointer;
    padding: 0;
    opacity: 0.6;
    transition: opacity 100ms linear;
    &:hover {
      opacity: 1;
    }
  }
}
.toast-progress-bar {
  position: absolute;
  bottom: 0;
  left: 0;
  height: 3px;
  width: 100%;
  transform-origin: left;
  animation: progress-bar-shrink 3000ms linear forwards;
  animation-play-state: running;
  opacity: 0.8;
  will-change: transform;
}
@keyframes progress-bar-shrink {
  0% {
    transform: scaleX(1);
  }
  100% {
    transform: scaleX(0);
  }
}
.toast-list-enter-active { transition: opacity 150ms linear, transform 150ms var(--whale-out); }
.toast-list-leave-active { transition: opacity 100ms linear; pointer-events: none; }
.toast-list-enter-from { opacity: 0; transform: translateY(4px); }
.toast-list-leave-to { opacity: 0; }
@media (prefers-reduced-motion: reduce) {
  .toast-list-enter-from { transform: none; }
  .toast-progress-bar { display: none; }
}
</style>

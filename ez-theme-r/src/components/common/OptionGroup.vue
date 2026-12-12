<template>
  <div class="option-group" role="radiogroup" :aria-label="ariaLabel">
    <label v-for="item in options" :key="item.value">
      <input type="radio" :name="name" :value="item.value" :checked="modelValue === item.value"
        @change="$emit('update:modelValue', item.value)" />
      <span>
        <component v-if="item.icon" :is="item.icon" :size="17" aria-hidden="true" />
        {{ item.label }}
      </span>
    </label>
  </div>
</template>

<script setup>
import { useId } from 'vue';

defineProps({
  options: { type: Array, required: true },
  modelValue: { type: [String, Number], required: true },
  ariaLabel: { type: String, required: true },
});
defineEmits(['update:modelValue']);
const name = useId();
</script>

<style scoped>
.option-group {
  display: inline-flex;
  flex-wrap: wrap;
  min-width: 0;
  max-width: 100%;
  padding: 3px;
  gap: 3px;
  border: 1px solid var(--border-color);
  border-radius: var(--whale-inset-radius);
}
label { position: relative; flex: 1 0 auto; max-width: 100%; cursor: pointer; }
input { position: absolute; inset: 0; opacity: 0; width: 100%; height: 100%; cursor: pointer; }
span {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 8px 12px;
  min-height: 40px;
  border-radius: 9px;
  font-size: 13px;
  font-weight: 600;
  color: var(--secondary-text-color);
  overflow-wrap: anywhere;
}
label:hover span { background: var(--whale-tint); }
input:checked + span { background: var(--text-color); color: var(--background-color); }
input:focus-visible + span { outline: 2px solid var(--whale-focus); outline-offset: 2px; }
@media (forced-colors: active) {
  input:checked + span { border: 2px solid Highlight; }
}
</style>

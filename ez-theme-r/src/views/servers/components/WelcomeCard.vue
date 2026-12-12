<template>
  <div class="dashboard-card welcome-card">
    <div class="card-header">
      <h2 class="card-title">节点列表</h2>
      <LiquidChoice
        :model-value="currentView"
        :options="viewOptions"
        aria-label="节点视图"
        @update:model-value="emit('switchView', $event)"
      />
    </div>
    <div class="card-body">
      <p>查看并使用可用的服务器节点</p>
    </div>
  </div>
</template>

<script setup>
import IconList from '@tabler/icons-react/icons/IconList';
import IconMap from '@tabler/icons-react/icons/IconMap';
import LiquidChoice from '@/components/liquid/LiquidChoice.vue';

defineProps({
  currentView: {
    type: String,
    default: 'list'
  }
});

const emit = defineEmits(['switchView']);
const viewOptions = [
  { value: 'list', label: '列表视图', icon: IconList },
  { value: 'map', label: '地图视图', icon: IconMap },
];
</script>

<style lang="scss" scoped>
.dashboard-card {
  background-color: var(--card-bg);
  border-radius: 12px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.05);
  padding: 20px;
  margin-bottom: 24px;
  border: 1px solid var(--border-color);
  transition: all 0.3s ease;
  position: relative;
  
  &:hover {
    box-shadow: 0 4px 15px rgba(0, 0, 0, 0.08);
    border-color: rgba(var(--theme-color-rgb), 0.3);
  }
  
  .card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 15px;
    
    .card-title {
      font-size: 18px;
      font-weight: 600;
      margin: 0;
    }
  }
  
  .card-body {
    p {
      color: var(--text-muted);
      margin: 0;
      line-height: 1.5;
    }
  }
}

.welcome-card {
  margin-bottom: 24px;
}

</style>

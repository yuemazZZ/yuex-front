<template>
  <div ref="chartRef" class="echarts-box" :style="{ height }"></div>
</template>

<script setup name="ECharts" lang="ts">
import type { EChartsType } from 'echarts/core';
import * as echarts from 'echarts/core';
import { BarChart, LineChart, PieChart } from 'echarts/charts';
import { GridComponent, LegendComponent, TitleComponent, TooltipComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';

// 按需注册用到的图表与组件：直接 import 'echarts' 会整包引入（约 355KB gzip）且无法 tree-shake
echarts.use([BarChart, LineChart, PieChart, GridComponent, LegendComponent, TitleComponent, TooltipComponent, CanvasRenderer]);

const props = withDefaults(
  defineProps<{
    /** ECharts 配置项 */
    option: Record<string, any>;
    /** 图表高度（CSS 值） */
    height?: string;
    /** 是否整体替换 option（为 true 时不会残留上一次的 series） */
    notMerge?: boolean;
  }>(),
  {
    height: '320px',
    notMerge: true
  }
);

const chartRef = ref<HTMLDivElement>();
/** ECharts 实例；未初始化或已销毁时为 null */
let chart: EChartsType | null = null;

/**
 * 容器当前是否具备渲染条件
 *
 * keep-alive 把节点摘出文档后 clientWidth/clientHeight 为 0，
 * 此时 init/resize 会把画布压成 0×0，必须跳过
 */
const canRender = () => !!chartRef.value && chartRef.value.clientWidth > 0 && chartRef.value.clientHeight > 0;

/** 初始化图表实例 */
const initChart = () => {
  if (chart || !canRender()) return;
  chart = echarts.init(chartRef.value!);
  chart.setOption(props.option, { notMerge: props.notMerge });
};

/** 重算画布尺寸 */
const resize = () => {
  if (!chart || !canRender()) return;
  chart.resize();
};

onMounted(() => initChart());

// keep-alive 组件首次挂载同样会触发 activated；此时元素已回到文档流，可补齐初始化并纠正尺寸
onActivated(async () => {
  await nextTick();
  chart ? resize() : initChart();
});

// 标签页切换走的是 deactivated，实例需跨标签保留，这里不做任何事（尤其不要 dispose）
onDeactivated(() => {});

watch(
  () => props.option,
  (option) => chart?.setOption(option, { notMerge: props.notMerge })
);

// 窗口 resize 与侧边栏折叠都会改变容器宽度，ResizeObserver 能覆盖两种情况（随作用域自动停止）
useResizeObserver(chartRef, () => (chart ? resize() : initChart()));

onBeforeUnmount(() => {
  // 先置空再销毁：ResizeObserver 回调可能在作用域停止前触发，置空后回调会安全地空转
  const instance = chart;
  chart = null;
  instance?.dispose();
});
</script>

<style scoped>
.echarts-box {
  width: 100%;
}
</style>

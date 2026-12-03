import type { EChartsOption } from 'echarts';

/**
 * 首页统计图示例数据
 *
 * TODO 示例数据：后端暂无统计接口，下面三个图表的数值全部写死在本文件，
 *      待统计接口就绪后改为请求接口（页面上每个图表卡头已挂「示例数据」标签提示）。
 *
 * 图表主题约定：
 *   1. backgroundColor 固定 transparent —— 项目启用了 Element Plus 暗色主题
 *      （main.ts 引入 theme-chalk/dark/css-vars.css），写死白底会在暗色下出现色块
 *   2. 文字/刻度统一用 TEXT_COLOR（Element info 色），明暗两套主题下均可读
 */

/** 文字与刻度颜色（Element Plus info 色，明暗主题通用） */
const TEXT_COLOR = '#909399';
/** 坐标轴与分割线颜色（同上色系的半透明，压暗以突出数据） */
const LINE_COLOR = 'rgba(144, 147, 153, 0.3)';

/** 柱状图与折线图的通用坐标轴样式 */
const AXIS_STYLE = {
  axisLine: { lineStyle: { color: LINE_COLOR } },
  axisLabel: { color: TEXT_COLOR }
};

/** 生成最近 n 天的 MM-DD 标签，末位为今天 */
const recentDays = (n: number): string[] => {
  const days: string[] = [];
  const today = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    days.push(`${month}-${day}`);
  }
  return days;
};

/** 折线图：近 7 天待办新增与办结趋势 */
export const todoTrendOption: EChartsOption = {
  backgroundColor: 'transparent',
  tooltip: { trigger: 'axis' },
  legend: { top: 0, textStyle: { color: TEXT_COLOR }, data: ['新增待办', '办结待办'] },
  grid: { top: 40, left: 10, right: 24, bottom: 0, containLabel: true },
  xAxis: { type: 'category', boundaryGap: false, data: recentDays(7), ...AXIS_STYLE },
  yAxis: { type: 'value', minInterval: 1, axisLabel: { color: TEXT_COLOR }, splitLine: { lineStyle: { color: LINE_COLOR } } },
  series: [
    { name: '新增待办', type: 'line', smooth: true, showSymbol: false, areaStyle: { opacity: 0.12 }, data: [12, 18, 9, 24, 15, 21, 17] },
    { name: '办结待办', type: 'line', smooth: true, showSymbol: false, areaStyle: { opacity: 0.12 }, data: [8, 14, 11, 19, 17, 16, 22] }
  ]
};

/** 柱状图：各部门待办数量分布 */
export const todoDeptOption: EChartsOption = {
  backgroundColor: 'transparent',
  tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
  grid: { top: 20, left: 10, right: 24, bottom: 0, containLabel: true },
  xAxis: { type: 'category', data: ['安全部', '生产部', '设备部', '技术部', '综合部', '财务部'], ...AXIS_STYLE },
  yAxis: { type: 'value', minInterval: 1, axisLabel: { color: TEXT_COLOR }, splitLine: { lineStyle: { color: LINE_COLOR } } },
  series: [
    {
      name: '待办数量',
      type: 'bar',
      barMaxWidth: 36,
      itemStyle: { borderRadius: [4, 4, 0, 0] },
      data: [26, 19, 14, 11, 8, 5]
    }
  ]
};

/** 饼图：待办业务类型占比 */
export const todoTypeOption: EChartsOption = {
  backgroundColor: 'transparent',
  tooltip: { trigger: 'item', formatter: '{b}：{c} 条（{d}%）' },
  legend: { bottom: 0, textStyle: { color: TEXT_COLOR } },
  series: [
    {
      name: '待办业务类型',
      type: 'pie',
      // 环形（中空）样式，中间留白避免与图例、标签互相挤压
      radius: ['42%', '68%'],
      center: ['50%', '44%'],
      avoidLabelOverlap: true,
      label: { color: TEXT_COLOR, formatter: '{b} {d}%' },
      labelLine: { lineStyle: { color: LINE_COLOR } },
      data: [
        { value: 38, name: '承包商管理' },
        { value: 26, name: '隐患排查' },
        { value: 18, name: '流程审批' },
        { value: 12, name: '培训教育' },
        { value: 6, name: '其他' }
      ]
    }
  ]
};

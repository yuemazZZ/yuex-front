<template>
  <div class="p-2">
    <!-- 待办区：流程待办 + 消息通知两块并排，窄屏（xs）自动堆叠为两行 -->
    <el-row :gutter="10">
      <el-col :xs="24" :span="12" class="card-box">
        <TodoPanel
          title="流程待办"
          :list="flowList"
          :loading="flowLoading"
          :count="flowTotal"
          more-path="/flow/flowTodo"
          empty-text="暂无流程待办"
          row-key="taskId"
          clickable
          @row-click="handleFlowClick"
        >
          <template #default="{ row }">
            <div class="todo-row">
              <dict-tag :options="biz_flow_business_type" :value="row.businessType" />
              <span class="todo-title" :title="row.title">{{ row.title }}</span>
              <span class="todo-extra">{{ row.nodeName }}</span>
              <span class="todo-extra">{{ parseTime(row.assignTime, '{y}-{m}-{d}') }}</span>
            </div>
          </template>
        </TodoPanel>
      </el-col>

      <!-- 消息通知：只展示本人未读消息，点击即标记已读并跳转 -->
      <el-col :xs="24" :span="12" class="card-box">
        <TodoPanel
          title="消息通知"
          :list="messageList"
          :loading="messageLoading"
          :count="messageTotal"
          more-path="/notification"
          empty-text="暂无未读消息"
          row-key="messageId"
          clickable
          @row-click="handleMessageClick"
        >
          <template #default="{ row }">
            <div class="todo-row">
              <dict-tag :options="biz_business_type" :value="row.businessType" />
              <span class="todo-title" :title="row.title">{{ row.title }}</span>
              <span class="todo-extra">{{ parseTime(row.createTime, '{y}-{m}-{d}') }}</span>
            </div>
          </template>
        </TodoPanel>
      </el-col>
    </el-row>

    <!-- 常用功能：条目目录与个人显隐/排序均由后端驱动（GET /system/quickEntry/my），
         权限已在后端按 perms 过滤，前端只做路由可达性兜底 -->
    <el-row :gutter="10">
      <el-col :xs="24" :span="24" class="card-box">
        <QuickEntry />
      </el-col>
    </el-row>

    <!-- 统计图：数据来自 mock.ts，后端暂无统计接口 -->
    <el-row :gutter="10">
      <el-col :xs="24" :span="24" class="card-box">
        <el-card shadow="never">
          <template #header>
            <div class="chart-header">
              <span>待办趋势（近 7 天）</span>
              <el-tag type="info" size="small">示例数据</el-tag>
            </div>
          </template>
          <ECharts :option="todoTrendOption" height="320px" />
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="10">
      <el-col :xs="24" :span="12" class="card-box">
        <el-card shadow="never">
          <template #header>
            <div class="chart-header">
              <span>部门待办分布</span>
              <el-tag type="info" size="small">示例数据</el-tag>
            </div>
          </template>
          <ECharts :option="todoDeptOption" height="300px" />
        </el-card>
      </el-col>

      <el-col :xs="24" :span="12" class="card-box">
        <el-card shadow="never">
          <template #header>
            <div class="chart-header">
              <span>待办业务类型占比</span>
              <el-tag type="info" size="small">示例数据</el-tag>
            </div>
          </template>
          <ECharts :option="todoTypeOption" height="300px" />
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup name="Index" lang="ts">
import { useRoute, useRouter } from 'vue-router';
import { listFlowTodo } from '@/api/biz/flow/flowTodo';
import { listMyMessage, readMessage } from '@/api/system/message';
import { withBackUrl } from '@/utils';
import { isHttp } from '@/utils/validate';
import { parseTime } from '@/utils/ruoyi';
// 本文件是 src/views/index.vue（文件），相对路径的基准目录是 src/views/，
// 故页面局部组件要写 './index/components/xxx.vue' 而不是 './components/xxx.vue'
import TodoPanel from './index/components/TodoPanel.vue';
import QuickEntry from './index/components/QuickEntry.vue';
// 注意路径是 './index/mock'：本文件本身叫 index.vue，'./mock' 会被解析到 src/views/mock.ts
import { todoDeptOption, todoTrendOption, todoTypeOption } from './index/mock';
import type { FlowTaskInfoVo } from '@/api/biz/flow/flowTodo/types';
import type { MessageVO } from '@/api/system/message/types';

/**
 * 首页（工作台）
 *
 * 布局：流程待办 + 消息通知两块并排 → 常用功能 → 趋势折线图 → 部门柱状图 + 类型饼图
 *
 * 注意：组件名必须保持 Index —— 首页路由无 noCache，被 keep-alive 缓存，
 *      而 AppMain 的 <keep-alive :include="cachedViews"> 是按组件名匹配的
 */
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const route = useRoute();
const router = useRouter();

// 只取页面真正渲染的字典；状态无需字典（流程待办后端已固定为待办、消息固定查未读）
const { biz_business_type, biz_flow_business_type } = toRefs<any>(proxy?.useDict('biz_business_type', 'biz_flow_business_type'));

/** 首页每个待办列表展示的条数 */
const PAGE_SIZE = 5;

/** 流程待办列表 */
const flowList = ref<FlowTaskInfoVo[]>([]);
/** 流程待办加载状态 */
const flowLoading = ref(false);
/** 流程待办待看总数 */
const flowTotal = ref(0);
/** 消息通知列表（仅本人未读） */
const messageList = ref<MessageVO[]>([]);
/** 消息通知加载状态 */
const messageLoading = ref(false);
/** 未读消息总数 */
const messageTotal = ref(0);

/** 查询流程待办（当前登录人的待办，后端已按指派时间倒序，取前 5 条） */
const loadFlowTodo = async () => {
  flowLoading.value = true;
  try {
    // 不要传 status：FlowQueryBo 没有该字段，且后端已强制 status=PENDING
    const res = await listFlowTodo({ pageNum: 1, pageSize: PAGE_SIZE });
    flowList.value = res.rows ?? [];
    flowTotal.value = res.total ?? 0;
  } catch {
    flowList.value = [];
    flowTotal.value = 0;
  } finally {
    flowLoading.value = false;
  }
};

/** 查询未读消息（仅本人，后端按时间倒序，取前 5 条） */
const loadMessage = async () => {
  messageLoading.value = true;
  try {
    // 接口只需登录、无权限点，故不做 checkPermi 判断
    const res = await listMyMessage({ pageNum: 1, pageSize: PAGE_SIZE, readFlag: '0' });
    messageList.value = res.rows ?? [];
    messageTotal.value = res.total ?? 0;
  } catch {
    messageList.value = [];
    messageTotal.value = 0;
  } finally {
    messageLoading.value = false;
  }
};

/** 加载首页全部数据 */
const loadAll = () => {
  loadFlowTodo();
  loadMessage();
};

onMounted(() => loadAll());

// keep-alive 下首次挂载也会触发 activated，与 onMounted 叠加会双发请求，故跳过首次
let firstActivate = true;
onActivated(() => {
  if (firstActivate) {
    firstActivate = false;
    return;
  }
  loadAll();
});

/**
 * pcUrl 跳转：可能是站外绝对地址，也可能是站内路由，需分别处理
 *
 * 站内一律用**字符串**形式 push：`push({ path })` 不解析 path 里的 `?`，查询参数会被整段丢掉
 * （`/a?x=1` 只会导航到 `/a`），落地页拿到的是一份没有上下文的 query。
 * 顺带用 withBackUrl 捎上本页（首页），落地页的「返回」才知道该回哪儿。
 */
const jumpByPcUrl = (pcUrl: string) => {
  if (isHttp(pcUrl)) {
    window.open(pcUrl, '_blank');
  } else {
    router.push(withBackUrl(pcUrl, route.path));
  }
};

/**
 * 流程待办整行点击：带 taskId 深链到「我的待办」，落地页列表加载后自动打开对应任务的办理弹窗
 *
 * 必须用字符串形式 push（withBackUrl 内部已处理）：`push({ path })` 会丢掉 path 里的 `?taskId=`
 */
const handleFlowClick = (row: FlowTaskInfoVo) => {
  router.push(withBackUrl(`/flow/flowTodo?taskId=${row.taskId}`, route.path));
};

/** 消息点击：先标记已读再刷新列表（未读消息标记后即从首页消失），有 pcUrl 才跳转 */
const handleMessageClick = async (row: MessageVO) => {
  try {
    await readMessage(row.messageId);
  } catch {
    // 标记失败不阻断跳转，错误提示由 request.ts 统一负责
  }
  loadMessage();
  if (row.pcUrl) {
    jumpByPcUrl(row.pcUrl);
  }
};
</script>

<style lang="scss" scoped>
.chart-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.todo-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.todo-title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.todo-extra {
  flex-shrink: 0;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
</style>

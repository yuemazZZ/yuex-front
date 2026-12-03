<template>
  <div class="p-2">
    <el-card shadow="never">
      <!-- 未读 / 已读 Tab：选项取自字典 sys_message_read_flag（0未读 1已读），dict_sort 保证「未读」在前 -->
      <div class="tab-bar">
        <el-tabs v-model="activeReadFlag" @tab-change="handleQuery">
          <el-tab-pane v-for="dict in sys_message_read_flag" :key="dict.value" :label="dict.label" :name="dict.value" />
        </el-tabs>
        <!-- 仅未读时显示全部已读 -->
        <el-button link v-if="activeReadFlag === '0'" type="primary" @click="handleReadAll">全部已读</el-button>
      </div>
      <el-table v-loading="loading" border :data="messageList" :row-style="{ cursor: 'pointer' }" @row-click="handleRowClick">
        <!-- 标题与内容按 min-width 比例分摊剩余宽度（约 1:2），内容明显更宽 -->
        <el-table-column label="消息标题" align="left" prop="title" min-width="200" :show-overflow-tooltip="true" />
        <el-table-column label="消息内容" align="left" prop="content" min-width="380" :show-overflow-tooltip="true" />
        <el-table-column label="业务类型" align="center" prop="businessType" width="120">
          <template #default="scope">
            <dict-tag :options="biz_business_type" :value="scope.row.businessType" />
          </template>
        </el-table-column>
        <el-table-column label="接收时间" align="center" prop="createTime" width="180">
          <template #default="scope">
            <span>{{ parseTime(scope.row.createTime, '{y}-{m}-{d} {h}:{i}:{s}') }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" align="center" fixed="right" width="90" class-name="small-padding fixed-width">
          <template #default="scope">
            <el-button v-if="scope.row.pcUrl" link type="primary" icon="TopRight" @click.stop="handleRowClick(scope.row)">跳转</el-button>
          </template>
        </el-table-column>
      </el-table>

      <pagination v-show="total > 0" :total="total" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" @pagination="getList" />
    </el-card>
  </div>
</template>

<script setup name="Notification" lang="ts">
import { useRoute, useRouter } from 'vue-router';
import { listMyMessage, readAllMessage, readMessage } from '@/api/system/message';
import { MessageQuery, MessageVO } from '@/api/system/message/types';
import { withBackUrl } from '@/utils';
import { isHttp } from '@/utils/validate';

/**
 * 消息通知（仅本人）
 *
 * 数据是「发给当前登录人的消息」：与消息管理页（可看所有人的消息、需 system:message:* 权限）是两回事，
 * 故走 /system/message/my 系列接口，页面本身不挂权限点
 */
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const route = useRoute();
const router = useRouter();
const { biz_business_type, sys_message_read_flag } = toRefs<any>(proxy?.useDict('biz_business_type', 'sys_message_read_flag'));

const loading = ref(true);
const total = ref(0);
const messageList = ref<MessageVO[]>([]);

/** 当前 Tab 读状态（0未读 1已读），取值同字典 sys_message_read_flag */
const activeReadFlag = ref('0');

/** 未读 Tab 下点击消息才需要标记已读 */
const isUnreadTab = computed(() => activeReadFlag.value === '0');

const queryParams = reactive<MessageQuery>({
  pageNum: 1,
  pageSize: 10
});

/** 查询我的消息列表 */
const getList = async () => {
  loading.value = true;
  try {
    // 读状态由 Tab 决定，与分页条件一并提交
    const res = await listMyMessage({ ...queryParams, readFlag: activeReadFlag.value });
    messageList.value = res.rows ?? [];
    total.value = res.total ?? 0;
  } catch {
    // 错误提示由 request.ts 统一负责（ElNotification），这里只保证列表回到空态
    messageList.value = [];
    total.value = 0;
  } finally {
    // 必须放在 finally：异常时 loading 若不清零会一直转圈
    loading.value = false;
  }
};

/** Tab 切换 / 搜索按钮操作：回到第一页重新查询 */
const handleQuery = () => {
  queryParams.pageNum = 1;
  getList();
};

/** 全部已读：把本人的未读一次性置为已读 */
const handleReadAll = async () => {
  await readAllMessage();
  proxy?.$modal.msgSuccess('操作成功');
  getList();
};

/**
 * 点击一条消息
 *
 * 未读 Tab 下先标记已读，标记后该条转「已读」、列表随之刷新；随后有 pcUrl 才跳转，
 * pcUrl 可能是站外绝对地址，也可能是站内路由，需分别处理
 */
const handleRowClick = async (row: MessageVO) => {
  if (isUnreadTab.value) {
    try {
      await readMessage(row.messageId);
    } catch {
      // 标记失败不阻断跳转，错误提示由 request.ts 统一负责
    }
    getList();
  }
  if (row.pcUrl) {
    if (isHttp(row.pcUrl)) {
      window.open(row.pcUrl, '_blank');
    } else {
      // 站内用字符串形式：`push({ path })` 不解析 path 里的 `?`，pc_url 上的查询参数会全部丢掉；
      // 顺带用 withBackUrl 捎上本页，落地页的「返回」才知道该回哪儿
      router.push(withBackUrl(row.pcUrl, route.path));
    }
  }
};

onMounted(() => {
  getList();
});
</script>

<style lang="scss" scoped>
.tab-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;

  // el-tabs 头部自带下边距，与右侧按钮对齐后收掉多余高度
  :deep(.el-tabs__header) {
    margin-bottom: 0;
  }
}
</style>

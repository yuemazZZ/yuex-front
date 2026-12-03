<template>
  <div class="p-2">
    <transition :enter-active-class="proxy?.animate.searchAnimate.enter" :leave-active-class="proxy?.animate.searchAnimate.leave">
      <div v-show="showSearch" class="mb-[10px]">
        <el-card shadow="hover">
          <el-form ref="queryFormRef" :model="queryParams" :inline="true">
            <el-form-item label="接收人" prop="receiveNickName">
              <el-input v-model="queryParams.receiveNickName" placeholder="请输入接收人昵称" clearable @keyup.enter="handleQuery" />
            </el-form-item>
            <el-form-item label="业务类型" prop="businessType">
              <el-select v-model="queryParams.businessType" placeholder="请选择业务类型" clearable>
                <el-option v-for="dict in biz_business_type" :key="dict.value" :label="dict.label" :value="dict.value" />
              </el-select>
            </el-form-item>
            <el-form-item label="消息标题" prop="title">
              <el-input v-model="queryParams.title" placeholder="请输入消息标题" clearable @keyup.enter="handleQuery" />
            </el-form-item>
            <el-form-item label="是否已读" prop="readFlag">
              <el-select v-model="queryParams.readFlag" placeholder="请选择是否已读" clearable>
                <el-option v-for="dict in sys_message_read_flag" :key="dict.value" :label="dict.label" :value="dict.value" />
              </el-select>
            </el-form-item>
            <el-form-item>
              <el-button type="primary" icon="Search" @click="handleQuery">搜索</el-button>
              <el-button icon="Refresh" @click="resetQuery">重置</el-button>
            </el-form-item>
          </el-form>
        </el-card>
      </div>
    </transition>

    <el-card shadow="never">
      <template #header>
        <right-toolbar v-model:showSearch="showSearch" @queryTable="getList"></right-toolbar>
      </template>

      <el-table v-loading="loading" border :data="messageList">
        <el-table-column label="接收人" align="center" prop="receiveNickName" :show-overflow-tooltip="true" />
        <el-table-column label="消息标题" align="center" prop="title" :show-overflow-tooltip="true" />
        <el-table-column label="消息内容" align="center" prop="content" :show-overflow-tooltip="true" />
        <el-table-column label="消息类型" align="center" prop="messageType">
          <template #default="scope">
            <dict-tag :options="sys_message_type" :value="scope.row.messageType" />
          </template>
        </el-table-column>
        <el-table-column label="业务类型" align="center" prop="businessType">
          <template #default="scope">
            <dict-tag :options="biz_business_type" :value="scope.row.businessType" />
          </template>
        </el-table-column>
        <el-table-column label="是否已读" align="center" prop="readFlag">
          <template #default="scope">
            <dict-tag :options="sys_message_read_flag" :value="scope.row.readFlag" />
          </template>
        </el-table-column>
        <el-table-column label="阅读时间" align="center" prop="readTime" width="180">
          <template #default="scope">
            <span>{{ parseTime(scope.row.readTime, '{y}-{m}-{d}') }}</span>
          </template>
        </el-table-column>
        <el-table-column label="PC端跳转地址" align="center" prop="pcUrl" :show-overflow-tooltip="true" />
        <el-table-column label="APP端跳转地址" align="center" prop="appUrl" :show-overflow-tooltip="true" />
      </el-table>

      <pagination v-show="total > 0" :total="total" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" @pagination="getList" />
    </el-card>
  </div>
</template>

<script setup name="Message" lang="ts">
import {listMessage} from '@/api/system/message';
import {MessageQuery, MessageVO} from '@/api/system/message/types';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { sys_message_type, biz_business_type, sys_message_read_flag } = toRefs<any>(proxy?.useDict('sys_message_type', 'biz_business_type', 'sys_message_read_flag'));

const messageList = ref<MessageVO[]>([]);
const loading = ref(true);
const showSearch = ref(true);
const total = ref(0);

const queryFormRef = ref<ElFormInstance>();

const queryParams = reactive<MessageQuery>({
  pageNum: 1,
  pageSize: 10,
  receiveNickName: undefined,
  title: undefined,
  businessType: undefined,
  readFlag: undefined
});

/** 查询消息通知列表 */
const getList = async () => {
  loading.value = true;
  const res = await listMessage(queryParams);
  messageList.value = res.rows;
  total.value = res.total;
  loading.value = false;
}

/** 搜索按钮操作 */
const handleQuery = () => {
  queryParams.pageNum = 1;
  getList();
}

/** 重置按钮操作 */
const resetQuery = () => {
  queryFormRef.value?.resetFields();
  handleQuery();
}

onMounted(() => {
  getList();
});
</script>

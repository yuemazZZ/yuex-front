<template>
  <div style="width: 100%">
    <el-button type="primary" link icon="Plus" @click="addNode">添加节点</el-button>

    <el-card v-for="(node, index) in nodes" :key="index" class="mb-2" shadow="never">
      <template #header>
        <div class="flex justify-between items-center">
          <span>节点 {{ index + 1 }}</span>
          <el-button link type="danger" icon="Delete" @click="removeNode(index)">删除</el-button>
        </div>
      </template>

      <el-row :gutter="12">
        <el-col :span="24">
          <div class="node-label">节点名称</div>
          <el-input v-model="node.nodeName" placeholder="节点名称" />
        </el-col>
      </el-row>

      <el-row :gutter="12" class="mt-2">
        <el-col :span="12">
          <div class="node-label">审批人类型</div>
          <el-select v-model="node.approverType" placeholder="审批人类型" style="width: 100%">
            <el-option v-for="d in biz_flow_approver_type" :key="d.value" :label="d.label" :value="d.value" />
          </el-select>
        </el-col>
        <el-col :span="12">
          <div class="node-label">审批方式</div>
          <el-select v-model="node.approveMode" placeholder="审批方式" style="width: 100%">
            <el-option v-for="d in biz_flow_approve_mode" :key="d.value" :label="d.label" :value="d.value" />
          </el-select>
        </el-col>
      </el-row>

      <div class="mt-2">
        <div class="node-label">审批人配置</div>
        <template v-if="node.approverType === 'user'">
          <el-tag v-for="u in userMap[index] || []" :key="u.userId" closable class="mr-1" @close="removeUser(index, u.userId)">{{
            u.nickName
          }}</el-tag>
          <el-button link type="primary" icon="User" @click="openUserSelect(index)">选择用户</el-button>
        </template>
        <template v-else-if="node.approverType === 'role'">
          <el-tag v-for="r in roleMap[index] || []" :key="r.roleId" closable class="mr-1" @close="removeRole(index, r.roleId)">{{
            r.roleName
          }}</el-tag>
          <el-button link type="primary" icon="User" @click="openRoleSelect(index)">选择角色</el-button>
        </template>
        <el-input v-else v-model="node.approverConfig" placeholder="如 #SysUserService.getDeptLeader(#initiatorId)" />
      </div>

      <!-- 首节点没有上一审批人，无需此项 -->
      <div v-if="index > 0" class="mt-2 flex items-center">
        <span class="node-label mb-0 mr-2">由上一审批人指定</span>
        <el-switch v-model="node.pickAssignee" active-value="1" inactive-value="0" />
        <span class="ml-2 text-xs text-gray-400">开启后上面的审批人配置只作为候选范围</span>
      </div>

      <div class="mt-2">
        <div class="node-label">条件表达式</div>
        <el-input v-model="node.conditionExpr" type="textarea" :rows="2" placeholder="如 amount > 1000" />
      </div>
    </el-card>

    <user-select ref="userSelectRef" :data="currentUserIds" @confirmCallBack="onUserConfirm" />
    <role-select ref="roleSelectRef" :data="currentRoleIds" @confirmCallBack="onRoleConfirm" />
  </div>
</template>

<script setup lang="ts">
import { optionSelect as optionSelectUser } from '@/api/system/user';
import { optionSelect as optionSelectRole } from '@/api/system/role';

const props = defineProps<{ nodes: any[] }>();

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { biz_flow_approver_type, biz_flow_approve_mode } = toRefs<any>(proxy?.useDict('biz_flow_approver_type', 'biz_flow_approve_mode'));

const userSelectRef = ref();
const roleSelectRef = ref();
const currentNodeIndex = ref(-1);
const currentRoleIndex = ref(-1);
const userMap = ref<Record<number, any[]>>({});
const roleMap = ref<Record<number, any[]>>({});

/**
 * 添加节点
 *
 * nodeType 固定为「审批」：编辑器里列出的每一行都是审批节点，
 * 开始/结束节点由后端在保存流程定义时自动追加（BizFlowDefinitionServiceImpl#insertNodes），
 * 排序也由后端按顺序分配。此处不开放类型选择，避免选出非审批节点导致
 * 该节点被 generateChain 跳过、白占排序位，甚至整条定义没有可用审批节点。
 */
const addNode = () => {
  props.nodes.push({
    nodeName: '',
    nodeType: '1',
    approverType: 'user',
    approverConfig: '',
    approveMode: 'single',
    pickAssignee: '0',
    conditionExpr: ''
  });
};

/** 删除节点（后面的节点会前移一位，回显缓存必须跟着平移，否则标签会错位到别的节点上） */
const removeNode = (index: number) => {
  props.nodes.splice(index, 1);
  const shift = (map: Record<number, any[]>) => {
    const next: Record<number, any[]> = {};
    Object.keys(map).forEach((key) => {
      const i = Number(key);
      if (i < index) next[i] = map[i];
      else if (i > index) next[i - 1] = map[i];
    });
    return next;
  };
  userMap.value = shift(userMap.value);
  roleMap.value = shift(roleMap.value);
};

/** 解析审批人配置中的ID列表 */
const parseIds = (config: string) => {
  if (!config) return [];
  try {
    const arr = JSON.parse(config);
    return Array.isArray(arr) ? arr.map(String) : [];
  } catch {
    return config
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
};

/** 当前编辑节点的用户ID列表（UserSelect 回显用） */
const currentUserIds = computed(() => {
  if (currentNodeIndex.value < 0) return [];
  const config = props.nodes[currentNodeIndex.value]?.approverConfig || '';
  return parseIds(config);
});

/** 当前编辑节点的角色ID列表（RoleSelect 回显用） */
const currentRoleIds = computed(() => {
  if (currentRoleIndex.value < 0) return [];
  const config = props.nodes[currentRoleIndex.value]?.approverConfig || '';
  return parseIds(config);
});

/** 打开用户选择弹窗 */
const openUserSelect = (index: number) => {
  currentNodeIndex.value = index;
  userSelectRef.value?.open();
};

/** 用户选择确认回调 */
const onUserConfirm = (users: any[]) => {
  if (currentNodeIndex.value < 0) return;
  userMap.value[currentNodeIndex.value] = users;
  props.nodes[currentNodeIndex.value].approverConfig = JSON.stringify(users.map((u) => u.userId));
};

/** 移除已选用户 */
const removeUser = (index: number, userId: number) => {
  const users = (userMap.value[index] || []).filter((u) => u.userId !== userId);
  userMap.value[index] = users;
  props.nodes[index].approverConfig = JSON.stringify(users.map((u) => u.userId));
};

/** 打开角色选择弹窗 */
const openRoleSelect = (index: number) => {
  currentRoleIndex.value = index;
  roleSelectRef.value?.open();
};

/** 角色选择确认回调 */
const onRoleConfirm = (roles: any[]) => {
  if (currentRoleIndex.value < 0) return;
  roleMap.value[currentRoleIndex.value] = roles;
  props.nodes[currentRoleIndex.value].approverConfig = JSON.stringify(roles.map((r) => r.roleId));
};

/** 移除已选角色 */
const removeRole = (index: number, roleId: number) => {
  const roles = (roleMap.value[index] || []).filter((r) => r.roleId !== roleId);
  roleMap.value[index] = roles;
  props.nodes[index].approverConfig = JSON.stringify(roles.map((r) => r.roleId));
};

/** 回显：根据已有审批人配置反查用户/角色名称 */
const resolveNodeDisplay = async (nodes?: any[]) => {
  const list = nodes || props.nodes;
  // 先清空：userMap/roleMap 是按下标存的回显缓存，而本组件在弹窗关闭后不会销毁，
  // 不清空的话上一次的审批人标签会残留到本次同下标的节点上（节点 approverConfig 为空也照样显示）
  userMap.value = {};
  roleMap.value = {};
  const userConfigs: { index: number; ids: string[] }[] = [];
  const roleConfigs: { index: number; ids: string[] }[] = [];
  list.forEach((node, index) => {
    if (node.approverType === 'user' && node.approverConfig) {
      userConfigs.push({ index, ids: parseIds(node.approverConfig) });
    } else if (node.approverType === 'role' && node.approverConfig) {
      roleConfigs.push({ index, ids: parseIds(node.approverConfig) });
    }
  });
  const allUserIds = [...new Set(userConfigs.flatMap((c) => c.ids))];
  if (allUserIds.length > 0) {
    const res = await optionSelectUser(allUserIds);
    const userById = new Map((res.data as any[]).map((u) => [String(u.userId), u]));
    userConfigs.forEach((c) => {
      userMap.value[c.index] = c.ids.map((id) => userById.get(String(id))).filter(Boolean);
    });
  }
  const allRoleIds = [...new Set(roleConfigs.flatMap((c) => c.ids))];
  if (allRoleIds.length > 0) {
    const res = await optionSelectRole(allRoleIds);
    const roleById = new Map((res.data as any[]).map((r) => [String(r.roleId), r]));
    roleConfigs.forEach((c) => {
      roleMap.value[c.index] = c.ids.map((id) => roleById.get(String(id))).filter(Boolean);
    });
  }
};

defineExpose({ resolveNodeDisplay });
</script>

<style scoped>
.node-label {
  font-size: 12px;
  color: #909399;
  margin-bottom: 4px;
  line-height: 1.5;
}
</style>

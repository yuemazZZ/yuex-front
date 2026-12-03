<template>
  <el-card shadow="never">
    <template #header>
      <div class="panel-header">
        <span>常用功能</span>
        <el-button link type="primary" icon="Edit" @click="handleEdit">编辑</el-button>
      </div>
    </template>

    <div v-loading="loading" class="quick-entry">
      <el-empty v-if="!loading && !visibleEntries.length" :image-size="60" description="暂无可用的常用功能，可点击右上角「编辑」添加" />
      <div v-for="item in visibleEntries" :key="item.entryId" class="entry-item" @click="handleClick(item)">
        <entry-icon :icon-url="item.iconUrl" :name="item.entryName" :size="26" />
        <span class="entry-label" :title="item.entryName">{{ item.entryName }}</span>
      </div>
    </div>

    <quick-entry-edit-dialog ref="editDialogRef" @success="loadEntries" />
  </el-card>
</template>

<script setup name="QuickEntry" lang="ts">
import { listMyQuickEntry } from '@/api/system/quickEntry';
import { QuickEntryVO } from '@/api/system/quickEntry/types';
import { usePermissionStore } from '@/store/modules/permission';
import QuickEntryEditDialog from './QuickEntryEditDialog.vue';
import EntryIcon from './EntryIcon.vue';

/** 跳转类型：外链（站内路由为 '0'） */
const LINK_TYPE_EXTERNAL = '1';

const router = useRouter();
const permissionStore = usePermissionStore();

const loading = ref(false);
const entries = ref<QuickEntryVO[]>([]);
const editDialogRef = ref<InstanceType<typeof QuickEntryEditDialog>>();

/** 递归收集路由表中的完整路径（vue-router 会把父子 path 拼接起来，这里做同样的拼接） */
const collectPaths = (list: any[], parent = ''): string[] => {
  const paths: string[] = [];
  list.forEach((route) => {
    if (!route.path) return;
    const full = route.path.startsWith('/') ? route.path : `${parent}/${route.path}`.replace(/\/{2,}/g, '/');
    paths.push(full);
    if (route.children?.length) {
      paths.push(...collectPaths(route.children, full));
    }
  });
  return paths;
};

/** 当前用户实际可访问的路由路径集合 */
const reachablePaths = computed(() => new Set(collectPaths(permissionStore.routes as any[])));

/**
 * 过滤后的常用功能
 *
 * 权限过滤已在后端按 perms 完成（走 Sa-Token 通配匹配，超管 *:*:* 也能正确命中），此处不再重复判断。
 * 但路由可达性只能在前端判断——后端拿不到当前用户经 sys_menu 生成的动态路由表，
 * 站内路径若已失效，router.push 会被通配路由吞成 404 页面。
 * 外链不参与该判断，也不受动态路由表约束。
 */
const visibleEntries = computed(() => entries.value.filter((item) => item.linkType === LINK_TYPE_EXTERNAL || reachablePaths.value.has(item.path)));

/** 加载当前登录人的常用功能 */
const loadEntries = async () => {
  loading.value = true;
  try {
    const res = await listMyQuickEntry();
    entries.value = res.data || [];
  } finally {
    loading.value = false;
  }
};

/** 点击条目跳转：外链新开标签页，站内路由走 router */
const handleClick = (item: QuickEntryVO) => {
  if (item.linkType === LINK_TYPE_EXTERNAL) {
    window.open(item.path, '_blank', 'noopener,noreferrer');
    return;
  }
  router.push(item.path);
};

/** 打开发「编辑常用功能」弹窗 */
const handleEdit = () => {
  editDialogRef.value?.open();
};

onMounted(() => {
  loadEntries();
});
</script>

<style lang="scss" scoped>
.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.quick-entry {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  min-height: 60px;
}

.entry-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 96px;
  padding: 14px 0;
  border-radius: var(--el-border-radius-base);
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    background-color: var(--el-fill-color-light);
    color: var(--el-color-primary);

    :deep(.entry-icon) {
      transform: translateY(-2px);
    }
  }
}

.entry-label {
  max-width: 100%;
  overflow: hidden;
  font-size: 13px;
  color: var(--el-text-color-regular);
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>

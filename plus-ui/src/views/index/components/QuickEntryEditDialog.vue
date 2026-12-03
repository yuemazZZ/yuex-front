<template>
  <el-dialog v-model="visible" title="编辑常用功能" width="720px" append-to-body>
    <div v-loading="loading" class="quick-entry-edit">
      <el-alert type="info" :closable="false" show-icon class="tip">
        <template #title>选中的条目会按下方顺序展示在首页；「恢复默认」会清空你的个性化设置，改为管理员配置的默认集。</template>
      </el-alert>

      <div class="section-title">
        已选（{{ selectedEntries.length }}）
        <span class="section-hint">数字即首页展示顺序</span>
      </div>
      <el-empty v-if="!selectedEntries.length" :image-size="50" description="尚未选择任何条目" />
      <div v-else class="entry-grid">
        <div v-for="(entry, index) in selectedEntries" :key="entry.entryId" class="entry-chip is-selected">
          <span class="order-badge">{{ index + 1 }}</span>
          <entry-icon :icon-url="entry.iconUrl" :name="entry.entryName" :size="20" />
          <span class="entry-name" :title="entry.entryName">{{ entry.entryName }}</span>
          <el-button link type="primary" icon="Top" :disabled="index === 0" @click="moveUp(index)" />
          <el-button link type="primary" icon="Bottom" :disabled="index === selectedEntries.length - 1" @click="moveDown(index)" />
          <el-button link type="danger" icon="Close" @click="removeEntry(entry.entryId)" />
        </div>
      </div>

      <div class="section-title">可选（{{ unselectedEntries.length }}）</div>
      <el-empty v-if="!unselectedEntries.length" :image-size="50" description="没有更多可选的条目" />
      <div v-else class="entry-grid">
        <div v-for="entry in unselectedEntries" :key="entry.entryId" class="entry-chip" :title="entry.path" @click="addEntry(entry.entryId)">
          <entry-icon :icon-url="entry.iconUrl" :name="entry.entryName" :size="20" />
          <span class="entry-name">{{ entry.entryName }}</span>
          <el-icon class="add-icon"><Plus /></el-icon>
        </div>
      </div>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <el-button type="warning" plain :loading="resetting" @click="handleReset">恢复默认</el-button>
        <el-button type="primary" :loading="saving" @click="handleSave">确 定</el-button>
        <el-button @click="visible = false">取 消</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup name="QuickEntryEditDialog" lang="ts">
import { listMyOptionalQuickEntry, listMyQuickEntry, resetMyQuickEntry, saveMyQuickEntry } from '@/api/system/quickEntry';
import { QuickEntryVO } from '@/api/system/quickEntry/types';
import EntryIcon from './EntryIcon.vue';

const emit = defineEmits<{ (e: 'success'): void }>();

const { proxy } = getCurrentInstance() as ComponentInternalInstance;

const visible = ref(false);
const loading = ref(false);
const saving = ref(false);
const resetting = ref(false);

/** 当前用户可选的条目全集 */
const optionalEntries = ref<QuickEntryVO[]>([]);
/** 当前用户选中的条目ID，数组顺序即展示顺序 */
const selectedIds = ref<Array<string | number>>([]);

const entryMap = computed(() => new Map(optionalEntries.value.map((item) => [String(item.entryId), item])));

/** 已选条目（保持用户排序） */
const selectedEntries = computed(() => selectedIds.value.map((id) => entryMap.value.get(String(id))).filter((item): item is QuickEntryVO => !!item));

/** 未选条目 */
const unselectedEntries = computed(() =>
  optionalEntries.value.filter((item) => !selectedIds.value.some((id) => String(id) === String(item.entryId)))
);

/** 打开弹窗并加载当前配置 */
const open = async () => {
  visible.value = true;
  loading.value = true;
  try {
    const [optionalRes, myRes] = await Promise.all([listMyOptionalQuickEntry(), listMyQuickEntry()]);
    optionalEntries.value = optionalRes.data || [];
    // 只保留仍然可选的条目ID，避免已停用/已删除的条目残留在已选区
    selectedIds.value = (myRes.data || []).map((item) => item.entryId).filter((id) => entryMap.value.has(String(id)));
  } finally {
    loading.value = false;
  }
};

/** 添加条目到已选区（追加到末尾） */
const addEntry = (entryId: string | number) => {
  selectedIds.value.push(entryId);
};

/** 从已选区移除条目 */
const removeEntry = (entryId: string | number) => {
  selectedIds.value = selectedIds.value.filter((id) => String(id) !== String(entryId));
};

/** 上移一位 */
const moveUp = (index: number) => {
  if (index <= 0) return;
  const list = [...selectedIds.value];
  [list[index - 1], list[index]] = [list[index], list[index - 1]];
  selectedIds.value = list;
};

/** 下移一位 */
const moveDown = (index: number) => {
  const list = [...selectedIds.value];
  if (index >= list.length - 1) return;
  [list[index + 1], list[index]] = [list[index], list[index + 1]];
  selectedIds.value = list;
};

/** 保存选择 */
const handleSave = async () => {
  saving.value = true;
  try {
    await saveMyQuickEntry(selectedIds.value);
    proxy?.$modal.msgSuccess('保存成功');
    visible.value = false;
    emit('success');
  } finally {
    saving.value = false;
  }
};

/** 恢复为管理员配置的默认集 */
const handleReset = async () => {
  await proxy?.$modal.confirm('是否确认恢复为默认的常用功能？你的个性化设置将被清空。');
  resetting.value = true;
  try {
    await resetMyQuickEntry();
    proxy?.$modal.msgSuccess('已恢复默认');
    visible.value = false;
    emit('success');
  } finally {
    resetting.value = false;
  }
};

defineExpose({ open });
</script>

<style lang="scss" scoped>
.quick-entry-edit {
  min-height: 200px;
}

.tip {
  margin-bottom: 12px;
}

.section-title {
  margin: 8px 0;
  font-size: 14px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}

.section-hint {
  margin-left: 8px;
  font-size: 12px;
  font-weight: 400;
  color: var(--el-text-color-secondary);
}

.entry-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.entry-chip {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 140px;
  padding: 6px 8px;
  border: 1px solid var(--el-border-color);
  border-radius: var(--el-border-radius-base);
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    border-color: var(--el-color-primary);
    color: var(--el-color-primary);

    .add-icon {
      opacity: 1;
    }
  }

  &.is-selected {
    border-color: var(--el-color-primary-light-5);
    background-color: var(--el-color-primary-light-9);
    cursor: default;

    &:hover {
      border-color: var(--el-color-primary-light-5);
      color: inherit;
    }
  }
}

.entry-name {
  flex: 1;
  overflow: hidden;
  font-size: 13px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.order-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background-color: var(--el-color-primary);
  color: #fff;
  font-size: 11px;
}

.add-icon {
  opacity: 0;
  transition: opacity 0.2s;
}
</style>

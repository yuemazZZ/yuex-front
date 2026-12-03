<template>
  <div>
    <el-dialog v-model="deptDialog.visible.value" :title="deptDialog.title.value" width="600px" append-to-body>
      <el-input v-model="deptName" placeholder="请输入部门名称" prefix-icon="Search" clearable />
      <!-- check-strictly：勾选不联动父子节点。默认联动时，勾中某个唯一的班组会把它的车间一并勾上（选择结果凭空多出上级） -->
      <el-tree
        ref="deptTreeRef"
        class="mt-2"
        node-key="deptId"
        :data="deptOptions"
        :props="{ label: 'deptName', children: 'children' } as any"
        :filter-node-method="filterNode"
        show-checkbox
        check-strictly
        highlight-current
        default-expand-all
      />
      <template #footer>
        <el-button @click="close">取消</el-button>
        <el-button type="primary" @click="confirm">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { listIgnoreDataScope } from '@/api/system/dept';
import { DeptVO } from '@/api/system/dept/types';
import useDialog from '@/hooks/useDialog';

interface PropType {
  modelValue?: DeptVO[] | DeptVO | undefined;
  multiple?: boolean;
  data?: string | number | (string | number)[] | undefined;
}
const prop = withDefaults(defineProps<PropType>(), {
  multiple: true,
  modelValue: undefined,
  data: undefined
});
const emit = defineEmits(['update:modelValue', 'confirmCallBack']);

const { proxy } = getCurrentInstance() as ComponentInternalInstance;

const deptName = ref('');
const deptOptions = ref<DeptVO[]>([]);
const deptTreeRef = ref<ElTreeInstance>();

const deptDialog = useDialog({
  title: '部门选择'
});

/**
 * deptId 字符串 → 树节点上的原始值 的映射
 *
 * 后端超长 Long 会序列化成字符串（BigNumberSerializer），所以节点 deptId 可能是 number 也可能是 string，
 * 同一棵树里两种类型可能并存，回显时必须还原成节点上的原始值才能匹配上
 */
const deptIdMap = computed(() => {
  const map = new Map<string, string | number>();
  const walk = (nodes: DeptVO[]) => {
    nodes.forEach((node) => {
      map.set(String(node.deptId), node.deptId);
      if (node.children?.length) {
        walk(node.children);
      }
    });
  };
  walk(deptOptions.value);
  return map;
});

/**
 * 解析传入的部门ID，还原成树节点上的原始值类型（用于回显勾选）
 *
 * 不能用 Number() 转换：雪花ID 超出 JS 安全整数范围，转换会被截断，导致回显勾选不上
 */
const computedIds = (data: string | number | (string | number)[] | undefined): (string | number)[] => {
  let ids: string[];
  if (data === '' || data === null || data === undefined) {
    return [];
  }
  if (data instanceof Array) {
    ids = data.map((item) => String(item));
  } else if (typeof data === 'string') {
    ids = data.split(',').map((s) => s.trim());
  } else if (typeof data === 'number') {
    ids = [String(data)];
  } else {
    return [];
  }
  return ids.filter(Boolean).map((id) => deptIdMap.value.get(id) ?? id);
};

const defaultSelectDeptIds = computed(() => computedIds(prop.data));

/** 根据名称筛选部门树 */
watchEffect(
  () => {
    deptTreeRef.value?.filter(deptName.value);
  },
  {
    flush: 'post' // watchEffect会在DOM挂载或者更新之前就会触发，此属性控制在DOM元素更新后运行
  }
);

/** 通过名称过滤节点 */
const filterNode = (value: string, data: any) => {
  if (!value) return true;
  return data.deptName.indexOf(value) !== -1;
};

/** 查询部门树结构 */
const getTreeSelect = async () => {
  const res = await listIgnoreDataScope();
  const data = proxy?.handleTree<DeptVO>(res.data, 'deptId');
  if (data) {
    deptOptions.value = data;
  }
};

/** 初始化选中数据（反显） */
const initSelectDept = async () => {
  await nextTick();
  if (defaultSelectDeptIds.value.length > 0) {
    deptTreeRef.value?.setCheckedKeys(defaultSelectDeptIds.value);
  }
};

/** 确认选择 */
const confirm = () => {
  const checkedNodes = (deptTreeRef.value?.getCheckedNodes(false, false) || []) as DeptVO[];
  emit('update:modelValue', checkedNodes);
  emit('confirmCallBack', checkedNodes);
  deptDialog.closeDialog();
};

const close = () => {
  deptDialog.closeDialog();
};

watch(
  () => deptDialog.visible.value,
  async (newValue: boolean) => {
    if (newValue) {
      await getTreeSelect(); // 初始化部门树
      await initSelectDept(); // 初始化已选数据
    } else {
      deptTreeRef.value?.setCheckedKeys([]);
      deptName.value = '';
    }
  }
);

defineExpose({
  open: deptDialog.openDialog,
  close: deptDialog.closeDialog
});
</script>

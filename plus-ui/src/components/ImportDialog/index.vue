<template>
  <el-dialog v-model="visible" :title="title" width="480px" append-to-body destroy-on-close @closed="handleClosed">
    <!-- 页面自己的表单项（如「导入到哪个承包商」），没有就不占位 -->
    <el-form v-if="$slots.extra" label-width="80px">
      <slot name="extra" />
    </el-form>

    <el-upload
      ref="uploadRef"
      v-model:file-list="fileList"
      :limit="1"
      :accept="accept"
      :headers="headers"
      :action="uploadAction"
      :disabled="isUploading"
      :on-progress="handleFileUploadProgress"
      :on-success="handleFileSuccess"
      :on-error="handleFileError"
      :auto-upload="false"
      drag
    >
      <el-icon class="el-icon--upload">
        <i-ep-upload-filled />
      </el-icon>
      <div class="el-upload__text">将文件拖到此处，或<em>点击上传</em></div>
      <template #tip>
        <div class="text-center el-upload__tip">
          <slot name="tip">
            <div class="el-upload__tip">仅允许导入 xls、xlsx 格式文件。</div>
          </slot>
          <div v-if="templateUrl">
            <el-link type="primary" :underline="false" style="font-size: 12px; vertical-align: baseline" @click="downloadTemplate">下载模板</el-link>
          </div>
        </div>
      </template>
    </el-upload>

    <template #footer>
      <div class="dialog-footer">
        <el-button type="primary" :loading="isUploading" @click="submitFileForm">确 定</el-button>
        <el-button :disabled="isUploading" @click="visible = false">取 消</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { globalHeaders } from '@/utils/request';
import { tansParams } from '@/utils/ruoyi';
import { ElMessageBox, type UploadFile, type UploadInstance, type UploadUserFile } from 'element-plus';

/**
 * 通用导入弹窗
 *
 * 只负责「选文件 → 上传 → 展示导入结果」这条公共链路，页面差异全靠 props / 插槽：
 * 额外的表单项走 `#extra` 插槽（如承包商人员导入要选承包商），提示文案走 `#tip` 插槽。
 * 接口约定与后端 `ExcelController` 那套一致 —— 上传地址收 `MultipartFile`，
 * 返回 `R<String>`（导入结果是一段 HTML 文案，成功失败都走 `on-success`，不走 axios 拦截器）。
 */
interface Props {
  /** 弹窗标题 */
  title?: string;
  /** 上传接口（不含 VITE_APP_BASE_API 前缀，如 ctr/contractorUser/importData） */
  url: string;
  /** 追加到上传地址上的查询参数（空值会被丢弃） */
  params?: Record<string, any>;
  /** 模板下载接口（不传则不显示「下载模板」） */
  templateUrl?: string;
  /** 模板下载文件名前缀（时间戳会自动拼上） */
  templateName?: string;
  /** 允许上传的文件类型 */
  accept?: string;
  /**
   * 提交前校验：页面自己的必填项在这里拦（返回 false 则中断）
   *
   * 页面自身的表单在 `#extra` 插槽里，提交按钮在组件内，只能这样把「能不能提交」问回页面。
   */
  beforeSubmit?: () => boolean;
}

const props = withDefaults(defineProps<Props>(), {
  title: '数据导入',
  params: () => ({}),
  templateUrl: '',
  templateName: '导入模板',
  accept: '.xlsx, .xls'
});

const emit = defineEmits<{ (e: 'success'): void; (e: 'closed'): void }>();

const { proxy } = getCurrentInstance() as ComponentInternalInstance;

const visible = ref(false);
const isUploading = ref(false);
const headers = globalHeaders();
const uploadRef = ref<UploadInstance>();
/** el-upload 未对外暴露 uploadFiles，用 v-model:file-list 做提交前校验 */
const fileList = ref<UploadUserFile[]>([]);

/** 上传地址：基础前缀 + 接口路径 + 页面参数（每次提交时按当前值取，切换参数无需重建组件） */
const uploadAction = computed(() => {
  const query = tansParams(props.params);
  return `${import.meta.env.VITE_APP_BASE_API}/${props.url}${query ? `?${query}` : ''}`;
});

/** 打开导入弹窗 */
const open = () => {
  isUploading.value = false;
  fileList.value = [];
  visible.value = true;
};

/** 关闭后清干净，下次打开是空白状态；页面自己的表单在 @closed 里各自重置 */
const handleClosed = () => {
  isUploading.value = false;
  fileList.value = [];
  uploadRef.value?.clearFiles();
  emit('closed');
};

/** 下载导入模板 */
const downloadTemplate = () => {
  proxy?.download(props.templateUrl, {}, `${props.templateName}_${new Date().getTime()}.xlsx`);
};

const handleFileUploadProgress = () => {
  isUploading.value = true;
};

/** 导入完成：展示分析文案并刷新列表 */
const handleFileSuccess = (response: any, file: UploadFile) => {
  isUploading.value = false;
  uploadRef.value?.handleRemove(file);
  // 业务失败仍走 on-success（el-upload 不走 axios 拦截器）
  if (response?.code !== undefined && response.code !== 200) {
    proxy?.$modal.msgError(response.msg || '导入失败');
    return;
  }
  visible.value = false;
  const content = (typeof response?.data === 'string' && response.data) || response?.msg || '导入完成';
  ElMessageBox.alert(`<div style="overflow: auto; overflow-x: hidden; max-height: 70vh; padding: 10px 20px 0;">${content}</div>`, '导入结果', {
    dangerouslyUseHTMLString: true
  });
  emit('success');
};

const handleFileError = () => {
  isUploading.value = false;
  proxy?.$modal.msgError('导入失败，请稍后重试');
};

/**
 * 文件名后缀是否在 accept 里（accept 形如 `.xlsx, .xls`）
 *
 * 拖拽文件、或多个后缀里含通配时浏览器不一定拦得住，提交前自己再认一遍。
 */
const isAcceptedFile = (fileName: string) => {
  const suffixes = props.accept
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter((item) => item.startsWith('.'));
  return !suffixes.length || suffixes.some((suffix) => fileName.toLowerCase().endsWith(suffix));
};

/** 提交前校验：页面必填项 → 文件是否已选 → 文件格式 */
const submitFileForm = () => {
  if (props.beforeSubmit && !props.beforeSubmit()) {
    return;
  }
  if (!fileList.value.length) {
    proxy?.$modal.msgError('请选择要导入的文件');
    return;
  }
  const fileName = fileList.value[0]?.name ?? '';
  if (fileName && !isAcceptedFile(fileName)) {
    proxy?.$modal.msgError(`文件格式不正确，只允许导入 ${props.accept} 格式的文件`);
    return;
  }
  uploadRef.value?.submit();
};

defineExpose({ open });
</script>

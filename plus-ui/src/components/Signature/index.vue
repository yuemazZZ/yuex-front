<template>
  <div class="component-signature">
    <!-- 已有签名：预览 + 重新签名 -->
    <template v-if="modelValue && !drawing">
      <div class="sign-preview">
        <img v-if="previewUrl" :src="previewUrl" alt="签名" />
        <span v-else class="sign-preview-empty">签名已上传</span>
      </div>
      <div class="sign-actions">
        <el-button link type="primary" icon="Refresh" @click="startResign">重新签名</el-button>
      </div>
    </template>

    <!-- 画板：鼠标 / 触摸 / 触控笔均可签名 -->
    <template v-else>
      <canvas
        ref="canvasRef"
        class="sign-canvas"
        :style="{ height: `${height}px` }"
        @pointerdown="onPointerDown"
        @pointermove="onPointerMove"
        @pointerup="onPointerUp"
        @pointercancel="onPointerUp"
      ></canvas>
      <div class="sign-actions">
        <span class="sign-tip">请在框内手写签名</span>
        <el-button link @click="clearCanvas">清 空</el-button>
        <el-button type="primary" :loading="uploading" :disabled="!hasInk" @click="confirmSign">确认签名</el-button>
      </div>
    </template>
  </div>
</template>

<script setup name="Signature" lang="ts">
/**
 * 手写签名组件
 *
 * 画板签名 → 确认后转 PNG 上传 OSS → v-model 回传 OSS ID（字符串，禁止转 Number）。
 * 已签名时展示预览，可「重新签名」覆盖。
 */
import { delOss, listByIds } from '@/api/system/oss';
import request from '@/utils/request';

const props = withDefaults(
  defineProps<{
    /** 签名图片的 OSS ID（空串表示未签名） */
    modelValue?: string | number;
    /** 签名图片地址（调用方已由接口返回时直接传，省一次 OSS 回查） */
    url?: string;
    /** 画板高度（px） */
    height?: number;
  }>(),
  {
    modelValue: '',
    url: '',
    height: 180
  }
);

const emit = defineEmits(['update:modelValue']);

const { proxy } = getCurrentInstance() as ComponentInternalInstance;

const canvasRef = ref<HTMLCanvasElement>();
/** 是否处于画板状态（已签名时点「重新签名」切回来） */
const drawing = ref(false);
/** 画板是否有笔迹（没写不能确认） */
const hasInk = ref(false);
const uploading = ref(false);
const previewUrl = ref('');
/** 本次会话由本组件上传的签名：重新签名时删掉上一张，避免留下孤儿文件 */
const uploadedIds = new Set<string>();
/** 本次会话上传后拿到的 URL，预览时直接用，省一次回查 */
const uploadedUrls = new Map<string, string>();

/** 画板上下文与绘制状态 */
let ctx: CanvasRenderingContext2D | null = null;
let pressing = false;
let lastPoint = { x: 0, y: 0 };

/** 当前是否展示画板（没签名时必须画，已签名时只有点了重新签名才画） */
const showCanvas = computed(() => drawing.value || !props.modelValue);

/** 初始化画板：按设备像素比放大画布，避免签名线条发虚 */
const initCanvas = () => {
  const canvas = canvasRef.value;
  if (!canvas) return;
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  canvas.width = Math.max(1, Math.floor(rect.width * dpr));
  canvas.height = Math.max(1, Math.floor(rect.height * dpr));
  ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.scale(dpr, dpr);
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#303133';
  hasInk.value = false;
};

/**
 * 画板宽度变化时重新初始化
 *
 * 父级用 v-show / el-dialog 隐藏着挂载时画板宽度是 0，initCanvas 只能画出 1px 的画布，
 * 而 showCanvas 本身没变、上面的 watch 不会再触发 —— 表现为「点进第二步签不了字」。
 */
const resizeObserver = new ResizeObserver(() => {
  const canvas = canvasRef.value;
  if (!canvas || !showCanvas.value || hasInk.value) return;
  const width = Math.floor(canvas.getBoundingClientRect().width * (window.devicePixelRatio || 1));
  if (width > 1 && width !== canvas.width) initCanvas();
});

// 画板渲染出来后再初始化（canvas 尺寸依赖实际布局宽度）
watch(
  showCanvas,
  (show) => {
    resizeObserver.disconnect();
    if (!show) return;
    nextTick(() => {
      initCanvas();
      if (canvasRef.value) resizeObserver.observe(canvasRef.value);
    });
  },
  { immediate: true }
);

onBeforeUnmount(() => resizeObserver.disconnect());

/** 点「重新签名」时记下的旧签名 ID：确认上传后按需删掉本组件上传的那张 */
let replacedId = '';

/**
 * 重新签名：进入画板即清空 v-model
 *
 * 只画不点「确认签名」时父级拿到的仍是上面那张旧签名，会被原样提交且没有任何提示；
 * 清掉后调用方的必填校验（「请先完成编制人签名」/「请签名后再同意」）就能拦住。
 */
const startResign = () => {
  replacedId = String(props.modelValue ?? '');
  drawing.value = true;
  emit('update:modelValue', '');
};

/** 清空画板 */
const clearCanvas = () => initCanvas();

/** 指针坐标 → 画板内坐标 */
const pointOf = (e: PointerEvent) => {
  const rect = canvasRef.value!.getBoundingClientRect();
  return { x: e.clientX - rect.left, y: e.clientY - rect.top };
};

/** 落笔：捕获指针，移出画板也不断笔 */
const onPointerDown = (e: PointerEvent) => {
  if (e.button !== 0 || !ctx) return;
  pressing = true;
  canvasRef.value?.setPointerCapture(e.pointerId);
  lastPoint = pointOf(e);
  // 只点一下也要留一个点
  ctx.beginPath();
  ctx.moveTo(lastPoint.x, lastPoint.y);
  ctx.lineTo(lastPoint.x, lastPoint.y);
  ctx.stroke();
  hasInk.value = true;
};

/** 书写：把相邻两点连成线 */
const onPointerMove = (e: PointerEvent) => {
  if (!pressing || !ctx) return;
  const point = pointOf(e);
  ctx.beginPath();
  ctx.moveTo(lastPoint.x, lastPoint.y);
  ctx.lineTo(point.x, point.y);
  ctx.stroke();
  lastPoint = point;
  hasInk.value = true;
};

/** 抬笔 / 取消：释放指针捕获 */
const onPointerUp = (e: PointerEvent) => {
  pressing = false;
  if (canvasRef.value?.hasPointerCapture(e.pointerId)) {
    canvasRef.value.releasePointerCapture(e.pointerId);
  }
};

/** 确认签名：画板转 PNG 上传 OSS，把 OSS ID 交给父级 */
const confirmSign = async () => {
  const canvas = canvasRef.value;
  if (!canvas || !hasInk.value) return;
  uploading.value = true;
  try {
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) {
      proxy?.$modal.msgError('生成签名图片失败');
      return;
    }
    const data = new FormData();
    data.append('file', new File([blob], `sign_${Date.now()}.png`, { type: 'image/png' }));
    // 上传接口与 ImageUpload 一致，请求/响应拦截器已处理 token 与错误提示
    const res: any = await request({ url: '/resource/oss/upload', method: 'post', data });
    const ossId = res?.data?.ossId;
    if (!ossId) {
      proxy?.$modal.msgError(res?.msg || '签名上传失败');
      return;
    }
    // 重新签名：上一张是本组件本次会话上传的就顺手删掉（modelValue 进入画板时已清空，故取 replacedId）
    const oldId = replacedId;
    replacedId = '';
    if (oldId && uploadedIds.has(oldId)) {
      uploadedIds.delete(oldId);
      uploadedUrls.delete(oldId);
      delOss(oldId).catch(() => {});
    }
    uploadedIds.add(String(ossId));
    if (res.data.url) uploadedUrls.set(String(ossId), res.data.url);
    drawing.value = false;
    emit('update:modelValue', String(ossId));
  } finally {
    uploading.value = false;
  }
};

// 回显优先级：本组件刚上传的缓存 → 调用方给的 url → 按 OSS ID 回查（没有 url 时才发请求）
watch(
  [() => props.modelValue, () => props.url],
  async ([id, url]) => {
    previewUrl.value = '';
    if (!id) return;
    const cached = uploadedUrls.get(String(id));
    if (cached) {
      previewUrl.value = cached;
      return;
    }
    if (url) {
      previewUrl.value = url;
      return;
    }
    try {
      const res = await listByIds(String(id));
      previewUrl.value = res.data?.[0]?.url || '';
    } catch {
      // 查询失败只影响预览，点「重新签名」仍可继续
    }
  },
  { immediate: true }
);
</script>

<style scoped lang="scss">
.component-signature {
  width: 100%;
}
/* 画板 */
.sign-canvas {
  display: block;
  width: 100%;
  background: #fafafa;
  border: 1px dashed #dcdfe6;
  border-radius: 4px;
  cursor: crosshair;
  /* 触摸时不让页面跟着滚动 */
  touch-action: none;
  user-select: none;
}
/* 已签名预览 */
.sign-preview {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 120px;
  background: #fafafa;
  border: 1px dashed #dcdfe6;
  border-radius: 4px;

  img {
    display: block;
    max-width: 100%;
    max-height: 180px;
  }
}
.sign-preview-empty {
  font-size: 12px;
  color: #909399;
}
/* 操作行 */
.sign-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 8px;
}
.sign-tip {
  margin-right: auto;
  font-size: 12px;
  color: #909399;
}
</style>

import { parseTime } from '@/utils/ruoyi';

/**
 * 流程链路节点（对应公共组件 FlowChain 的 items 元素）
 */
export interface FlowChainItem {
  /** 节点名称 */
  label: string;
  /** 节点副标题（无结构化数据时的兜底文本，如开始/结束节点） */
  subLabel?: string;
  /** 副标题的完整文本（subLabel 被折叠时悬停展示） */
  tooltip?: string;
  /** 审批方式标注：单人 / 会签 / 或签 */
  modeText?: string;
  /** 节点类型：start 开始 / approval 审批 / end 结束 */
  type: string;
  /** 任务状态编码，用于配色 */
  status?: string;
  /** 任务状态文案 */
  statusText?: string;
  /** 审批节点的处理人明细（单人 / 会签 / 或签 / 转办链路） */
  persons?: FlowChainPerson[];
  /** 节点级说明（开始/结束/历史节点用，如「发起于 2026-12-04 10:14」） */
  timeText?: string;
  /** 节点级用时（仅审批节点且多处理人时展示总用时） */
  durationText?: string;
  /** 节点级意见（历史节点用；审批节点意见在 persons 里） */
  commentText?: string;
}

/**
 * 审批链路中的单个处理人（一条任务 = 一名处理人）
 */
export interface FlowChainPerson {
  /** 任务ID（点击查看审批意见/附件时按它匹配 taskExt） */
  taskId?: string | number;
  /** 处理人昵称 */
  name: string;
  /** 任务状态编码，用于配色 */
  status?: string;
  /** 任务状态文案（已通过 / 已驳回 / 待办 ...） */
  statusText?: string;
  /** 时间：指派 → 处理（只有一方时只显示一方） */
  timeText?: string;
  /** 用时 / 已等待时长 */
  durationText?: string;
  /** 本人审批意见 */
  comment?: string;
}

/**
 * 链路构建用到的任务字段（FlowTaskInfoVo 的子集）
 *
 * 只声明本文件真正读取的字段，避免与接口类型强耦合。
 */
export interface ChainTask {
  /** 任务ID */
  taskId?: string | number;
  /** 节点ID */
  nodeId: string | number;
  /** 节点名称 */
  nodeName?: string;
  /** 审批方式：single 单人 / all 会签 / any 或签 */
  approveMode?: string;
  /** 任务状态 */
  status: string;
  /** 处理人昵称 */
  assigneeNickName?: string;
  /** 指派时间 */
  assignTime?: string;
  /** 处理时间 */
  handleTime?: string;
  /** 审批意见 */
  commentContent?: string;
}

/** 审批方式文案（与 ApproveMode 枚举一致） */
const APPROVE_MODE_LABELS: Record<string, string> = { single: '单人', all: '会签', any: '或签' };

/** 审批方式文案（未配置时返回 undefined 不显示） */
export const approveModeText = (mode?: string) => (mode ? APPROVE_MODE_LABELS[mode] || mode : undefined);

/** 日期时间格式化（精确到分钟；链路卡片宽度有限，不展示秒） */
export const formatTime = (time?: string) => (time ? (parseTime(time, '{y}-{m}-{d} {h}:{i}') as string) : '');

/** 日期时间短格式（月-日 时:分），用于同一节点内的指派/处理时间 */
const formatShortTime = (time?: string) => (time ? (parseTime(time, '{m}-{d} {h}:{i}') as string) : '');

/** 任务状态文案（字典翻译，字典未命中时回落状态码） */
export const statusLabel = (status: string, options?: DictDataOption[]) => options?.find((d) => d.value === status)?.label || status;

/** 将后端时间字符串安全转成时间戳（兼容 Safari/iOS 不认 yyyy-MM-dd HH:mm:ss 的情况） */
const toTimestamp = (time?: string): number | null => {
  if (!time) return null;
  const normalized = String(time).replace('T', ' ').replace(/-/g, '/');
  const ts = new Date(normalized).getTime();
  return Number.isNaN(ts) ? null : ts;
};

/**
 * 时长格式化（时间戳版本）：不到 1 分钟按「不到 1 分钟」，否则按天/小时/分钟展示
 *
 * @param startMs 起始时间戳
 * @param endMs   结束时间戳（不传按当前时间，用于「已等待」）
 * @returns 如「3 分钟」「2 小时 15 分钟」「1 天 3 小时」
 */
const formatDurationMs = (startMs: number, endMs?: number): string => {
  const end = endMs ?? Date.now();
  const minutes = Math.floor(Math.max(0, end - startMs) / 60000);
  if (minutes < 1) return '不到 1 分钟';
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  const mins = minutes % 60;
  if (days > 0) return `${days} 天${hours ? ` ${hours} 小时` : ''}`;
  if (hours > 0) return `${hours} 小时${mins ? ` ${mins} 分钟` : ''}`;
  return `${mins} 分钟`;
};

/**
 * 时长格式化（字符串版本）
 *
 * @param from 起始时间
 * @param to   结束时间（不传按当前时间，用于「已等待」）
 * @returns 如「3 分钟」「2 小时 15 分钟」「1 天 3 小时」
 */
export const formatDuration = (from?: string, to?: string): string => {
  const start = toTimestamp(from);
  if (start === null) return '';
  return formatDurationMs(start, toTimestamp(to) ?? undefined);
};

/** 处理人的时间文案：指派 → 处理（只有一方时只展示一方） */
const personTimeText = (task: ChainTask): string => {
  const assign = formatShortTime(task.assignTime);
  const handle = formatShortTime(task.handleTime);
  if (assign && handle) return `${assign} → ${handle}`;
  if (handle) return `${handle} 处理`;
  if (assign) return `${assign} 指派`;
  return '';
};

/** 处理人的用时文案：已办显示用时，待办显示已等待 */
const personDurationText = (task: ChainTask): string => {
  if (!task.assignTime) return '';
  if (task.status === '0') {
    return `已等待 ${formatDuration(task.assignTime)}`;
  }
  if (task.handleTime) {
    return `用时 ${formatDuration(task.assignTime, task.handleTime)}`;
  }
  return '';
};

/** 任务状态优先级（同一节点取「最靠后」的作为代表：待办 > 驳回 > 通过 > 转办 > 撤销 > 未到达 > 跳过） */
const statusPriority = (status: string) => {
  const map: Record<string, number> = { '0': 6, '2': 5, '1': 4, '3': 3, '4': 2, '5': 1, '6': 0 };
  return map[status] ?? -1;
};

/**
 * 任务列表 → 处理人明细
 *
 * 会签/或签一人一条任务；转办会保留「转出人（已转办）」与「接手人」两条，
 * 因此同一个节点出现多行是正常的。已跳过（6）、未到达（5）不展示为处理人。
 */
const buildPersons = (tasks: ChainTask[], options?: DictDataOption[]): FlowChainPerson[] => {
  const byName = new Map<string, ChainTask>();
  tasks.forEach((task) => {
    // 未到达（5）是下游预生成任务，还没有轮到人处理，不展示为处理人；
    // 已跳过（6）保留展示（或签中被他人抢先处理后，其余候选人置为已跳过），便于看清或签结果
    if (!task.assigneeNickName || task.status === '5') return;
    const prev = byName.get(task.assigneeNickName);
    // 同一人出现多条（如转办后又被转回）优先保留有处理结果的那条
    if (!prev || (prev.status === '0' && task.status !== '0')) {
      byName.set(task.assigneeNickName, task);
    }
  });
  return [...byName.values()].map((task) => ({
    taskId: task.taskId,
    name: task.assigneeNickName as string,
    status: task.status,
    statusText: statusLabel(task.status, options),
    timeText: personTimeText(task),
    durationText: personDurationText(task),
    comment: task.commentContent
  }));
};

/**
 * 节点总用时：从最早指派时间到最晚处理时间；仍有待办时按「已等待」计算
 */
const nodeDurationText = (tasks: ChainTask[]): string => {
  const assignStamps = tasks
    .map((t) => toTimestamp(t.assignTime))
    .filter((t): t is number => t !== null);
  if (!assignStamps.length) return '';
  const start = Math.min(...assignStamps);
  const hasPending = tasks.some((t) => t.status === '0');
  if (hasPending) {
    return `节点已等待 ${formatDurationMs(start)}`;
  }
  const handleStamps = tasks
    .map((t) => toTimestamp(t.handleTime))
    .filter((t): t is number => t !== null);
  if (!handleStamps.length) return '';
  return `节点用时 ${formatDurationMs(start, Math.max(...handleStamps))}`;
};

/**
 * 任务列表 → 链路节点
 *
 * 相邻同一节点的任务（会签/或签/转办）合并为一个节点，首尾补「开始」「结束」。
 * 审批节点会输出结构化处理人明细（处理人/状态/时间/用时/意见），由 FlowChain 组件逐行渲染。
 *
 * @param tasks   任务列表（后端按节点顺序返回，含驳回回溯）
 * @param options 任务状态字典（biz_flow_task_status），用于状态文案
 * @returns 可直接传给 FlowChain 组件的节点数组
 */
export const buildChainItems = (tasks: ChainTask[], options?: DictDataOption[]): FlowChainItem[] => {
  const items: FlowChainItem[] = [{ label: '开始', type: 'start' }];
  let group: { nodeId: string | number; tasks: ChainTask[] } | null = null;

  /** 结束当前节点分组的收集，把代表任务推进链路 */
  const flushGroup = () => {
    if (!group) return;
    const current = group;
    const rep = current.tasks.reduce((a, b) => (statusPriority(b.status) > statusPriority(a.status) ? b : a));
    const persons = buildPersons(current.tasks, options);
    const names = persons.map((p) => p.name);
    const nameText = names.join('、');
    const nodeTime = formatTime(rep.handleTime || rep.assignTime);
    // 兜底副标题：给仍按旧字段渲染的场景（如外部复用方）保留摘要
    const subLabel = [nameText, nodeTime, rep.commentContent].filter(Boolean).join(' · ');
    const tooltip = persons
      .map((p) => [p.name, p.statusText, p.timeText, p.durationText, p.comment].filter(Boolean).join(' · '))
      .join('；');
    items.push({
      label: rep.nodeName || String(current.nodeId),
      subLabel,
      tooltip,
      modeText: approveModeText(rep.approveMode),
      type: 'approval',
      status: rep.status,
      statusText: statusLabel(rep.status, options),
      persons,
      durationText: persons.length > 1 ? nodeDurationText(current.tasks) : ''
    });
    group = null;
  };

  tasks.forEach((task) => {
    // 同一节点归为一组；nodeId 可能是 number 也可能是 string，按字符串比较（雪花 ID 禁止转 Number）
    if (group && String(group.nodeId) === String(task.nodeId)) {
      group.tasks.push(task);
    } else {
      flushGroup();
      group = { nodeId: task.nodeId, tasks: [task] };
    }
  });
  flushGroup();

  items.push({ label: '结束', type: 'end' });
  return items;
};

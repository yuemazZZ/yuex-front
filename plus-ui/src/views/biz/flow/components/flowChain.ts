import { parseTime } from '@/utils/ruoyi';

/**
 * 流程链路节点（对应公共组件 FlowChain 的 items 元素）
 */
export interface FlowChainItem {
  /** 节点名称 */
  label: string;
  /** 节点副标题（处理人 · 时间 · 审批意见） */
  subLabel?: string;
  /** 副标题的完整文本（处理人过多被折叠时，悬停展示全部） */
  tooltip?: string;
  /** 审批方式标注：单人 / 会签 / 或签 */
  modeText?: string;
  /** 节点类型：start 开始 / approval 审批 / end 结束 */
  type: string;
  /** 任务状态编码，用于配色 */
  status?: string;
  /** 任务状态文案 */
  statusText?: string;
}

/**
 * 链路构建用到的任务字段（FlowTaskInfoVo 的子集）
 *
 * 只声明本文件真正读取的字段，避免与接口类型强耦合。
 */
export interface ChainTask {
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

/** 链路节点最多展示的处理人个数，超出部分折叠为「…」（悬停看全部） */
const MAX_CHAIN_NAMES = 3;

/** 审批方式文案（与 ApproveMode 枚举一致） */
const APPROVE_MODE_LABELS: Record<string, string> = { single: '单人', all: '会签', any: '或签' };

/** 审批方式文案（未配置时返回 undefined 不显示） */
export const approveModeText = (mode?: string) => (mode ? APPROVE_MODE_LABELS[mode] || mode : undefined);

/** 会签 / 或签的个人审批结果标识：同意✓ / 驳回✗（其余状态不标，避免把节点撑长） */
const PERSON_STATUS_LABELS: Record<string, string> = { '1': '✓', '2': '✗' };

/** 会签 / 或签的单个处理人（昵称 + 结果标识、本人时间与意见） */
interface ChainPerson {
  /** 昵称 + 结果标识，如「张三✓」 */
  name: string;
  /** 处理时间（回落到指派时间） */
  time: string;
  /** 本人审批意见 */
  comment?: string;
}

/**
 * 会签 / 或签的处理人列表（按昵称去重，同一人优先保留带审批结果的那条）
 *
 * 每个人的时间与意见单独取自己那条任务，不能都取代表任务 —— 会签时各人意见不同。
 */
const buildPersons = (tasks: ChainTask[]): ChainPerson[] => {
  const byName = new Map<string, ChainTask>();
  tasks.forEach((t) => {
    if (t.status === '6' || !t.assigneeNickName) return;
    const prev = byName.get(t.assigneeNickName);
    if (!prev || (!PERSON_STATUS_LABELS[prev.status] && PERSON_STATUS_LABELS[t.status])) {
      byName.set(t.assigneeNickName, t);
    }
  });
  return [...byName.values()].map((t) => ({
    name: `${t.assigneeNickName}${PERSON_STATUS_LABELS[t.status] ?? ''}`,
    time: formatTime(t.handleTime || t.assignTime),
    comment: t.commentContent
  }));
};

/** 日期格式化，空值返回空串 */
export const formatTime = (time?: string) => (time ? (parseTime(time) as string) : '');

/** 任务状态文案（字典翻译，字典未命中时回落状态码） */
export const statusLabel = (status: string, options?: DictDataOption[]) => options?.find((d) => d.value === status)?.label || status;

/**
 * 任务状态优先级
 *
 * 会签/或签在同一节点会产生多条任务，取「最靠后」的一条作为该节点的代表：
 * 0待办 > 2已驳回 > 1已通过 > 3已转办 > 4已撤销 > 5未到达 > 6已跳过
 */
const statusPriority = (status: string) => {
  const map: Record<string, number> = { '0': 6, '2': 5, '1': 4, '3': 3, '4': 2, '5': 1, '6': 0 };
  return map[status] ?? -1;
};

/**
 * 任务列表 → 链路节点
 *
 * 相邻同一节点的任务（会签/或签）合并为一个节点，首尾补「开始」「结束」。
 *
 * @param tasks   任务列表（后端按任务创建顺序返回，含驳回回溯）
 * @param options 任务状态字典（biz_flow_task_status），用于状态文案
 * @returns 可直接传给 FlowChain 组件的节点数组
 */
export const buildChainItems = (tasks: ChainTask[], options?: DictDataOption[]): FlowChainItem[] => {
  const items: FlowChainItem[] = [{ label: '开始', type: 'start' }];
  let group: { nodeId: string | number; tasks: ChainTask[] } | null = null;

  /** 结束当前节点分组的收集，把代表任务推进链路 */
  const flushGroup = () => {
    if (!group) return;
    const rep = group.tasks.reduce((a, b) => (statusPriority(b.status) > statusPriority(a.status) ? b : a));
    // 会签/或签同节点有多条任务：处理人全部列出（跳过「已跳过」的候选人），并给每人标出同意 / 驳回
    const isMultiApprove = rep.approveMode === 'all' || rep.approveMode === 'any' || group.tasks.filter((t) => t.status !== '6').length > 1;
    const persons = isMultiApprove ? buildPersons(group.tasks) : [];
    const names = isMultiApprove
      ? persons.map((p) => p.name)
      : [
          ...new Set(
            group.tasks
              .filter((t) => t.status !== '6')
              .map((t) => t.assigneeNickName)
              .filter(Boolean)
          )
        ];
    // 超过 MAX_CHAIN_NAMES 个处理人折叠成「前 N 个…」，完整名单放 tooltip
    const nameText = names.length > MAX_CHAIN_NAMES ? `${names.slice(0, MAX_CHAIN_NAMES).join('、')}…` : names.join('、');
    const time = formatTime(rep.handleTime || rep.assignTime);
    // 会签/或签的意见不只一条：副标题标出代表任务是谁说的，悬停里逐人列出各自的时间与意见
    const repComment = isMultiApprove && rep.commentContent ? `${rep.assigneeNickName}：${rep.commentContent}` : rep.commentContent;
    const subLabel = [nameText, time, repComment].filter(Boolean).join(' · ');
    const tooltip = isMultiApprove
      ? persons.map((p) => [p.name, p.time, p.comment].filter(Boolean).join(' · ')).join('；')
      : [names.join('、'), time, rep.commentContent].filter(Boolean).join(' · ');
    items.push({
      label: rep.nodeName || String(group.nodeId),
      subLabel,
      tooltip,
      // 节点上标注审批方式（单人 / 会签 / 或签），未配置时不显示
      modeText: approveModeText(rep.approveMode),
      type: 'approval',
      status: rep.status,
      statusText: statusLabel(rep.status, options)
    });
    group = null;
  };

  tasks.forEach((task) => {
    // 同一节点归为一组；nodeId 可能是 number 也可能是 string，按字符串比较是否相等（雪花 ID 禁止转 Number）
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

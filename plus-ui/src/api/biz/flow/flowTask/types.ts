export interface FlowTaskVO {
  /**
   * 任务ID
   */
  taskId: string | number;

  /**
   * 流程实例ID
   */
  instanceId: string | number;

  /**
   * 节点ID
   */
  nodeId: string | number;

  /**
   * 节点名称
   */
  nodeName?: string;

  /**
   * 节点排序（冗余，按此展示链路）
   */
  nodeSort: number;

  /**
   * 当前处理人ID
   */
  assigneeId: string | number;

  /**
   * 候选处理人ID集合（逗号分隔，或签/待认领）
   */
  candidateIds: string | number;

  /**
   * 原处理人ID（转办记录）
   */
  originalAssigneeId: string | number;

  /**
   * 原处理人昵称
   */
  originalAssigneeNickName?: string;

  /**
   * 父任务ID（驳回回溯/会签子任务/转办链路）
   */
  parentTaskId: string | number;

  /**
   * 状态（0待办 1已通过 2已驳回 3已转办 4已撤销 5未到达 6已跳过）
   */
  status: string;

  /**
   * 审批意见
   */
  commentContent: string;

  /**
   * 指派时间
   */
  assignTime: string;

  /**
   * 处理时间
   */
  handleTime: string;

}

export interface FlowTaskForm extends BaseEntity {
  /**
   * 任务ID
   */
  taskId?: string | number;

  /**
   * 流程实例ID
   */
  instanceId?: string | number;

  /**
   * 节点ID
   */
  nodeId?: string | number;

  /**
   * 节点排序（冗余，按此展示链路）
   */
  nodeSort?: number;

  /**
   * 当前处理人ID
   */
  assigneeId?: string | number;

  /**
   * 候选处理人ID集合（逗号分隔，或签/待认领）
   */
  candidateIds?: string | number;

  /**
   * 原处理人ID（转办记录）
   */
  originalAssigneeId?: string | number;

  /**
   * 父任务ID（驳回回溯/会签子任务/转办链路）
   */
  parentTaskId?: string | number;

  /**
   * 状态（0待办 1已通过 2已驳回 3已转办 4已撤销 5未到达 6已跳过）
   */
  status?: string;

  /**
   * 审批意见
   */
  commentContent?: string;

  /**
   * 指派时间
   */
  assignTime?: string;

  /**
   * 处理时间
   */
  handleTime?: string;

}

export interface FlowTaskQuery extends PageQuery {

  /**
   * 流程实例ID
   */
  instanceId?: string | number;

  /**
   * 节点ID
   */
  nodeId?: string | number;

  /**
   * 节点排序（冗余，按此展示链路）
   */
  nodeSort?: number;

  /**
   * 当前处理人ID
   */
  assigneeId?: string | number;

  /**
   * 候选处理人ID集合（逗号分隔，或签/待认领）
   */
  candidateIds?: string | number;

  /**
   * 原处理人ID（转办记录）
   */
  originalAssigneeId?: string | number;

  /**
   * 父任务ID（驳回回溯/会签子任务/转办链路）
   */
  parentTaskId?: string | number;

  /**
   * 状态（0待办 1已通过 2已驳回 3已转办 4已撤销 5未到达 6已跳过）
   */
  status?: string;

  /**
   * 审批意见
   */
  commentContent?: string;

  /**
   * 指派时间
   */
  assignTime?: string;

  /**
   * 处理时间
   */
  handleTime?: string;

  /**
   * 处理人昵称（模糊筛选）
   */
  assigneeNickName?: string;

  /**
   * 日期范围参数
   */
  params?: any;
}

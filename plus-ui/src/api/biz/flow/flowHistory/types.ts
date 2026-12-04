export interface FlowHistoryVO {
  /**
   * 历史ID
   */
  historyId: string | number;

  /**
   * 流程实例ID
   */
  instanceId: string | number;

  /**
   * 任务ID
   */
  taskId: string | number;

  /**
   * 节点ID
   */
  nodeId: string | number;

  /**
   * 节点名称（快照）
   */
  nodeName: string;

  /**
   * 操作人ID
   */
  operatorId: string | number;

  /**
   * 操作人昵称（后端 @Translation 带回，历史链路展示用）
   */
  operatorNickName?: string;

  /**
   * 操作类型（submit发起 approve通过 reject驳回 transfer转办 cancel撤销）
   */
  action: string;

  /**
   * 来源节点ID
   */
  fromNodeId: string | number;

  /**
   * 目标节点ID
   */
  toNodeId: string | number;

  /**
   * 操作意见
   */
  commentContent: string;

  /**
   * 操作时间（后端审计字段，历史链路展示用）
   */
  createTime?: string;

}

export interface FlowHistoryForm extends BaseEntity {
  /**
   * 历史ID
   */
  historyId?: string | number;

  /**
   * 流程实例ID
   */
  instanceId?: string | number;

  /**
   * 任务ID
   */
  taskId?: string | number;

  /**
   * 节点ID
   */
  nodeId?: string | number;

  /**
   * 节点名称（快照）
   */
  nodeName?: string;

  /**
   * 操作人ID
   */
  operatorId?: string | number;

  /**
   * 操作类型（submit发起 approve通过 reject驳回 transfer转办 cancel撤销）
   */
  action?: string;

  /**
   * 来源节点ID
   */
  fromNodeId?: string | number;

  /**
   * 目标节点ID
   */
  toNodeId?: string | number;

  /**
   * 操作意见
   */
  commentContent?: string;

}

export interface FlowHistoryQuery extends PageQuery {

  /**
   * 流程实例ID
   */
  instanceId?: string | number;

  /**
   * 任务ID
   */
  taskId?: string | number;

  /**
   * 节点ID
   */
  nodeId?: string | number;

  /**
   * 节点名称（快照）
   */
  nodeName?: string;

  /**
   * 操作人ID
   */
  operatorId?: string | number;

  /**
   * 操作类型（submit发起 approve通过 reject驳回 transfer转办 cancel撤销）
   */
  action?: string;

  /**
   * 来源节点ID
   */
  fromNodeId?: string | number;

  /**
   * 目标节点ID
   */
  toNodeId?: string | number;

  /**
   * 操作意见
   */
  commentContent?: string;

  /**
   * 日期范围参数
   */
  params?: any;
}

export interface FlowTaskInfoVo {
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
  nodeName: string;

  /**
   * 节点排序
   */
  nodeSort: string | number;

  /**
   * 当前处理人ID
   */
  assigneeId: string | number;

  /**
   * 任务状态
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

  /**
   * 流程标题
   */
  title: string;

  /**
   * 发起人ID
   */
  initiatorId: string | number;

  /**
   * 业务类型
   */
  businessType: string;

  /**
   * 业务主键ID
   */
  businessId: string;
}

/**
 * 下一节点待指定审批人的候选池（下一节点未配置「由上一审批人指定」时接口返回 null）
 */
export interface NextApproverVO {
  /**
   * 下一审批节点ID
   */
  nodeId: string | number;

  /**
   * 下一审批节点名称
   */
  nodeName: string;

  /**
   * 审批方式：single 单人 / all 会签 / any 或签
   */
  approveMode: string;

  /**
   * 候选审批人
   */
  candidates: NextApproverCandidate[];
}

/**
 * 候选审批人
 */
export interface NextApproverCandidate {
  /**
   * 用户ID（可能是 string 也可能是 number，原样透传，禁止转 Number）
   */
  userId: string | number;

  /**
   * 用户昵称
   */
  nickName?: string;
}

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
   * 审批方式：single 单人 / all 会签 / any 或签（链路图标注节点类型）
   */
  approveMode?: string;

  /**
   * 节点排序
   */
  nodeSort: string | number;

  /**
   * 当前处理人ID
   */
  assigneeId: string | number;

  /**
   * 当前处理人昵称（后端 @Translation 带回，审批链路副标题展示处理人）
   */
  assigneeNickName?: string;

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
   * 发起人昵称（后端 @Translation 带回，列表展示用）
   */
  initiatorNickName?: string;

  /**
   * 业务类型
   */
  businessType: string;

  /**
   * 业务主键ID
   */
  businessId: string;
}

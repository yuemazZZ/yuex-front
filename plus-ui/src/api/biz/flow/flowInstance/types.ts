export interface FlowInstanceVO {
  /**
   * 流程实例ID
   */
  instanceId: string | number;

  /**
   * 流程定义ID
   */
  definitionId: string | number;

  /**
   * 业务类型
   */
  businessType: string;

  /**
   * 业务主键ID
   */
  businessId: string | number;

  /**
   * 流程标题
   */
  title: string;

  /**
   * 发起人ID
   */
  initiatorId: string | number;

  /**
   * 状态（0进行中 1已通过 2已驳回 3已撤销）
   */
  status: string;

  /**
   * 当前节点ID集合（逗号分隔，支持并行）
   */
  currentNodeIds: string | number;

  /**
   * 流程定义名称（冗余，我的发起列表展示用）
   */
  flowName?: string;

  /**
   * 当前节点名称（逗号分隔，我的发起列表展示用）
   */
  currentNodeNames?: string;

  /**
   * 发起人昵称（后端 @Translation 带回，列表展示用）
   */
  initiatorNickName?: string;

  /**
   * 发起时间
   */
  startTime: string;

  /**
   * 结束时间
   */
  endTime: string;

}

export interface FlowInstanceForm extends BaseEntity {
  /**
   * 流程实例ID
   */
  instanceId?: string | number;

  /**
   * 流程定义ID
   */
  definitionId?: string | number;

  /**
   * 业务类型
   */
  businessType?: string;

  /**
   * 业务主键ID
   */
  businessId?: string | number;

  /**
   * 流程标题
   */
  title?: string;

  /**
   * 发起人ID
   */
  initiatorId?: string | number;

  /**
   * 状态（0进行中 1已通过 2已驳回 3已撤销）
   */
  status?: string;

  /**
   * 当前节点ID集合（逗号分隔，支持并行）
   */
  currentNodeIds?: string | number;

  /**
   * 发起时间
   */
  startTime?: string;

  /**
   * 结束时间
   */
  endTime?: string;

}

export interface FlowInstanceQuery extends PageQuery {

  /**
   * 流程定义ID
   */
  definitionId?: string | number;

  /**
   * 业务类型
   */
  businessType?: string;

  /**
   * 业务主键ID
   */
  businessId?: string | number;

  /**
   * 流程标题
   */
  title?: string;

  /**
   * 发起人ID
   */
  initiatorId?: string | number;

  /**
   * 状态（0进行中 1已通过 2已驳回 3已撤销）
   */
  status?: string;

  /**
   * 当前节点ID集合（逗号分隔，支持并行）
   */
  currentNodeIds?: string | number;

  /**
   * 发起时间
   */
  startTime?: string;

  /**
   * 结束时间（列表筛选时作为发起时间范围-止，格式 yyyy-MM-dd HH:mm:ss）
   */
  endTime?: string;

  /**
   * 发起时间范围-起（格式 yyyy-MM-dd HH:mm:ss）
   */
  beginTime?: string;

  /**
   * 发起人昵称（模糊筛选）
   */
  initiatorNickName?: string;

  /**
   * 日期范围参数
   */
  params?: any;
}

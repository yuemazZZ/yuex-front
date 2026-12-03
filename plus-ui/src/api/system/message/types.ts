export interface MessageVO {
  /**
   * 消息ID
   */
  messageId: string | number;

  /**
   * 接收人ID
   */
  receiveUserId: string | number;

  /**
   * 接收人昵称
   */
  receiveNickName: string;

  /**
   * 消息标题
   */
  title: string;

  /**
   * 消息内容
   */
  content: string;

  /**
   * 消息类型（1业务 2流程）
   */
  messageType: string;

  /**
   * 业务类型（1承包商管理 2隐患排查）
   */
  businessType: string;

  /**
   * 业务ID（关联具体业务记录主键，与 biz_flow_instance.business_id 对齐）
   */
  businessId: string | number;

  /**
   * 流程任务ID（关联 biz_flow_task.task_id，仅流程类消息）
   */
  flowTaskId: string | number;

  /**
   * PC端跳转地址
   */
  pcUrl: string;

  /**
   * APP端跳转地址
   */
  appUrl: string;

  /**
   * 是否已读（0未读 1已读）
   */
  readFlag: string;

  /**
   * 阅读时间
   */
  readTime: string;

  /**
   * 接收时间（即创建时间）
   */
  createTime: string;

}

export interface MessageForm extends BaseEntity {
  /**
   * 消息ID
   */
  messageId?: string | number;

  /**
   * 接收人ID
   */
  receiveUserId?: string | number;

  /**
   * 消息标题
   */
  title?: string;

  /**
   * 消息内容
   */
  content?: string;

  /**
   * 消息类型（1业务 2流程）
   */
  messageType?: string;

  /**
   * 业务类型（1承包商管理 2隐患排查）
   */
  businessType?: string;

  /**
   * 业务ID（关联具体业务记录主键，与 biz_flow_instance.business_id 对齐）
   */
  businessId?: string | number;

  /**
   * 流程任务ID（关联 biz_flow_task.task_id，仅流程类消息）
   */
  flowTaskId?: string | number;

  /**
   * PC端跳转地址
   */
  pcUrl?: string;

  /**
   * APP端跳转地址
   */
  appUrl?: string;

  /**
   * 是否已读（0未读 1已读）
   */
  readFlag?: string;

  /**
   * 阅读时间
   */
  readTime?: string;

}

export interface MessageQuery extends PageQuery {

  /**
   * 接收人昵称（模糊搜索）
   */
  receiveNickName?: string;

  /**
   * 消息标题
   */
  title?: string;

  /**
   * 消息内容
   */
  content?: string;

  /**
   * 消息类型（1业务 2流程）
   */
  messageType?: string;

  /**
   * 业务类型（1承包商管理 2隐患排查）
   */
  businessType?: string;

  /**
   * 业务ID（关联具体业务记录主键，与 biz_flow_instance.business_id 对齐）
   */
  businessId?: string | number;

  /**
   * 流程任务ID（关联 biz_flow_task.task_id，仅流程类消息）
   */
  flowTaskId?: string | number;

  /**
   * PC端跳转地址
   */
  pcUrl?: string;

  /**
   * APP端跳转地址
   */
  appUrl?: string;

  /**
   * 是否已读（0未读 1已读）
   */
  readFlag?: string;

  /**
   * 阅读时间
   */
  readTime?: string;

  /**
   * 日期范围参数
   */
  params?: any;
}

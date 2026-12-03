export interface FlowTaskExtVO {
  /**
   * 拓展ID
   */
  extId: string | number;

  /**
   * 审批任务ID
   */
  taskId: string | number;

  /**
   * 拓展字段名（如 image/attachment/customField）
   */
  fieldName: string;

  /**
   * 拓展字段值（图片/附件URL或JSON）
   */
  fieldValue: string;

  /**
   * 字段类型（text文本 image图片 file附件 json对象）
   */
  fieldType: string;

  /**
   * 备注
   */
  remark: string;

  /**
   * 创建时间
   */
  createTime: string;

  /**
   * 更新时间
   */
  updateTime: string;
}

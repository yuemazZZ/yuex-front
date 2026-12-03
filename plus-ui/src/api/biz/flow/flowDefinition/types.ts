export interface FlowDefinitionVO {
  /**
   * 流程定义ID
   */
  definitionId: string | number;

  /**
   * 流程名称
   */
  flowName: string;

  /**
   * 流程标识（业务引用，如 leave/expense）
   */
  flowKey: string;

  /**
   * 版本号
   */
  version: string | number;

  /**
   * 状态（0启用 1停用）
   */
  status: string;

  /**
   * 备注
   */
  remark: string;

}

export interface FlowDefinitionForm extends BaseEntity {
  /**
   * 流程定义ID
   */
  definitionId?: string | number;

  /**
   * 流程名称
   */
  flowName?: string;

  /**
   * 流程标识（业务引用，如 leave/expense）
   */
  flowKey?: string;

  /**
   * 版本号
   */
  version?: string | number;

  /**
   * 状态（0启用 1停用）
   */
  status?: string;

  /**
   * 备注
   */
  remark?: string;

  /**
   * 节点列表（新增定义时同时新增）
   */
  nodes?: any[];

}

export interface FlowDefinitionQuery extends PageQuery {

  /**
   * 流程名称
   */
  flowName?: string;

  /**
   * 流程标识（业务引用，如 leave/expense）
   */
  flowKey?: string;

  /**
   * 状态（0启用 1停用）
   */
  status?: string;

  /**
   * 日期范围参数
   */
  params?: any;
}

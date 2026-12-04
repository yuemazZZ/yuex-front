export interface FlowNodeVO {
  /**
   * 节点ID
   */
  nodeId: string | number;

  /**
   * 流程定义ID
   */
  definitionId: string | number;

  /**
   * 节点名称
   */
  nodeName: string;

  /**
   * 节点类型（0开始 1审批 2结束）
   */
  nodeType: string;

  /**
   * 节点排序（决定流转顺序）
   */
  nodeSort: number;

  /**
   * 审批人类型（user指定成员 role指定角色 expr表达式）
   */
  approverType: string;

  /**
   * 审批人配置（user/role存ID集合JSON，expr存#类名.方法名(参数)表达式）
   */
  approverConfig: string;

  /**
   * 审批方式（single单人 all会签 any或签）
   */
  approveMode: string;

  /**
   * 是否由上一审批人指定（1是 0否；为 1 时 approverConfig 只作为候选范围）
   */
  pickAssignee?: string;

  /**
   * 条件表达式（支持${}与SpringEL，发起及审批后按条件动态重建链路，不满足的节点删除，为空表示总是参与）
   */
  conditionExpr: string;

  /**
   * 备注
   */
  remark: string;

}

export interface FlowNodeForm extends BaseEntity {
  /**
   * 节点ID
   */
  nodeId?: string | number;

  /**
   * 流程定义ID
   */
  definitionId?: string | number;

  /**
   * 节点名称
   */
  nodeName?: string;

  /**
   * 节点类型（0开始 1审批 2结束）
   */
  nodeType?: string;

  /**
   * 节点排序（决定流转顺序）
   */
  nodeSort?: number;

  /**
   * 审批人类型（user指定成员 role指定角色 expr表达式）
   */
  approverType?: string;

  /**
   * 审批人配置（user/role存ID集合JSON，expr存#类名.方法名(参数)表达式）
   */
  approverConfig?: string;

  /**
   * 审批方式（single单人 all会签 any或签）
   */
  approveMode?: string;

  /**
   * 条件表达式（支持${}与SpringEL，发起及审批后按条件动态重建链路，不满足的节点删除，为空表示总是参与）
   */
  conditionExpr?: string;

  /**
   * 备注
   */
  remark?: string;

}

export interface FlowNodeQuery extends PageQuery {

  /**
   * 流程定义ID
   */
  definitionId?: string | number;

  /**
   * 节点名称
   */
  nodeName?: string;

  /**
   * 节点类型（0开始 1审批 2结束）
   */
  nodeType?: string;

  /**
   * 节点排序（决定流转顺序）
   */
  nodeSort?: number;

  /**
   * 审批人类型（user指定成员 role指定角色 expr表达式）
   */
  approverType?: string;

  /**
   * 审批人配置（user/role存ID集合JSON，expr存#类名.方法名(参数)表达式）
   */
  approverConfig?: string;

  /**
   * 审批方式（single单人 all会签 any或签）
   */
  approveMode?: string;

  /**
   * 条件表达式（支持${}与SpringEL，发起及审批后按条件动态重建链路，不满足的节点删除，为空表示总是参与）
   */
  conditionExpr?: string;

  /**
   * 日期范围参数
   */
  params?: any;
}

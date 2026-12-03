/**
 * 多级配置查询参数
 */
export interface ConfigTreeQuery extends PageQuery {
  name?: string;
  /** 配置键（模糊查询） */
  configKey?: string;
  configType?: string;
  configValue?: string;
  parentId?: number | string;
}

/**
 * 多级配置类型
 */
export interface ConfigTreeVO extends BaseEntity {
  id: number | string;
  parentId: number | string;
  name: string;
  configType: string;
  /** 配置键（可为空、全局唯一，业务按配置键引用该节点） */
  configKey?: string;
  configValue: string;
  orderNum: number;
  /** 由 handleTree 按 parentId 组装，后端返回的扁平列表里没有该字段 */
  children?: ConfigTreeVO[];
}

/**
 * 多级配置树节点（后端建好树的那种，见 `GET /system/configTree/tree`）
 *
 * ⚠️ 与上面的 ConfigTreeVO 不是同一个结构：那个是 `/treeList` 的扁平列表（字段 name / orderNum，
 * 由前端 handleTree 组装），这个是后端 TreeBuildUtils 建好的树，节点键为 id / label / parentId /
 * weight / children —— 下拉、级联直接用，不需要前端再 handleTree。
 */
export interface ConfigTreeNodeVO {
  /** 节点 ID（配置树主键，可能是 number 也可能是 string，禁止数值转换） */
  id: number | string;
  parentId: number | string;
  /** 节点名称（后端把 hutool Tree 的 name 映射成了 label） */
  label: string;
  /** 同级显示顺序 */
  weight: number;
  /** 配置键（后端随节点下发，业务选中后按 key 保存；为空时不带该键） */
  configKey?: string;
  /** 配置值（后端随节点下发，如奖励原因节点上的 10-200；为空时不带该键） */
  configValue?: string;
  children?: ConfigTreeNodeVO[];
}

/**
 * 多级配置表单类型
 */
export interface ConfigTreeForm {
  id?: number | string;
  parentId?: number | string;
  name?: string;
  configType?: string;
  /** 配置键（可为空；全局唯一） */
  configKey?: string;
  configValue?: string;
  orderNum?: number;
  remark?: string;
}

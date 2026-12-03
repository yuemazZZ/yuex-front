/**
 * 常用功能条目视图对象
 *
 * 字段与后端 SysQuickEntryVo 一一对应。
 */
export interface QuickEntryVO extends BaseEntity {
  /** 条目ID（雪花ID，超出 JS 安全整数时后端会序列化为字符串，故为 string | number） */
  entryId: string | number;
  /** 条目名称 */
  entryName: string;
  /** 图标 OSS ID（供 ImageUpload 回显用；未设置图标时为空） */
  icon?: string | number;
  /** 图标地址（后端由 icon 翻译而来，未设置图标时为 null，直接用于展示） */
  iconUrl?: string;
  /** 跳转地址（站内路由路径或外链 URL） */
  path: string;
  /** 移动端路由（App 内跳转路径，选填） */
  appPath?: string;
  /** 跳转类型（0站内路由 1外链） */
  linkType: string;
  /** 所需权限标识（为空则仅按路由可达性判断） */
  perms?: string;
  /** 是否默认展示（Y是 N否） */
  isDefault: string;
  /** 显示顺序 */
  orderNum: number;
  /** 状态（0正常 1停用） */
  status: string;
  /** 备注 */
  remark?: string;
  /** 创建人名称 */
  createByName?: string;
}

/** 常用功能条目查询参数 */
export interface QuickEntryQuery extends PageQuery {
  /** 条目名称（模糊匹配） */
  entryName?: string;
  /** 跳转类型 */
  linkType?: string;
  /** 是否默认展示 */
  isDefault?: string;
  /** 状态 */
  status?: string;
}

/** 常用功能条目表单 */
export interface QuickEntryForm {
  /** 条目ID（新增时为空） */
  entryId?: string | number;
  /** 条目名称 */
  entryName: string;
  /**
   * 图标 OSS ID
   *
   * 表单里固定为字符串：ImageUpload 的 v-model 契约就是 ossId 字符串（见其 listToString），
   * 回显时需把后端可能返回的数字转成字符串。
   */
  icon?: string;
  /** 跳转地址 */
  path: string;
  /** 移动端路由（App 内跳转路径，选填） */
  appPath?: string;
  /** 跳转类型 */
  linkType: string;
  /** 所需权限标识 */
  perms?: string;
  /** 是否默认展示 */
  isDefault: string;
  /** 显示顺序 */
  orderNum: number;
  /** 状态 */
  status: string;
  /** 备注 */
  remark?: string;
}

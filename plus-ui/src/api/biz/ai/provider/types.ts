/**
 * AI 模型供应商相关类型
 *
 * 约定：雪花 ID 一律使用 string 保存/透传，禁止 Number()；
 * 凭据（API Key）只写不读，响应中只返回 hasCredential 与掩码 credentialHint。
 */

/** AI 供应商查询参数 */
export interface AiProviderQuery extends PageQuery {
  /** 供应商名称（模糊查询） */
  providerName?: string;
  /** 协议/适配器类型 */
  protocol?: string;
  /** 状态（0启用 1停用） */
  status?: string;
}

/** AI 供应商列表/详情行 */
export interface AiProviderVO {
  /** 供应商ID（雪花ID，字符串） */
  providerId: string;
  /** 供应商名称（管理端展示） */
  providerName: string;
  /** 协议/适配器类型（如 OPENAI_COMPATIBLE） */
  protocol: string;
  /** 接口根地址（不含具体接口路径） */
  baseUrl: string;
  /** 是否已配置凭据（仅布尔值，不含密钥） */
  hasCredential: boolean;
  /** 凭据掩码提示（如 ****abcd） */
  credentialHint?: string;
  /** 非敏感协议扩展配置（JSON 文本） */
  configJson?: string;
  /** 状态（0启用 1停用） */
  status: string;
  /** 显示顺序（升序） */
  sortOrder: number;
  /** 备注 */
  remark?: string;
  /** 创建时间 */
  createTime?: string;
  /** 更新时间 */
  updateTime?: string;
}

/**
 * AI 供应商新增/编辑入参
 *
 * 故意不包含 status 与 API Key：新建强制为停用，状态由 changeStatus 单独控制，
 * 密钥通过 PUT /ai/provider/{providerId}/credential 单独写入。
 */
export interface AiProviderForm {
  /** 供应商ID（编辑时必填） */
  providerId?: string;
  /** 供应商名称 */
  providerName: string;
  /** 协议/适配器类型 */
  protocol: string;
  /** 接口根地址 */
  baseUrl: string;
  /** 非敏感协议扩展配置（JSON 文本，空串表示清空） */
  configJson?: string;
  /** 显示顺序（升序） */
  sortOrder: number;
  /** 备注（空串表示清空） */
  remark?: string;
}

/** 供应商启用/停用入参 */
export interface AiProviderStatusForm {
  /** 供应商ID */
  providerId: string;
  /** 目标状态（0启用 1停用） */
  status: string;
}

/** 供应商凭据写入入参（只写不读） */
export interface AiProviderCredentialForm {
  /** API Key 明文（仅随请求提交，不回显、不落本地） */
  apiKey: string;
}

/** 供应商下拉选项（模型页筛选、表单选择供应商时使用） */
export interface AiProviderOption {
  /** 供应商ID */
  providerId: string;
  /** 供应商名称 */
  providerName: string;
  /** 协议/适配器类型 */
  protocol?: string;
  /** 供应商状态（0启用 1停用） */
  status: string;
}

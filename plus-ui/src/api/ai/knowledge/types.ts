/**
 * AI 知识库相关类型
 *
 * 字段与后端 cn.yuex.ai.domain.vo.AiKnowledgeVo 一一对应。
 */

/** 知识库文档视图对象 */
export interface AiKnowledgeVO {
  knowledgeId: string | number;
  /** 标题 */
  title: string;
  /** 分类 */
  category?: string;
  /** 正文 */
  content: string;
  /** 关键词（补充同义词，参与召回打分） */
  keywords?: string;
  /** 切片数量 */
  chunkCount: number;
  /** 状态（0启用 1停用） */
  status: string;
  remark?: string;
  createTime?: string;
  updateTime?: string;
}

/** 知识库查询参数 */
export interface AiKnowledgeQuery extends PageQuery {
  title?: string;
  category?: string;
  status?: string;
}

/** 知识库表单 */
export interface AiKnowledgeForm {
  knowledgeId?: string | number;
  title: string;
  category?: string;
  content: string;
  keywords?: string;
  status: string;
  remark?: string;
}

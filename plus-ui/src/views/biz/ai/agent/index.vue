<template>
  <div class="p-2 ai-agent-page">
    <AiPageHero
      :icon="MagicStick"
      eyebrow="智能体 · Agents"
      badge="草稿 → 调试 → 发布"
      title="智能体管理"
      description="在页面上定义提示词、变量、模型与 JSON 输出 Schema；保存草稿、调试通过后发布。发布后的版本可由后端服务通过 AiAgentInvoker 调用，也可授权给外部系统通过 /open 接口调用。"
      :stats="heroStats"
    >
      <template #actions>
        <el-button v-hasPermi="['ai:agent:add']" type="primary" :icon="Plus" @click="handleAdd">新建智能体</el-button>
      </template>
    </AiPageHero>

    <section class="ai-panel filter-panel">
      <el-form ref="queryFormRef" :model="queryParams" :inline="true" @submit.prevent>
        <el-form-item label="名称">
          <el-input v-model="queryParams.agentName" placeholder="搜索智能体名称" clearable style="width: 180px" @keyup.enter="handleQuery" />
        </el-form-item>
        <el-form-item label="编码">
          <el-input v-model="queryParams.agentCode" placeholder="如 contract_review" clearable style="width: 180px" @keyup.enter="handleQuery" />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="queryParams.status" placeholder="全部" clearable style="width: 120px">
            <el-option v-for="dict in biz_ai_status" :key="dict.value" :label="dict.label" :value="dict.value" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :icon="Search" @click="handleQuery">搜索</el-button>
          <el-button :icon="RefreshRight" @click="resetQuery">重置</el-button>
        </el-form-item>
      </el-form>
    </section>

    <section class="ai-panel list-panel">
      <div class="list-head">
        <div class="list-head__left">
          <span class="list-title">智能体列表</span>
          <span class="list-count">共 {{ total }} 个</span>
        </div>
      </div>
      <el-table v-loading="loading" :data="agentList" row-key="agentId" class="ai-modern-table">
        <template #empty>
          <AiEmptyState
            :icon="MagicStick"
            title="还没有智能体"
            description="点击右上角「新建智能体」，从提示词与 JSON 输出 Schema 开始创建第一个智能体。"
          />
        </template>
        <el-table-column label="智能体" min-width="280">
          <template #default="{ row }">
            <div class="name-cell">
              <span class="name-main">{{ row.agentName }}</span>
              <code class="code-chip" :title="row.agentCode">{{ row.agentCode }}</code>
              <div v-if="row.description" class="desc" :title="row.description">{{ row.description }}</div>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="104" align="center">
          <template #default="{ row }">
            <el-tag :type="stateTone(row.state)" effect="light" round class="nowrap">{{ stateLabel(row.state) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="默认模型" min-width="150" show-overflow-tooltip>
          <template #default="{ row }">
            <span class="model-chip" :class="{ 'is-empty': !row.defaultModelCode }">{{ row.defaultModelCode || '未配置' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="版本" width="200">
          <template #default="{ row }">
            <div class="version-cell">
              <span class="ver-chip">草稿 v{{ row.draftVersionNo ?? '—' }}</span>
              <span v-if="row.publishedVersionNo" class="ver-chip is-live">发布 v{{ row.publishedVersionNo }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="更新时间" width="170">
          <template #default="{ row }"><span class="nowrap">{{ row.updateTime || row.createTime || '—' }}</span></template>
        </el-table-column>
        <el-table-column label="操作" width="330" fixed="right">
          <template #default="{ row }">
            <div class="row-actions">
              <el-button v-hasPermi="['ai:agent:edit']" link type="primary" :icon="EditPen" @click="handleEdit(row)">编辑</el-button>
              <el-button v-hasPermi="['ai:agent:debug']" link type="primary" @click="handleDebug(row)">调试</el-button>
              <el-button v-hasPermi="['ai:agent:publish']" link type="success" @click="handlePublish(row)">发布</el-button>
              <el-button v-hasPermi="['ai:agent:edit']" link type="warning" @click="handleStatus(row)">
                {{ row.status === '0' ? '停用' : '启用' }}
              </el-button>
              <el-button v-hasPermi="['ai:agent:query']" link type="primary" @click="handleVersions(row)">版本</el-button>
              <el-button
                v-if="!row.publishedVersionId"
                v-hasPermi="['ai:agent:remove']"
                link
                type="danger"
                @click="handleDelete(row)"
              >
                删除
              </el-button>
            </div>
          </template>
        </el-table-column>
      </el-table>

      <pagination v-show="total > 0" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" :total="total" @pagination="getList" />
    </section>

    <!-- 新建 / 编辑抽屉 -->
    <el-drawer v-model="editorVisible" :title="editingId ? '编辑智能体' : '新建智能体'" size="68%" destroy-on-close>
      <div v-loading="editorLoading" class="editor-body">
        <el-alert
          v-if="editingId && editingPublished"
          type="info"
          :closable="false"
          show-icon
          title="该智能体已发布：保存会生成新的草稿版本，线上版本保持不变；点击「发布」后新版本才生效。"
          style="margin-bottom: 12px"
        />
        <el-form ref="formRef" :model="form" label-width="120px" :rules="formRules">
          <el-divider content-position="left">基本信息</el-divider>
          <el-row :gutter="16">
            <el-col :span="12">
              <el-form-item label="智能体名称" prop="agentName">
                <el-input v-model="form.agentName" maxlength="100" placeholder="如：合同风险审查" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="智能体编码" prop="agentCode">
                <el-input v-model="form.agentCode" :disabled="!!editingId" maxlength="64" placeholder="小写字母开头，如 contract_risk_review" />
                <div class="hint">后端服务与外部系统都按 agentCode 调用，创建后不可修改。</div>
              </el-form-item>
            </el-col>
            <el-col :span="24">
              <el-form-item label="说明">
                <el-input v-model="form.description" type="textarea" :rows="2" maxlength="500" show-word-limit placeholder="这个智能体做什么、输入什么、输出什么" />
              </el-form-item>
            </el-col>
            <el-col :span="8">
              <el-form-item label="图标">
                <el-input v-model="form.icon" maxlength="255" placeholder="可选（图标名或 URL）" />
              </el-form-item>
            </el-col>
            <el-col :span="8">
              <el-form-item label="排序">
                <el-input-number v-model="form.sortOrder" :min="0" style="width: 100%" />
              </el-form-item>
            </el-col>
            <el-col :span="8">
              <el-form-item label="备注">
                <el-input v-model="form.remark" maxlength="500" placeholder="可选" />
              </el-form-item>
            </el-col>
          </el-row>

          <el-divider content-position="left">提示词</el-divider>
          <el-form-item label="系统提示词" prop="config.systemPrompt">
            <el-input v-model="form.config.systemPrompt" type="textarea" :rows="5" maxlength="32768" show-word-limit placeholder="固定的系统指令，不允许写 {{变量}} 占位符" />
          </el-form-item>
          <el-form-item label="用户消息模板" prop="config.userPromptTemplate">
            <el-input v-model="form.config.userPromptTemplate" type="textarea" :rows="4" maxlength="32768" show-word-limit placeholder="使用 {{变量名}} 引用下方声明的变量，例如：合同文本：\n{{contractText}}" />
            <div class="hint">变量只会在用户消息中替换；模板里出现的占位符必须在下方声明，声明了的变量也必须被模板使用。</div>
          </el-form-item>

          <el-form-item label="输入变量">
            <div style="width: 100%">
              <el-table :data="form.config.inputVariables" size="small" border>
                <el-table-column label="变量名（占位符）" min-width="150">
                  <template #default="{ row }">
                    <el-input v-model="row.name" placeholder="contractText" />
                  </template>
                </el-table-column>
                <el-table-column label="显示名称" min-width="140">
                  <template #default="{ row }">
                    <el-input v-model="row.label" placeholder="合同文本" />
                  </template>
                </el-table-column>
                <el-table-column label="必填" width="70" align="center">
                  <template #default="{ row }">
                    <el-switch v-model="row.required" />
                  </template>
                </el-table-column>
                <el-table-column label="最大长度" width="140">
                  <template #default="{ row }">
                    <el-input-number v-model="row.maxLength" :min="1" :max="100000" :controls="false" style="width: 100%" />
                  </template>
                </el-table-column>
                <el-table-column label="操作" width="70" align="center">
                  <template #default="{ $index }">
                    <el-button link type="danger" @click="form.config.inputVariables.splice($index, 1)">删除</el-button>
                  </template>
                </el-table-column>
              </el-table>
              <el-button size="small" :icon="Plus" style="margin-top: 8px" @click="addVariable">添加变量</el-button>
            </div>
          </el-form-item>

          <el-divider content-position="left">模型</el-divider>
          <el-row :gutter="16">
            <el-col :span="12">
              <el-form-item label="默认模型" prop="config.model.defaultModelCode">
                <el-select v-model="form.config.model.defaultModelCode" filterable placeholder="选择默认模型" style="width: 100%">
                  <el-option v-for="m in modelOptions" :key="m.modelCode" :label="`${m.modelName}（${m.modelCode}）`" :value="m.modelCode" />
                </el-select>
                <div class="hint">只列出已启用且模型类型为 CHAT 的模型；发布时还会校验是否已挂载到 agent 场景。</div>
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="允许的模型">
                <el-select v-model="form.config.model.allowedModelCodes" multiple filterable placeholder="允许调用方显式选择" style="width: 100%">
                  <el-option v-for="m in modelOptions" :key="m.modelCode" :label="`${m.modelName}（${m.modelCode}）`" :value="m.modelCode" />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="8">
              <el-form-item label="温度">
                <el-input-number v-model="form.config.model.temperature" :min="0" :max="2" :step="0.1" :precision="2" controls-position="right" style="width: 100%" placeholder="默认" />
              </el-form-item>
            </el-col>
            <el-col :span="8">
              <el-form-item label="top_p">
                <el-input-number v-model="form.config.model.topP" :min="0" :max="1" :step="0.05" :precision="3" controls-position="right" style="width: 100%" placeholder="默认" />
              </el-form-item>
            </el-col>
            <el-col :span="8">
              <el-form-item label="最大输出 token">
                <el-input-number v-model="form.config.model.maxTokens" :min="1" :max="1000000" controls-position="right" style="width: 100%" placeholder="用模型默认" />
              </el-form-item>
            </el-col>
          </el-row>

          <el-divider content-position="left">输出</el-divider>
          <el-form-item label="输出格式">
            <el-radio-group v-model="form.config.output.format">
              <el-radio-button value="JSON">JSON 结构化</el-radio-button>
              <el-radio-button value="TEXT">纯文本</el-radio-button>
            </el-radio-group>
          </el-form-item>
          <el-form-item v-if="form.config.output.format === 'JSON'" label="JSON Schema">
            <el-input v-model="form.config.output.schema" type="textarea" :rows="10" placeholder="Root 必须是 type: object 的 JSON Schema" style="font-family: monospace" />
            <div class="hint">服务端会校验输出是否符合该 Schema，不符合时最多自动修复重试一次，仍失败返回 AGENT_OUTPUT_INVALID。</div>
          </el-form-item>

          <el-divider content-position="left">会话记忆</el-divider>
          <el-form-item label="启用会话记忆">
            <el-switch v-model="form.config.session.enabled" />
            <span class="hint" style="margin-left: 10px">开启后同一会话的多轮上下文会落库（Spring AI 2.1 Session API）；调用方必须传 endUser + sessionKey。</span>
          </el-form-item>
          <template v-if="form.config.session.enabled">
            <el-row :gutter="16">
              <el-col :span="8">
                <el-form-item label="会话有效期">
                  <el-input-number v-model="form.config.session.ttlDays" :min="1" :max="365" controls-position="right" style="width: 100%" />
                </el-form-item>
              </el-col>
              <el-col :span="8">
                <el-form-item label="启用压缩">
                  <el-switch v-model="form.config.session.compaction.enabled" />
                </el-form-item>
              </el-col>
            </el-row>
            <template v-if="form.config.session.compaction.enabled">
              <el-row :gutter="16">
                <el-col :span="8">
                  <el-form-item label="触发轮数">
                    <el-input-number v-model="form.config.session.compaction.maxTurns" :min="2" :max="1000" controls-position="right" style="width: 100%" />
                  </el-form-item>
                </el-col>
                <el-col :span="8">
                  <el-form-item label="保留最近轮数">
                    <el-input-number v-model="form.config.session.compaction.keepRecentTurns" :min="1" :max="999" controls-position="right" style="width: 100%" />
                  </el-form-item>
                </el-col>
                <el-col :span="8">
                  <el-form-item label="token 触发比例">
                    <el-input-number v-model="form.config.session.compaction.tokenThresholdRatio" :min="0.1" :max="0.95" :step="0.05" :precision="2" controls-position="right" style="width: 100%" />
                  </el-form-item>
                </el-col>
              </el-row>
              <div class="hint" style="margin: -6px 0 12px">上下文达到 (context_window - maxOutputTokens) × 比例，或超过触发轮数时压缩：只保留最近 N 轮，原文仍留在事件日志中。当前仅支持窗口压缩（不含摘要）。</div>
            </template>
          </template>

          <el-divider content-position="left">长期记忆</el-divider>
          <el-form-item label="启用长期记忆">
            <el-switch v-model="form.config.memory.enabled" />
            <span class="hint" style="margin-left: 10px">开启后模型自动获得 memory_view / memory_create / memory_str_replace / memory_insert / memory_delete / memory_rename / memory_search 工具；调用方必须传 endUser。</span>
          </el-form-item>
          <template v-if="form.config.memory.enabled">
            <el-row :gutter="16">
              <el-col :span="8">
                <el-form-item label="检索条数 topK">
                  <el-input-number v-model="form.config.memory.topK" :min="1" :max="50" controls-position="right" style="width: 100%" />
                </el-form-item>
              </el-col>
              <el-col :span="8">
                <el-form-item label="条数上限">
                  <el-input-number v-model="form.config.memory.maxEntries" :min="1" :max="2000" controls-position="right" style="width: 100%" />
                </el-form-item>
              </el-col>
              <el-col :span="8">
                <el-form-item label="过期天数">
                  <el-input-number v-model="form.config.memory.ttlDays" :min="1" :max="3650" controls-position="right" style="width: 100%" />
                </el-form-item>
              </el-col>
            </el-row>
            <el-form-item label="单条最大字符数">
              <el-input-number v-model="form.config.memory.maxEntryChars" :min="100" :max="50000" :step="100" controls-position="right" style="width: 220px" />
            </el-form-item>
            <div class="hint" style="margin: -6px 0 12px">长期记忆按 agentCode + 调用方 + endUser 隔离、跨会话生效，存数据库；当前使用关键字检索，向量检索后续接入。</div>
          </template>
        </el-form>
      </div>
      <template #footer>
        <el-button @click="editorVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="handleSave">保存草稿</el-button>
      </template>
    </el-drawer>

    <!-- 调试 -->
    <el-dialog v-model="debugVisible" :title="`调试草稿：${debugAgentName}`" width="760px" destroy-on-close>
      <el-alert type="info" :closable="false" show-icon title="调试使用已保存的草稿，修改配置请先保存草稿；调试不会改变发布指针。" style="margin-bottom: 12px" />
      <el-form label-width="120px" @submit.prevent>
        <el-form-item v-for="v in debugVariables" :key="v.name" :label="v.label || v.name" :required="v.required">
          <el-input
            v-if="(v.maxLength || 4000) <= 200"
            v-model="debugVars[v.name]"
            :maxlength="v.maxLength"
            :placeholder="`变量 ${v.name}${v.required ? '（必填）' : '（可选）'}`"
          />
          <el-input
            v-else
            v-model="debugVars[v.name]"
            type="textarea"
            :rows="4"
            :maxlength="v.maxLength"
            show-word-limit
            :placeholder="`变量 ${v.name}${v.required ? '（必填）' : '（可选）'}`"
          />
        </el-form-item>
        <el-form-item v-if="debugConfig && debugConfig.model.allowedModelCodes.length > 1" label="本轮模型">
          <el-select v-model="debugModel" clearable placeholder="默认模型" style="width: 100%">
            <el-option v-for="code in debugConfig.model.allowedModelCodes" :key="code" :label="code" :value="code" />
          </el-select>
        </el-form-item>
        <el-form-item v-if="debugConfig && debugConfig.session && debugConfig.session.enabled" label="会话 key" required>
          <div style="display: flex; gap: 8px; width: 100%">
            <el-input v-model="debugSessionKey" maxlength="64" placeholder="8~64 位字母、数字、下划线、中划线" />
            <el-button @click="newDebugSession">新会话</el-button>
          </div>
          <div class="hint">管理端调试按「管理员 ID + 会话 key」隔离；换一个 key 就是新会话，填同一个 key 可继续上一轮。</div>
        </el-form-item>
        <el-form-item>
          <el-button v-if="debugLoading" type="danger" plain @click="stopDebug">停止生成</el-button>
          <el-button v-else type="primary" @click="runDebug">运行调试</el-button>
        </el-form-item>
      </el-form>
      <template v-if="debugResult || debugStreamText">
        <el-alert
          :type="debugResult ? (debugResult.success ? 'success' : 'error') : 'info'"
          :closable="false"
          show-icon
          :title="debugResult ? (debugResult.success ? `调用成功 · 模型 ${debugResult.modelCode || '—'} · ${debugResult.durationMs ?? '—'} ms` : `${debugResult.errorCode || 'ERROR'}：${debugResult.message || '调试失败'}`) : '正在生成…（流式输出中）'"
        />
        <div v-if="debugResult && debugResult.runId" class="hint" style="margin-top: 6px">runId：{{ debugResult.runId }} · 版本 v{{ debugResult.versionNo ?? '—' }}</div>
        <template v-if="debugResult && debugResult.success">
          <el-divider content-position="left">结构化结果</el-divider>
          <pre v-if="debugResult.data" class="json-box">{{ pretty(debugResult.data) }}</pre>
          <el-divider content-position="left">原始输出</el-divider>
          <pre class="json-box">{{ debugResult.text || '（空）' }}</pre>
          <div v-if="debugResult.usage" class="hint">tokens：输入 {{ debugResult.usage.promptTokens ?? '—' }} / 输出 {{ debugResult.usage.completionTokens ?? '—' }} / 合计 {{ debugResult.usage.totalTokens ?? '—' }}</div>
        </template>
        <template v-else-if="!debugResult && debugStreamText">
          <el-divider content-position="left">流式输出</el-divider>
          <pre class="json-box">{{ debugStreamText }}</pre>
        </template>
      </template>
    </el-dialog>

    <!-- 版本历史 -->
    <el-dialog v-model="versionVisible" :title="`版本历史：${versionAgentName}`" width="820px" destroy-on-close>
      <el-table v-loading="versionLoading" :data="versionList" border size="small">
        <el-table-column label="版本" width="80" prop="versionNo" />
        <el-table-column label="状态" width="150">
          <template #default="{ row }">
            <el-tag v-if="row.published" type="success">已发布</el-tag>
            <el-tag v-else-if="row.draft" type="info">草稿</el-tag>
            <el-tag v-else type="warning">历史</el-tag>
            <el-tag v-if="row.currentDraft" type="primary" style="margin-left: 4px">当前草稿</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="发布时间" width="170">
          <template #default="{ row }">{{ row.publishTime || '—' }}</template>
        </el-table-column>
        <el-table-column label="变更说明" min-width="180" show-overflow-tooltip>
          <template #default="{ row }">{{ row.changeLog || '—' }}</template>
        </el-table-column>
        <el-table-column label="操作" width="200">
          <template #default="{ row }">
            <el-button link type="primary" @click="viewVersion(row.versionId)">查看配置</el-button>
            <el-button v-hasPermi="['ai:agent:edit']" link type="warning" @click="rollbackTo(row)">以此版本新建草稿</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-dialog>

    <el-dialog v-model="versionDetailVisible" title="版本配置" width="760px" append-to-body>
      <pre class="json-box" style="max-height: 500px">{{ versionDetailText }}</pre>
    </el-dialog>
  </div>
</template>

<script setup name="AiAgent" lang="ts">
import { EditPen, MagicStick, Plus, RefreshRight, Search } from '@element-plus/icons-vue';
import { ElMessageBox } from 'element-plus';
import {
  addAgent,
  changeAgentStatus,
  createDraftFromVersion,
  delAgent,
  getAgent,
  getAgentVersion,
  listAgent,
  listAgentVersions,
  publishAgent,
  updateAgent
} from '@/api/biz/ai/agent';
import type {
  AgentConfig,
  AgentInputVariable,
  AgentModelOption,
  AiAgentDebugVO,
  AiAgentForm,
  AiAgentQuery,
  AiAgentVO,
  AiAgentVersionVO
} from '@/api/biz/ai/agent/types';
import { listModel } from '@/api/biz/ai/model';
import { getToken } from '@/utils/auth';
import AiEmptyState from '@/views/biz/ai/components/AiEmptyState.vue';
import AiPageHero from '@/views/biz/ai/components/AiPageHero.vue';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { biz_ai_status } = toRefs<any>(proxy?.useDict('biz_ai_status'));

const loading = ref(false);
const agentList = ref<AiAgentVO[]>([]);
const total = ref(0);
const queryFormRef = ref<ElFormInstance>();
const queryParams = ref<AiAgentQuery>({ pageNum: 1, pageSize: 10, agentName: '', agentCode: '', status: '' });

/** 顶部概览：仅基于当前页真实数据统计，不使用虚假数据 */
const heroStats = computed(() => {
  const rows = agentList.value;
  return [
    { label: '智能体总数', value: total.value, tone: 'blue' as const },
    { label: '本页已发布', value: rows.filter((r) => r.state === 'PUBLISHED').length, tone: 'teal' as const },
    { label: '本页待发布', value: rows.filter((r) => r.state === 'UNPUBLISHED').length, tone: 'amber' as const },
    { label: '本页已停用', value: rows.filter((r) => r.state === 'DISABLED').length, tone: 'rose' as const }
  ];
});

const defaultSchema = JSON.stringify(
  {
    type: 'object',
    properties: { result: { type: 'string', description: '处理结果' } },
    required: ['result'],
    additionalProperties: false
  },
  null,
  2
);

/** 新建/编辑抽屉 */
const editorVisible = ref(false);
const editorLoading = ref(false);
const editingId = ref<string | null>(null);
const editingPublished = ref(false);
const formRef = ref<ElFormInstance>();
const saving = ref(false);
const modelOptions = ref<AgentModelOption[]>([]);
const form = ref<AiAgentForm>(emptyForm());

const formRules = {
  agentName: [{ required: true, message: '请输入智能体名称', trigger: 'blur' }],
  agentCode: [
    { required: true, message: '请输入智能体编码', trigger: 'blur' },
    { pattern: /^[a-z][a-z0-9_]{2,63}$/, message: '小写字母开头，仅小写字母、数字、下划线，3~64 位', trigger: 'blur' }
  ],
  'config.systemPrompt': [{ required: true, message: '请输入系统提示词', trigger: 'blur' }],
  'config.userPromptTemplate': [{ required: true, message: '请输入用户消息模板', trigger: 'blur' }],
  'config.model.defaultModelCode': [{ required: true, message: '请选择默认模型', trigger: 'change' }]
};

function emptyConfig(): AgentConfig {
  return {
    systemPrompt: '',
    userPromptTemplate: '{{input}}',
    inputVariables: [{ name: 'input', label: '输入', type: 'STRING', required: true, maxLength: 4000 }],
    model: { defaultModelCode: '', allowedModelCodes: [], temperature: null, topP: null, maxTokens: null, contextRounds: null },
    output: { format: 'JSON', schema: defaultSchema },
    session: { enabled: false, ttlDays: 30, compaction: { enabled: true, maxTurns: 20, keepRecentTurns: 10, tokenThresholdRatio: 0.7, useSummary: false } },
    memory: { enabled: false, writeMode: 'TOOL', topK: 5, maxEntries: 200, maxEntryChars: 10000, ttlDays: 90 },
    tools: []
  };
}

function emptyForm(): AiAgentForm {
  return { agentName: '', agentCode: '', description: '', icon: '', sortOrder: 0, remark: '', config: emptyConfig() };
}

function stateLabel(state: string) {
  if (state === 'PUBLISHED') return '已发布';
  if (state === 'DISABLED') return '已停用';
  return '未发布';
}

function stateTone(state: string) {
  if (state === 'PUBLISHED') return 'success';
  if (state === 'DISABLED') return 'warning';
  return 'info';
}

function pretty(value: unknown) {
  try {
    return JSON.stringify(value, null, 2);
  } catch (e) {
    return String(value);
  }
}

async function getList() {
  loading.value = true;
  try {
    const res: any = await listAgent(queryParams.value);
    agentList.value = res.rows || [];
    total.value = res.total || 0;
  } finally {
    loading.value = false;
  }
}

function handleQuery() {
  queryParams.value.pageNum = 1;
  getList();
}

function resetQuery() {
  queryFormRef.value?.resetFields();
  queryParams.value.agentName = '';
  queryParams.value.agentCode = '';
  queryParams.value.status = '';
  handleQuery();
}

async function loadModels() {
  try {
    const res: any = await listModel({ pageNum: 1, pageSize: 200, modelType: 'CHAT', status: '0' } as any);
    modelOptions.value = (res.rows || []).map((m: any) => ({
      modelCode: m.modelCode,
      modelName: m.modelName,
      maxOutputTokens: m.maxOutputTokens,
      contextWindow: m.contextWindow
    }));
  } catch (e) {
    modelOptions.value = [];
  }
}

function addVariable() {
  form.value.config.inputVariables.push({ name: '', label: '', type: 'STRING', required: false, maxLength: 4000 });
}

async function handleAdd() {
  await loadModels();
  editingId.value = null;
  editingPublished.value = false;
  form.value = emptyForm();
  editorVisible.value = true;
}

async function handleEdit(row: AiAgentVO) {
  await loadModels();
  editorLoading.value = true;
  editorVisible.value = true;
  editingId.value = row.agentId;
  editingPublished.value = !!row.publishedVersionId;
  try {
    const res: any = await getAgent(row.agentId);
    const data: AiAgentVO = res.data || row;
    const cfg = data.draftConfig || emptyConfig();
    form.value = {
      agentId: data.agentId,
      agentCode: data.agentCode,
      agentName: data.agentName,
      description: data.description || '',
      icon: data.icon || '',
      sortOrder: data.sortOrder ?? 0,
      remark: data.remark || '',
      config: normalizeConfig(cfg)
    };
  } finally {
    editorLoading.value = false;
  }
}

function normalizeConfig(input: AgentConfig): AgentConfig {
  const cfg: AgentConfig = JSON.parse(JSON.stringify(input || {}));
  cfg.systemPrompt = cfg.systemPrompt || '';
  cfg.userPromptTemplate = cfg.userPromptTemplate || '';
  cfg.inputVariables = (cfg.inputVariables || []).map((v: AgentInputVariable) => ({
    name: v.name,
    label: v.label || v.name,
    type: 'STRING',
    required: !!v.required,
    maxLength: v.maxLength ?? 4000
  }));
  cfg.model = cfg.model || { defaultModelCode: '', allowedModelCodes: [] };
  cfg.model.allowedModelCodes = cfg.model.allowedModelCodes || [];
  if (cfg.model.defaultModelCode && !cfg.model.allowedModelCodes.includes(cfg.model.defaultModelCode)) {
    cfg.model.allowedModelCodes.push(cfg.model.defaultModelCode);
  }
  cfg.output = cfg.output || { format: 'JSON', schema: defaultSchema };
  cfg.output.format = cfg.output.format || 'JSON';
  cfg.output.schema = cfg.output.schema || '';
  cfg.session = cfg.session || { enabled: false };
  cfg.session.enabled = !!cfg.session.enabled;
  cfg.session.ttlDays = cfg.session.ttlDays ?? 30;
  cfg.session.compaction = cfg.session.compaction || {};
  cfg.session.compaction.enabled = cfg.session.compaction.enabled ?? true;
  cfg.session.compaction.maxTurns = cfg.session.compaction.maxTurns ?? 20;
  cfg.session.compaction.keepRecentTurns = cfg.session.compaction.keepRecentTurns ?? 10;
  cfg.session.compaction.tokenThresholdRatio = cfg.session.compaction.tokenThresholdRatio ?? 0.7;
  cfg.session.compaction.useSummary = false;
  cfg.memory = cfg.memory || {};
  cfg.memory.enabled = !!cfg.memory.enabled;
  cfg.memory.writeMode = 'TOOL';
  cfg.memory.topK = cfg.memory.topK ?? 5;
  cfg.memory.maxEntries = cfg.memory.maxEntries ?? 200;
  cfg.memory.maxEntryChars = cfg.memory.maxEntryChars ?? 10000;
  cfg.memory.ttlDays = cfg.memory.ttlDays ?? 90;
  cfg.tools = [];
  return cfg;
}

function validateEditor(): string | null {
  const cfg = form.value.config;
  if (!cfg.systemPrompt.trim()) return '系统提示词不能为空';
  if (cfg.systemPrompt.includes('{{') || cfg.systemPrompt.includes('}}')) return '系统提示词不支持 {{变量}} 占位符，请写到用户消息模板中';
  if (!cfg.userPromptTemplate.trim()) return '用户消息模板不能为空';
  const names = new Set<string>();
  for (const v of cfg.inputVariables) {
    const name = (v.name || '').trim();
    if (!/^[a-zA-Z_][a-zA-Z0-9_]{0,39}$/.test(name)) return `变量名不合法：${v.name || '（空）'}`;
    if (names.has(name)) return `变量名重复：${name}`;
    names.add(name);
  }
  const used = new Set<string>();
  const regex = /\{\{\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*\}\}/g;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(cfg.userPromptTemplate)) !== null) {
    used.add(m[1]);
    if (!names.has(m[1])) return `模板中使用了未声明的变量：${m[1]}`;
  }
  for (const n of names) {
    if (!used.has(n)) return `变量 ${n} 已声明但未在用户消息模板中使用`;
  }
  const leftover = cfg.userPromptTemplate.replace(regex, '');
  if (leftover.includes('{{') || leftover.includes('}}')) return '用户消息模板存在无法识别的占位符，仅支持 {{变量名}}';
  if (!cfg.model.defaultModelCode) return '请选择默认模型';
  if (cfg.output.format === 'JSON') {
    if (!cfg.output.schema || !cfg.output.schema.trim()) return 'JSON 输出必须配置 JSON Schema';
    try {
      const schema = JSON.parse(cfg.output.schema);
      const type = schema?.type;
      const isObject = type === 'object' || (Array.isArray(type) && type.includes('object'));
      if (!isObject) return 'JSON Schema 根节点 type 必须为 object';
    } catch (e) {
      return 'JSON Schema 不是合法 JSON';
    }
  }
  if (cfg.session.enabled && cfg.session.compaction && cfg.session.compaction.enabled) {
    const c = cfg.session.compaction;
    if ((c.maxTurns ?? 20) < 2) return '压缩触发轮数必须大于等于 2';
    if ((c.keepRecentTurns ?? 10) < 1 || (c.keepRecentTurns ?? 10) >= (c.maxTurns ?? 20)) {
      return '保留最近轮数必须大于等于 1 且小于触发轮数';
    }
    if ((c.tokenThresholdRatio ?? 0.7) < 0.1 || (c.tokenThresholdRatio ?? 0.7) > 0.95) {
      return 'token 触发比例必须在 0.1~0.95 之间';
    }
  }
  return null;
}

async function handleSave() {
  const valid = await formRef.value?.validate().catch(() => false);
  if (!valid) return;
  const problem = validateEditor();
  if (problem) {
    proxy?.$modal.msgWarning(problem);
    return;
  }
  const cfg = form.value.config;
  cfg.model.allowedModelCodes = Array.from(new Set([cfg.model.defaultModelCode, ...(cfg.model.allowedModelCodes || [])].filter(Boolean)));
  const payload: AiAgentForm = {
    agentId: form.value.agentId,
    agentCode: form.value.agentCode,
    agentName: form.value.agentName,
    description: form.value.description,
    icon: form.value.icon,
    sortOrder: form.value.sortOrder ?? 0,
    remark: form.value.remark,
    config: JSON.parse(JSON.stringify(cfg))
  };
  saving.value = true;
  try {
    if (editingId.value) {
      await updateAgent(payload);
      proxy?.$modal.msgSuccess(editingPublished.value ? '已保存为新草稿，发布后生效' : '草稿已保存');
    } else {
      await addAgent(payload);
      proxy?.$modal.msgSuccess('智能体已创建（草稿）');
    }
    editorVisible.value = false;
    await getList();
  } finally {
    saving.value = false;
  }
}

async function handlePublish(row: AiAgentVO) {
  const result = await ElMessageBox.prompt('本次发布的变更说明（可选）', `发布「${row.agentName}」`, {
    confirmButtonText: '发布',
    cancelButtonText: '取消',
    inputPlaceholder: '如：首次发布 / 调整提示词与输出 schema',
    inputValidator: (v: string) => !v || v.length <= 500 || '变更说明不能超过 500 字'
  }).catch(() => null);
  if (!result) return;
  await publishAgent(row.agentId, result.value || undefined);
  proxy?.$modal.msgSuccess('已发布，后端服务现在可以调用该版本');
  await getList();
}

async function handleStatus(row: AiAgentVO) {
  const next = row.status === '0' ? '1' : '0';
  if (next === '0' && !row.publishedVersionId) {
    proxy?.$modal.msgWarning('智能体尚未发布，不能启用，请先发布');
    return;
  }
  try {
    await proxy?.$modal.confirm(next === '0' ? `确认启用「${row.agentName}」？` : `确认停用「${row.agentName}」？停用后所有调用将返回 AGENT_DISABLED。`);
  } catch (e) {
    return;
  }
  await changeAgentStatus({ agentId: row.agentId, status: next });
  proxy?.$modal.msgSuccess(next === '0' ? '已启用' : '已停用');
  await getList();
}

async function handleDelete(row: AiAgentVO) {
  try {
    await proxy?.$modal.confirm(`确认删除未发布的智能体「${row.agentName}」？此操作不可恢复。`);
  } catch (e) {
    return;
  }
  await delAgent(row.agentId);
  proxy?.$modal.msgSuccess('已删除');
  await getList();
}

/** ---------------- 调试 ---------------- */
const debugVisible = ref(false);
const debugLoading = ref(false);
const debugAgentId = ref('');
const debugAgentName = ref('');
const debugConfig = ref<AgentConfig | null>(null);
const debugVariables = computed<AgentInputVariable[]>(() => debugConfig.value?.inputVariables || []);
const debugVars = ref<Record<string, string>>({});
const debugModel = ref('');
const debugResult = ref<AiAgentDebugVO | null>(null);
/** 调试会话 key（开启会话记忆时必填，按管理员 ID + 会话 key 隔离） */
const debugSessionKey = ref('');
/** 流式调试：已接收的增量文本 */
const debugStreamText = ref('');
/** 当前调试请求的中止控制器（取消时关闭 SSE 连接） */
let debugAbort: AbortController | null = null;

/** 生成一个新的调试会话 key */
function newDebugSession() {
  debugSessionKey.value = `debug-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

async function handleDebug(row: AiAgentVO) {
  debugResult.value = null;
  debugStreamText.value = '';
  debugModel.value = '';
  debugLoading.value = true;
  try {
    const res: any = await getAgent(row.agentId);
    const data: AiAgentVO = res.data || row;
    debugAgentId.value = data.agentId;
    debugAgentName.value = data.agentName;
    debugConfig.value = normalizeConfig(data.draftConfig || emptyConfig());
    const vars: Record<string, string> = {};
    for (const v of debugConfig.value.inputVariables) vars[v.name] = '';
    debugVars.value = vars;
    if (debugConfig.value.session?.enabled) {
      newDebugSession();
    } else {
      debugSessionKey.value = '';
    }
    debugVisible.value = true;
  } finally {
    debugLoading.value = false;
  }
}

async function runDebug() {
  if (!debugConfig.value) return;
  for (const v of debugConfig.value.inputVariables) {
    if (v.required && !String(debugVars.value[v.name] || '').trim()) {
      proxy?.$modal.msgWarning(`请填写必填变量：${v.label || v.name}`);
      return;
    }
  }
  if (debugConfig.value.session?.enabled && !/^[A-Za-z0-9_-]{8,64}$/.test(debugSessionKey.value)) {
    proxy?.$modal.msgWarning('开启会话记忆时请填写会话 key（8~64 位字母、数字、下划线、中划线）');
    return;
  }
  debugLoading.value = true;
  debugResult.value = null;
  debugStreamText.value = '';
  const controller = new AbortController();
  debugAbort = controller;
  let accumulated = '';
  let finished = false;
  try {
    // 流式调试：POST SSE，请求体带变量与可选模型；每个 data 事件为 { type: delta|done|error, text|result|errorCode|message|runId }
    const response = await fetch(`${import.meta.env.VITE_APP_BASE_API}/ai/agent/${debugAgentId.value}/debug/stream`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + getToken(),
        clientid: import.meta.env.VITE_APP_CLIENT_ID
      },
      body: JSON.stringify({
        variables: debugVars.value,
        requestedModelCode: debugModel.value || undefined,
        sessionKey: debugConfig.value.session?.enabled ? debugSessionKey.value : undefined
      }),
      signal: controller.signal
    });
    if (!response.ok || !response.body) {
      throw new Error(`HTTP ${response.status}`);
    }
    const reader = response.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      // SSE 事件以空行分隔；每个事件包含一个 data: 行（JSON）
      let index: number;
      while ((index = buffer.indexOf('\n\n')) >= 0) {
        const rawEvent = buffer.slice(0, index);
        buffer = buffer.slice(index + 2);
        const dataLine = rawEvent
          .split('\n')
          .filter((line) => line.startsWith('data:'))
          .map((line) => line.slice(5).trimStart())
          .join('\n');
        if (!dataLine) continue;
        let event: any;
        try {
          event = JSON.parse(dataLine);
        } catch (e) {
          continue;
        }
        if (event.type === 'delta' && event.text) {
          accumulated += event.text;
          debugStreamText.value = accumulated;
        } else if (event.type === 'done' && event.result) {
          finished = true;
          debugResult.value = {
            success: true,
            runId: event.result.runId,
            text: event.result.text,
            data: event.result.data,
            modelCode: event.result.modelCode,
            usage: event.result.usage,
            durationMs: event.result.durationMs,
            finishReason: event.result.finishReason,
            versionNo: event.result.versionNo
          };
        } else if (event.type === 'error') {
          finished = true;
          debugResult.value = {
            success: false,
            runId: event.runId,
            errorCode: event.errorCode,
            message: event.message
          };
        }
      }
    }
    if (!finished && !controller.signal.aborted) {
      debugResult.value = {
        success: false,
        errorCode: 'STREAM_INTERRUPTED',
        message: '流式连接已结束但未收到最终结果'
      };
    }
  } catch (e: any) {
    if (!controller.signal.aborted) {
      proxy?.$modal.msgError(`调试失败：${e?.message || e}`);
      debugResult.value = { success: false, errorCode: 'STREAM_FAILED', message: String(e?.message || e) };
    }
  } finally {
    if (debugAbort === controller) {
      debugAbort = null;
    }
    debugLoading.value = false;
  }
}

/** 停止流式生成（关闭 SSE 连接） */
function stopDebug() {
  if (debugAbort) {
    debugAbort.abort();
    debugAbort = null;
  }
  debugLoading.value = false;
}

/** ---------------- 版本历史 ---------------- */
const versionVisible = ref(false);
const versionLoading = ref(false);
const versionAgentId = ref('');
const versionAgentName = ref('');
const versionList = ref<AiAgentVersionVO[]>([]);
const versionDetailVisible = ref(false);
const versionDetailText = ref('');

async function handleVersions(row: AiAgentVO) {
  versionAgentId.value = row.agentId;
  versionAgentName.value = row.agentName;
  versionVisible.value = true;
  await loadVersions();
}

async function loadVersions() {
  versionLoading.value = true;
  try {
    const res: any = await listAgentVersions(versionAgentId.value);
    versionList.value = res.data || [];
  } finally {
    versionLoading.value = false;
  }
}

async function viewVersion(versionId: string) {
  const res: any = await getAgentVersion(versionId);
  versionDetailText.value = pretty(res.data?.config || {});
  versionDetailVisible.value = true;
}

async function rollbackTo(row: AiAgentVersionVO) {
  try {
    await proxy?.$modal.confirm(`以版本 v${row.versionNo} 为底新建草稿？新草稿仍需发布后才会生效。`);
  } catch (e) {
    return;
  }
  await createDraftFromVersion(versionAgentId.value, row.versionId);
  proxy?.$modal.msgSuccess('已基于历史版本创建新草稿，请检查后发布');
  await loadVersions();
  await getList();
}

onMounted(getList);
</script>

<style scoped>
.ai-agent-page { width: 100%; }
.ai-panel { margin-top: 14px; padding: 16px 18px; border: 1px solid var(--el-border-color-lighter); border-radius: 14px; background: var(--el-bg-color); box-shadow: 0 6px 20px rgba(15, 23, 42, 0.035); }
.filter-panel { padding-bottom: 2px; background: linear-gradient(180deg, var(--el-color-primary-light-9) 0%, var(--el-bg-color) 70px); }
.filter-panel :deep(.el-form-item) { margin-bottom: 14px; }
.filter-panel :deep(.el-form-item__label) { white-space: nowrap; }
.list-panel { padding-top: 12px; }
.list-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
.list-title { font-size: 15px; font-weight: 700; color: var(--el-text-color-primary); }
.list-count { margin-left: 8px; padding: 1px 8px; font-size: 12px; color: var(--el-text-color-secondary); border-radius: 999px; background: var(--el-fill-color-light); }
.ai-modern-table { border-radius: 10px; overflow: hidden; }
.ai-modern-table :deep(th.el-table__cell) { background: var(--el-fill-color-light); color: var(--el-text-color-secondary); font-weight: 600; }
.ai-modern-table :deep(.el-table__inner-wrapper::before) { display: none; }
.ai-modern-table :deep(.el-table__row:hover > td.el-table__cell) { background: var(--el-color-primary-light-9); }
.row-actions { display: flex; flex-wrap: nowrap; align-items: center; gap: 2px; white-space: nowrap; }
.row-actions :deep(.el-button + .el-button) { margin-left: 0; }
.row-actions :deep(.el-button) { padding: 4px 6px; white-space: nowrap; }
.nowrap { white-space: nowrap; }
.name-cell { display: flex; flex-wrap: wrap; align-items: center; gap: 5px 6px; }
.name-main { font-weight: 600; color: var(--el-text-color-primary); }
.code-chip { max-width: 260px; padding: 1px 6px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; border-radius: 4px; background: var(--el-fill-color-light); color: var(--el-text-color-regular); }
.model-chip { display: inline-block; max-width: 100%; padding: 1px 7px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; border-radius: 5px; color: var(--el-color-primary); background: var(--el-color-primary-light-9); }
.model-chip.is-empty { color: var(--el-text-color-placeholder); background: var(--el-fill-color-light); }
.version-cell { display: flex; flex-wrap: nowrap; align-items: center; gap: 5px; white-space: nowrap; }
.ver-chip { flex: none; padding: 1px 7px; font-size: 12px; line-height: 20px; border-radius: 5px; color: var(--el-text-color-secondary); background: var(--el-fill-color-light); }
.ver-chip.is-live { color: var(--el-color-success); background: var(--el-color-success-light-9); }
.desc { width: 100%; font-size: 12px; color: var(--el-text-color-secondary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.hint { margin-top: 4px; font-size: 12px; line-height: 1.5; color: var(--el-text-color-secondary); }
.editor-body { padding: 0 8px 20px; }
.json-box { max-height: 300px; overflow: auto; padding: 10px 12px; margin: 6px 0; font-size: 12px; line-height: 1.5; white-space: pre-wrap; word-break: break-all; border-radius: 6px; background: var(--el-fill-color-light); }
</style>

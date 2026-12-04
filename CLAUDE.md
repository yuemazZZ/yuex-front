# CLAUDE.md

> **YueX-front** — YueX-Vue-Plus 前端应用。本文档是 AI 辅助开发的约束与指南，所有代码生成与修改必须遵守。

---

## 项目概述

- **前端**: Vue 3 + TypeScript + Element Plus + Vite + Pinia
- **双应用**: 管理端 `plus-ui/`（完整后台）、用户端 `plus-ui-client/`（精简版：登录/注册/首页/个人中心/强制改密 + 右下角悬浮智能助手，无流程审批）
- **许可证**: MIT
- **后端**: 见姊妹仓库 **YueX-api**

### 模块结构

```
plus-ui/             # 🎨 管理端前端应用
  src/api/           # 接口定义
  src/components/    # 公共组件（自动注册；FlowChain 等）
  src/views/         # 页面（含 views/biz/flow 流程模块）
  src/router/        # 静态路由；业务路由由后端动态菜单下发
  src/utils/         # 请求/SSE/加密/工具
  public/demo/       # 演示数据用的图片/附件素材（仅演示环境）
plus-ui-client/      # 🎨 用户端前端应用（登录/注册/首页/个人中心/强制改密 + 悬浮智能助手）
```

---

## 核心原则（必须遵守）

### 1. 组件化

- **组件**: 使用 `unplugin-vue-components` 自动按需注册 Element Plus，无需手动 import
- **组件化**: 能用公共组件/自定义组件就尽量用组件，复杂页面拆分子组件（弹窗、表单、选择器、列表等），不要把大量逻辑堆在单个 `index.vue` 里，保持可读性与可维护性
- **组合式 API**: 统一使用 `<script setup lang="ts">`
- **状态管理**: Pinia（`stores/`），Composition API 风格
- **类型**: TypeScript 严格模式，类型定义在 `types/` 目录

### 2. 新增内容必须更新 README

**每次新增以下内容时，必须在根目录 `README.md` 的「前端开发手册」对应章节同步更新：**

- **公共组件** → `README.md` → 前端开发手册 → "组件清单" 表格
- **自定义指令** → "指令清单" 表格
- **Hooks（组合式函数）** → "Hooks" 表格
- **公共工具函数** → "工具函数一览" 表格
- **全局插件属性** → "插件（全局属性）" 表格
- **Pinia Store** → "状态管理" 表格
- **全局类型定义** → "类型定义" 表格
- **前端枚举** → "枚举定义" 表格

更新格式遵循 README 现有风格：表格 + 文件路径 + 说明。不写长篇 PR 描述式的段落。

### 3. 用户端接口路径规则

**用户端（client）接口路径 = 管理端（admin）接口路径 + `/client` 前缀。**

- 管理端 `/system/user/getInfo` → 用户端 `/client/system/user/getInfo`
- 用户端 API 走 `/client/**` 前缀，调用后端用户端专属 Controller（类名 `App` 开头）

### 4. 双应用与 Token 共享

- **双应用**: `plus-ui/` 为管理端（完整后台），`plus-ui-client/` 为用户端（精简版：登录/注册/首页/个人中心/强制改密 + 右下角悬浮智能助手）
- **Token 共享**: 两端统一使用 `Admin-Token` 存储 key，同一浏览器登录态共享；跨端口跳转通过 URL 参数 `x_token` 传递
- **用户端 API**: 用户端接口走 `/client/**` 前缀，调用用户端专属 Controller

### 5. 流程模块约定（plus-ui）

流程页面在 `src/views/biz/flow`，公共链路组件在 `src/components/FlowChain`：

| 事项 | 规则 |
|------|------|
| 链路展示 | `FlowChain` 折叠态只展示审批人 + 状态 + 用时；点击节点（传 `instanceId` 时）打开审批详情，展示审批意见、指派/处理时间、用时、审批任务拓展；**不要**把长意见重新塞回折叠卡片 |
| 任务拓展 | 审批详情支持 `text` / `image` / `file` / `json` 四种 `fieldType`；图片可预览、附件新窗口打开、JSON 格式化；数据走 `listTaskExtByInstance(instanceId)`，按 `taskId` 关联处理人 |
| 审批人/ID | 雪花 ID 一律按字符串比较/透传，禁止 `Number()`；审批人配置 JSON 里的大整数 ID 解析要兼容精度（见 `flowChain.ts` / 流程定义页的 `parseApproverConfigIds`） |
| 链路数据 | 链路由 `getFlowChain(instanceId)` 获取；不要在前端重算审批状态或直接拼装后端 `biz_flow_*` 数据 |
| 业务详情 | 业务侧在自己的 `views/biz/<模块>/<实体>/flowView.ts` 里 `registerBusinessView`，流程模块不引用业务组件；当前仓库尚无 `flowView.ts`，所有业务详情走占位 |
| 演示数据 | 演示 SQL 在后端 `script/demo/`；演示附件素材放 `plus-ui/public/demo/`；**不要把演示数据/素材混进生产资源** |
| 权限 | 审批动作按「任务归属」判权，审批页面/按钮不需要 `flow:*` 权限点；流程定义/实例管理才受 `flow:flowDefinition:*` / `flow:flowInstance:*` 控制 |

---

## 代码风格规范

### 前端（plus-ui / plus-ui-client）

- **组件**: 使用 `unplugin-vue-components` 自动按需注册 Element Plus，无需手动 import
- **组件化**: 能用公共组件/自定义组件就尽量用组件，复杂页面拆分子组件（弹窗、表单、选择器、列表等），不要把大量逻辑堆在单个 `index.vue` 里，保持可读性与可维护性
- **组合式 API**: 统一使用 `<script setup lang="ts">`
- **状态管理**: Pinia（`stores/`），Composition API 风格
- **类型**: TypeScript 严格模式，类型定义在 `types/` 目录
- **双应用**: `plus-ui/` 为管理端（完整后台），`plus-ui-client/` 为用户端（精简版：登录/注册/首页/个人中心/强制改密 + 右下角悬浮智能助手）
- **Token 共享**: 两端统一使用 `Admin-Token` 存储 key，同一浏览器登录态共享；跨端口跳转通过 URL 参数 `x_token` 传递
- **用户端 API**: 用户端接口走 `/client/**` 前缀，调用用户端专属 Controller

---

## 常用命令

```bash
# 管理端前端开发
cd plus-ui && npm run dev

# 用户端前端开发
cd plus-ui-client && npm run dev

# 管理端生产构建（提交前必跑）
cd plus-ui && npm run build:prod

# 类型检查（项目暂无 script，直接调用 vue-tsc；历史上存在既有报错，需先确认不是本次引入）
cd plus-ui && npx vue-tsc --noEmit

# 单元测试（vitest 已安装，当前无测试文件；新增 flowChain 等纯逻辑测试后可用）
cd plus-ui && npx vitest run
```

---

## 开发流程

1. **理解需求** → 确定改动范围和涉及的模块
2. **检查已有组件/工具** → 搜索 `src/components`、`README.md` 确认无重复
3. **编写代码** → 遵循组件化、`<script setup lang="ts">`、TypeScript 严格模式规范
4. **更新 README** → 如有新增组件/指令/Hook/工具/Store，同步更新 README「前端开发手册」对应表格；流程交互变更同步 README「流程弹窗/链路」章节
5. **自测** → 至少执行 `npm run build:prod`；流程相关改动按后端 `docs/flow-module-2026-12-04.md` 的验收步骤走一遍（待办/会签/或签/重提/链路详情）
6. **演示数据** → 只使用后端 `script/demo/` 的演示数据与 `public/demo/` 素材，不要提交生产环境演示内容

---

## 参考

- **项目 README**: `README.md`（前端开发手册 + 项目现状与优化建议）
- **后端流程梳理/修复记录**: `../YueX-api/docs/flow-module-2026-12-04.md`
- **上游项目**: [RuoYi-Vue-Plus](https://gitee.com/dromara/RuoYi-Vue-Plus)

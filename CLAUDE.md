# CLAUDE.md

> **YueX-front** — YueX-Vue-Plus 前端应用。本文档是 AI 辅助开发的约束与指南，所有代码生成与修改必须遵守。

---

## 项目概述

- **前端**: Vue 3 + TypeScript + Element Plus + Vite + Pinia
- **双应用**: 管理端 `plus-ui/`（完整后台）、用户端 `plus-ui-client/`（精简版，仅登录/注册/首页）
- **许可证**: MIT
- **后端**: 见姊妹仓库 **YueX-api**

### 模块结构

```
plus-ui/             # 🎨 管理端前端应用
plus-ui-client/      # 🎨 用户端前端应用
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

- **双应用**: `plus-ui/` 为管理端（完整后台），`plus-ui-client/` 为用户端（精简版，仅登录/注册/首页）
- **Token 共享**: 两端统一使用 `Admin-Token` 存储 key，同一浏览器登录态共享；跨端口跳转通过 URL 参数 `x_token` 传递
- **用户端 API**: 用户端接口走 `/client/**` 前缀，调用用户端专属 Controller

---

## 代码风格规范

### 前端（plus-ui / plus-ui-client）

- **组件**: 使用 `unplugin-vue-components` 自动按需注册 Element Plus，无需手动 import
- **组件化**: 能用公共组件/自定义组件就尽量用组件，复杂页面拆分子组件（弹窗、表单、选择器、列表等），不要把大量逻辑堆在单个 `index.vue` 里，保持可读性与可维护性
- **组合式 API**: 统一使用 `<script setup lang="ts">`
- **状态管理**: Pinia（`stores/`），Composition API 风格
- **类型**: TypeScript 严格模式，类型定义在 `types/` 目录
- **双应用**: `plus-ui/` 为管理端（完整后台），`plus-ui-client/` 为用户端（精简版，仅登录/注册/首页）
- **Token 共享**: 两端统一使用 `Admin-Token` 存储 key，同一浏览器登录态共享；跨端口跳转通过 URL 参数 `x_token` 传递
- **用户端 API**: 用户端接口走 `/client/**` 前缀，调用用户端专属 Controller

---

## 常用命令

```bash
# 管理端前端开发
cd plus-ui && npm run dev

# 用户端前端开发
cd plus-ui-client && npm run dev
```

---

## 开发流程

1. **理解需求** → 确定改动范围和涉及的模块
2. **检查已有组件/工具** → 搜索 `src/components`、`README.md` 确认无重复
3. **编写代码** → 遵循组件化、`<script setup lang="ts">`、TypeScript 严格模式规范
4. **更新 README** → 如有新增组件/指令/Hook/工具/Store，同步更新 README「前端开发手册」对应表格
5. **自测** → 确保不影响已有功能

---

## 参考

- **项目 README**: `README.md`（前端开发手册）
- **上游项目**: [RuoYi-Vue-Plus](https://gitee.com/dromara/RuoYi-Vue-Plus)

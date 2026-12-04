# YueX-front — 前端应用

基于 [RuoYi-Vue-Plus](https://gitee.com/dromara/RuoYi-Vue-Plus) 改造的全栈企业级后台管理系统的**前端**应用，采用前后端分离架构。

- **前端**: Vue 3 + TypeScript + Element Plus + Vite + Pinia
- **双应用**: 管理端 `plus-ui/`（完整后台）、用户端 `plus-ui-client/`（精简版：登录/注册/首页/个人中心，右下角常驻悬浮智能助手）
- **许可证**: MIT
- **后端**: 见姊妹仓库 **YueX-api**

---

## 目录

- [项目结构](#项目结构)
- [技术栈](#技术栈)
- [快速开始](#快速开始)
- [前端开发手册](#前端开发手册)
  - [组件清单](#组件清单)
  - [指令清单](#指令清单)
  - [Hooks（组合式函数）](#hooks组合式函数)
  - [工具函数一览](#工具函数一览)
  - [插件（全局属性）](#插件全局属性)
  - [状态管理 (Pinia Stores)](#状态管理-pinia-stores)
  - [类型定义](#类型定义)
  - [枚举定义](#枚举定义)
  - [前端开发速查](#前端开发速查)
- [配置参考](#配置参考)
- [部署运维](#部署运维)
- [关键设计模式](#关键设计模式)
- [项目现状与优化建议](#项目现状与优化建议2026-12-04)

---

## 项目结构

```
YueX-front/
├── plus-ui/            # 🎨 管理端前端应用（完整后台）
│   ├── public/demo/    # 演示数据用的图片/附件素材（仅演示环境）
│   └── src/
│       ├── api/        # 接口定义（按模块拆分）
│       ├── components/ # 公共组件（unplugin 自动注册；FlowChain 等）
│       ├── directive/  # 自定义指令（v-hasPermi 等）
│       ├── hooks/      # 组合式函数（useDialog 等）
│       ├── layout/     # 布局组件（侧边栏/导航/标签页）
│       ├── plugins/    # 全局插件属性（$modal/$tab 等）
│       ├── router/     # 路由（业务菜单由后端动态下发）
│       ├── stores/     # Pinia 状态管理
│       ├── types/      # TypeScript 类型定义
│       ├── utils/      # 工具函数
│       └── views/      # 页面（含 views/biz/flow 流程模块）
│
└── plus-ui-client/     # 🎨 用户端前端应用（登录/注册/首页/个人中心/强制改密 + 悬浮智能助手）
    └── src/
        ├── api/        # 接口定义（走 /client/** 前缀）
        ├── components/ # 公共组件
        ├── router/     # 路由
        ├── stores/     # Pinia 状态管理
        ├── utils/      # 工具函数
        └── views/      # 页面
```

---

## 技术栈

| 层级 | 技术 | 版本 |
|------|------|------|
| **框架** | Vue | 3.5 |
| **语言** | TypeScript | 5.9（严格模式） |
| **UI 组件库** | Element Plus | 2.13 |
| **构建工具** | Vite | 7.3 |
| **状态管理** | Pinia | 3.0 |
| **路由** | Vue Router | 5.0 |
| **HTTP** | Axios | 1.13 |
| **CSS** | SCSS | — |
| **测试** | Vitest | 4.0（已安装，当前无测试文件） |
| **图标** | SVG Sprite + Element Plus Icons | — |

---

## 快速开始

### 环境要求

- **Node.js** 18.18+（推荐 20 LTS）
- **npm** / pnpm / yarn

### 管理端前端启动

```bash
cd plus-ui
npm install
npm run dev
# 开发端口: 80（可通过 VITE_APP_PORT 调整）
```

生产构建（提交前必跑）：

```bash
cd plus-ui
npm run build:prod
# 类型检查（项目暂无 typecheck script，直接调用；存在既有报错，需确认不是本次引入）
npx vue-tsc --noEmit
```

### 用户端前端启动

```bash
cd plus-ui-client
npm install
npm run dev
```

> 后端需先启动（见 **YueX-api** 仓库），前端开发环境通过 Vite 代理将 `/dev-api` 转发到后端 8899 端口。

---

# 前端开发手册

> **目标**: 让前端开发者快速找到已有组件、指令、工具函数和 Store，避免重复造轮子。

> **双应用说明**: 本手册主要描述管理端 `plus-ui/`（完整后台）的组件/指令/工具。用户端 `plus-ui-client/` 为精简版，含登录/注册/首页/个人中心，复用同样的技术栈（Vue 3 + Vite + Element Plus + Pinia），但目录更精简（`api/`、`components/`、`router/`、`stores/`、`utils/`、`views/`），两端共享 `Admin-Token` 登录态，跨端口跳转通过 URL 参数 `x_token` 传递 token。
>
> **注册开关**: 用户端注册入口由后端系统参数 `sys.account.registerUser` 控制（前端通过 `GET /client/auth/registerEnabled` 查询）。关闭时登录页隐藏「立即注册」、注册页展示未开放提示，注册接口本身也会被后端拒绝；接口不可用（旧版后端）时前端按「开放」兜底，不影响正常注册。

## 组件清单

> 所有组件在 `src/components/` 下，通过 `unplugin-vue-components` **自动全局注册**，无需手动 import。
>
> ⚠️ **页面局部组件（`views/**/components/*`）不在自动注册范围内**，必须显式 import。
> 另外注意 `views/index.vue` 这类「文件与同名目录并存」的页面：相对路径的基准目录是
> `src/views/`，页面局部组件要写 `./index/components/Xxx.vue`，写成 `./components/Xxx.vue`
> 会落到不存在的 `src/views/components/`，并被 `types/env.d.ts` 的 `declare module '*.vue'`
> 兜底成 `DefineComponent<{}, {}, any>` —— 编译不报错，但插槽与 props 全部失去类型。

> **组件化原则**: 能用公共组件/自定义组件就尽量用组件，复杂页面拆分子组件（弹窗、表单、选择器、列表等），不要把大量逻辑堆在单个 `index.vue` 里，保证可读性与可维护性。

| 组件 | 文件 | Props (关键) | 用途 |
|------|------|-------------|------|
| `Breadcrumb` | `Breadcrumb/index.vue` | — | 根据路由自动生成面包屑 |
| `DictTag` | `DictTag/index.vue` | `options`, `value`, `showValue`, `separator` | 字典值渲染为彩色 Tag |
| `ECharts` | `ECharts/index.vue` | `option`, `height`, `notMerge` | ECharts 图表容器（按需引入，已注册折线/柱状/饼图），自带 keep-alive 与尺寸重算 |
| `Editor` | `Editor/index.vue` | `modelValue`, `height`, `readOnly`, `type` | Quill 富文本编辑器，支持图片上传 |
| `FileUpload` | `FileUpload/index.vue` | `modelValue`, `limit`, `fileSize`, `fileType`, `disabled`, `valueUrls` | 通用文件上传 (类型/大小校验、多文件、OSS 删除) |
| `FlowChain` | `FlowChain/index.vue` | `items`, `instanceId` (emit: `node-click`) | 审批链路竖版流转图：折叠态展示审批人/状态/用时；传 `instanceId` 时点击节点打开审批详情（审批意见、时间、用时、任务拓展 text/image/file/json），节点状态配色对应字典 `biz_flow_task_status` |
| `ImageUpload` | `ImageUpload/index.vue` | `modelValue`, `limit`, `fileSize`, `compressSupport`, `compressTargetSize`, `valueUrls` | 图片上传 + 压缩 + 预览 |
| `ImagePreview` | `ImagePreview/index.vue` | `src`, `width`, `height`, `fit` | 图片预览 (支持多图分组) |
| `IconSelect` | `IconSelect/index.vue` | `modelValue`, `width` | SVG 图标选择器 (展示所有 Element Plus 图标) |
| `Pagination` | `Pagination/index.vue` | `total`, `page`, `limit`, `pageSizes`, `autoScroll` | 分页组件 (封装 el-pagination，带 v-model 和自动滚动) |
| `RightToolbar` | `RightToolbar/index.vue` | `columns`, `search`, `showSearch`, `gutter` | 表格右侧工具栏 (搜索切换 + 刷新 + 列显隐) |
| `SvgIcon` | `SvgIcon/index.vue` | `iconClass`, `className`, `color` | SVG 图标渲染 (基于 `<use>` 标签) |
| `Hamburger` | `Hamburger/index.vue` | `isActive` (emit: `toggleClick`) | 侧边栏折叠按钮 (动画 SVG) |
| `Screenfull` | `Screenfull/index.vue` | — | 全屏切换 |
| `SizeSelect` | `SizeSelect/index.vue` | — | Element Plus 组件尺寸切换 (large/default/small) |
| `LangSelect` | `LangSelect/index.vue` | — | 语言切换 (中/英) |
| `TopNav` | `TopNav/index.vue` | — | 顶部导航栏 (top/mix 布局模式) |
| `iFrame` | `iFrame/index.vue` | `src` | 内嵌 iframe 页面 |
| `ParentView` | `ParentView/index.vue` | — | 空壳 `<router-view>` 用于多级路由布局 |
| `RuoYiDoc` | `RuoYiDoc/index.vue` | — | 文档链接小部件 (问号图标) |
| `RuoYiGit` | `RuoYiGit/index.vue` | — | 仓库链接小部件 (GitHub 图标) |
| **RoleSelect** | `RoleSelect/index.vue` | `modelValue`, `multiple`, `data` | 角色选择弹窗 (带表格搜索) |
| **UserSelect** | `UserSelect/index.vue` | `modelValue`, `multiple`, `data`, `userIds`, `deptId` | 用户选择弹窗 (带部门树 + 表格搜索)；传 `deptId` 时锁定在该部门及以下，部门树只展示该单位及以下的子树、点节点联动筛选列表 |
| **DeptSelect** | `DeptSelect/index.vue` | `modelValue`, `multiple`, `data` | 部门选择弹窗 (树形勾选多选) |
| `ImportDialog` | `ImportDialog/index.vue` | `title`, `url`, `params`, `templateUrl`, `templateName`, `accept`, `beforeSubmit` | 通用导入弹窗（选文件 → 上传 → 展示导入结果 + 下载模板） |
| `Signature` | `Signature/index.vue` | `modelValue` (OSS ID), `url`, `height` | 手写签名画板，确认后转 PNG 上传 OSS 并回传 OSS ID |

### 用户端公共组件（plus-ui-client）

> 位置 `plus-ui-client/src/components/`，由 `unplugin-vue-components` 自动注册（页面里也显式 import，便于类型与跳转）。

| 组件 | 文件 | Props (关键) | 用途 |
|------|------|-------------|------|
| `BrandLogo` | `BrandLogo.vue` | `light`, `compact` | 品牌标识：渐变字母标 + YueX 用户端字标；深色/渐变底用 `light`，`compact` 只留字母标 |
| `AuthShell` | `AuthShell.vue` | `title`, `subtitle`（默认插槽 = 表单，`footer` 插槽 = 底部链接） | 登录 / 注册 / 强制改密共用的认证页外壳：左侧品牌介绍区 + 右侧白卡，窄屏自动收起品牌区 |
| `UserHeader` | `UserHeader.vue` | — | 用户端顶栏：品牌、首页 / 智能助手 / 个人中心导航、账号下拉（个人中心 / 去管理端 / 退出）；「智能助手」按钮打开右下角悬浮窗 |
| `ActionCard` | `ActionCard.vue` | `title`, `desc`, `icon`, `tone`（blue / green / amber / red） | 首页快捷入口卡片（浅染图标底 + 标题说明 + 箭头，emit `click`） |
| `AssistantWidget` | `assistant/AssistantWidget.vue` | — | 全站悬浮智能助手入口：右下角固定按钮 + 非模态弹窗，不占页面布局；登录后显示，登录/注册/强制改密页隐藏，旧 `/ai/chat` 地址重定向首页 |
| `AssistantChat` | `assistant/AssistantChat.vue` | —（emit `close`） | 悬浮窗内容：AI 状态、快捷提问、流式对话、停止 / 复制、历史会话入口；首次打开才请求接口，关闭后保留当前会话 |
| `AssistantHistory` | `assistant/AssistantHistory.vue` | `conversations`, `activeId` | 历史会话列表（emit `open` / `delete`），供 `AssistantChat` 的弹层使用 |

---

## 指令清单

> 在 `src/directive/` 下，模板中使用 `v-xxx`。

| 指令 | 文件 | 用法 | 说明 |
|------|------|------|------|
| `v-hasPermi` | `permission/index.ts` | `v-hasPermi="['system:user:add']"` | 无权限时移除 DOM 元素 |
| `v-hasRoles` | `permission/index.ts` | `v-hasRoles="['admin']"` | 无角色时移除 DOM 元素 |
| `v-copyText` | `common/copyText.ts` | `v-copyText="textToCopy"` | 点击元素时复制文本到剪贴板 |

---

## Hooks（组合式函数）

| Hook | 文件 | 返回值 | 说明 |
|------|------|--------|------|
| `useDialog` | `hooks/useDialog.ts` | `{ title, visible, openDialog, closeDialog }` | 弹窗状态管理 |

---

## 工具函数一览

> 路径: `plus-ui/src/utils/`

### `index.ts` — 通用工具

| 函数 | 说明 |
|------|------|
| `formatDate(time, pattern)` | 日期格式化 |
| `formatTime(time, pattern)` | 时间戳格式化 |
| `getQueryObject(url)` | 解析 URL 查询参数为对象 |
| `byteLength(str)` | 计算字符串字节长度 (中文=2) |
| `cleanArray(arr)` | 移除数组空元素 |
| `param(json)` | 对象转 URL 参数字符串 |
| `param2Obj(url)` | URL 参数字符串转对象 |
| `html2Text(val)` | 移除 HTML 标签 |
| `objectMerge(obj1, obj2)` | 对象深度合并 |
| `toggleClass(el, className)` | 元素 Class 切换 |
| `getTime(type)` | 获取当前时间 (支持格式字符串) |
| `debounce(fn, delay)` | 防抖 |
| `deepClone(obj)` | 深拷贝 (JSON 方式) |
| `uniqueArr(arr)` | 数组去重 |
| `createUniqueString()` | 生成随机唯一字符串 |
| `hasClass / addClass / removeClass` | CSS Class 操作 |
| `isExternal(path)` | 判断是否外链 |
| `withBackUrl(url, backPath)` | 给站内跳转地址（pc_url）补上来源页 `backUrl`，落地页据此返回 —— pc_url 由后端拼、看不出用户从哪一页点的它，故由点击方拼上 |

### `ruoyi.ts` — 业务工具

| 函数 | 说明 |
|------|------|
| `parseTime(time, pattern)` | 时间解析 (支持时间戳/字符串) |
| `addDateRange(params, dateRange, propName)` | 为查询参数添加日期范围属性 (用于日期搜索) |
| `selectDictLabel(datas, value)` | 根据字典值查标签 (单个) |
| `selectDictLabels(datas, value)` | 根据字典值查标签 (多个, 逗号分隔) |
| `sprintf(str, args)` | 字符串格式化: `sprintf("第%d个", 3)` → `"第3个"` |
| `parseStrEmpty(str)` | 空字符串/undefined 转 undefined |
| `mergeRecursive(obj1, obj2)` | 递归合并对象 (用于请求参数) |
| **`handleTree(data, id, parentId, children)`** | **扁平数据构建树** — 最重要，几乎每个模块都在用 |
| `tansParams(params)` | 对象转 URL 参数 (清除空值) |
| `getNormalPath(p)` | URL 路径归一化 (去掉内链参数) |
| `blobValidate(data)` | 校验 Blob 数据有效性 |

### 加密相关

> `crypto.ts` / `jsencrypt.ts` 在管理端（`plus-ui`）与用户端（`plus-ui-client`）各有一份，逻辑保持一致（RSA / SM2 由 `VITE_APP_ENCRYPT_ALGORITHM` 切换）；改加密协议时两边必须同步修改。

| 文件 | 函数 | 说明 |
|------|------|------|
| `crypto.ts` | `generateAesKey()` | 生成随机 32 位 AES 密钥 |
| | `encryptBase64(str)` | Base64 编码 |
| | `decryptBase64(str)` | Base64 解码 |
| | `encryptWithAes(key, text)` | AES-ECB-PKCS7 加密 |
| | `decryptWithAes(key, cipher)` | AES-ECB-PKCS7 解密 |
| `jsencrypt.ts` | `encrypt(text)` | 接口密钥加密 —— `VITE_APP_ENCRYPT_ALGORITHM=RSA` 时 RSA 公钥加密（Base64）；`=SM2` 时 SM2 公钥加密（Hex，已补 `04` 前缀） |
| | `decrypt(text)` | 接口密钥解密 —— RSA 私钥（Base64）或 SM2 私钥（Hex，已去 `04` 前缀），算法同上 |

### 网络与通信

| 文件 | 函数/导出 | 说明 |
|------|-----------|------|
| `request.ts` | `service` (默认) | Axios 实例 — 含 token 注入、重复提交检测、参数加密、401 自动续期 |
| | `download(url, params, filename)` | Blob 文件下载 |
| | `isRelogin` | 判断当前是否在重登录中 |
| `sse.ts` | `initSSE()` | 初始化 SSE 连接 → 自动推送通知 |
| `websocket.ts` | `initWebSocket()` | 初始化 WebSocket 连接 → 带心跳和自动重连 |

### 其他

| 文件 | 函数 | 说明 |
|------|------|------|
| `auth.ts` | `getToken() / setToken() / removeToken()` | Token 管理 (localStorage) |
| `dict.ts` | `useDict(dictTypes)` | 组合式函数 — 获取字典数据 (带缓存) |
| `dynamicTitle.ts` | `useDynamicTitle()` | 组合式函数 — 动态设置浏览器标题 |
| `permission.ts` | `checkPermi(perms)` | 编程式权限判断 |
| | `checkRole(roles)` | 编程式角色判断 |
| `scroll-to.ts` | `scrollTo(pos, duration)` | 平滑滚动 |
| `theme.ts` | `handleThemeStyle(theme)` | 设置主题 CSS 变量 |
| | `hexToRgb / rgbToHex` | 颜色格式转换 |
| | `getLightColor / getDarkColor` | 颜色变亮/变暗 |
| `validate.ts` | `isPathMatch / isHttp / isExternal` | URL 校验 |
| | `PATTERN_PASSWORD` | 强密码正则（8~20 位，含大写、小写、数字和特殊字符 @$!%*?&） |
| | `passwordRules(options?)` | 强密码表单校验规则（必填 + 复杂度），个人中心改密 / 强制改密页复用 |
| | `validUsername / validURL / validEmail` 等 | 格式校验 |
| | `isValidIdCard / requiredRule / mobileRules / idCardRules` | 身份证 / 手机号校验与表单必填规则 |
| | `isString / isArray` | 类型守卫 |
| `errorCode.ts` | `errorCode` | HTTP 状态码 → 中文错误提示映射表 |
| `propTypes.ts` | `propTypes` | Vue prop 类型工厂 (扩展 vue-types) |
| `createCustomNameComponent.tsx` | `createCustomNameComponent` | 动态加载组件并指定 name (解决 keep-alive 缓存问题) |
| `i18n.ts` | `translateRouteTitle(title)` | 翻译路由标题 |

---

## 插件（全局属性）

> 通过 `src/plugins/index.ts` 挂载到 `app.config.globalProperties`，在组件中通过 `proxy.$xxx` 访问。

| 全局属性 | 来源 | 说明 |
|----------|------|------|
| `$auth` | `plugins/auth.ts` | `hasPermi / hasPermiOr / hasPermiAnd / hasRole / hasRoleOr / hasRoleAnd` |
| `$modal` | `plugins/modal.ts` | `msg / alert / notify / confirm / prompt / loading` — 封装 Element Plus 消息 |
| `$tab` | `plugins/tab.ts` | `openPage / closePage / refreshPage / closeAllPage ...` — 标签页管理 |
| `$cache` | `plugins/cache.ts` | `session.set/get/remove` + `local.set/get/remove` — 带类型的 storage 封装 |
| `$download` | `plugins/download.ts` | `oss(ossId)` / `zip(url, name)` — 文件下载 |

### 全局方法

| 方法 | 说明 |
|------|------|
| `useDict(dictTypes)` | 获取字典数据 |
| `getConfigKey(key)` | 读取系统参数 |
| `parseTime(time, pattern)` | 时间格式化 |
| **`handleTree(data, id, parentId)`** | **数据转树 — 使用频率最高的工具函数** |
| `addDateRange(params, dateRange)` | 日期范围参数注入 |
| `selectDictLabel(datas, value)` | 字典值→标签 |
| `selectDictLabels(datas, value)` | 字典值→标签(多选) |
| `download(url, params, filename)` | 文件下载 |
| `animate` | 动画工具 |

---

## 状态管理 (Pinia Stores)

> 所有 Store 使用 Composition API 风格 (`defineStore('name', () => { ... })`)。

| Store | ID | 用途 | 核心 State | 关键 Actions |
|-------|-----|------|-----------|-------------|
| `useAppStore` | `app` | 应用 UI 状态 | `sidebar`, `device`, `size`, `language`, `locale` | `toggleSideBar`, `setSize`, `changeLanguage` |
| `useUserStore` | `user` | 用户认证信息 | `token`, `name`, `nickname`, `userId`, `avatar`, `roles`, `permissions` | `login`, `getInfo`, `logout` |
| `usePermissionStore` | `permission` | 路由权限 | `routes`, `addRoutes`, `sidebarRouters`, `topbarRouters` | `generateRoutes` — 从服务端菜单生成前端路由 |
| `useSettingsStore` | `setting` | 布局设置 (持久化) | `theme`, `sideTheme`, `tagsView`, `fixedHeader`, `sidebarLogo`, `dynamicTitle`, `navType`, `dark`, `radiusBase` | `setTitle` |
| `useTagsViewStore` | `tagsView` | 多标签页 | `visitedViews`, `cachedViews`, `iframeViews` | `addView`, `delView`, `delAllViews`, `delOthersViews` 等 |
| `useDictStore` | `dict` | 字典数据缓存 | `dict` (Map) | `getDict`, `setDict`, `removeDict`, `cleanDict` |
| `useNoticeStore` | `notice` | 实时通知 | `notices` (Array) | `addNotice`, `removeNotice`, `readAll` |
| `useAssistantStore` | `assistant` | 用户端智能助手悬浮窗（`plus-ui-client`） | `visible` | `open`, `close`, `toggle` |

### Store 使用示例

```typescript
// 组合式 API
const userStore = useUserStore();
await userStore.login(form);
const hasPerm = userStore.permissions.includes('system:user:list');

// 选项式 API (setup 内)
const settingsStore = useSettingsStore();
settingsStore.theme = '#409EFF';  // 自动持久化到 localStorage
```

---

## 类型定义

> 路径: `src/types/`

| 文件 | 关键类型 | 说明 |
|------|---------|------|
| `global.d.ts` | `FieldOption` | 表格列显隐配置 |
| | `DialogOption` | 弹窗状态 |
| | `DictDataOption` | `{ label, value, elTagType?, elTagClass? }` — 字典项 |
| | `BaseEntity` | 基础审计字段 (createBy, createTime, updateBy, updateTime) |
| | `PageData<T, D>` | 标准 CRUD 页数据结构 `{ form, queryParams, rules }` |
| | `PageQuery` | 分页参数 `{ pageNum, pageSize }` |
| | `LayoutSetting` | 完整布局配置接口 |
| `router.d.ts` | `RouteMeta` 扩展 | 增强 `meta: { link, title, affix, noCache, activeMenu, icon, breadcrumb }` |
| | `TagView` | 标签页数据 |
| `element.d.ts` | 所有 Element Plus 组件实例类型 | ElFormInstance, ElTableInstance, ElTreeInstance 等 |
| | `ElTagType` | Tag 颜色类型: `'primary' \| 'success' \| ...` |
| `env.d.ts` | `ImportMetaEnv` | 所有 VITE_* 环境变量类型定义 |
| `sm-crypto.d.ts` | `sm2` 模块声明 | `sm-crypto` 的最小类型声明（`doEncrypt` / `doDecrypt` / `generateKeyPairHex`），SM2 传输加密使用 |
| `axios.d.ts` | AxiosResponse 扩展 | 追加 `code`, `msg`, `rows`, `total` 字段匹配后端响应 |
| `module.d.ts` | `ComponentCustomProperties` | 全局属性类型 ($modal, $tab, $download, $auth, $cache) |
| `idcard.d.ts` | `IdCardInfo` / `IdCardApi` | `idcard` 依赖的类型声明 —— 身份证校验、解析（性别 / 生日 / 籍贯 / 年龄）、15 位升 18 位 |
| | `ObjKeysToUnion<T, P>` | 模板字面量类型 — 把嵌套 i18n key 展开为联合类型，实现类型安全的 `$t()` |

---

## 枚举定义

| 枚举 | 文件 | 值 | 说明 |
|------|------|-----|------|
| `LanguageEnum` | `LanguageEnum.ts` | `zh_CN`, `en_US` | 支持语言 |
| `MenuTypeEnum` | `MenuTypeEnum.ts` | `M` (目录), `C` (菜单), `F` (按钮) | 菜单类型 |
| `NavTypeEnum` | `NavTypeEnum.ts` | `LEFT`, `TOP`, `MIX` | 导航布局模式 |
| `RespEnum` | `RespEnum.ts` | 200/400/401/403/404/500/521/522... | HTTP 响应状态码 |
| `SideThemeEnum` | `SideThemeEnum.ts` | `theme-dark`, `theme-light` | 侧边栏主题 |

---

## 前端开发速查

### 添加新页面 Checklist

1. **创建 API 文件** — `src/api/` 下新建文件，调用 `service.get/post/put/del`
2. **创建页面组件** — `src/views/` 下 (可用代码生成器 `yuex-generator` 生成模板)
3. **添加路由** — 后端「菜单管理」中添加菜单配置，`permissionStore.generateRoutes()` 会自动同步
4. **权限控制** — 模板中用 `v-hasPermi`，逻辑中用 `$auth.hasPermi` 或 `checkPermi`

### 常用模式

```vue
<template>
  <!-- 工具栏 -->
  <RightToolbar v-model:showSearch="showSearch" @queryTable="handleQuery" />

  <!-- 表格 -->
  <el-table v-loading="loading" :data="list">
    <el-table-column label="状态" align="center">
      <template #default="{ row }">
        <DictTag :options="sys_normal_disable" :value="row.status" />
      </template>
    </el-table-column>
  </el-table>

  <!-- 分页 -->
  <Pagination v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize"
    :total="total" @pagination="getList" />
</template>

<script setup>
// 使用字典
const { sys_normal_disable } = useDict('sys_normal_disable');

// 使用弹窗 hook
const dialog = useDialog();

// 加载数据
const getList = async () => {
  loading.value = true;
  const res = await someApi(queryParams.value);
  list.value = res.rows;
  total.value = res.total;
  loading.value = false;
};
</script>
```

### 流程弹窗的业务内容接入点

「我的待办 / 我的已办 / 我的发起」三个页面共用一个弹窗（`views/biz/flow/components/FlowTaskDialog.vue`），
结构是「上方业务内容 + 下方流程链路 + 底部动作」，三页差异只在底部：

| 页面 | 操作列 | 弹窗底部 |
|------|--------|----------|
| 我的待办 `flowTodo` | 处理 | 转办 / 驳回 / 同意 |
| 我的已办 `flowDone` | 详情 | 无动作按钮（只读） |
| 我的发起 `flowInitiated` | 详情 | 重新提交（已驳回 / 已撤销且本人为当前发起人）/ 撤销（仅进行中 / 已驳回，**且本人为当前发起人**）/ 关闭 |

> **「同意」时若下一节点配置了「由上一审批人指定」**：动作弹窗多一个必填的审批人下拉，选项由
> `GET /flow/nextApprovers/{taskId}` 给出（即该节点审批人配置解析出的候选范围，无需指定时接口返回 null），
> 提交时随 `approveFlow` 带 `nextApproverIds`；单选节点限选一人。候选 `userId` 原样透传，禁止转 `Number`。

> **「我的发起」列表装的是「与我有关」，不是「发起人是我」**：换人重走（见后端 `BizFlowServiceImpl.doRestart`）
> 会把实例的 `initiatorId` 改写为重走者，仅按发起人过滤会让原发起人凭空丢掉这条记录。故后端取
> 「当前发起人」∪「曾在任一轮发起过（`biz_flow_history` 的 `submit` / `resubmit` 记录）」，
> 而撤销按钮额外要求 `initiatorId === 当前用户` —— 历史发起人能看见，但点不了撤销。
> 判等统一走 `String()`（雪花 ID 的序列化类型可能是 string 也可能是 number，见 `CLAUDE.md` 核心原则 6）。

上方业务内容按 `businessType` 分发。流程侧**不引用任何业务组件**，只提供注册表与一个目录约定，
业务侧自己给自己注册：

| 文件 | 说明 |
|------|------|
| `views/biz/flow/components/businessViews.ts` | 注册表（口子）—— `registerBusinessView` / `getBusinessView`，仅流程侧维护；**纯注册表，内部禁止任何自动加载** |
| `views/biz/flow/components/businessViewsLoader.ts` | 自动加载器：glob 扫描各 `flowView.ts` 并求值完成注册；不导出任何东西，由 `FlowTaskDialog.vue` 副作用引入 |
| `views/biz/flow/components/FlowTaskDialog.vue` | 共享弹窗外壳；行数据自带 `businessType` / `businessId` / `instanceId`，无需额外查实例 |
| `views/biz/flow/components/FlowViewDialog.vue` | 流程查看弹窗（共用，业务页唯一入口）：`open({ businessType, businessId, title? })` 自行定位实例后取链路，用 `FlowChain` 展示审批进度（`title` 缺省「流程查看」） |
| `views/biz/flow/components/RejectInfoDialog.vue` | 驳回原因弹窗（共用）：`open({ businessType, businessId })` 自行定位实例后取链路，列出本轮全部「已驳回」任务的处理人 / 处理时间 / 审批意见。⚠️ 只覆盖**当前这一轮** —— 重新发起会逻辑删除上一轮任务，链路接口只返回本轮 |
| `views/biz/<模块>/<实体>/flowView.ts` | 各业务模块的注册文件，按此路径约定被 `import.meta.glob` 自动加载，**任何地方都不需要 import 它** |

新增一种业务类型 = 在自己的模块目录下加一个 `flowView.ts`，流程模块零改动：

```ts
// views/biz/xxx/xxx/flowView.ts
import { registerBusinessView } from '@/views/biz/flow/components/businessViews';

registerBusinessView(
  'xxx', // 与字典 biz_flow_business_type 的 dict_value 对齐
  defineAsyncComponent(() => import('./components/XxxDetailContent.vue'))
);
```

被注册的组件需满足：① 接受 `businessId` prop（字符串形态，禁止转 `Number`），自己调业务方接口取数；
② 不套 `el-dialog`，只渲染内容主体。

> ⚠️ `flowView.ts` 的**目录与文件名都是约定**，放错目录或改名会静默失配 —— 弹窗降级为占位提示，编译不报错。
> 当前尚未接入任何业务类型（各业务详情页待画），所有类型都走占位。
>
> ⚠️ **注册表与自动加载器必须保持两个文件**（`businessViews.ts` / `businessViewsLoader.ts`）。注册文件里
> import 的就是注册表提供的 `registerBusinessView`，把 glob 挪回注册表即构成「注册表 → 注册文件 → 注册表」
> 的循环依赖：eager 的 glob 会被编译成**静态 import 并提升到模块顶部**，注册文件因此在注册表的 `const`
> 绑定初始化**之前**求值，调用 `registerBusinessView` 时抛 `ReferenceError: Cannot access
> 'registerBusinessView' before initialization`。该异常使注册表整体求值失败，连带 `FlowTaskDialog.vue`
> 与三个流程页面模块一并失败 —— **表现为接口一个都不发**，控制台只剩
> `Invalid vnode type when creating vnode: null` 这种看不出病根的次生告警。

### 审批链路与审批任务拓展（2026-12-04 更新）

链路使用公共组件 `FlowChain`，交互分两层：

1. **折叠态**：节点标题 + 审批方式 + 状态；处理人逐行展示「姓名 + 状态 + 用时」（待办显示「已等待 X」，已办显示「用时 X」）；审批时间、审批意见、附件默认收起，避免长意见把链路撑开；
2. **点击节点**（`FlowTaskDialog` / 流程实例链路/历史抽屉 / `FlowViewDialog` 传入 `instanceId`）：弹出「审批详情」，展示每个处理人的指派→处理时间、用时、审批意见，以及**审批任务拓展**；
3. 流程定义页的节点预览不传 `instanceId`，点击仍是原有「节点详情/改名」逻辑，不弹审批详情。

审批任务拓展来自 `GET /flow/taskExt/instance/{instanceId}`，按 `taskId` 匹配到处理人，支持四种 `fieldType`：

| 类型 | 展示 |
|---|---|
| `text` | 原文展示，自动换行 |
| `image` | 缩略图 + 点击大图预览（支持 JSON 数组 / 逗号串 / data URI） |
| `file` | 文件名链接，点击新窗口打开 |
| `json` | 格式化 JSON，超长可滚动 |

> 演示数据在后端 `script/demo/`；演示图片/附件素材在 `plus-ui/public/demo/`（`leave-photo.png`、`leave-request.txt`）。审批动作弹窗目前还没有上传附件入口，拓展数据由业务侧写入。

### 流程列表与操作（2026-12-04 更新）

- 待办 / 已办支持按流程标题筛选，我的发起支持标题、状态、时间范围筛选；三个页面均加 `onActivated` 刷新；
- 首页待办点击带 `?taskId=` 深链，待办页加载后自动打开对应任务；
- 待办/已办/我的发起详情共用 `FlowTaskDialog`；已驳回/已撤销且本人是当前发起人时可「重新提交」；
- 流程定义页支持编辑（名称/备注/状态）、启用/停用、导出、复制版本；实例页支持状态/时间筛选、导出、查看链路/历史；
- 审批人回显走 `optionSelectIgnoreDataScope`（用户/角色），避免只有流程权限的角色打开定义页 403。

---

# 配置参考

### 前端环境变量

| 变量 | 说明 | 默认值 |
|------|------|--------|
| `VITE_APP_TITLE` | 应用标题 | YueX-Vue-Plus |
| `VITE_APP_PORT` | 开发端口 | 80 |
| `VITE_APP_BASE_API` | API 前缀 | /dev-api |
| `VITE_APP_ENCRYPT` | 启用传输加密 | false (dev) / true (prod) |
| `VITE_APP_ENCRYPT_ALGORITHM` | 接口加密算法 `RSA` / `SM2`（须与后端 `api-decrypt.algorithm` 一致） | RSA |
| `VITE_APP_RSA_PUBLIC_KEY` | RSA 公钥（加密 AES 密钥） | 见 `.env` |
| `VITE_APP_RSA_PRIVATE_KEY` | RSA 私钥（解密响应 AES 密钥） | 见 `.env` |
| `VITE_APP_SM2_PUBLIC_KEY` | SM2 公钥（Hex，`04` 开头 130 位） | 见 `.env` |
| `VITE_APP_SM2_PRIVATE_KEY` | SM2 私钥（Hex 64 位） | 见 `.env` |
| `VITE_APP_WEBSOCKET` | 启用 WebSocket | false |
| `VITE_APP_SSE` | 启用 SSE 推送 | false |
| `VITE_APP_CONTEXT_PATH` | 应用上下文路径 | / |

### 代理配置 (Vite)

开发环境下 `/dev-api` 代理到后端:
```
/dev-api  →  http://localhost:8899  (路径重写: /dev-api → '')
```

---

# 部署运维

### 手动部署 (前端)

```bash
# 管理端前端 (Nginx 静态托管，部署到根路径 /)
cd plus-ui
npm run build:prod
# 将 dist/ 部署到 Nginx 根路径

# 用户端前端 (Nginx 静态托管，部署到 /client 路径)
cd plus-ui-client
npm run build:prod
# 将 dist/ 部署到 Nginx 的 /client 路径
```

> 后端 JAR 与 Docker Compose 部署见 **YueX-api** 仓库。

---

## 关键设计模式

1. **Pinia Composition API** — 前端所有 Store 统一使用 Composition API 风格
2. **插件模式** — 前端通过 `installPlugin` 统一挂载全局属性
3. **自动导入机制** — Vue API、Element Plus、VueUse 通过 `unplugin` 自动导入，无需手动 import

---

## 项目现状与优化建议（2026-12-04）

### 现状快照

| 项 | 现状 |
|---|---|
| 代码规模 | `plus-ui/src` 约 233 个 `.vue/.ts` 文件；`plus-ui-client/src` 26 个文件 |
| 构建 | `npm run build:prod` 通过（约 3198 modules）；存在单 chunk > 500KB 的既有告警 |
| 类型检查 | `package.json` 暂无 `typecheck` script；直接跑 `npx vue-tsc --noEmit` 仍有历史报错（流程模块 0 报错） |
| 测试 | Vitest 已安装，但仓库内无测试文件 |
| 流程模块 | 管理端流程定义/实例/待办/已办/发起、会签/或签、链路详情、任务拓展四类型已完成；**尚无任何 `flowView.ts` 业务接入** |
| 用户端 | `plus-ui-client` 只有登录/注册/首页/个人中心/强制改密 + 右下角悬浮智能助手，无流程审批页面；智能助手不再占用独立路由 |
| 演示数据 | SQL 在后端 `script/demo/`；素材在 `public/demo/` |

### 优化建议（按优先级）

| 优先级 | 项 | 现状 / 风险 | 建议 |
|---|---|---|---|
| **P1** | 类型检查缺失 | 构建不跑 `vue-tsc`，类型漂移无法在 CI 发现（如 VO 字段缺失、`any` 泛滥） | 增加 `"typecheck": "vue-tsc --noEmit"` 并纳入 CI；先清理历史错误，再要求新增代码零报错 |
| **P1** | 测试缺失 | 链路状态合并、或签跳过、权限判断等纯逻辑无回归保护 | 用 Vitest 为 `flowChain.ts`（buildChainItems/formatDuration/状态优先级）、`flowInstance` 历史构建、`useDialog` 等补单测，并加 `test` script |
| **P1** | 业务接入 | 流程弹窗业务详情恒为占位；`businessViews` 注册表为空 | 接第一个业务时补 `flowView.ts` + 详情组件；同时在动作弹窗加图片/附件/签名上传（写后端 `taskExts`） |
| **P2** | 包体积 | 单 chunk > 500KB；ECharts/富文本/上传等全量打入主包 | 对 `element-plus`、`echarts`、`@vueup/vue-quill` 做 `manualChunks`/路由懒加载；关注首屏体积 |
| **P2** | 类型与死代码 | 部分 API 入参仍是 `any`、类型与后端 VO 漂移；有未使用的 API/预留组件 | 按后端 VO 补全 `api/biz/flow/**/types.ts`；删除未使用导出/组件；逐步替换业务页面 `any` |
| **P2** | 安全配置 | 仓库内 `.env*` 含 RSA/SM2 私钥；dev `VITE_APP_ENCRYPT=false`、prod 为 `true` | 生产密钥不要进公开仓库（走 CI/密钥管理）；定期轮换 RSA/SM2 密钥；Token 存储与 XSS 防护需持续 review |
| **P2** | 响应式/移动端 | 流程链路卡片 460px、弹窗固定宽度；无移动审批页面 | 补窄屏适配（max-width/横向滚动）；移动审批需后端先提供 `/client/flow/**` |
| **P3** | 可访问性/主题 | 链路、标签颜色部分硬编码；暗色主题未适配 | 统一改 `var(--el-*)` token；补 `html.dark` 样式与键盘可达性 |
| **P3** | 文档维护 | 组件/流程文档已更新，但缺自动化检查 | 组件清单变更走 CLAUDE 规则；可在 CI 增加 markdown lint/链接检查 |

> 维护约定：流程交互/链路展示变更必须同步本 README「审批链路与审批任务拓展」与后端 `docs/flow-module-2026-12-04.md`；演示数据只使用后端 `script/demo/` 与 `public/demo/`，不要混入生产资源。

---

> 🤖 Generated with [Claude Code](https://claude.com/claude-code)

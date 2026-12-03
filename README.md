# YueX-front — 前端应用

基于 [RuoYi-Vue-Plus](https://gitee.com/dromara/RuoYi-Vue-Plus) 改造的全栈企业级后台管理系统的**前端**应用，采用前后端分离架构。

- **前端**: Vue 3 + TypeScript + Element Plus + Vite + Pinia
- **双应用**: 管理端 `plus-ui/`（完整后台）、用户端 `plus-ui-client/`（精简版，仅登录/注册/首页）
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

---

## 项目结构

```
YueX-front/
├── plus-ui/            # 🎨 管理端前端应用（完整后台）
│   └── src/
│       ├── api/        # 接口定义（按模块拆分）
│       ├── components/ # 公共组件（unplugin 自动注册）
│       ├── directive/  # 自定义指令（v-hasPermi 等）
│       ├── hooks/      # 组合式函数（useDialog 等）
│       ├── layout/     # 布局组件（侧边栏/导航/标签页）
│       ├── plugins/    # 全局插件属性（$modal/$tab 等）
│       ├── router/     # 路由
│       ├── stores/     # Pinia 状态管理
│       ├── types/      # TypeScript 类型定义
│       ├── utils/      # 工具函数
│       └── views/      # 页面
│
└── plus-ui-client/     # 🎨 用户端前端应用（精简版：登录/注册/首页/个人中心）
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
| **语言** | TypeScript | 5.x（严格模式） |
| **UI 组件库** | Element Plus | 2.x |
| **构建工具** | Vite | 7.x |
| **状态管理** | Pinia | 3.x |
| **路由** | Vue Router | 4.x |
| **HTTP** | Axios | 1.x |
| **CSS** | SCSS | — |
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
| `FlowChain` | `FlowChain/index.vue` | `items` (emit: `node-click`) | 审批链路竖版流转图（节点状态配色对应字典 `biz_flow_task_status`） |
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
| 我的发起 `flowInitiated` | 详情 | 撤销（仅进行中 / 已驳回，**且本人为当前发起人**）+ 关闭 |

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

> 🤖 Generated with [Claude Code](https://claude.com/claude-code)

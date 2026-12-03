import type { Component } from 'vue';

/**
 * 业务详情内容组件的注册表 —— 流程侧与业务侧之间的唯一口子
 *
 * 「我的待办 / 我的已办 / 我的发起」三个页面共用一个弹窗（FlowTaskDialog.vue），
 * 弹窗上方的业务内容「根据业务不同页面不同」。流程侧只认「业务类型 → 组件」这一层映射，
 * 不引用任何业务模块的组件，因此新增一种业务类型不需要改动流程模块的任何文件。
 *
 * ## 业务侧怎么接入（业务详情页按业务类型各自实现）
 *
 * 在业务模块自己的目录下新建 `flowView.ts`（放在 `biz/<模块>/<实体>` 这一层），
 * 自己给自己注册，注册完流程弹窗就能渲染它：
 *
 * ```ts
 * import { registerBusinessView } from '@/views/biz/flow/components/businessViews';
 *
 * registerBusinessView(
 *   CONTRACTOR_FLOW_KEY, // 与字典 biz_flow_business_type 的 dict_value 对齐
 *   defineAsyncComponent(() => import('./components/XxxDetailContent.vue'))
 * );
 * ```
 *
 * 注册文件按路径约定自动加载（见同目录 `businessViewsLoader.ts`），不需要在任何地方 import 它。
 * 尚未接入的业务类型，弹窗会降级显示「业务详情页待接入」占位。
 *
 * ## 为什么注册表与自动加载要分成两个文件
 *
 * 本文件是**纯注册表**：只被 import，不做任何自动加载，因此是一张无出边的叶子。
 * 自动加载（glob）放在 `businessViewsLoader.ts`，它单向依赖各业务模块的 `flowView.ts`。
 *
 * 两者若合在一个文件里就会成环：glob 是 `eager` 的，编译成**静态 import 并被提升到模块顶部**，
 * 于是 `flowView.ts` 会在本文件的 `const` 绑定初始化**之前**求值 —— 它紧接着调用
 * `registerBusinessView`，读到的是尚未初始化的绑定，抛
 * `ReferenceError: Cannot access 'registerBusinessView' before initialization`。
 * 该异常会让本模块整体求值失败，进而让 import 它的 `FlowTaskDialog.vue` 失败、
 * 三个流程页面模块一并失败：页面 setup 不执行（接口一个都不发），
 * 控制台只留下 `Invalid vnode type when creating vnode: null` 这种**看不出病根**的次生告警。
 *
 * ## 被注册的组件要满足
 *
 * 1. 接受一个 `businessId` prop（业务主键，字符串形态，禁止转 Number，见前端 CLAUDE.md 规则 6），
 *    自己调业务方接口取数 —— 流程侧不代为取数，业务方也不必为此新增接口；
 * 2. 不套 `el-dialog`，只渲染内容主体（弹窗外壳由 FlowTaskDialog 负责）。
 */
const registry = new Map<string, Component>();

/**
 * 注册某业务类型的业务详情内容组件
 *
 * 由各业务模块自己的 `flowView.ts` 调用，流程侧不应调用它。
 *
 * @param businessType 业务类型，与后端 `FlowBusinessType` 的 code、字典 `biz_flow_business_type` 的 dict_value 对齐
 * @param view         业务详情内容组件
 */
export const registerBusinessView = (businessType: string, view: Component) => {
  registry.set(businessType, view);
};

/**
 * 取业务详情内容组件
 *
 * @param businessType 业务类型（对应字典 biz_flow_business_type）
 * @returns 已注册则返回组件；未注册返回 undefined，由弹窗降级为占位提示
 */
export const getBusinessView = (businessType?: string): Component | undefined => (businessType ? registry.get(businessType) : undefined);

// 本文件到此为止：不要在这里加自动加载 —— 任何 eager glob 都会把本模块拖回循环依赖并整片打挂，
// 自动加载在 ./businessViewsLoader.ts，那里有详细说明。

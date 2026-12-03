/**
 * 流程业务内容注册文件的自动加载器 —— 注册表「口子」的另一半
 *
 * 按约定路径扫描各业务模块的 `flowView.ts` 并求值，求值本身的副作用就是完成注册。
 * 本模块不导出任何东西，只需被 import 一次即可（当前由 FlowTaskDialog.vue 引入）——
 * 「引入了但没用到」是有意的，删掉它会静默退化成「所有业务类型都走占位」。
 *
 * ## 为什么必须与 businessViews.ts 分成两个文件
 *
 * 注册文件里 import 的就是注册表提供的 registerBusinessView。若 glob 与注册表同处一个模块，
 * 就构成「注册表 → 注册文件 → 注册表」的循环依赖：eager 的 glob 会被编译成静态 import
 * 并被提升到模块顶部，于是注册文件在注册表的 const 绑定初始化**之前**求值，
 * 调用 registerBusinessView 时读到尚未初始化的绑定，抛
 * `ReferenceError: Cannot access 'registerBusinessView' before initialization`。
 * 该异常使注册表整体求值失败，进而让 import 它的 FlowTaskDialog.vue 失败、
 * 三个流程页面模块一并失败 —— 页面 setup 不执行（接口一个都不发），
 * 控制台只剩 `Invalid vnode type when creating vnode: null` 这类看不出病根的次生告警。
 *
 * 拆开后依赖是单向的，没有环：
 *   FlowTaskDialog.vue → 本文件 → 各 flowView.ts → businessViews.ts（叶子，无出边）
 */

// eager：只需求值文件里的 registerBusinessView 调用，详情组件本身仍由该文件里的
// defineAsyncComponent 异步加载，不进主包。glob 的返回值这里用不到。
import.meta.glob('../../**/flowView.ts', { eager: true });

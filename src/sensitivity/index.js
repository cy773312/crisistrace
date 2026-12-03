/**
 * 敏感性分析模块的公共入口。
 *
 * 局部敏感性、Morris 筛选与 Sobol 分析是不同层级的方法：
 * 局部 ≠ 全局；Morris ≠ 方差分解；Sobol 指数条件于输入分布与随机流。
 */

export { 运行局部敏感性 } from './local.js';
export { 运行Morris筛选 } from './morris.js';
export { 评估Sobol适用性, 运行Sobol分析 } from './sobol.js';

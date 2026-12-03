/**
 * 统计辅助函数（纯函数）
 *
 * 仅用于报告模型内频率的抽样不确定性，不把频率解释为现实概率。
 */

/**
 * Wilson score interval for a binomial proportion.
 * @param {number} 成功数
 * @param {number} 总数
 * @param {number} z 默认 1.96（95%）
 * @returns {{下限:number|null, 上限:number|null, 错误:string|null}}
 */
export function 威尔逊区间(成功数, 总数, z = 1.96) {
  if (!Number.isFinite(成功数) || !Number.isFinite(总数) || 总数 <= 0) {
    return { 下限: null, 上限: null, 错误: '成功数与总数必须为有效数字，且总数大于 0' };
  }
  if (成功数 < 0 || 成功数 > 总数) {
    return { 下限: null, 上限: null, 错误: '成功数必须在 [0, 总数] 区间' };
  }
  const n = 总数;
  const p = 成功数 / n;
  const z2 = z * z;
  const 分母 = 1 + z2 / n;
  const 中心 = (p + z2 / (2 * n)) / 分母;
  const 半宽 = (z * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n))) / 分母;
  return {
    下限: Math.max(0, 中心 - 半宽),
    上限: Math.min(1, 中心 + 半宽),
    错误: null,
  };
}

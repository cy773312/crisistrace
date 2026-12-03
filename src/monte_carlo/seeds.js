/**
 * 蒙特卡洛种子安排（确定性）
 *
 * 参数抽样流与模型模拟流分开记录。重复之间是确定性种子序列，
 * 不是从现实总体中随机抽取的样本。
 */

export const 默认蒙特卡洛种子 = 20261030;
export const 参数种子步长 = 7919;
export const 模拟种子步长 = 104729;
// 参数流与模拟流使用不同偏移，避免 i=0 时两条流从同一状态开始。
// 注意：这不是对所有重复次数都不相交的数学保证；n=5000 时存在可检出的碰撞。
export const 参数域偏移 = 1000003;

export function 规范基础种子(值) {
  if (值 === undefined || 值 === null || (typeof 值 === 'string' && 值.trim() === '')) {
    return 默认蒙特卡洛种子;
  }
  const n = Number(值);
  return Number.isFinite(n) ? Math.trunc(n) : 默认蒙特卡洛种子;
}

export function 参数种子(基础种子, 序号) {
  return 规范基础种子(基础种子)
    + 参数域偏移
    + Math.max(0, Math.floor(Number(序号) || 0)) * 参数种子步长;
}

export function 模拟种子(基础种子, 序号) {
  return 规范基础种子(基础种子) + Math.max(0, Math.floor(Number(序号) || 0)) * 模拟种子步长;
}

export const 种子说明 = {
  参数流: `基础种子 + ${参数域偏移} + i × ${参数种子步长}`,
  模拟流: `基础种子 + i × ${模拟种子步长}`,
  含义: '确定性序列；参数流与模拟流使用不同偏移，并在运行时报告碰撞；同一基础种子与重复次数可复现，不表示从现实总体抽样。',
};

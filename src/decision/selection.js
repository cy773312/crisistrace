/**
 * 行动选择（纯函数）
 *
 * softmax 把加权评分转成概率；Gumbel-max 从同一分布精确抽样。
 * 温度 τ 控制随机性：τ→0 接近 argmax，τ→∞ 接近均匀分布。
 * 这是“有限理性 + 随机效用”的建模选择，不是对真实决策者随机性的测量。
 */

import { softmax, 甘贝尔, 取整 } from '../logic/rng.js';

export const 选择规则说明 = {
  机制: 'softmax + Gumbel-max',
  温度: 'τ 越低越接近最高分行动；τ 越高越接近等概率',
  概率: 'P(a)=exp(U_a/τ)/Σ_b exp(U_b/τ)',
  非声称: '不是 argmax 理性、不是前景理论、不是学习算法',
};

/**
 * 按 softmax 抽样选择行动。
 * 使用 Gumbel-max：argmax(U + τ·Gumbel) 与 P(a) ∝ exp(U/τ) 等价，且可复现。
 */
export function 选择行动(效用表, 温度, rand) {
  const 效用数组 = 效用表.map((x) => x.效用);
  const 概率 = softmax(效用数组, 温度);
  let 最佳索引 = 0;
  let 最佳值 = -Infinity;
  const 噪声 = [];
  for (let i = 0; i < 效用表.length; i++) {
    const 噪声值 = 效用表[i].效用 + 温度 * 甘贝尔(rand);
    噪声.push(噪声值);
    if (噪声值 > 最佳值) {
      最佳值 = 噪声值;
      最佳索引 = i;
    }
  }
  return {
    索引: 最佳索引,
    概率: 取整(概率[最佳索引]),
    全部概率: 概率.map((p) => 取整(p)),
    噪声,
  };
}

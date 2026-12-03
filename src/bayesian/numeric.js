/**
 * Phase 3.7 — numerical primitives for Bayesian process tracing.
 *
 * All normalization is done in log space so that very small likelihoods do
 * not silently underflow to zero. A zero probability is represented as
 * log(0) = -Infinity and is handled explicitly rather than clipped.
 */

import { 是概率, 是开区间概率, 默认容差 } from './constants.js';

export function 对数(概率) {
  if (概率 === 0) return -Infinity;
  if (typeof 概率 !== 'number' || !Number.isFinite(概率) || 概率 < 0) return NaN;
  return Math.log(概率);
}

/**
 * log(sum(exp(values))) without overflow.
 * Returns -Infinity for an empty/all -Infinity list and NaN for NaN input.
 */
export function 对数求和指数(值列表) {
  const 列表 = Array.isArray(值列表) ? 值列表 : [];
  let 最大 = -Infinity;
  let 有NaN = false;
  let 有正无穷 = false;
  for (const v of 列表) {
    if (Number.isNaN(v)) 有NaN = true;
    else if (v === Infinity) 有正无穷 = true;
    else if (v > 最大) 最大 = v;
  }
  if (有NaN) return NaN;
  if (有正无穷) return Infinity;
  if (最大 === -Infinity) return -Infinity;
  let 和 = 0;
  for (const v of 列表) {
    if (v > -Infinity) 和 += Math.exp(v - 最大);
  }
  return 最大 + Math.log(和);
}

/**
 * Normalize log weights.
 * @param {number[]} 对数权重
 * @returns {{概率:number[], 对数边缘:number, 错误:string[], 边界:boolean}}
 */
export function 归一化对数权重(对数权重) {
  const 列表 = Array.isArray(对数权重) ? 对数权重 : [];
  if (列表.length === 0) {
    return { 概率: [], 对数边缘: null, 错误: ['No weights supplied.'], 边界: false };
  }
  if (列表.some((v) => typeof v !== 'number' || Number.isNaN(v))) {
    return { 概率: [], 对数边缘: null, 错误: ['Weights must be finite numbers or -Infinity.'], 边界: false };
  }
  const 正无穷数 = 列表.filter((v) => v === Infinity).length;
  if (正无穷数 > 0) {
    return { 概率: [], 对数边缘: null, 错误: ['Infinite weights are not normalizable.'], 边界: true };
  }
  const 对数边缘 = 对数求和指数(列表);
  if (!Number.isFinite(对数边缘)) {
    return {
      概率: [],
      对数边缘: null,
      错误: ['Every hypothesis assigns zero probability to the observation; the marginal likelihood is zero.'],
      边界: true,
    };
  }
  const 概率 = 列表.map((v) => (v === -Infinity ? 0 : Math.exp(v - 对数边缘)));
  const 和 = 概率.reduce((a, b) => a + b, 0);
  const 边界 = 概率.some((p) => p === 0 || p === 1);
  // Correct the last non-zero entry for floating-point drift.
  if (概率.length > 0 && Number.isFinite(和) && Math.abs(和 - 1) > 默认容差) {
    const 末位 = 概率.map((p, i) => [p, i]).filter(([p]) => p > 0).pop();
    if (末位) 概率[末位[1]] = Math.max(0, 概率[末位[1]] + (1 - 和));
  }
  return { 概率, 对数边缘, 错误: [], 边界 };
}

export function 计算先验比值(先验) {
  if (!是开区间概率(先验)) {
    return { 先验比值: null, 错误: 'Prior probability must be strictly between 0 and 1.' };
  }
  return { 先验比值: 先验 / (1 - 先验), 错误: null };
}

export function 计算后验比值(先验比值, 似然比) {
  if (typeof 先验比值 !== 'number' || !Number.isFinite(先验比值) || 先验比值 <= 0) {
    return { 后验比值: null, 错误: 'Prior odds must be a positive finite number.' };
  }
  if (typeof 似然比 !== 'number' || Number.isNaN(似然比) || 似然比 < 0) {
    return { 后验比值: null, 错误: 'Likelihood ratio must be a non-negative number.' };
  }
  if (似然比 === Infinity) return { 后验比值: Infinity, 错误: null };
  return { 后验比值: 先验比值 * 似然比, 错误: null };
}

export function 由比值得概率(比值) {
  if (typeof 比值 !== 'number' || Number.isNaN(比值) || 比值 < 0) {
    return { 概率: null, 错误: 'Odds must be a non-negative number.' };
  }
  if (比值 === Infinity) return { 概率: 1, 错误: null };
  return { 概率: 比值 / (1 + 比值), 错误: null };
}

export function 计算成对后验概率(先验, 似然比) {
  const { 先验比值, 错误 } = 计算先验比值(先验);
  if (错误) return { 后验: null, 错误 };
  const 后 = 计算后验比值(先验比值, 似然比);
  if (后.错误) return { 后验: null, 错误: 后.错误 };
  const 概率 = 由比值得概率(后.后验比值);
  if (概率.错误) return { 后验: null, 错误: 概率.错误 };
  return { 后验: 概率.概率, 错误: null };
}

/**
 * Simple likelihood ratio P(E|H) / P(E|¬H).
 */
export function 计算似然比(pEgivenH, pEgivenNotH) {
  if (!是概率(pEgivenH) || !是概率(pEgivenNotH)) {
    return { 似然比: null, 错误: 'P(E|H) and P(E|¬H) must each be in [0, 1].' };
  }
  if (pEgivenNotH === 0) {
    return pEgivenH === 0
      ? { 似然比: null, 错误: 'Both P(E|H) and P(E|¬H) are 0; the likelihood ratio is undefined.' }
      : { 似然比: Infinity, 错误: null };
  }
  return { 似然比: pEgivenH / pEgivenNotH, 错误: null };
}

export function 计算对数似然比(pEgivenH, pEgivenNotH) {
  const { 似然比, 错误 } = 计算似然比(pEgivenH, pEgivenNotH);
  if (错误) return { 对数似然比: null, 错误 };
  if (似然比 === 0) return { 对数似然比: -Infinity, 错误: null };
  if (似然比 === Infinity) return { 对数似然比: Infinity, 错误: null };
  return { 对数似然比: Math.log(似然比), 错误: null };
}

/**
 * Marginal likelihood of one observation under a partition:
 * P(E) = Σ_i P(H_i) P(E|H_i).
 * Returns null and a reason when the weights are not a proper distribution.
 */
export function 计算边缘似然(假说列表) {
  const 列表 = Array.isArray(假说列表) ? 假说列表 : [];
  if (列表.length === 0) return { 边缘似然: null, 错误: ['No hypotheses supplied.'] };
  let 先验和 = 0;
  const 对数权重 = [];
  const 错误 = [];
  for (const h of 列表) {
    const 先验 = Number(h?.prior_probability);
    const 似然 = Number(h?.p_e_given_h);
    if (!是概率(先验)) {
      错误.push(`Hypothesis "${h?.hypothesis_id ?? '?'}" has an invalid prior.`);
      continue;
    }
    if (!是概率(似然)) {
      错误.push(`Hypothesis "${h?.hypothesis_id ?? '?'}" has an invalid P(E|H).`);
      continue;
    }
    先验和 += 先验;
    对数权重.push(对数(先验) + 对数(似然));
  }
  if (错误.length > 0) return { 边缘似然: null, 错误 };
  if (Math.abs(先验和 - 1) > 1e-6) {
    return { 边缘似然: null, 错误: [`Priors sum to ${先验和.toFixed(9)}, not 1; the marginal likelihood is undefined without a proper prior distribution.`] };
  }
  const 对数边缘 = 对数求和指数(对数权重);
  if (!Number.isFinite(对数边缘)) {
    return { 边缘似然: 0, 错误: ['Every hypothesis assigns zero probability to the observation.'] };
  }
  return { 边缘似然: Math.exp(对数边缘), 错误: [] };
}

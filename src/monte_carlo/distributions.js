/**
 * 参数抽样分布（确定性，显式随机数输入）
 *
 * 支持：固定值、均匀分布、截断正态、缩放 Beta、离散联合情景。
 * 所有分布都接受一个 rand() → [0,1) 的函数；不自行创建随机流，
 * 以便研究者用固定种子复现。
 *
 * 截断正态使用逆 CDF 抽样，不在边界产生点质量。
 * Beta 使用 Marsaglia–Tsang Gamma 抽样；缩放 Beta 只是在 [lower, upper]
 * 上做线性映射，不是对任意区间做截断 Beta。
 */

import { 正态, 钳制 } from '../logic/rng.js';

const SQRT2 = Math.SQRT2;
const SQRT2PI = Math.sqrt(2 * Math.PI);

/** Abramowitz–Stegun 7.1.26 误差函数近似。 */
export function erf(x) {
  const 符号 = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  const p = 0.3275911;
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const t = 1 / (1 + p * ax);
  const y = 1 - (((((a5 * t + a4) * t + a3) * t + a2) * t + a1) * t) * Math.exp(-ax * ax);
  return 符号 * y;
}

export function 正态CDF(x) {
  if (x === Infinity) return 1;
  if (x === -Infinity) return 0;
  return 0.5 * (1 + erf(x / SQRT2));
}

export function 正态密度(x) {
  return Math.exp(-0.5 * x * x) / SQRT2PI;
}

/**
 * Acklam 标准正态分位数，带一次 Halley 修正。
 * 对 p 在 (0,1) 内返回有限数；端点返回 ±Infinity。
 */
export function 正态分位数(p) {
  if (!Number.isFinite(p) || p <= 0 || p >= 1) {
    if (p <= 0) return -Infinity;
    if (p >= 1) return Infinity;
    return NaN;
  }
  const a = [
    -3.969683028665376e+01, 2.209460984245205e+02,
    -2.759285104469687e+02, 1.383577518672690e+02,
    -3.066479806614716e+01, 2.506628277459239e+00,
  ];
  const b = [
    -5.447609879822406e+01, 1.615858368580409e+02,
    -1.556989798598866e+02, 6.680131188771972e+01,
    -1.328068155288572e+01,
  ];
  const c = [
    -7.784894002430293e-03, -3.223964580411365e-01,
    -2.400758277161838e+00, -2.549732539343734e+00,
    4.374664141464968e+00, 2.938163982698783e+00,
  ];
  const d = [
    7.784695709041462e-03, 3.224671290700398e-01,
    2.445134137142996e+00, 3.754408661907416e+00,
  ];
  const p低 = 0.02425;
  const p高 = 1 - p低;
  let x;
  if (p < p低) {
    const q = Math.sqrt(-2 * Math.log(p));
    x = (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5])
      / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  } else if (p <= p高) {
    const q = p - 0.5;
    const r = q * q;
    x = (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q
      / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  } else {
    const q = Math.sqrt(-2 * Math.log(1 - p));
    x = -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5])
      / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  // Halley 修正。
  const e = 正态CDF(x) - p;
  const u = e * SQRT2PI * Math.exp(0.5 * x * x);
  return x - u / (1 + 0.5 * x * u);
}

export function 均匀抽样(rand, lower, upper) {
  if (!(upper > lower)) return Number(lower);
  return lower + (upper - lower) * Math.min(Math.max(rand(), 0), 1 - Number.EPSILON);
}

/**
 * 截断正态抽样。lower/upper 可为 ±Infinity。
 * 通过逆 CDF 抽样，保证不会在边界产生人为点质量。
 */
export function 截断正态抽样(rand, mu, sigma, lower = -Infinity, upper = Infinity) {
  const 均值 = Number(mu);
  const 标准差 = Number(sigma);
  const 下界 = Number(lower);
  const 上界 = Number(upper);
  if (!Number.isFinite(均值)) return NaN;
  if (!Number.isFinite(标准差) || 标准差 <= 0) {
    return 钳制(均值, 下界, 上界);
  }
  if (!(上界 > 下界)) return 钳制(均值, 下界, 上界);
  const a = Number.isFinite(下界) ? (下界 - 均值) / 标准差 : -Infinity;
  const b = Number.isFinite(上界) ? (上界 - 均值) / 标准差 : Infinity;
  const pa = 正态CDF(a);
  const pb = 正态CDF(b);
  const 区间质量 = pb - pa;
  if (!(区间质量 > 0)) return 钳制(均值, 下界, 上界);
  const u = Math.min(Math.max(rand(), 0), 1 - Number.EPSILON);
  const p = Math.min(Math.max(pa + u * 区间质量, 1e-15), 1 - 1e-15);
  const x = 均值 + 标准差 * 正态分位数(p);
  return Math.min(Math.max(x, 下界), 上界);
}

/** 截断正态的理论均值与方差，用于验证。 */
export function 截断正态矩(mu, sigma, lower = -Infinity, upper = Infinity) {
  const 均值 = Number(mu);
  const 标准差 = Number(sigma);
  const 下界 = Number(lower);
  const 上界 = Number(upper);
  if (!(标准差 > 0) || !(上界 > 下界)) {
    return { 均值: 钳制(均值, 下界, 上界), 方差: 0 };
  }
  const a = Number.isFinite(下界) ? (下界 - 均值) / 标准差 : -Infinity;
  const b = Number.isFinite(上界) ? (上界 - 均值) / 标准差 : Infinity;
  const pa = 正态CDF(a);
  const pb = 正态CDF(b);
  const Z = pb - pa;
  if (!(Z > 0)) return { 均值: 钳制(均值, 下界, 上界), 方差: 0 };
  const phia = Number.isFinite(a) ? 正态密度(a) : 0;
  const phib = Number.isFinite(b) ? 正态密度(b) : 0;
  const 比值 = (phia - phib) / Z;
  const 理论均值 = 均值 + 标准差 * 比值;
  const 理论方差 = 标准差 ** 2 * (1 + (a * phia - b * phib) / Z - 比值 ** 2);
  return {
    均值: Math.min(Math.max(理论均值, 下界), 上界),
    方差: Math.max(0, 理论方差),
  };
}

/** Marsaglia–Tsang Gamma(shape, 1) 抽样。 */
export function Gamma抽样(rand, shape) {
  const k = Number(shape);
  if (!(k > 0)) return NaN;
  if (k < 1) {
    const u = Math.max(rand(), 1e-12);
    return Gamma抽样(rand, k + 1) * Math.pow(u, 1 / k);
  }
  const d = k - 1 / 3;
  const c = 1 / Math.sqrt(9 * d);
  for (let 迭代 = 0; 迭代 < 10000; 迭代 += 1) {
    let x;
    let v;
    do {
      x = 正态(rand);
      v = 1 + c * x;
    } while (v <= 0);
    v = v * v * v;
    const u = Math.max(rand(), 1e-12);
    if (Math.log(u) < 0.5 * x * x + d - d * v + d * Math.log(v)) {
      return d * v;
    }
  }
  // 极不可能到达；返回均值作为确定性兜底。
  return k;
}

/** Beta(alpha, beta) 抽样，再线性映射到 [lower, upper]。 */
export function Beta抽样(rand, alpha, beta, lower = 0, upper = 1) {
  const a = Number(alpha);
  const b = Number(beta);
  if (!(a > 0) || !(b > 0)) return NaN;
  const x = Gamma抽样(rand, a);
  const y = Gamma抽样(rand, b);
  const 总和 = x + y;
  const p = 总和 > 0 && Number.isFinite(总和) ? x / 总和 : 0.5;
  return Number(lower) + (Number(upper) - Number(lower)) * Math.min(Math.max(p, 0), 1);
}

/** Beta 的理论均值/方差（线性映射前）。 */
export function Beta矩(alpha, beta) {
  const a = Number(alpha);
  const b = Number(beta);
  if (!(Number.isFinite(a) && Number.isFinite(b) && a > 0 && b > 0)) {
    return { 均值: null, 方差: null, 错误: 'Beta moments require finite alpha > 0 and beta > 0.' };
  }
  const 总和 = a + b;
  return {
    均值: a / 总和,
    方差: (a * b) / (总和 ** 2 * (总和 + 1)),
  };
}

/** 按权重抽取索引；权重会被归一化。 */
export function 加权抽样(rand, weights) {
  const 值 = (weights || []).map((w) => Math.max(0, Number(w) || 0));
  const 总和 = 值.reduce((a, b) => a + b, 0);
  if (!(总和 > 0)) return 0;
  const u = Math.min(Math.max(rand(), 0), 1 - Number.EPSILON) * 总和;
  let 累计 = 0;
  for (let i = 0; i < 值.length; i += 1) {
    if (值[i] <= 0) continue;
    累计 += 值[i];
    if (u < 累计) return i;
  }
  return 值.length - 1;
}

/** 按分布类型抽样一个值。 */
export function 按分布抽样(rand, 参数) {
  const 分布 = 参数?.distribution;
  const 下界 = 参数?.lower ?? (参数?.name === '立场' ? 0 : 0);
  const 上界 = 参数?.upper ?? (参数?.name === '立场' ? 100 : 1);
  if (分布 === 'fixed') return 钳制(参数.fixed_value, 下界, 上界);
  if (分布 === 'uniform') return 均匀抽样(rand, 下界, 上界);
  if (分布 === 'truncated_normal') {
    return 截断正态抽样(rand, 参数.mean, 参数.sd, 下界, 上界);
  }
  if (分布 === 'beta') {
    return Beta抽样(rand, 参数.alpha, 参数.beta, 下界, 上界);
  }
  return 钳制(参数.fixed_value, 下界, 上界);
}

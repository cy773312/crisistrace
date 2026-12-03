/**
 * Beta 分布数值工具（确定性，无隐式随机流）
 *
 * 提供正则化不完全 Beta、Beta CDF、Beta 分位数与逆变换抽样。
 * 采用连分式（Lentz 修正）配合对称关系计算，避免直接积分带来的
 * 下溢与不稳定；分位数用括区间二分法，保证单调且有界。
 *
 * 所有函数只依赖显式输入；抽样函数接受外部 rand() → [0,1)。
 */

const 连分式最大迭代 = 300;
const 连分式精度 = 3e-14;
const 最小正数 = 1e-300;
const Lanczos系数 = [
  676.5203681218851,
  -1259.1392167224028,
  771.32342877765313,
  -176.61502916214059,
  12.507343278686905,
  -0.13857109526572012,
  9.9843695780195716e-6,
  1.5056327351493116e-7,
];

/** 对数 Gamma 函数（Lanczos 近似，要求 z > 0）。 */
function 对数Gamma(z) {
  if (!(z > 0) || !Number.isFinite(z)) return NaN;
  if (z < 0.5) {
    // 反射公式保持小参数区间的精度。
    return Math.log(Math.PI / Math.sin(Math.PI * z)) - 对数Gamma(1 - z);
  }
  let 调整 = z - 1;
  let 级数和 = 0.99999999999980993;
  for (let i = 0; i < Lanczos系数.length; i += 1) {
    级数和 += Lanczos系数[i] / (调整 + i + 1);
  }
  const t = 调整 + Lanczos系数.length - 0.5;
  return 0.5 * Math.log(2 * Math.PI) + (调整 + 0.5) * Math.log(t) - t + Math.log(级数和);
}

/** 参数是否有效：a、b 必须为有限正数。 */
function 参数有效(a, b) {
  return Number.isFinite(a) && Number.isFinite(b) && a > 0 && b > 0;
}

/**
 * 正则化不完全 Beta 函数的连分式部分（Lentz 算法）。
 * 对应 Numerical Recipes 的 betacf，仅用于 0 <= x <= 1。
 */
function 贝塔连分式(a, b, x) {
  const qab = a + b;
  const qap = a + 1;
  const qam = a - 1;
  let c = 1;
  let d = 1 - (qab * x) / qap;
  if (Math.abs(d) < 最小正数) d = 最小正数;
  d = 1 / d;
  let h = d;
  for (let m = 1; m <= 连分式最大迭代; m += 1) {
    const m2 = 2 * m;
    let 系数 = (m * (b - m) * x) / ((qam + m2) * (a + m2));
    d = 1 + 系数 * d;
    if (Math.abs(d) < 最小正数) d = 最小正数;
    c = 1 + 系数 / c;
    if (Math.abs(c) < 最小正数) c = 最小正数;
    d = 1 / d;
    h *= d * c;

    系数 = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
    d = 1 + 系数 * d;
    if (Math.abs(d) < 最小正数) d = 最小正数;
    c = 1 + 系数 / c;
    if (Math.abs(c) < 最小正数) c = 最小正数;
    d = 1 / d;
    const 增量 = d * c;
    h *= 增量;
    if (Math.abs(增量 - 1) < 连分式精度) break;
  }
  return h;
}

/**
 * 正则化不完全 Beta I_x(a,b)。
 * x <= 0 返回 0，x >= 1 返回 1；参数无效或 x 非数返回 NaN。
 */
export function 正则化不完全Beta(x, a, b) {
  const 形状甲 = Number(a);
  const 形状乙 = Number(b);
  const 自变量 = Number(x);
  if (!参数有效(形状甲, 形状乙) || Number.isNaN(自变量)) return NaN;
  if (自变量 <= 0) return 0;
  if (自变量 >= 1) return 1;

  const 前因子 = Math.exp(
    对数Gamma(形状甲 + 形状乙)
    - 对数Gamma(形状甲)
    - 对数Gamma(形状乙)
    + 形状甲 * Math.log(自变量)
    + 形状乙 * Math.log1p(-自变量),
  );

  let 结果;
  // 对称变换：在分布质量较小的一侧使用连分式更稳定。
  if (自变量 < (形状甲 + 1) / (形状甲 + 形状乙 + 2)) {
    结果 = (前因子 * 贝塔连分式(形状甲, 形状乙, 自变量)) / 形状甲;
  } else {
    结果 = 1 - (前因子 * 贝塔连分式(形状乙, 形状甲, 1 - 自变量)) / 形状乙;
  }
  if (Number.isNaN(结果)) return NaN;
  if (结果 <= 0) return 0;
  if (结果 >= 1) return 1;
  return 结果;
}

/** Beta(a,b) 累积分布函数。 */
export function BetaCDF(x, a, b) {
  return 正则化不完全Beta(x, a, b);
}

/**
 * Beta(a,b) 分位数（逆 CDF）。
 * 使用括区间二分法，容忍度约 1e-10；p=0/1 返回端点 0/1。
 * 参数或 p 无效返回 NaN；p 超出 [0,1] 返回 NaN。
 */
export function Beta分位数(p, a, b) {
  const 形状甲 = Number(a);
  const 形状乙 = Number(b);
  const 概率 = Number(p);
  if (!参数有效(形状甲, 形状乙) || !Number.isFinite(概率)) return NaN;
  if (概率 < 0 || 概率 > 1) return NaN;
  if (概率 === 0) return 0;
  if (概率 === 1) return 1;

  let 下界 = 0;
  let 上界 = 1;
  let 中点 = 0.5;
  for (let 迭代 = 0; 迭代 < 200; 迭代 += 1) {
    中点 = (下界 + 上界) / 2;
    const 累积概率 = 正则化不完全Beta(中点, 形状甲, 形状乙);
    if (Number.isNaN(累积概率)) return NaN;
    if (累积概率 < 概率) {
      下界 = 中点;
    } else {
      上界 = 中点;
    }
    if (上界 - 下界 < 1e-12) break;
  }
  const 结果 = (下界 + 上界) / 2;
  if (结果 <= 0) return 0;
  if (结果 >= 1) return 1;
  return 结果;
}

/**
 * 逆变换抽样：消费一个均匀随机数，经分位数映射到 [lower, upper]。
 * rand() 输出会被钳制到 [0,1]；参数无效返回 NaN。
 */
export function Beta逆变换抽样(rand, a, b, lower = 0, upper = 1) {
  const 形状甲 = Number(a);
  const 形状乙 = Number(b);
  const 下端 = Number(lower);
  const 上端 = Number(upper);
  if (!参数有效(形状甲, 形状乙)) return NaN;
  if (!Number.isFinite(下端) || !Number.isFinite(上端)) return NaN;
  if (typeof rand !== 'function') return NaN;
  const 原始 = Number(rand());
  if (!Number.isFinite(原始)) return NaN;
  const 均匀值 = Math.min(Math.max(原始, 0), 1);
  const 分位值 = Beta分位数(均匀值, 形状甲, 形状乙);
  if (Number.isNaN(分位值)) return NaN;
  return 下端 + (上端 - 下端) * 分位值;
}

/** Beta(a,b) 的理论均值与方差。 */
export function Beta分布矩(a, b) {
  const 形状甲 = Number(a);
  const 形状乙 = Number(b);
  if (!参数有效(形状甲, 形状乙)) return { 均值: NaN, 方差: NaN };
  const 总和 = 形状甲 + 形状乙;
  return {
    均值: 形状甲 / 总和,
    方差: (形状甲 * 形状乙) / (总和 ** 2 * (总和 + 1)),
  };
}

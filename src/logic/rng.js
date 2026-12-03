/**
 * 可复现随机数工具
 *
 * 推演引擎的所有随机性都必须经过这里的函数，并由显式种子驱动，
 * 以保证同一场景 + 同一参数 + 同一随机种子得到完全相同的推演记录。
 */

/**
 * 32 位 xorshift 变体随机数发生器。
 *
 * 注意：这里使用 `s >> 17`（算术右移）而不是标准 xorshift32 的
 * `s >>> 17`（逻辑右移）。它是确定性的、可用的 PRNG，但不是标准
 * xorshift32，不能据此声称标准算法的周期或统计性质。改变这一点会改变
 * 所有固定种子的历史轨迹，因此冻结版本保留该实现。
 *
 * @param {number} seed 32 位整数种子
 * @returns {() => number} 返回 [0,1) 均匀分布随机数
 */
export function 创建随机数(seed = 1) {
  const 原值 = Number(seed);
  let s = Number.isFinite(原值) ? Math.trunc(原值) >>> 0 : 1;
  if (s === 0) s = 0x9e3779b9;
  return function 随机() {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

/** 把任意字符串映射为稳定的 32 位整数种子。 */
export function 字符串种子(文本) {
  let h = 2166136261;
  for (let i = 0; i < String(文本).length; i++) {
    h ^= String(文本).charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Gumbel 噪声，用于 Gumbel-max 采样。
 * argmax(u_i + τ·Gumbel_i) 等价于按 softmax(u_i/τ) 抽样。
 */
export function 甘贝尔(rand) {
  const u = Math.min(Math.max(rand(), 1e-9), 1 - 1e-9);
  return -Math.log(-Math.log(u));
}

/** Box–Muller 标准正态随机数。 */
export function 正态(rand) {
  const u = Math.max(rand(), 1e-9);
  const v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/** 把数值限制在 [lo, hi] 内。 */
export function 钳制(x, lo = 0, hi = 1) {
  const n = Number(x);
  if (Number.isNaN(n)) return lo;
  if (n === Infinity) return hi;
  if (n === -Infinity) return lo;
  return Math.min(hi, Math.max(lo, n));
}

/** 四舍五入到指定小数位，避免记录中出现浮点噪声。 */
export function 取整(x, 位数 = 4) {
  const p = 10 ** 位数;
  return Math.round((Number(x) + Number.EPSILON) * p) / p;
}

export function 均值(数组) {
  if (!数组 || 数组.length === 0) return 0;
  return 数组.reduce((a, b) => a + b, 0) / 数组.length;
}

export function 求和(数组) {
  return (数组 || []).reduce((a, b) => a + b, 0);
}

export function 最大值(数组) {
  return 数组 && 数组.length ? Math.max(...数组) : 0;
}

/**
 * 稳定 softmax：返回与输入等长的概率数组。
 * 温度越低越接近 argmax；温度越高越接近均匀分布。
 */
export function softmax(数值数组, 温度 = 1) {
  const τ = Math.max(温度, 1e-6);
  const 最大值v = 最大值(数值数组);
  const 指数 = 数值数组.map((v) => Math.exp((v - 最大值v) / τ));
  const 总和 = 求和(指数);
  if (!Number.isFinite(总和) || 总和 <= 0) {
    return 数值数组.map(() => 1 / Math.max(数值数组.length, 1));
  }
  return 指数.map((v) => v / 总和);
}

/** 在数组中等概率取一个元素。 */
export function 随机选择(数组, rand) {
  if (!数组 || 数组.length === 0) return null;
  return 数组[Math.min(数组.length - 1, Math.floor(rand() * 数组.length))];
}

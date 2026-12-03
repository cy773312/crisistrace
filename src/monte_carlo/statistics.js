/**
 * 蒙特卡洛统计量（纯函数）
 *
 * 只描述给定模型、参数抽样设计和种子安排下的重复运行集合。
 * 不把模拟频率解释为现实概率，不把蒙特卡洛区间解释为因果置信区间。
 */

import { 均值 } from '../logic/rng.js';
import { 创建模型随机数 } from '../logic/rngFactory.js';
import { 威尔逊区间 } from '../logic/statistics.js';
import { 统计对象说明 } from './constants.js';

const T95 = [
  12.706, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262, 2.228,
  2.201, 2.179, 2.160, 2.145, 2.131, 2.120, 2.110, 2.101, 2.093, 2.086,
  2.080, 2.074, 2.069, 2.064, 2.060, 2.056, 2.052, 2.048, 2.045, 2.042,
  2.040, 2.037, 2.035, 2.032, 2.030, 2.028, 2.026, 2.024, 2.023, 2.021,
  2.020, 2.018, 2.017, 2.015, 2.014, 2.013, 2.012, 2.011, 2.010, 2.009,
  2.008, 2.007, 2.006, 2.005, 2.004, 2.003, 2.002, 2.002, 2.001, 2.000,
];

export function t临界值95(df) {
  const n = Math.max(1, Math.floor(Number(df) || 1));
  return n <= 60 ? T95[n - 1] : 1.96;
}

function 有效值(values) {
  return (Array.isArray(values) ? values : [])
    .filter((v) => {
      if (v === null || v === undefined || typeof v === 'boolean'
        || typeof v === 'object' || typeof v === 'symbol') return false;
      if (typeof v === 'string' && v.trim() === '') return false;
      return Number.isFinite(Number(v));
    })
    .map((v) => Number(v));
}

/** 线性插值分位数。 */
export function 分位数(values, p) {
  const 值 = 有效值(values).sort((a, b) => a - b);
  if (!值.length) return null;
  if (值.length === 1) return 值[0];
  const 位置 = (值.length - 1) * Math.min(Math.max(Number(p) || 0, 0), 1);
  const 低 = Math.floor(位置);
  const 高 = Math.ceil(位置);
  const 权重 = 位置 - 低;
  return 值[低] * (1 - 权重) + 值[高] * 权重;
}

/** 描述统计；样本标准差使用 n−1。 */
export function 描述统计(values) {
  const 值 = 有效值(values);
  const n = 值.length;
  if (!n) {
    return {
      n: 0, mean: null, median: null, sd: null, min: null, max: null,
      q025: null, q05: null, q25: null, q75: null, q95: null, q975: null,
      standard_error: null, mean_ci95: null,
    };
  }
  const mean = 值.reduce((a, b) => a + b, 0) / n;
  const variance = n > 1 ? 值.reduce((acc, x) => acc + (x - mean) ** 2, 0) / (n - 1) : null;
  const sd = variance === null ? null : Math.sqrt(variance);
  const se = sd === null ? null : sd / Math.sqrt(n);
  const t = t临界值95(n - 1);
  return {
    n,
    mean,
    median: 分位数(值, 0.5),
    sd,
    min: Math.min(...值),
    max: Math.max(...值),
    q025: 分位数(值, 0.025),
    q05: 分位数(值, 0.05),
    q25: 分位数(值, 0.25),
    q75: 分位数(值, 0.75),
    q95: 分位数(值, 0.95),
    q975: 分位数(值, 0.975),
    standard_error: se,
    mean_ci95: se === null
      ? null
      : { 下限: mean - t * se, 上限: mean + t * se, 方法: n <= 30 ? 't_interval' : 'normal_approximation' },
  };
}

/** 二项比例统计：模拟频率、MCSE、Wilson 区间。 */
export function 比例统计(count, n) {
  const 总数 = Math.max(0, Math.floor(Number(n) || 0));
  const 成功 = Math.max(0, Math.min(总数, Number(count) || 0));
  const p = 总数 ? 成功 / 总数 : null;
  const mcse = 总数 && p !== null ? Math.sqrt((p * (1 - p)) / 总数) : null;
  const 区间 = 威尔逊区间(成功, 总数);
  return {
    count: 成功,
    n: 总数,
    proportion: p,
    monte_carlo_standard_error: mcse,
    wilson_95: 区间.错误 ? null : { 下限: 区间.下限, 上限: 区间.上限 },
    low_frequency_warning: 成功 < 10
      ? 'Success count below 10; the interval is wide and the frequency estimate is imprecise.'
      : null,
  };
}

/**
 * 百分位自举区间。用于中位数/分位数等没有简单解析区间的统计量。
 * 自举种子显式记录，结果可复现。
 */
export function 自举区间(values, statistic = 'median', 选项 = {}) {
  const 值 = 有效值(values);
  const n = 值.length;
  const 迭代 = Math.max(100, Math.min(20000, Math.round(Number(选项.iterations) || 1000)));
  const 种子 = Number.isFinite(Number(选项.seed)) ? Math.trunc(Number(选项.seed)) : 20261030;
  if (n < 2) {
    return { 下限: null, 上限: null, 标准误: null, 迭代: 0, 种子, 方法: 'percentile_bootstrap', 错误: '样本量不足' };
  }
  const rand = 创建模型随机数(种子, 'mc');
  const 统计值 = [];
  for (let i = 0; i < 迭代; i += 1) {
    const 重采样 = [];
    for (let j = 0; j < n; j += 1) {
      重采样.push(值[Math.min(n - 1, Math.floor(rand() * n))]);
    }
    if (statistic === 'mean') {
      统计值.push(重采样.reduce((a, b) => a + b, 0) / n);
    } else if (typeof statistic === 'function') {
      统计值.push(statistic(重采样));
    } else {
      统计值.push(分位数(重采样, 0.5));
    }
  }
  const 均值 = 统计值.reduce((a, b) => a + b, 0) / 统计值.length;
  const 方差 = 统计值.reduce((acc, x) => acc + (x - 均值) ** 2, 0) / (统计值.length - 1);
  return {
    下限: 分位数(统计值, 0.025),
    上限: 分位数(统计值, 0.975),
    标准误: Math.sqrt(方差),
    迭代,
    种子,
    方法: 'percentile_bootstrap',
    错误: null,
  };
}

/** 从重复运行摘要中提取指标。 */
export function 提取指标(simulations, 指标) {
  const 列表 = Array.isArray(simulations) ? simulations : [];
  if (指标 === 'simulated_escalation_frequency') {
    const 成功 = 列表.filter((s) => s?.结局 === '冲突升级').length;
    return 比例统计(成功, 列表.length);
  }
  if (指标 === 'mean_final_tension') return 描述统计(列表.map((s) => s?.最终紧张度));
  if (指标 === 'mean_peak_tension') return 描述统计(列表.map((s) => s?.峰值紧张度));
  if (指标 === 'mean_rounds') return 描述统计(列表.map((s) => s?.回合数));
  if (指标 === 'median_final_tension') {
    const d = 描述统计(列表.map((s) => s?.最终紧张度));
    return { ...d, median_bootstrap: 自举区间(列表.map((s) => s?.最终紧张度), 'median') };
  }
  return null;
}

/**
 * 汇总重复运行。统计对象是模型内重复集合，不是现实危机总体。
 */
export function 汇总模拟(simulations, 选项 = {}) {
  const 列表 = Array.isArray(simulations) ? simulations : [];
  const n = 列表.length;
  const 分布 = {};
  for (const s of 列表) {
    const 标签 = s?.结局 || '未运行';
    分布[标签] = (分布[标签] || 0) + 1;
  }
  const 结局分布 = Object.entries(分布)
    .map(([标签, 次数]) => ({ 标签, 次数, 频率: n ? 次数 / n : null }))
    .sort((a, b) => b.次数 - a.次数);
  const 升级次数 = 分布['冲突升级'] || 0;
  const 升级 = 比例统计(升级次数, n);
  const 最终紧张度 = 描述统计(列表.map((s) => s?.最终紧张度));
  const 峰值紧张度 = 描述统计(列表.map((s) => s?.峰值紧张度));
  const 回合数 = 描述统计(列表.map((s) => s?.回合数));
  const 升级回合比例 = 描述统计(列表.map((s) => s?.升级回合比例));
  const 中位自举 = 自举区间(列表.map((s) => s?.最终紧张度), 'median', {
    iterations: 选项.bootstrap_iterations,
    seed: 选项.bootstrap_seed,
  });
  return {
    n,
    结局分布,
    模拟升级频率: 升级,
    最终紧张度,
    峰值紧张度,
    回合数,
    升级回合比例,
    中位最终紧张度: {
      n: 最终紧张度.n,
      median: 最终紧张度.median,
      q025: 最终紧张度.q025,
      q975: 最终紧张度.q975,
      standard_error: 中位自举.标准误,
      bootstrap_95: 中位自举,
    },
    统计对象: 统计对象说明,
    区间说明:
      '均值区间使用 t/正态近似；模拟升级频率使用 Wilson 区间；中位数区间使用百分位自举。它们都只描述有限次模型内重复的抽样误差，不是现实事件概率的置信区间。',
    警告: [
      ...(升级.low_frequency_warning ? [升级.low_frequency_warning] : []),
      ...(n < 30 ? ['重复次数少于 30；正态/t 近似和自举区间都可能不稳定。'] : []),
    ],
  };
}

export { 均值 };

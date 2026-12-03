/**
 * MCMC 可行性评估与通用引擎
 *
 * 可行性评估保留保守默认：没有数据、似然、可识别参数、先验和后验验证时，
 * 结论为 MCMC_NOT_REQUIRED。`运行MCMC` 是一个通用随机游走 Metropolis 引擎，
 * 后验完全由研究者提供的 logPosterior 决定；它不内置经验数据、似然或先验，
 * 也不把模拟频率当作后验。
 */

import { 正态 } from '../logic/rng.js';
import { 创建模型随机数 } from '../logic/rngFactory.js';
import { 分位数 } from './statistics.js';
import { MCMC评估schema } from './constants.js';

/** 通用 MCMC 引擎的 schema（与“可行性评估”schema 区分）。 */
export const MCMC引擎schema = 'crisistrace-mcmc/v1';

/**
 * MCMC 引擎解释边界。
 * 引擎只做通用 Metropolis 抽样；目标后验、似然和先验均由研究者提供。
 */
export const MCMC解释边界 = Object.freeze([
  '这是通用随机游走 Metropolis 引擎；目标后验完全由用户提供的 logPosterior 决定。',
  '引擎不构造似然、先验、数据模型或学术判断，所有目标分布假设由研究者负责。',
  '抽样结果是模型内后验样本；只有研究者提供经验似然与先验时，才可能对应经验后验。',
  'R-hat 与 ESS 是收敛与混合诊断，不是后验正确性或因果识别的证明。',
  '本模块的合成正态测试仅用于验证算法，不代表任何经验数据、事件或现实概率。',
  '不得把 MCMC 样本解释为现实国际危机发生结果的客观概率。',
]);

export const MCMC可行性说明 = Object.freeze({
  当前结论: 'MCMC Not Required',
  原因: [
    '没有用于估计模型参数的真实经验数据集。',
    '没有定义从参数到观测数据的似然函数。',
    '行为体参数与模型结构不是从数据中识别的。',
    '没有可执行的后验预测检查或收敛诊断目标。',
    '引入 MCMC 会增加技术复杂度，但不产生可解释的估计对象。',
  ],
  未来条件: [
    '有独立的、可编码的经验观测数据。',
    '明确哪些参数未知、哪些固定。',
    '写出与数据生成过程一致的似然函数。',
    '论证参数可识别性，或有理论依据的先验。',
    '预先指定后验验证、收敛诊断和敏感性分析。',
  ],
});

function 布尔(v) {
  return v === true;
}

const 条件原因 = {
  empirical_data: '没有用于估计模型参数的真实经验数据集。',
  likelihood: '没有定义从参数到观测数据的似然函数。',
  identified_parameters: '没有论证哪些参数可识别。',
  priors: '没有有理论依据的先验。',
  posterior_validation: '没有后验预测检查/收敛诊断计划。',
};

/**
 * 评估 MCMC 可行性。默认全部条件为 false，返回 MCMC_NOT_REQUIRED。
 * 即使所有条件为 true，也只返回“原则上可行”，不自动实施 MCMC。
 */
export function 评估MCMC可行性(上下文 = {}) {
  const 条件 = {
    empirical_data: 布尔(上下文.empirical_data),
    likelihood: 布尔(上下文.likelihood),
    identified_parameters: 布尔(上下文.identified_parameters),
    priors: 布尔(上下文.priors),
    posterior_validation: 布尔(上下文.posterior_validation),
  };
  const 缺失 = Object.entries(条件)
    .filter(([, v]) => !v)
    .map(([k]) => k);
  if (缺失.length) {
    return {
      schema: MCMC评估schema,
      status: 'MCMC_NOT_REQUIRED',
      feasibility: 'NOT_FEASIBLE',
      feasible_in_principle: false,
      conditions: 条件,
      missing_conditions: 缺失,
      reasons: 缺失.map((k) => 条件原因[k]),
      conclusion:
        '当前不具备 MCMC 的估计对象与统计条件；不实施 MCMC。模拟频率仍只是模型内频率。',
    };
  }
  return {
    schema: MCMC评估schema,
    status: 'FEASIBLE_IN_PRINCIPLE',
    feasibility: 'FEASIBLE_IN_PRINCIPLE',
    feasible_in_principle: true,
    conditions: 条件,
    missing_conditions: [],
    reasons: [
      '所有声明的条件均为 true；这仍需要独立方法学审查。',
      '固定模拟种子/CRN 与现有模拟结果不能替代后验估计。',
      '本阶段不自动实施 MCMC；需单独批准研究设计与计算预算。',
    ],
    conclusion:
      '原则上可以设计 MCMC，但当前软件不包含 MCMC 实现，也不应把模拟结果表述为后验估计。',
  };
}

// ---------------------------------------------------------------------------
// 通用 MCMC 引擎（随机游走 Metropolis）
//
// 设计说明：
// - 目标后验完全由用户提供的 logPosterior(theta, names) 决定，可以是未归一化对数密度。
// - 每个参数使用独立高斯增量：theta_j' = theta_j + proposalScale_j * N(0,1)。
// - 高斯提议对称，因此接受概率为 min(1, exp(lp' - lp))，实现上用
//   log(u) < lp' - lp 判断。
// - 每条链使用由 seed 派生的独立确定性随机流，保证同种子完全可复现。
// - 缺失或非有限的对数后验一律拒绝并计数，不参与接受。
// ---------------------------------------------------------------------------

const 引擎默认配置 = Object.freeze({
  chains: 4,
  iterations: 5000,
  burnIn: 1000,
  thin: 1,
  seed: 20261030,
});

function 是有限数(v) {
  return typeof v === 'number' && Number.isFinite(v);
}

function 样本方差(values) {
  const n = values.length;
  if (n < 2) return null;
  const mean = values.reduce((a, b) => a + b, 0) / n;
  return values.reduce((acc, x) => acc + (x - mean) ** 2, 0) / (n - 1);
}

function 数组均值(values) {
  if (!values.length) return null;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

/**
 * 从主种子为每条链派生独立的 32 位种子。
 * 使用整数混合函数，避免相邻种子产生高度相关的 xorshift 流。
 */
function 链种子(seed, chainIndex) {
  const base = Number.isFinite(Number(seed)) ? Math.trunc(Number(seed)) >>> 0 : 1;
  let s = base ^ Math.imul(chainIndex + 1, 0x9e3779b1);
  s = Math.imul(s ^ (s >>> 16), 0x85ebca6b);
  s = Math.imul(s ^ (s >>> 13), 0xc2b2ae35);
  s ^= s >>> 16;
  return s >>> 0;
}

/**
 * Gelman–Rubin R-hat（潜在尺度缩减因子）。
 *
 * 当每条链的保留样本数 >= 4 时，先把每条链对半拆成两段（丢弃奇数长度的中间点），
 * 以同时检测链内漂移。设拆分为 m 段、每段长度 n：
 *   W = 段内方差均值
 *   B = n * 段间均值方差（无偏样本方差）
 *   var_hat = ((n-1)/n) * W + B/n
 *   R-hat = sqrt(var_hat / W)
 * 当 W 为 0 或非有限时返回 null。
 */
function 计算Rhat(各链样本, 维度) {
  if (各链样本.length < 2) return new Array(维度).fill(null);
  const 链长 = 各链样本[0].length;
  if (!链长 || 各链样本.some((s) => s.length !== 链长)) {
    return new Array(维度).fill(null);
  }
  let 分段;
  if (链长 >= 4) {
    分段 = [];
    for (const 链 of 各链样本) {
      const 半 = Math.floor(链长 / 2);
      分段.push(链.slice(0, 半));
      分段.push(链.slice(链长 - 半));
    }
  } else {
    分段 = 各链样本;
  }
  const m = 分段.length;
  const n = 分段[0].length;
  const 结果 = [];
  for (let j = 0; j < 维度; j++) {
    const 段均值 = 分段.map((段) => 段.reduce((acc, v) => acc + v[j], 0) / n);
    const 段方差 = 分段.map((段) => 样本方差(段.map((v) => v[j])));
    if (段方差.some((v) => v === null || !Number.isFinite(v))) {
      结果.push(null);
      continue;
    }
    const W = 段方差.reduce((a, b) => a + b, 0) / m;
    if (!(W > 0) || !Number.isFinite(W)) {
      结果.push(null);
      continue;
    }
    const B = n * 样本方差(段均值);
    const varHat = ((n - 1) / n) * W + B / n;
    if (!(varHat >= 0) || !Number.isFinite(varHat)) {
      结果.push(null);
      continue;
    }
    结果.push(Math.sqrt(varHat / W));
  }
  return 结果;
}

/**
 * 单条链、单个参数的 ESS。
 *
 * 方法：以总体方差归一化的自相关 rho_k，使用 Geyer 初始正序列
 * （成对和 rho_{2k} + rho_{2k+1} 首次非正即截断），
 *   ESS = n / (1 + 2 * sum(positive pair sums))。
 *
 * 为控制计算量，自相关最大滞后截断为 min(floor(n/2), 500)。
 * 这是近似 ESS；强自相关且超出截断时会被低估，报告中应保持谨慎。
 */
function 单链ESS(values, 最大滞后) {
  const n = values.length;
  if (n < 3) return n;
  const mean = values.reduce((a, b) => a + b, 0) / n;
  const 离差 = values.map((v) => v - mean);
  const 总体方差 = 离差.reduce((acc, d) => acc + d * d, 0) / n;
  if (!(总体方差 > 0) || !Number.isFinite(总体方差)) return null;
  const 滞后上限 = Math.min(最大滞后, n - 1);
  const 自相关 = new Float64Array(滞后上限 + 1);
  自相关[0] = 1;
  for (let k = 1; k <= 滞后上限; k++) {
    let ac = 0;
    for (let t = 0; t < n - k; t++) ac += 离差[t] * 离差[t + k];
    自相关[k] = (ac / n) / 总体方差;
  }
  let 和 = 0;
  for (let k = 1; k + 1 <= 滞后上限; k += 2) {
    const 成对 = 自相关[k] + 自相关[k + 1];
    if (成对 <= 0) break;
    和 += 成对;
  }
  const tau = 1 + 2 * 和;
  return Math.max(1, n / tau);
}

/** 多链合并 ESS：对每个参数，将各链 ESS 相加（链间近似独立）。 */
function 计算ESS(各链样本, 维度) {
  const n = 各链样本[0] ? 各链样本[0].length : 0;
  const 最大滞后 = Math.min(Math.floor(n / 2), 500);
  const 结果 = [];
  for (let j = 0; j < 维度; j++) {
    let 总计 = 0;
    let 有效 = false;
    for (const 链 of 各链样本) {
      const ess = 单链ESS(链.map((v) => v[j]), 最大滞后);
      if (ess === null || !Number.isFinite(ess)) continue;
      有效 = true;
      总计 += ess;
    }
    结果.push(有效 ? 总计 : null);
  }
  return 结果;
}

function 轨迹摘要(样本, 维度) {
  if (!样本.length) return { min: null, max: null, mean: null };
  const min = new Array(维度).fill(Infinity);
  const max = new Array(维度).fill(-Infinity);
  const sum = new Array(维度).fill(0);
  for (const 点 of 样本) {
    for (let j = 0; j < 维度; j++) {
      if (点[j] < min[j]) min[j] = 点[j];
      if (点[j] > max[j]) max[j] = 点[j];
      sum[j] += 点[j];
    }
  }
  return {
    min,
    max,
    mean: sum.map((s) => s / 样本.length),
  };
}

function 失败(errors) {
  return {
    ok: false,
    schema: MCMC引擎schema,
    status: 'INVALID',
    errors,
    warnings: [],
    boundary: MCMC解释边界,
  };
}

/**
 * 通用随机游走 Metropolis MCMC。
 *
 * @param {object} 配置
 * @param {(theta:number[], names:string[]) => number} 配置.logPosterior
 *   必需。用户提供的对数后验，可未归一化；返回非有限值表示拒绝。
 * @param {number|number[]|number[][]} 配置.initial
 *   一维标量、单点，或每条链一个初始点。
 * @param {string[]} [配置.parameterNames] 参数名。
 * @param {number[]|number} 配置.proposalScale 每参数高斯步长，或统一标量。
 * @param {number} [配置.chains=4]
 * @param {number} [配置.iterations=5000] 每链总迭代数（含 burn-in）。
 * @param {number} [配置.burnIn=1000]
 * @param {number} [配置.thin=1]
 * @param {number} [配置.seed=20261030]
 * @param {[number,number]} [配置.targetAcceptance] 仅用于诊断提示。
 * @returns {object} 抽样、逐链诊断、合并后验摘要与解释边界。
 */
export function 运行MCMC(配置 = {}) {
  const 输入 = 配置 && typeof 配置 === 'object' ? 配置 : {};
  const errors = [];

  if (typeof 输入.logPosterior !== 'function') {
    errors.push('缺少必需的对数后验函数 logPosterior。');
  }

  const chains = 输入.chains === undefined ? 引擎默认配置.chains : 输入.chains;
  const iterations = 输入.iterations === undefined ? 引擎默认配置.iterations : 输入.iterations;
  const burnIn = 输入.burnIn === undefined ? 引擎默认配置.burnIn : 输入.burnIn;
  const thin = 输入.thin === undefined ? 引擎默认配置.thin : 输入.thin;
  const seed = 输入.seed === undefined ? 引擎默认配置.seed : 输入.seed;

  if (!Number.isInteger(chains) || chains < 1) {
    errors.push('chains 必须是大于等于 1 的整数。');
  }
  if (!Number.isInteger(iterations) || iterations < 1) {
    errors.push('iterations 必须是大于等于 1 的整数。');
  }
  if (!Number.isInteger(burnIn) || burnIn < 0) {
    errors.push('burnIn 必须是大于等于 0 的整数。');
  }
  if (!Number.isInteger(thin) || thin < 1) {
    errors.push('thin 必须是大于等于 1 的整数。');
  }
  if (!是有限数(seed)) {
    errors.push('seed 必须是有限数值。');
  }

  let targetAcceptance = null;
  if (输入.targetAcceptance !== undefined) {
    const t = 输入.targetAcceptance;
    if (!Array.isArray(t) || t.length !== 2 || !是有限数(t[0]) || !是有限数(t[1])
      || t[0] < 0 || t[1] > 1 || !(t[0] < t[1])) {
      errors.push('targetAcceptance 必须是 [下限, 上限] 且满足 0 <= 下限 < 上限 <= 1。');
    } else {
      targetAcceptance = [t[0], t[1]];
    }
  }

  // ----- 初始点解析与结构校验 -----
  const 有效链数 = Number.isInteger(chains) && chains >= 1 ? chains : null;
  let 各链初始 = null;
  // 接受三种形式：一维标量（等价于 [x]）、单点 number[]、每链一个点 number[][]。
  let 原始初始 = 输入.initial;
  if (是有限数(原始初始)) 原始初始 = [原始初始];
  if (!Array.isArray(原始初始) || 原始初始.length === 0) {
    errors.push('initial 必须是非空数组：单点 number[] 或每链一个点 number[][]。');
  } else if (Array.isArray(原始初始[0])) {
    各链初始 = 原始初始.map((p) => (Array.isArray(p) ? p.slice() : p));
    if (有效链数 !== null && 各链初始.length !== 有效链数) {
      errors.push(`initial 为每链一个点时必须包含 ${有效链数} 个点，当前为 ${各链初始.length} 个。`);
    }
  } else {
    const 单点 = 原始初始.slice();
    各链初始 = 有效链数 === null ? [单点] : Array.from({ length: 有效链数 }, () => 单点.slice());
  }

  let 维度 = null;
  if (各链初始) {
    const 首点 = 各链初始[0];
    if (!Array.isArray(首点) || 首点.length === 0) {
      errors.push('initial 的每个点必须是非空数值数组。');
    } else {
      维度 = 首点.length;
      for (let c = 0; c < 各链初始.length; c++) {
        const 点 = 各链初始[c];
        if (!Array.isArray(点) || 点.length !== 维度) {
          errors.push(`initial 第 ${c} 个点的维度与首个点不一致。`);
          continue;
        }
        if (!点.every(是有限数)) {
          errors.push(`initial 第 ${c} 个点包含非有限数值（如 NaN/Infinity）。`);
        }
      }
    }
  }

  // ----- 提议步长校验 -----
  let 步长 = null;
  if (维度 !== null) {
    if (Array.isArray(输入.proposalScale)) {
      if (输入.proposalScale.length !== 维度) {
        errors.push(`proposalScale 数组长度必须等于参数维度 ${维度}。`);
      } else if (!输入.proposalScale.every((v) => 是有限数(v) && v > 0)) {
        errors.push('proposalScale 数组的每个元素都必须是有限正数。');
      } else {
        步长 = 输入.proposalScale.slice();
      }
    } else if (是有限数(输入.proposalScale) && 输入.proposalScale > 0) {
      步长 = new Array(维度).fill(输入.proposalScale);
    } else {
      errors.push('proposalScale 必须是有限正数，或与参数维度一致的正数数组。');
    }
  }

  // ----- 保留样本数校验 -----
  let 保留数 = null;
  if (Number.isInteger(iterations) && Number.isInteger(burnIn) && Number.isInteger(thin)
    && iterations > 0 && burnIn >= 0 && thin >= 1) {
    if (burnIn >= iterations) {
      errors.push('burnIn 必须小于 iterations，否则没有可保留样本。');
    } else {
      保留数 = Math.ceil((iterations - burnIn) / thin);
      if (保留数 < 1) {
        errors.push('按 burnIn 与 thin 计算没有可保留样本。');
      }
    }
  }

  if (errors.length) return 失败(errors);

  const names = Array.isArray(输入.parameterNames)
    ? 输入.parameterNames.slice(0, 维度)
    : Array.from({ length: 维度 }, (_, i) => `参数${i + 1}`);
  if (names.length !== 维度) {
    return 失败([`parameterNames 长度必须等于参数维度 ${维度}。`]);
  }
  if (names.some((n) => typeof n !== 'string' || n.trim() === '')) {
    return 失败(['parameterNames 的每个元素必须是非空字符串。']);
  }

  // ----- 初始点对数后验校验 -----
  const 初始对数后验 = [];
  for (let c = 0; c < chains; c++) {
    let lp;
    try {
      lp = 输入.logPosterior(各链初始[c], names);
    } catch (err) {
      return 失败([`初始点 ${c} 的对数后验函数抛出错误：${err && err.message ? err.message : err}`]);
    }
    if (!是有限数(lp)) {
      return 失败([`初始点 ${c} 的对数后验不是有限数；ok 仅在初始点对数后验有限时为 true。`]);
    }
    初始对数后验.push(lp);
  }

  // ----- 逐链抽样 -----
  const 链记录 = [];
  let 非有限总数 = 0;
  for (let c = 0; c < chains; c++) {
    const rand = 创建模型随机数(链种子(seed, c), 'mcmc');
    let 当前 = 各链初始[c].slice();
    let 当前对数后验 = 初始对数后验[c];
    const 样本 = [];
    let 接受 = 0;
    let 非有限 = 0;

    for (let i = 0; i < iterations; i++) {
      const 提议 = new Array(维度);
      for (let j = 0; j < 维度; j++) {
        提议[j] = 当前[j] + 步长[j] * 正态(rand);
      }
      let 提议对数后验;
      try {
        提议对数后验 = 输入.logPosterior(提议, names);
      } catch {
        提议对数后验 = -Infinity;
      }
      if (!是有限数(提议对数后验)) {
        非有限++;
      } else {
        const 对数比 = 提议对数后验 - 当前对数后验;
        const 对数u = Math.log(rand());
        if (对数u < 对数比) {
          当前 = 提议;
          当前对数后验 = 提议对数后验;
          接受++;
        }
      }
      if (i >= burnIn && (i - burnIn) % thin === 0) {
        样本.push(当前.slice());
      }
    }

    非有限总数 += 非有限;
    链记录.push({
      chain: c,
      acceptance: 接受 / iterations,
      accepted: 接受,
      rejected_non_finite: 非有限,
      n_samples: 样本.length,
      samples: 样本,
      trace: 轨迹摘要(样本, 维度),
    });
  }

  const 各链样本 = 链记录.map((r) => r.samples);
  const 池化 = 链记录.flatMap((r) => r.samples);

  if (!池化.length) {
    return 失败(['没有可用的保留样本；请检查 iterations、burnIn、thin 与初始点。']);
  }

  // ----- 诊断 -----
  const acceptance = 链记录.map((r) => r.acceptance);
  const rhat = 计算Rhat(各链样本, 维度);
  const ess = 计算ESS(各链样本, 维度);

  const posterior = [];
  for (let j = 0; j < 维度; j++) {
    const 值 = 池化.map((点) => 点[j]);
    posterior.push({
      name: names[j],
      mean: 数组均值(值),
      sd: 样本方差(值),
      median: 分位数(值, 0.5),
      q025: 分位数(值, 0.025),
      q975: 分位数(值, 0.975),
    });
  }

  const warnings = [];
  if (chains < 2) {
    warnings.push('chains < 2：无法计算 Gelman–Rubin R-hat，多链收敛诊断不可用。');
  }
  for (let c = 0; c < chains; c++) {
    const a = acceptance[c];
    if (a < 0.05) {
      warnings.push(`链 ${c} 接受率 ${a.toFixed(4)} 低于 0.05，可能步长过大。`);
    } else if (a > 0.8) {
      warnings.push(`链 ${c} 接受率 ${a.toFixed(4)} 高于 0.8，可能步长过小。`);
    }
    if (targetAcceptance) {
      if (a < targetAcceptance[0] || a > targetAcceptance[1]) {
        warnings.push(`链 ${c} 接受率 ${a.toFixed(4)} 不在目标区间 [${targetAcceptance[0]}, ${targetAcceptance[1]}]。`);
      }
    }
  }
  for (let j = 0; j < 维度; j++) {
    if (rhat[j] !== null && Number.isFinite(rhat[j]) && rhat[j] > 1.1) {
      warnings.push(`参数 ${names[j]} 的 R-hat=${rhat[j].toFixed(4)} 高于 1.1，链间可能未收敛。`);
    }
    if (ess[j] !== null && Number.isFinite(ess[j]) && ess[j] < 400) {
      warnings.push(`参数 ${names[j]} 的 ESS=${Math.round(ess[j])} 低于 400，样本混合不足。`);
    }
  }
  if (非有限总数 > 0) {
    warnings.push(`共有 ${非有限总数} 次提议的对数后验非有限，已按拒绝处理。`);
  }
  if (rhat.some((r) => r === null)) {
    warnings.push('部分参数的 R-hat 无法计算（链内方差为 0 或样本不足）。');
  }

  return {
    ok: true,
    schema: MCMC引擎schema,
    status: 'COMPLETED',
    names,
    chains,
    iterations,
    burnIn,
    thin,
    seed,
    acceptance,
    rhat,
    ess,
    posterior,
    per_chain: 链记录,
    samples: 池化,
    warnings,
    boundary: MCMC解释边界,
  };
}

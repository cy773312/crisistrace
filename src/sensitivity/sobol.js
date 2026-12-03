/**
 * Sobol 全局敏感性分析
 *
 * 本模块包含两部分：
 * 1. 评估Sobol适用性：只做确定性条件检查，不计算指数（保守默认）。
 * 2. 运行Sobol分析：基于调用者提供的评估函数，用 Saltelli/Jansen 估计器
 *    计算一阶与总效应指数，并给出 bootstrap 区间和收敛诊断。
 *
 * 运行Sobol分析要求：输入独立（无联合分布且显式声明 assumed_independent）、
 * 有限边界、可逆变换的边际分布（uniform / truncated_normal / 带 ppf 的 beta）。
 * 随机模型可对每个设计点用多个模拟种子平均；指数条件于所用种子安排，
 * 不是现实因果贡献。
 */

import { 索博尔评估schema, 解释边界 } from '../monte_carlo/constants.js';
import { 验证设计 } from '../monte_carlo/design.js';
import { 创建随机数 } from '../logic/rng.js';
import { 正态CDF, 正态分位数 } from '../monte_carlo/distributions.js';
import { 规范基础种子, 参数种子, 模拟种子 } from '../monte_carlo/seeds.js';
import { 分位数 } from '../monte_carlo/statistics.js';

export const 索博尔分析schema = 'crisistrace-sobol/v1';

const 默认基础样本数N = 1024;
const 默认重复种子数 = 1;
const 默认自举次数 = 200;
const 自举种子偏移 = 777777;
const 支持边际分布 = Object.freeze(['uniform', 'truncated_normal', 'beta']);

/**
 * @param {Object} 场景
 * @param {Object} 设计输入
 * @param {Object} 选项 { 基础样本数N, 预算运行数, 输出连续, 固定模拟种子 }
 */
export function 评估Sobol适用性(场景, 设计输入, 选项 = {}) {
  const 验证 = 验证设计(设计输入, 场景);
  if (!验证.ok) {
    return {
      ok: false,
      schema: 索博尔评估schema,
      status: 'NOT_FEASIBLE',
      errors: 验证.errors,
      reasons: ['抽样设计无效。'],
      boundary: 解释边界,
    };
  }
  const 设计 = 验证.design;
  const 非固定 = 设计.parameters.filter((p) => p.distribution !== 'fixed');
  const k = 非固定.length;
  const N = Math.max(64, Math.round(Number(选项.基础样本数N) || 1024));
  const 所需运行数 = N * (2 * k + 2);
  const 预算原始 = 选项.预算运行数;
  const 预算 = 预算原始 === undefined || 预算原始 === null || String(预算原始).trim() === ''
    ? null
    : Number.isFinite(Number(预算原始))
      ? Math.max(0, Math.round(Number(预算原始)))
      : null;
  const 输出连续 = 选项.输出连续 === true;
  const 固定模拟种子 = 选项.固定模拟种子 === true;

  const 条件 = {
    independent_inputs: !设计.joint_distribution && !设计.correlation,
    dimension_at_most_5: k <= 5,
    finite_bounds: 非固定.every((p) => Number.isFinite(p.lower) && Number.isFinite(p.upper)),
    continuous_output: 输出连续,
    stochastic_model_seed_fixed: 固定模拟种子,
    budget_sufficient: 预算 === null ? null : 预算 >= 所需运行数,
  };
  const 原因 = [];
  if (!条件.independent_inputs) {
    原因.push('存在联合分布或参数相关结构；标准 Sobol 的独立输入假设不成立。');
  }
  if (!条件.dimension_at_most_5) {
    原因.push(`参数维度 k=${k} 超过建议的 5；应先做 Morris 筛选。`);
  }
  if (!条件.finite_bounds) {
    原因.push('存在无限边界参数；Sobol 需要明确的输入空间。');
  }
  if (!条件.continuous_output) {
    原因.push('未声明连续输出；二值结局的方差分解解释较弱。只有显式设置 输出连续=true 才视为满足。');
  }
  if (!条件.stochastic_model_seed_fixed) {
    原因.push('模型有内部随机性；Sobol 评估需要固定模拟种子或共同随机数，否则指数混入模型噪声。');
  } else {
    原因.push('固定模拟种子/CRN 只是必要条件，不是充分条件；Sobol 指数条件于该随机流，随机模型的期望输出通常需要重复平均或随机敏感性设计。');
  }
  if (条件.budget_sufficient === false) {
    原因.push(`预算 ${预算} 小于所需运行数 ${所需运行数}（N=${N}, k=${k}）。`);
  }
  if (条件.budget_sufficient === null) {
    原因.push(`未提供有效预算；至少需要 ${所需运行数} 次模型运行（N=${N}, k=${k}）。`);
  }
  if (k === 0) 原因.push('没有非固定参数。');

  let status = 'FEASIBLE_IN_PRINCIPLE';
  if (!条件.independent_inputs || !条件.finite_bounds || k === 0) {
    status = 'NOT_FEASIBLE';
  } else if (
    !条件.dimension_at_most_5
    || !条件.continuous_output
    || !条件.stochastic_model_seed_fixed
    || 条件.budget_sufficient !== true
  ) {
    status = 'CONDITIONAL';
  }

  return {
    ok: status === 'FEASIBLE_IN_PRINCIPLE',
    assessment_completed: true,
    schema: 索博尔评估schema,
    status,
    feasible_in_principle: status === 'FEASIBLE_IN_PRINCIPLE',
    k,
    N,
    required_runs: 所需运行数,
    budget: 预算,
    conditions: 条件,
    reasons: 原因,
    recommendations: [
      '先用 Morris 筛选降维；仅对少数参数做 Sobol。',
      '为每次模型评估固定模拟种子，或使用共同随机数。',
      '报告输入分布、变换方式和 Sobol 估计器；不要把指数解释为现实因果贡献。',
      '当前版本提供 Sobol 估计器；仍需收敛诊断、独立输入声明和种子稳定性检查。',
    ],
    warnings: [
      ...验证.warnings,
      '非均匀输入（截断正态/Beta）通常需要先变换到独立均匀空间；Sobol 指数解释的是变换后输入。',
    ],
    boundary: 解释边界,
  };
}

// ---------------------------------------------------------------------------
// 基于评估函数的 Sobol 方差分解
// ---------------------------------------------------------------------------

function 文本值(v) {
  return String(v ?? '').trim();
}

function 有限数值(v) {
  if (v === null || v === undefined) return null;
  if (typeof v === 'boolean' || typeof v === 'object' || typeof v === 'symbol') return null;
  if (typeof v === 'string' && v.trim() === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function Sobol参数键(参数) {
  return `${参数.scope === 'scenario' ? 'scenario' : 'actor'}:${参数.actor_id || ''}:${参数.name}`;
}

function Sobol边界说明() {
  return [
    ...解释边界,
    'Sobol 一阶/总效应指数是给定输入分布、模型结构和种子安排下的方差分解，不是现实因果贡献。',
    '指数只在研究者声明的参数分布与独立假设下成立；改变分布或独立性假设会改变指数。',
    'Saltelli/Jansen 估计器存在有限样本的蒙特卡洛误差；bootstrap 区间只描述该误差，不是现实事件置信区间。',
    '随机模型的指数条件于所用种子安排；重复种子平均降低但不消除模型内部随机性。',
    '一阶指数之和小于 1 通常表示存在交互作用；总效应在理想条件下不小于一阶指数。',
  ];
}

function Sobol失败(errors, warnings = []) {
  return {
    ok: false,
    schema: 索博尔分析schema,
    status: 'NOT_RUN',
    errors,
    warnings,
    boundary: Sobol边界说明(),
  };
}

function 规范Sobol参数(源参数, 序号, 错误) {
  const 源 = 源参数 && typeof 源参数 === 'object' ? 源参数 : {};
  const scope = 源.scope === 'scenario' ? 'scenario' : 'actor';
  const name = 文本值(源.name);
  const actor_id = scope === 'scenario' ? null : 文本值(源.actor_id);
  if (!name) 错误.push(`第 ${序号 + 1} 个参数缺少 name。`);
  const distribution = 文本值(源.distribution);
  if (!distribution) {
    错误.push(`参数 ${scope}:${actor_id || ''}:${name || `#${序号 + 1}`} 缺少 distribution 声明。`);
  }
  return {
    actor_id,
    scope,
    name,
    distribution,
    lower: 有限数值(源.lower),
    upper: 有限数值(源.upper),
    fixed_value: 有限数值(源.fixed_value),
    mean: 有限数值(源.mean),
    sd: 有限数值(源.sd),
    alpha: 有限数值(源.alpha),
    beta: 有限数值(源.beta),
    ppf: typeof 源.ppf === 'function' ? 源.ppf : null,
  };
}

function 验证Sobol设计(设计输入) {
  const 源 = 设计输入 && typeof 设计输入 === 'object' ? 设计输入 : {};
  const 错误 = [];
  const 警告 = [];
  const 参数源 = Array.isArray(源.parameters) ? 源.parameters : [];
  if (!参数源.length) {
    错误.push('抽样设计至少需要一个参数（parameters 不能为空）。');
  }
  if (源.joint_distribution) {
    错误.push('Sobol 分析要求输入参数独立；设计包含 joint_distribution，不适用。');
  }
  if (源.correlation) {
    错误.push('Sobol 分析要求输入参数独立；设计包含相关结构（correlation），不适用。');
  }
  if (源.sampling_strategy === 'lhs') {
    警告.push('Sobol 分析忽略抽样设计中的 LHS 设置；A/B 矩阵使用独立概率空间随机抽样。');
  }
  const parameters = 参数源.map((p, i) => 规范Sobol参数(p, i, 错误));
  const 已见键 = new Set();
  for (const p of parameters) {
    const key = Sobol参数键(p);
    if (已见键.has(key)) 错误.push(`重复的参数键：${key}`);
    已见键.add(key);
  }
  const 非固定参数 = parameters.filter((p) => p.distribution !== 'fixed');
  const k = 非固定参数.length;
  if (parameters.length && k === 0) {
    错误.push('没有非固定参数；Sobol 分析没有可分析对象。');
  }
  if (k > 0 && 源.independence_assumption !== 'assumed_independent') {
    错误.push('Sobol 要求显式独立输入：必须设置 independence_assumption=assumed_independent（不得默认独立或使用联合分布）。');
  }
  for (const p of 非固定参数) {
    const key = Sobol参数键(p);
    if (!支持边际分布.includes(p.distribution)) {
      错误.push(`参数 ${key} 使用不支持的分布 ${p.distribution || '(空)'}；Sobol 只支持 uniform / truncated_normal，或带 ppf 的 beta。`);
      continue;
    }
    if (!(Number.isFinite(p.lower) && Number.isFinite(p.upper) && p.upper > p.lower)) {
      错误.push(`参数 ${key} 需要有限且 upper > lower 的边界。`);
    }
    if (p.distribution === 'truncated_normal') {
      if (!Number.isFinite(p.mean)) 错误.push(`参数 ${key} 的截断正态需要有限 mean。`);
      if (!(Number.isFinite(p.sd) && p.sd > 0)) 错误.push(`参数 ${key} 的截断正态需要 sd > 0。`);
      if (Number.isFinite(p.mean) && Number.isFinite(p.lower) && Number.isFinite(p.upper)
        && (p.mean < p.lower || p.mean > p.upper)) {
        错误.push(`参数 ${key} 的截断正态 mean 必须落在边界内。`);
      }
    }
    if (p.distribution === 'beta') {
      if (!p.ppf) {
        错误.push(`参数 ${key} 是 beta 分布但未提供 ppf 函数；请提供 ppf(u)→[0,1] 分位数，或改用 uniform / truncated_normal。`);
      } else {
        try {
          const q = Number(p.ppf(0.5));
          if (!Number.isFinite(q)) {
            错误.push(`参数 ${key} 的 ppf 未返回有限分位数。`);
          }
        } catch (e) {
          错误.push(`参数 ${key} 的 ppf 调用失败：${e?.message || e}`);
        }
      }
    }
  }
  for (const p of parameters.filter((x) => x.distribution === 'fixed')) {
    if (!Number.isFinite(p.fixed_value)) {
      错误.push(`固定参数 ${Sobol参数键(p)} 缺少有限 fixed_value。`);
    }
  }
  return { ok: 错误.length === 0, errors: 错误, warnings: 警告, parameters, 非固定参数, k };
}

/** 把概率空间 u∈[0,1) 映射到声明边际分布的实际值。 */
function 逆变换(p, u) {
  const 概率 = Math.min(Math.max(Number(u) || 0, 0), 1 - Number.EPSILON);
  if (p.distribution === 'uniform') {
    return p.lower + 概率 * (p.upper - p.lower);
  }
  if (p.distribution === 'truncated_normal') {
    const a = (p.lower - p.mean) / p.sd;
    const b = (p.upper - p.mean) / p.sd;
    const pa = 正态CDF(a);
    const pb = 正态CDF(b);
    const q = pa + 概率 * (pb - pa);
    const x = p.mean + p.sd * 正态分位数(Math.min(Math.max(q, 1e-15), 1 - 1e-15));
    return Math.min(Math.max(x, p.lower), p.upper);
  }
  if (p.distribution === 'beta') {
    const q = Number(p.ppf(概率));
    const 标准 = Math.min(Math.max(Number.isFinite(q) ? q : 0.5, 0), 1);
    return p.lower + 标准 * (p.upper - p.lower);
  }
  return p.fixed_value;
}

function 采样标准矩阵(非固定参数, N, rand) {
  const 矩阵 = new Array(N);
  for (let i = 0; i < N; i += 1) {
    const 行 = new Array(非固定参数.length);
    for (let j = 0; j < 非固定参数.length; j += 1) {
      行[j] = 逆变换(非固定参数[j], rand());
    }
    矩阵[i] = 行;
  }
  return 矩阵;
}

function 组装参数值(全部参数, 非固定参数, 非固定值行) {
  let j = 0;
  const 结果 = new Array(全部参数.length);
  for (let i = 0; i < 全部参数.length; i += 1) {
    const p = 全部参数[i];
    if (p.distribution === 'fixed') {
      结果[i] = { name: p.name, actor_id: p.actor_id, scope: p.scope, value: p.fixed_value };
    } else {
      结果[i] = { name: p.name, actor_id: p.actor_id, scope: p.scope, value: 非固定值行[j] };
      j += 1;
    }
  }
  return 结果;
}

/** 合并 A/B 输出的样本方差（分母 2m−1）。 */
function 计算组合方差(fA, fB, m) {
  const n = 2 * m;
  if (n < 2) return 0;
  let 和 = 0;
  for (let i = 0; i < m; i += 1) 和 += fA[i] + fB[i];
  const 均值 = 和 / n;
  let 平方和 = 0;
  for (let i = 0; i < m; i += 1) {
    平方和 += (fA[i] - 均值) ** 2 + (fB[i] - 均值) ** 2;
  }
  return 平方和 / (n - 1);
}

/**
 * Saltelli 一阶估计器与 Jansen 总效应估计器。
 * 一阶： (1/N) Σ f(B)(f(AB_i)-f(A)) / Var
 * 总效应：(1/(2N)) Σ (f(A)-f(AB_i))^2 / Var
 */
function 计算Sobol指数(fA, fB, fAB, k, m) {
  const 方差 = 计算组合方差(fA, fB, m);
  const 一阶 = new Array(k).fill(null);
  const 总效应 = new Array(k).fill(null);
  if (!(方差 > 0) || !Number.isFinite(方差)) {
    return { 方差, 一阶, 总效应 };
  }
  for (let j = 0; j < k; j += 1) {
    const ab = fAB[j];
    let 一阶和 = 0;
    let 总效应和 = 0;
    for (let i = 0; i < m; i += 1) {
      const 差 = ab[i] - fA[i];
      一阶和 += fB[i] * 差;
      总效应和 += 差 * 差;
    }
    一阶[j] = (一阶和 / m) / 方差;
    总效应[j] = (总效应和 / (2 * m)) / 方差;
  }
  return { 方差, 一阶, 总效应 };
}

function 收敛诊断(points) {
  if (points.length < 2) {
    return {
      points,
      converged: false,
      max_relative_change: null,
      note: '样本量不足以形成收敛诊断（至少需要两个前缀样本）。',
    };
  }
  const 相对变化 = [];
  let 符号翻转 = false;
  for (const 字段 of ['first_order', 'total_effect']) {
    const 参数数 = points[0][字段]?.length || 0;
    for (let j = 0; j < 参数数; j += 1) {
      const 序列 = points.map((p) => Number(p[字段][j]?.estimate));
      for (let t = 1; t < 序列.length; t += 1) {
        const 前 = 序列[t - 1];
        const 后 = 序列[t];
        if (!Number.isFinite(前) || !Number.isFinite(后)) {
          相对变化.push(Infinity);
          continue;
        }
        if (Math.abs(前) > 1e-6 && Math.abs(后) > 1e-6 && Math.sign(前) !== Math.sign(后)) {
          符号翻转 = true;
        }
        相对变化.push(Math.abs(后 - 前) / Math.max(Math.abs(前), 1e-9));
      }
    }
  }
  const 最大相对变化 = 相对变化.length ? Math.max(...相对变化) : null;
  const converged = 最大相对变化 !== null
    && Number.isFinite(最大相对变化)
    && 最大相对变化 < 0.1
    && !符号翻转;
  return {
    points,
    converged,
    max_relative_change: 最大相对变化,
    note: converged
      ? '启发式诊断：前缀样本的指数最大相对变化 < 0.1 且无符号翻转；这不是统计收敛保证。'
      : '启发式诊断：前缀样本的指数变化较大或出现符号翻转；考虑提高 N 或先用 Morris 筛选。',
  };
}

/**
 * 运行 Sobol 方差分解。
 *
 * @param {(paramValues: Array<{name:string, actor_id:string|null, scope:string, value:number}>, seed:number) => number} 评估函数
 *   接收一组参数值与模拟种子，返回有限数。固定参数也会传入。
 * @param {Object} 设计 抽样设计：parameters、joint_distribution、independence_assumption 等。
 * @param {Object} 选项
 *   { 基础样本数N=1024, 种子=20261030, 输出连续=true, 重复种子数=1,
 *     bootstrap=200, bootstrap_seed=种子+777777 }
 * @returns {Object} ok / schema / status / N / k / replications / seed / cost /
 *   first_order / total_effect / convergence / warnings / boundary
 */
export function 运行Sobol分析(评估函数, 设计, 选项 = {}) {
  const 警告 = [];
  if (typeof 评估函数 !== 'function') {
    return Sobol失败(['评估函数必须是函数：评估函数(paramValues, seed) → 有限数。']);
  }
  const 设计验证 = 验证Sobol设计(设计);
  警告.push(...设计验证.warnings);
  if (!设计验证.ok) {
    return Sobol失败(设计验证.errors, 警告);
  }
  const { parameters: 全部参数, 非固定参数, k } = 设计验证;

  const N原始 = Number(选项.基础样本数N);
  const N = Number.isFinite(N原始) && N原始 > 0
    ? Math.max(16, Math.round(N原始))
    : 默认基础样本数N;
  const 基础种子 = 规范基础种子(选项.种子);
  const 重复种子数 = Number.isFinite(Number(选项.重复种子数))
    ? Math.min(1000, Math.max(1, Math.round(Number(选项.重复种子数))))
    : 默认重复种子数;
  const 输出连续 = 选项.输出连续 === true;
  const 自举次数 = Number.isFinite(Number(选项.bootstrap))
    ? Math.max(0, Math.min(10000, Math.round(Number(选项.bootstrap))))
    : 默认自举次数;
  const 自举种子 = 规范基础种子(
    选项.bootstrap_seed !== undefined && 选项.bootstrap_seed !== null
      ? 选项.bootstrap_seed
      : 基础种子 + 自举种子偏移,
  );

  const 重复种子列表 = Array.from(
    { length: 重复种子数 },
    (_, r) => 模拟种子(基础种子, r),
  );

  // A/B 矩阵使用独立概率空间随机流；参数流与模拟流使用不相交种子域。
  const A = 采样标准矩阵(非固定参数, N, 创建随机数(参数种子(基础种子, 0)));
  const B = 采样标准矩阵(非固定参数, N, 创建随机数(参数种子(基础种子, 1)));

  const fA = new Array(N);
  const fB = new Array(N);
  const fAB = Array.from({ length: k }, () => new Array(N));

  const 评估一次 = (非固定值行, 标签, 行号) => {
    let 和 = 0;
    for (const 种子 of 重复种子列表) {
      const 参数值 = 组装参数值(全部参数, 非固定参数, 非固定值行);
      let y;
      try {
        y = Number(评估函数(参数值, 种子));
      } catch (e) {
        return { ok: false, error: `${标签} 第 ${行号 + 1} 行评估抛出异常：${e?.message || e}` };
      }
      if (!Number.isFinite(y)) {
        return { ok: false, error: `${标签} 第 ${行号 + 1} 行评估返回非有限值（${y}）；评估函数必须返回有限数。` };
      }
      和 += y;
    }
    return { ok: true, value: 和 / 重复种子列表.length };
  };

  for (let i = 0; i < N; i += 1) {
    const a结果 = 评估一次(A[i], 'A', i);
    if (!a结果.ok) return Sobol失败([a结果.error], 警告);
    fA[i] = a结果.value;
    const b结果 = 评估一次(B[i], 'B', i);
    if (!b结果.ok) return Sobol失败([b结果.error], 警告);
    fB[i] = b结果.value;
    for (let j = 0; j < k; j += 1) {
      const 行 = A[i].slice();
      行[j] = B[i][j];
      const ab结果 = 评估一次(行, `AB_${Sobol参数键(非固定参数[j])}`, i);
      if (!ab结果.ok) return Sobol失败([ab结果.error], 警告);
      fAB[j][i] = ab结果.value;
    }
  }

  const 全量 = 计算Sobol指数(fA, fB, fAB, k, N);
  if (!(全量.方差 > 0) || !Number.isFinite(全量.方差)) {
    return Sobol失败(['模型输出方差为零或非有限；Sobol 指数无定义。'], 警告);
  }

  // 按行有放回自举，重算方差与指数，取 2.5% / 97.5% 分位数。
  let 自举一阶 = 非固定参数.map(() => null);
  let 自举总效应 = 非固定参数.map(() => null);
  let 自举有效次数 = 0;
  if (自举次数 > 0 && N >= 2) {
    const 随机自举 = 创建随机数(自举种子);
    const 样本一阶 = Array.from({ length: k }, () => []);
    const 样本总效应 = Array.from({ length: k }, () => []);
    const 索引 = new Int32Array(N);
    for (let b = 0; b < 自举次数; b += 1) {
      for (let i = 0; i < N; i += 1) {
        索引[i] = Math.min(N - 1, Math.floor(随机自举() * N));
      }
      let 和 = 0;
      for (let i = 0; i < N; i += 1) 和 += fA[索引[i]] + fB[索引[i]];
      const 均值 = 和 / (2 * N);
      let 平方和 = 0;
      for (let i = 0; i < N; i += 1) {
        const a偏差 = fA[索引[i]] - 均值;
        const b偏差 = fB[索引[i]] - 均值;
        平方和 += a偏差 * a偏差 + b偏差 * b偏差;
      }
      const 方差 = 平方和 / (2 * N - 1);
      if (!(方差 > 0) || !Number.isFinite(方差)) continue;
      for (let j = 0; j < k; j += 1) {
        let 一阶和 = 0;
        let 总效应和 = 0;
        const ab = fAB[j];
        for (let i = 0; i < N; i += 1) {
          const 行 = 索引[i];
          const 差 = ab[行] - fA[行];
          一阶和 += fB[行] * 差;
          总效应和 += 差 * 差;
        }
        样本一阶[j].push((一阶和 / N) / 方差);
        样本总效应[j].push((总效应和 / (2 * N)) / 方差);
      }
      自举有效次数 += 1;
    }
    自举一阶 = 样本一阶.map((样本) => (样本.length
      ? { 下限: 分位数(样本, 0.025), 上限: 分位数(样本, 0.975) }
      : null));
    自举总效应 = 样本总效应.map((样本) => (样本.length
      ? { 下限: 分位数(样本, 0.025), 上限: 分位数(样本, 0.975) }
      : null));
  }

  const 收敛样本 = Array.from(new Set([
    Math.round(N / 4),
    Math.round(N / 2),
    Math.round((3 * N) / 4),
    N,
  ].filter((m) => m >= 2 && m <= N))).sort((a, b) => a - b);
  const 收敛点 = 收敛样本.map((m) => {
    const r = m === N ? 全量 : 计算Sobol指数(fA, fB, fAB, k, m);
    return {
      sample_size: m,
      variance: r.方差,
      first_order: 非固定参数.map((p, j) => ({
        key: Sobol参数键(p),
        name: p.name,
        estimate: r.一阶[j],
      })),
      total_effect: 非固定参数.map((p, j) => ({
        key: Sobol参数键(p),
        name: p.name,
        estimate: r.总效应[j],
      })),
    };
  });
  const 收敛 = 收敛诊断(收敛点);

  if (N < 256) 警告.push(`基础样本数 N=${N} 较小；Sobol 估计和 bootstrap 区间可能不稳定。`);
  if (k > 5) 警告.push(`参数维度 k=${k} 较大；考虑先用 Morris 筛选降维。`);
  if (!输出连续) 警告.push('未声明连续输出；二值/离散结局的方差分解解释较弱。');
  if (重复种子数 === 1) {
    警告.push('重复种子数为 1：若模型含内部随机性，指数只条件于该单一随机流；随机模型建议提高重复种子数。');
  } else {
    警告.push(`重复种子数为 ${重复种子数}：每个设计点用 ${重复种子数} 个模拟种子平均；指数条件于该种子安排。`);
  }
  警告.push('Sobol 指数是给定设计下的方差分解，不表示现实因果贡献。');
  if (非固定参数.some((p) => p.distribution === 'beta')) {
    警告.push('Beta 参数通过调用者提供的 ppf 逆变换；约定 ppf 返回 [0,1] 标准 Beta 分位数，再线性映射到 [lower, upper]。');
  }
  if (非固定参数.some((p) => p.distribution === 'truncated_normal')) {
    警告.push('截断正态参数通过逆 CDF 映射；指数解释的是声明分布下的方差贡献。');
  }
  if (自举次数 > 0 && 自举有效次数 < 自举次数) {
    警告.push(`bootstrap 有 ${自举次数 - 自举有效次数} 次重采样因方差为零或非有限被跳过。`);
  }

  return {
    ok: true,
    schema: 索博尔分析schema,
    status: 'COMPLETED',
    N,
    k,
    replications: 重复种子数,
    seed: 基础种子,
    cost: N * (2 * k + 2) * 重复种子数,
    variance: 全量.方差,
    first_order: 非固定参数.map((p, j) => ({
      key: Sobol参数键(p),
      name: p.name,
      actor_id: p.actor_id,
      scope: p.scope,
      estimate: 全量.一阶[j],
      ci95: 自举一阶[j],
    })),
    total_effect: 非固定参数.map((p, j) => ({
      key: Sobol参数键(p),
      name: p.name,
      actor_id: p.actor_id,
      scope: p.scope,
      estimate: 全量.总效应[j],
      ci95: 自举总效应[j],
    })),
    convergence: 收敛,
    bootstrap: {
      iterations: 自举次数,
      valid_iterations: 自举有效次数,
      seed: 自举种子,
      method: 'percentile_bootstrap',
    },
    warnings: 警告,
    boundary: Sobol边界说明(),
  };
}

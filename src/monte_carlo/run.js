/**
 * 参数蒙特卡洛运行器（纯函数）
 *
 * 与旧实现分开：这里显式记录参数分布、边界、抽样策略、参数种子、
 * 模拟种子和统计量。旧实现的“正态抽样后硬截断”只作为审计对象保留。
 */

import { 运行推演 } from '../logic/simulation.js';
import { 取整 } from '../logic/rng.js';
import { 创建模型随机数 } from '../logic/rngFactory.js';
import {
  蒙特卡洛schema,
  不确定性分解schema,
  稳定性schema,
  解释边界,
} from './constants.js';
import {
  验证设计,
  规范化设计,
  构建固定设计,
  应用参数值,
  创建参数采样器,
  相关结构抽样,
} from './design.js';
import { 按分布抽样, 加权抽样 } from './distributions.js';
import {
  规范基础种子,
  参数种子,
  模拟种子,
  种子说明,
} from './seeds.js';
import { 汇总模拟 } from './statistics.js';

function 次数规范(值, 默认值 = 200) {
  const n = Number(值);
  if (!Number.isFinite(n)) return 默认值;
  return Math.max(10, Math.min(5000, Math.round(n)));
}

function 抽样一组(设计, rand) {
  if (设计.joint_distribution) {
    const 情景 = 设计.joint_distribution.scenarios;
    const 索引 = 加权抽样(rand, 情景.map((s) => s.weight));
    return {
      scenario_id: 情景[索引]?.scenario_id || null,
      label: 情景[索引]?.label || null,
      values: (情景[索引]?.values || []).map((v) => ({ ...v })),
    };
  }
  if (设计.correlation) {
    const 结果 = 相关结构抽样(设计, rand);
    return { values: 结果.values, errors: 结果.errors };
  }
  return {
    values: 设计.parameters.map((p) => ({
      actor_id: p.actor_id,
      scope: p.scope,
      name: p.name,
      value: 按分布抽样(rand, p),
    })),
  };
}

function 升级回合比例(记录) {
  const 回合 = 记录?.回合 || [];
  if (!回合.length) return null;
  const 数 = 回合.filter((t) => Number(t?.攻击性?.最高) >= 0.62 && Number(t?.攻击性?.平均) >= 0.5).length;
  return 数 / 回合.length;
}

function 摘要(记录, i, 参数组, 参数种子值, 模拟种子值, 参数矩阵种子 = null, 参数行 = null) {
  return {
    序号: i + 1,
    参数种子: 参数种子值,
    参数矩阵种子,
    参数行,
    模拟种子: 模拟种子值,
    参数情景: 参数组.scenario_id || null,
    参数: 参数组.values,
    结局: 记录.结局.标签,
    最终紧张度: 记录.结局.最终紧张度,
    峰值紧张度: 记录.结局.峰值紧张度,
    回合数: 记录.回合.length,
    升级回合比例: 升级回合比例(记录),
  };
}

function 计算性能(start) {
  const 结束 = typeof performance !== 'undefined' && performance.now
    ? performance.now()
    : Date.now();
  return {
    wall_time_ms: 取整(结束 - start, 2),
    heap_used_bytes:
      typeof process !== 'undefined' && typeof process.memoryUsage === 'function'
        ? process.memoryUsage().heapUsed
        : null,
  };
}

/**
 * 运行参数蒙特卡洛。
 * @param {Object} 场景
 * @param {Object} 设计输入 抽样设计
 * @param {Object} 选项 { 次数, 种子, 固定模拟种子, 保留轨迹, bootstrap_iterations, bootstrap_seed }
 */
export function 运行参数蒙特卡洛(场景, 设计输入, 选项 = {}) {
  const 验证 = 验证设计(设计输入, 场景);
  if (!验证.ok) {
    return {
      ok: false,
      schema: 蒙特卡洛schema,
      errors: 验证.errors,
      warnings: 验证.warnings,
      design: 验证.design,
      simulations: [],
      statistics: null,
      boundary: 解释边界,
    };
  }
  const 设计 = 验证.design;
  const n = 次数规范(选项.次数);
  const 基础种子 = 规范基础种子(选项.种子);
  const 固定模拟 = 选项.固定模拟种子 === true;
  const 生成轨迹 = 选项.保留轨迹 !== false;
  const 种子冲突 = [];
  if (!固定模拟 && 设计.sampling_strategy !== 'lhs') {
    // Parameter and simulation streams use overlapping integer ranges for
    // large n. Detect collisions and report them instead of claiming that the
    // seed domains are disjoint for every repetition count.
    const 参数种子集合 = new Set();
    for (let i = 0; i < n; i += 1) 参数种子集合.add(参数种子(基础种子, i));
    for (let i = 0; i < n; i += 1) {
      const sim = 模拟种子(基础种子, i);
      if (参数种子集合.has(sim)) 种子冲突.push({ simulation_index: i, seed: sim });
    }
  }
  const start = typeof performance !== 'undefined' && performance.now
    ? performance.now()
    : Date.now();

  let 矩阵 = null;
  const 采样警告 = [];
  if (设计.sampling_strategy === 'lhs') {
    const 采样器 = 创建参数采样器(设计, n, 参数种子(基础种子, 0));
    矩阵 = 采样器.全部();
    采样警告.push(...采样器.警告);
  }

  const 模型选项 = {
    最大回合: 选项.最大回合,
    温度: 选项.温度,
    学习率: 选项.学习率,
    初始紧张度: 选项.初始紧张度,
    初始合作度: 选项.初始合作度,
    信息模式: 选项.信息模式,
    信念更新模式: 选项.信念更新模式,
    信任模式: 选项.信任模式,
    结局阈值: 选项.结局阈值,
  };
  // 设计中的场景参数优先于同名运行选项；结构选项（如信息模式）不受影响。
  for (const p of 设计.parameters) {
    if (p.scope === 'scenario') delete 模型选项[p.name];
  }

  const simulations = [];
  const 轨迹 = [];
  for (let i = 0; i < n; i += 1) {
    const 参数组 = 矩阵
      ? 矩阵[i]
      : (() => {
          const rand = 创建模型随机数(参数种子(基础种子, i), 'parameter');
          return 抽样一组(设计, rand);
        })();
    if (参数组.errors?.length) {
      return {
        ok: false,
        schema: 蒙特卡洛schema,
        errors: 参数组.errors,
        warnings: 验证.warnings,
        design: 设计,
        simulations: [],
        statistics: null,
        boundary: 解释边界,
      };
    }
    const 应用 = 应用参数值(场景, 参数组.values);
    if (!应用.ok) {
      return {
        ok: false,
        schema: 蒙特卡洛schema,
        errors: 应用.errors,
        warnings: 验证.warnings,
        design: 设计,
        simulations: [],
        statistics: null,
        boundary: 解释边界,
      };
    }
    const 模拟种子值 = 固定模拟 ? 基础种子 : 模拟种子(基础种子, i);
    const 记录 = 运行推演(应用.场景, {
      ...模型选项,
      种子: 模拟种子值,
      追踪: false,
    });
    simulations.push(摘要(
      记录,
      i,
      参数组,
      矩阵 ? null : 参数种子(基础种子, i),
      模拟种子值,
      矩阵 ? 参数种子(基础种子, 0) : null,
      矩阵 ? i : null,
    ));
    if (生成轨迹 && i < 30) {
      轨迹.push(记录.回合.map((t) => t.紧张度));
    }
  }

  const 统计 = 汇总模拟(simulations, 选项);
  const 性能 = start ? 计算性能(start) : null;
  return {
    ok: true,
    schema: 蒙特卡洛schema,
    design: 设计,
    n,
    seed: 基础种子,
    sampling_strategy: 设计.sampling_strategy,
    固定模拟种子: 固定模拟,
    模型选项: { ...模型选项 },
    参数种子安排: 设计.sampling_strategy === 'lhs'
      ? `LHS matrix from base seed ${参数种子(基础种子, 0)}`
      : 种子说明.参数流,
    模拟种子安排: 固定模拟
      ? `All replications use base seed ${基础种子}`
      : 种子说明.模拟流,
    simulations,
    statistics: 统计,
    trajectories: 轨迹,
    performance: 性能,
    warnings: [
      ...验证.warnings,
      ...采样警告,
      ...(统计.警告 || []),
      ...(种子冲突.length
        ? [`Seed-domain collision: ${种子冲突.length} simulation seed(s) equal a parameter seed (first: simulation #${种子冲突[0].simulation_index + 1}, seed ${种子冲突[0].seed}). Treat the two streams as not independent for this n.`]
        : []),
    ],
    boundary: 解释边界,
  };
}

/** 固定参数蒙特卡洛：只保留模型内部随机性。 */
export function 运行固定参数蒙特卡洛(场景, 选项 = {}) {
  const 设计 = 选项.设计 || 构建固定设计(场景);
  return 运行参数蒙特卡洛(场景, 设计, 选项);
}

/** 从设计的中位/固定值构建固定基线，避免用场景默认值混淆参数效应。 */
function 设计固定基线(设计, 场景) {
  if (!设计.parameters.length) return 构建固定设计(场景);
  const parameters = 设计.parameters.map((p) => ({
    ...p,
    distribution: 'fixed',
    fixed_value: p.distribution === 'fixed'
      ? p.fixed_value
      : p.distribution === 'uniform'
        ? (p.lower + p.upper) / 2
        : (p.mean ?? p.fixed_value),
  }));
  return 规范化设计({
    parameters,
    description: 'Fixed baseline derived from the design central values.',
  }, 场景);
}

/**
 * 不确定性分解：分别控制模型内部随机性和参数不确定性。
 * 结果是描述性对比，不是正式的方差分解。
 */
export function 运行不确定性分解(场景, 设计输入, 选项 = {}) {
  const 验证 = 验证设计(设计输入, 场景);
  if (!验证.ok) {
    return {
      ok: false,
      schema: 不确定性分解schema,
      errors: 验证.errors,
      warnings: 验证.warnings,
      components: null,
      boundary: 解释边界,
    };
  }
  const 设计 = 验证.design;
  const 固定 = 设计固定基线(设计, 场景);
  const n = 次数规范(选项.次数, 200);
  const 基础种子 = 规范基础种子(选项.种子);
  const 共同 = {
    次数: n,
    种子: 基础种子,
    保留轨迹: false,
    bootstrap_iterations: 选项.bootstrap_iterations,
    bootstrap_seed: 选项.bootstrap_seed,
  };

  const 有参数不确定性 = 设计.parameters.some((p) => p.distribution !== 'fixed');
  const 模型内 = 运行参数蒙特卡洛(场景, 固定, { ...共同 });
  const 参数 = 有参数不确定性
    ? 运行参数蒙特卡洛(场景, 设计, { ...共同, 固定模拟种子: true })
    : 模型内;
  const 总 = 运行参数蒙特卡洛(场景, 设计, { ...共同, 固定模拟种子: false });

  const 组件摘要 = (r, label) => r.ok
    ? {
        label,
        n: r.n,
        模拟升级频率: r.statistics.模拟升级频率,
        最终紧张度: r.statistics.最终紧张度,
        峰值紧张度: r.statistics.峰值紧张度,
        回合数: r.statistics.回合数,
        performance: r.performance,
      }
    : { n: 0, error: r.errors };

  const 对比 = {
    模型内最终紧张度SD: 模型内.ok ? 模型内.statistics.最终紧张度.sd : null,
    参数最终紧张度SD: 参数.ok ? 参数.statistics.最终紧张度.sd : null,
    总最终紧张度SD: 总.ok ? 总.statistics.最终紧张度.sd : null,
    模型内升级频率: 模型内.ok ? 模型内.statistics.模拟升级频率.proportion : null,
    参数升级频率: 参数.ok ? 参数.statistics.模拟升级频率.proportion : null,
    总升级频率: 总.ok ? 总.statistics.模拟升级频率.proportion : null,
    说明:
      '这些是描述性对比。连续指标的方差在独立且近似可加时才可能近似分解；二项比例不做方差相加。蒙特卡洛标准误另行报告。',
    参数组件说明:
      '“参数”组件固定模拟种子，因此条件于一条随机流，不是对模型内部随机性取平均后的边缘参数不确定性。若需边缘化模型噪声，应对多个模拟种子重复参数抽样。',
  };

  const 警告 = [
    ...(参数.ok && !设计.parameters.some((p) => p.distribution !== 'fixed')
      ? ['抽样设计没有非固定参数；参数不确定性组件与模型内随机性组件相同。']
      : []),
    ...(有参数不确定性
      ? ['“参数”组件条件于一条固定模拟流（固定种子），不是对模型噪声取平均后的边缘参数不确定性。']
      : []),
    ...(模型内.warnings || []),
    ...(参数.warnings || []),
    ...(总.warnings || []),
  ];

  return {
    ok: 模型内.ok && 参数.ok && 总.ok,
    schema: 不确定性分解schema,
    design: 设计,
    n,
    seed: 基础种子,
    components: {
      模型内: 组件摘要(模型内, 'Model-internal stochasticity'),
      参数: 组件摘要(参数, 'Parameter variation (one fixed simulation seed)'),
      总: 组件摘要(总, 'Total'),
    },
    comparisons: 对比,
    warnings: 警告,
    boundary: 解释边界,
  };
}

/**
 * 结构情景比较：不同信息结构、更新规则、结局阈值等。
 * 每个情景可以有自己的抽样设计；默认使用固定设计。
 */
export function 运行结构情景比较(场景, 情景列表, 选项 = {}) {
  const 列表 = Array.isArray(情景列表) ? 情景列表 : [];
  if (!列表.length) {
    return {
      ok: false,
      n: 次数规范(选项.次数, 200),
      seed: 规范基础种子(选项.种子),
      scenarios: [],
      errors: ['结构情景比较至少需要一个情景'],
      warnings: ['没有提供结构情景。'],
      boundary: 解释边界,
    };
  }
  const n = 次数规范(选项.次数, 200);
  const 基础种子 = 规范基础种子(选项.种子);
  const 结果 = [];
  for (const 情景 of 列表) {
    const 设计 = 情景?.设计 || 构建固定设计(场景);
    const 运行 = 运行参数蒙特卡洛(场景, 设计, {
      ...选项,
      ...(情景?.options || {}),
      次数: n,
      种子: 基础种子,
    });
    结果.push({
      scenario_id: 情景?.id || 情景?.scenario_id || null,
      label: 情景?.label || 情景?.id || null,
      options: 情景?.options || {},
      ok: 运行.ok,
      statistics: 运行.ok ? 运行.statistics : null,
      errors: 运行.ok ? [] : 运行.errors,
    });
  }
  return {
    ok: 结果.every((r) => r.ok),
    n,
    seed: 基础种子,
    scenarios: 结果,
    warnings: [
      '结构情景比较描述的是模型设定之间的差异；它不把结构差异识别为现实因果效应。',
      ...(结果.some((r) => !r.ok) ? ['至少一个结构情景运行失败。'] : []),
    ],
    boundary: 解释边界,
  };
}

/**
 * 抽样稳定性：不同重复次数下的估计与 MCSE；并给出目标 MCSE 的建议样本量。
 */
export function 运行稳定性分析(场景, 设计输入, 选项 = {}) {
  const 验证 = 验证设计(设计输入, 场景);
  if (!验证.ok) {
    return {
      ok: false,
      schema: 稳定性schema,
      errors: 验证.errors,
      warnings: 验证.warnings,
      points: [],
      skipped: [],
      boundary: 解释边界,
    };
  }
  const 设计 = 验证.design;
  const 次数列表 = Array.isArray(选项.次数列表) && 选项.次数列表.length
    ? 选项.次数列表.map((x) => 次数规范(x, 50)).sort((a, b) => a - b)
    : [50, 100, 200, 400];
  const 基础种子 = 规范基础种子(选项.种子);
  const 目标相对MCSE = Number.isFinite(Number(选项.目标相对MCSE))
    ? Math.max(0.01, Math.min(1, Number(选项.目标相对MCSE)))
    : 0.1;

  const points = [];
  const skipped = [];
  for (const n of 次数列表) {
    const r = 运行参数蒙特卡洛(场景, 设计, {
      ...选项,
      次数: n,
      种子: 基础种子,
      保留轨迹: false,
    });
    if (!r.ok) {
      skipped.push({ n, errors: r.errors || [] });
      continue;
    }
    const p = r.statistics.模拟升级频率.proportion;
    const pMcse = r.statistics.模拟升级频率.monte_carlo_standard_error;
    const mean = r.statistics.最终紧张度.mean;
    const meanMcse = r.statistics.最终紧张度.standard_error;
    points.push({
      n,
      模拟升级频率: p,
      升级频率MCSE: pMcse,
      升级频率相对MCSE: p && p > 0 ? pMcse / p : null,
      最终紧张度均值: mean,
      最终紧张度MCSE: meanMcse,
      最终紧张度相对MCSE: mean && mean !== 0 ? meanMcse / Math.abs(mean) : null,
    });
  }

  let 建议 = null;
  const pilot = points[0];
  if (pilot) {
    const p = pilot.模拟升级频率;
    const s = pilot.最终紧张度均值 === null ? null : (pilot.最终紧张度MCSE * Math.sqrt(pilot.n));
    const 目标比例MCSE = p ? p * 目标相对MCSE : null;
    const 目标均值MCSE = pilot.最终紧张度均值 !== null
      ? Math.abs(pilot.最终紧张度均值) * 目标相对MCSE
      : null;
    建议 = {
      目标相对MCSE,
      比例所需n: p && 目标比例MCSE && 目标比例MCSE > 0
        ? Math.ceil((p * (1 - p)) / (目标比例MCSE ** 2))
        : null,
      均值所需n: s !== null && 目标均值MCSE && 目标均值MCSE > 0
        ? Math.ceil((s / 目标均值MCSE) ** 2)
        : null,
      说明:
        '建议样本量基于初始点的比例/标准差估计，并假设目标 MCSE 是绝对或相对精度。它不保证低频结局的区间足够窄。',
    };
  }

  return {
    ok: points.length > 0,
    schema: 稳定性schema,
    design: 设计,
    seed: 基础种子,
    target_relative_mcse: 目标相对MCSE,
    points,
    skipped,
    recommendation: 建议,
    warnings: [
      '固定 1000 或 10000 次不自动充分；是否足够取决于目标统计量和所需精度。',
      ...(skipped.length
        ? [`有 ${skipped.length} 个重复次数运行失败并被跳过：${skipped.map((x) => x.n).join(', ')}`]
        : []),
      ...(points.some((x) => x.模拟升级频率 !== null && x.模拟升级频率 < 0.05)
        ? ['存在低频结局；需要更多重复或明确报告区间宽度。']
        : []),
    ],
    boundary: 解释边界,
  };
}

/** 返回旧版蒙特卡洛实现的审计记录；不运行模型。 */
export function 审计当前蒙特卡洛() {
  return {
    来源: 'src/logic/simulation.js::运行蒙特卡洛 与 敏感性分析',
    参数扰动分布:
      '每个参数独立抽取标准正态，乘以抖动后硬截断到边界。严格说不是截断正态密度：钳制会在边界产生点质量。',
    扰动范围: {
      决心: '初始值 ± 抖动，截断到 [0,1]',
      风险容忍: '初始值 ± 抖动，截断到 [0,1]',
      初始信任: '初始值 ± 抖动，截断到 [0,1]',
      能力: '初始值 ± 0.5×抖动，截断到 [0,1]',
      立场: '初始值 ± 30×抖动，截断到 [0,100]',
    },
    参数截断: '钳制到边界；不记录截断质量，不区分边界点质量与内部密度。',
    随机数生成器: 'xorshift32（src/logic/rng.js）',
    种子生成: {
      参数扰动: '基础种子 + i × 7919',
      模拟: '基础种子 + i × 104729',
    },
    抽样独立性: '参数之间独立抽取；没有相关结构或联合分布。',
    重复运行次数: '默认 200，限制 10–2000。',
    结局统计: '结局计数/频率、升级频率 Wilson 95% CI、最终/峰值紧张度均值、回合数均值；均值无 MCSE。',
    敏感性分析:
      '单因素 ±0.1（决心/风险容忍/初始信任），边界钳制，全部变体共用种子，输出升级频率，按绝对变化排序取前 8；未按参数尺度标准化，不区分局部与全局重要性。',
    限制: [
      '正态抽样后硬截断不是严格的截断正态。',
      '参数独立假设未显式声明。',
      '没有参数之间的理论相关结构。',
      '没有蒙特卡洛标准误（均值）或自举区间（中位数/分位数）。',
      '没有区分模型内随机性、参数不确定性、结构不确定性和 MC 误差。',
      '局部敏感性没有尺度标准化，不能解释为全局变量重要性。',
      '模拟频率只应表述为模型内频率。',
    ],
  };
}

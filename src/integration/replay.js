/**
 * Phase 3.10 — 研究包重跑与复现等级。
 *
 * 复现不是一句“应该一样”。本模块重新运行记录中的配置，并把结果分为：
 * - exact：规范化记录逐位一致；
 * - numerical_tolerance：数值差异在给定容差内；
 * - statistical：蒙特卡洛统计量在容差内；
 * - divergent：超出容差或结构不一致；
 * - not_reproducible：配置不完整，无法重跑。
 *
 * 跨平台浮点差异不承诺逐位一致；等级会如实记录。
 */

import { 运行推演 } from '../logic/simulation.js';
import { 运行基准, 运行分支, 比较运行 } from '../counterfactual/index.js';
import { 运行参数蒙特卡洛 } from '../monte_carlo/index.js';
import {
  复现schema,
  复现等级,
  默认数值容差,
  默认统计容差,
} from './constants.js';
import { 验证研究包, 从研究包恢复状态 } from './bundle.js';
import { 稳定哈希, 文本 } from './provenance.js';

const 等级顺序 = {
  [复现等级.精确]: 0,
  [复现等级.数值容差]: 1,
  [复现等级.统计]: 2,
  [复现等级.不一致]: 3,
  [复现等级.无法复现]: 4,
};

function 更差(a, b) {
  return 等级顺序[a] >= 等级顺序[b] ? a : b;
}

function 数值轨迹(记录) {
  if (!记录) return null;
  return {
    种子: 记录.种子,
    参数: 记录.参数,
    初始状态: 记录.初始状态,
    行为体终态: 记录.行为体终态,
    结局: 记录.结局,
    回合: (记录.回合 || []).map((t) => ({
      回合: t.回合,
      紧张度: t.紧张度,
      紧张度变化: t.紧张度变化,
      攻击性: t.攻击性,
      动作: (t.动作 || []).map((a) => ({
        行为体id: a.行为体id,
        行动: a.行动,
        选择概率: a.选择概率,
        效用: a.效用,
        感知威胁: a.感知威胁,
      })),
    })),
    事件: (记录.事件 || []).map((e) => ({
      event_id: e.event_id,
      event_type: e.event_type,
      sequence: e.sequence,
      round: e.round,
      actor_id: e.actor_id,
    })),
  };
}

/** 逐项比较两个 JSON 结构，返回最大数值差与结构差异数。 */
export function 比较结构(基线, 重跑, 容差 = 默认数值容差) {
  let 最大差 = 0;
  let 数值项 = 0;
  let 结构差异 = 0;
  let 首个差异 = null;

  const 走 = (a, b, 路径) => {
    if (a === null || a === undefined || b === null || b === undefined) {
      if (a !== b) {
        结构差异 += 1;
        if (!首个差异) 首个差异 = { path: 路径, baseline: a, rerun: b };
      }
      return;
    }
    if (typeof a === 'number' || typeof b === 'number') {
      const x = Number(a);
      const y = Number(b);
      if (Number.isFinite(x) && Number.isFinite(y)) {
        数值项 += 1;
        const d = Math.abs(x - y);
        if (d > 最大差) 最大差 = d;
        if (d > 容差 && !首个差异) {
          首个差异 = { path: 路径, baseline: a, rerun: b, difference: d };
        }
        return;
      }
      结构差异 += 1;
      if (!首个差异) 首个差异 = { path: 路径, baseline: a, rerun: b };
      return;
    }
    if (typeof a !== typeof b) {
      结构差异 += 1;
      if (!首个差异) 首个差异 = { path: 路径, baseline: a, rerun: b };
      return;
    }
    if (typeof a !== 'object') {
      if (a !== b) {
        结构差异 += 1;
        if (!首个差异) 首个差异 = { path: 路径, baseline: a, rerun: b };
      }
      return;
    }
    if (Array.isArray(a) || Array.isArray(b)) {
      if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) {
        结构差异 += 1;
        if (!首个差异) 首个差异 = { path: 路径, baseline_length: a?.length, rerun_length: b?.length };
        return;
      }
      for (let i = 0; i < a.length; i += 1) 走(a[i], b[i], `${路径}[${i}]`);
      return;
    }
    const 键 = new Set([...Object.keys(a), ...Object.keys(b)]);
    for (const k of 键) 走(a[k], b[k], 路径 ? `${路径}.${k}` : k);
  };

  走(基线, 重跑, '');
  return {
    max_absolute_difference: 最大差,
    numeric_fields: 数值项,
    structural_differences: 结构差异,
    first_difference: 首个差异,
    within_tolerance: 结构差异 === 0 && 最大差 <= 容差,
  };
}

/**
 * 重跑单个推演记录并判定复现等级。
 */
export function 复现运行(场景, 记录, 选项 = {}) {
  if (!场景 || !记录) {
    return {
      level: 复现等级.无法复现,
      reason: 'Scenario or run record is missing.',
      record: null,
    };
  }
  const p = 记录.参数 || {};
  const 运行选项 = {
    种子: 记录.种子,
    最大回合: p.最大回合,
    温度: p.温度,
    学习率: p.学习率,
    初始紧张度: p.初始紧张度,
    初始合作度: p.初始合作度,
    信息模式: p.信息模式,
    信念更新模式: p.信念更新模式,
    信任模式: p.信任模式,
    结局阈值: p.结局阈值,
    随机流模式: 选项.随机流模式 || 记录.随机流?.模式,
    追踪: true,
    记录id: 记录.记录id,
    ...(记录.干预
      ? {
          干预: {
            回合: 记录.干预.回合,
            行为体id: 记录.干预.行为体id,
            行动: 记录.干预.行动,
          },
        }
      : {}),
    ...(记录.扩展干预 ? { 扩展干预: 记录.扩展干预 } : {}),
  };
  let 重跑;
  try {
    重跑 = 运行推演(场景, 运行选项);
  } catch (e) {
    return {
      level: 复现等级.无法复现,
      reason: e?.message || 'Rerun failed.',
      record: null,
    };
  }

  const 原投影 = 数值轨迹(记录);
  const 新投影 = 数值轨迹(重跑);
  if (稳定哈希(原投影) === 稳定哈希(新投影)) {
    return {
      level: 复现等级.精确,
      reason: 'Rerun projection is bit-for-bit identical.',
      record: 重跑,
      diff: null,
    };
  }
  const diff = 比较结构(原投影, 新投影, 选项.容差 ?? 默认数值容差);
  if (diff.within_tolerance) {
    return {
      level: 复现等级.数值容差,
      reason: `Rerun differs only within numeric tolerance (max |Δ| = ${diff.max_absolute_difference}).`,
      record: 重跑,
      diff,
    };
  }
  return {
    level: 复现等级.不一致,
    reason: 'Rerun differs beyond the numeric tolerance.',
    record: 重跑,
    diff,
  };
}

function 统计摘要(结果) {
  const s = 结果?.statistics;
  if (!s) return null;
  return {
    n: 结果.n,
    seed: 结果.seed,
    升级频率: s.模拟升级频率?.proportion ?? null,
    最终紧张度均值: s.最终紧张度?.mean ?? null,
    峰值紧张度均值: s.峰值紧张度?.mean ?? null,
    回合数均值: s.回合数?.mean ?? null,
  };
}

function 比较统计(基线, 重跑, 容差) {
  const a = 统计摘要(基线);
  const b = 统计摘要(重跑);
  if (!a || !b) return { within_tolerance: false, differences: {} };
  const 键 = ['升级频率', '最终紧张度均值', '峰值紧张度均值', '回合数均值'];
  const differences = {};
  let 最大 = 0;
  for (const k of 键) {
    if (a[k] === null || b[k] === null) continue;
    const d = Math.abs(Number(a[k]) - Number(b[k]));
    differences[k] = d;
    if (d > 最大) 最大 = d;
  }
  return { within_tolerance: 最大 <= 容差, max_difference: 最大, differences, baseline: a, rerun: b };
}

/** 重跑不确定性工件中的蒙特卡洛配置。 */
export function 复现蒙特卡洛(场景, 不确定性, 选项 = {}) {
  const 设计 = 不确定性?.设计;
  const 原结果 = 不确定性?.结果;
  if (!场景 || !设计 || !原结果) {
    return {
      level: 复现等级.无法复现,
      reason: 'Design or Monte Carlo result is missing.',
      result: null,
    };
  }
  let 重跑;
  try {
    重跑 = 运行参数蒙特卡洛(场景, 设计, {
      ...(原结果.模型选项 || {}),
      次数: 原结果.n,
      种子: 原结果.seed,
      保留轨迹: false,
      固定模拟种子: 原结果.固定模拟种子 === true,
      bootstrap_iterations: 选项.bootstrap_iterations,
      bootstrap_seed: 选项.bootstrap_seed,
    });
  } catch (e) {
    return {
      level: 复现等级.无法复现,
      reason: e?.message || 'Monte Carlo rerun failed.',
      result: null,
    };
  }
  if (!重跑.ok) {
    return {
      level: 复现等级.无法复现,
      reason: (重跑.errors || []).join('; ') || 'Monte Carlo rerun failed.',
      result: 重跑,
    };
  }
  const 原摘要 = 统计摘要(原结果);
  const 新摘要 = 统计摘要(重跑);
  if (原摘要 && 新摘要 && 稳定哈希(原摘要) === 稳定哈希(新摘要)) {
    return {
      level: 复现等级.精确,
      reason: 'Monte Carlo summary is bit-for-bit identical.',
      result: 重跑,
      summary: 原摘要,
    };
  }
  const diff = 比较统计(原结果, 重跑, 选项.统计容差 ?? 默认统计容差);
  if (diff.within_tolerance) {
    return {
      level: 复现等级.统计,
      reason: `Monte Carlo statistics reproduce within tolerance (max |Δ| = ${diff.max_difference}).`,
      result: 重跑,
      diff,
    };
  }
  return {
    level: 复现等级.不一致,
    reason: 'Monte Carlo statistics diverge beyond tolerance.',
    result: 重跑,
    diff,
  };
}

/** 重跑反事实基线，并在有干预时重跑分支。 */
export function 复现反事实(场景, 反事实, 选项 = {}) {
  const 基线 = 反事实?.基准;
  const 干预 = 反事实?.干预;
  if (!场景 || !基线) {
    return {
      level: 复现等级.无法复现,
      reason: 'Counterfactual baseline is missing.',
    };
  }
  let 新基线;
  try {
    新基线 = 运行基准(场景, {
      ...(基线.run_options || {}),
      种子: 基线.seed,
      随机流模式: 基线.random_stream_mode,
    });
  } catch (e) {
    return {
      level: 复现等级.无法复现,
      reason: e?.message || 'Baseline rerun failed.',
    };
  }
  const 基线一致 = 文本(新基线.content_hash) === 文本(基线.content_hash);
  if (!干预) {
    return {
      level: 基线一致 ? 复现等级.精确 : 复现等级.不一致,
      reason: 基线一致
        ? 'Baseline content hash reproduced exactly.'
        : 'Baseline content hash differs.',
      baseline_content_hash: 新基线.content_hash,
    };
  }
  let 新分支;
  try {
    新分支 = 运行分支(场景, 新基线, 干预, {
      随机流模式: 基线.random_stream_mode,
    });
  } catch (e) {
    return {
      level: 复现等级.无法复现,
      reason: e?.message || 'Branch rerun failed.',
    };
  }
  if (!新分支?.record) {
    return {
      level: 复现等级.无法复现,
      reason: (新分支?.errors || ['Branch rerun produced no record.']).join('; '),
      baseline_content_hash: 新基线.content_hash,
    };
  }
  if (新分支.comparable === false) {
    return {
      level: 复现等级.不一致,
      reason: (新分支.errors || ['Branch rerun is not comparable to the baseline.']).join('; '),
      baseline_content_hash: 新基线.content_hash,
    };
  }
  const 原分支记录 = 反事实?.分支?.record;
  const 分支一致 = !原分支记录
    || 稳定哈希(数值轨迹(新分支.record)) === 稳定哈希(数值轨迹(原分支记录));
  const 原比较 = 反事实?.比较;
  const 新比较 = 比较运行(新基线, 新分支);
  const 指标键列表 = ['最终紧张度', '峰值紧张度', '回合数', '平均攻击性'];
  let 最大 = 0;
  let 指标数 = 0;
  for (const k of 指标键列表) {
    const a = 原比较?.指标?.[k]?.差值
      ?? 原比较?.metrics?.[k]?.difference
      ?? 原比较?.metrics?.[k]?.['差值'];
    const b = 新比较?.指标?.[k]?.差值
      ?? 新比较?.metrics?.[k]?.difference
      ?? 新比较?.metrics?.[k]?.['差值'];
    if (Number.isFinite(Number(a)) && Number.isFinite(Number(b))) {
      最大 = Math.max(最大, Math.abs(Number(a) - Number(b)));
      指标数 += 1;
    }
  }
  if (!原比较 || 指标数 === 0) {
    return {
      level: 复现等级.无法复现,
      reason: 'Recorded counterfactual comparison has no comparable metrics.',
      baseline_content_hash: 新基线.content_hash,
    };
  }
  if (基线一致 && 分支一致 && 最大 <= (选项.容差 ?? 默认数值容差)) {
    return {
      level: 复现等级.精确,
      reason: 'Baseline hash, branch trace, and intervention differences reproduced exactly.',
      baseline_content_hash: 新基线.content_hash,
      branch_identical: 分支一致,
      max_metric_difference: 最大,
    };
  }
  if (基线一致 && 分支一致 && 最大 <= (选项.统计容差 ?? 默认统计容差)) {
    return {
      level: 复现等级.数值容差,
      reason: `Counterfactual metrics reproduce within tolerance (max |Δ| = ${最大}).`,
      max_metric_difference: 最大,
    };
  }
  return {
    level: 复现等级.不一致,
    reason: 'Counterfactual metrics or branch trace diverge.',
    baseline_content_hash: 新基线.content_hash,
    branch_identical: 分支一致,
    max_metric_difference: 最大,
  };
}

/**
 * 重跑整个 Research Bundle（可导入对象或普通对象）。
 */
export function 复现研究包(包, 选项 = {}) {
  const 验证 = 验证研究包(包);
  if (!验证.ok) {
    return {
      schema: 复现schema,
      ok: false,
      level: 复现等级.无法复现,
      errors: 验证.errors,
      warnings: 验证.warnings,
      components: {},
    };
  }
  const 状态 = 从研究包恢复状态(包);
  const 场景 = 状态.场景;
  const 记录 = 状态.记录;
  const components = {};
  const warnings = [...验证.warnings];

  if (记录) {
    components.run = 复现运行(场景, 记录, 选项);
  }
  if (状态.反事实?.基准) {
    components.counterfactual = 复现反事实(场景, 状态.反事实, 选项);
  } else if (状态.反事实) {
    warnings.push('Counterfactual artifact is present but has no baseline; it was not replayed.');
  }
  if (状态.不确定性?.设计 && 状态.不确定性?.结果) {
    components.uncertainty = 复现蒙特卡洛(场景, 状态.不确定性, 选项);
  } else if (状态.不确定性) {
    warnings.push('Uncertainty artifact is present without a complete design/result pair; it was not replayed.');
  }

  const 未复现工件 = [];
  if (包.artifacts?.monte_carlo) 未复现工件.push('legacy_monte_carlo');
  if (包.artifacts?.sensitivity) 未复现工件.push('legacy_sensitivity');
  if (包.artifacts?.counterfactual?.配对) 未复现工件.push('paired_counterfactual');
  for (const [key, label] of [
    ['分解', 'uncertainty_decomposition'],
    ['稳定', 'uncertainty_stability'],
    ['局部', 'local_sensitivity'],
    ['morris', 'morris'],
    ['sobol分析', 'sobol'],
    ['mcmc运行', 'mcmc_diagnostic'],
    ['校准结果', 'calibration'],
  ]) {
    if (状态.不确定性?.[key]) 未复现工件.push(label);
  }
  if (未复现工件.length) {
    warnings.push(`Recorded artifacts not replayed: ${未复现工件.join(', ')}.`);
  }

  const 已运行 = Object.values(components).filter(Boolean);
  let level = 已运行.length
    ? 已运行.reduce((acc, c) => 更差(acc, c.level), 复现等级.精确)
    : 复现等级.无法复现;
  if (未复现工件.length) level = 复现等级.无法复现;

  return {
    schema: 复现schema,
    ok: level !== 复现等级.无法复现 && level !== 复现等级.不一致,
    level,
    complete: 未复现工件.length === 0,
    unverified_artifacts: 未复现工件,
    study_id: 包?.study?.study_id || null,
    bundle_id: 包?.bundle_id || null,
    components,
    errors: [],
    warnings,
    environment: {
      software_version: 包?.software?.version || null,
      model_version: 包?.model?.model_version || null,
    },
  };
}

export { 复现等级 };

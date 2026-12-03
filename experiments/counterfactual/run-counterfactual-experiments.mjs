#!/usr/bin/env node
/**
 * Phase 4.6 — formal paired counterfactual experiments.
 *
 * Runs the five pre-registered interventions over seeds 20001–20050 with the
 * actor_round stream. Reports model-conditional paired differences only.
 * The runner verifies the frozen pre-registration manifest before starting and
 * refuses to overwrite an existing formal result directory.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';

import { 运行基准 } from '../../src/counterfactual/baseline.js';
import { 运行分支 } from '../../src/counterfactual/branch.js';
import { 比较运行 } from '../../src/counterfactual/compare.js';
import { 运行配对实验 } from '../../src/counterfactual/paired.js';
import { 获取模型版本 } from '../../src/logic/modelVersion.js';

const 根 = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const 原始目录 = path.join(根, 'results', 'raw', 'counterfactual');
const 正式目录 = path.join(原始目录, 'formal');
const 处理后目录 = path.join(根, 'results', 'processed', 'counterfactual');
const 图目录 = path.join(根, 'figures', 'counterfactual');
const 预注册目录 = path.join(根, 'experiments', 'counterfactual');
const 预注册 = JSON.parse(fs.readFileSync(path.join(预注册目录, 'interventions.json'), 'utf8'));
const 清单 = JSON.parse(fs.readFileSync(path.join(预注册目录, 'MANIFEST.json'), 'utf8'));
const SEEDS = Array.from({ length: 50 }, (_, i) => 20001 + i);
const 随机流模式 = 'actor_round';
const BOOTSTRAP_SEED = 20261203;
const BOOTSTRAP_ITERATIONS = 1000;

const T95 = [
  12.706, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306,
  2.262, 2.228, 2.201, 2.179, 2.160, 2.145, 2.131, 2.120,
  2.110, 2.101, 2.093, 2.086, 2.080, 2.074, 2.069, 2.064,
  2.060, 2.056, 2.052, 2.048, 2.045, 2.042, 2.040, 2.037,
  2.035, 2.032, 2.030, 2.028, 2.026, 2.024, 2.023, 2.021,
  2.020, 2.018, 2.017, 2.015, 2.014, 2.013, 2.012, 2.011,
  2.010, 2.009, 2.008, 2.007, 2.006, 2.005, 2.004, 2.003,
  2.002, 2.002, 2.001, 2.000,
];

function 读取JSON(路径) {
  return JSON.parse(fs.readFileSync(路径, 'utf8'));
}

function 加载场景(相对路径) {
  return 读取JSON(path.join(根, 相对路径)).scenario;
}

function 深拷贝(值) {
  return JSON.parse(JSON.stringify(值));
}

function 输入(template) {
  return {
    intervention_type: template.intervention_type,
    intervention_round: template.intervention_round,
    intervention_duration: template.intervention_duration,
    intervention_mode: template.intervention_mode,
    changes: 深拷贝(template.changes),
    preserved_conditions: template.preserved_conditions,
    theoretical_justification: template.theoretical_justification,
  };
}

function 哈希文件(相对路径) {
  return crypto
    .createHash('sha256')
    .update(fs.readFileSync(path.join(根, 相对路径)))
    .digest('hex');
}

function 验证冻结() {
  const 错误 = [];
  for (const 工件 of 清单.artifacts) {
    const 实际 = 哈希文件(工件.path);
    if (实际 !== 工件.sha256) {
      错误.push(`${工件.path}: expected ${工件.sha256}, got ${实际}`);
    }
  }
  if (错误.length) {
    throw new Error(`Pre-registration manifest mismatch:\n${错误.join('\n')}`);
  }
}

function t95(df) {
  const n = Math.max(1, Math.floor(Number(df) || 1));
  return n <= 60 ? T95[n - 1] : 1.96;
}

function 数值(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function 分位(排序, p) {
  const n = 排序.length;
  if (!n) return null;
  if (n === 1) return 排序[0];
  const 位置 = (n - 1) * p;
  const 低 = Math.floor(位置);
  const 高 = Math.ceil(位置);
  const w = 位置 - 低;
  return 排序[低] * (1 - w) + 排序[高] * w;
}

function 统计(values) {
  const 有效 = values.map(数值).filter((v) => v !== null);
  const n = 有效.length;
  if (!n) {
    return {
      n: 0, mean: null, median: null, sd: null, standard_error: null,
      min: null, max: null, q25: null, q75: null, t_interval: null,
      median_bootstrap: null, positive: 0, zero: 0, negative: 0,
    };
  }
  const 排序 = [...有效].sort((a, b) => a - b);
  const mean = 有效.reduce((a, b) => a + b, 0) / n;
  const variance = n > 1 ? 有效.reduce((acc, x) => acc + (x - mean) ** 2, 0) / (n - 1) : null;
  const sd = variance === null ? null : Math.sqrt(variance);
  const se = sd === null ? null : sd / Math.sqrt(n);
  const t = n > 1 ? t95(n - 1) : null;
  return {
    n,
    mean,
    median: 分位(排序, 0.5),
    sd,
    standard_error: se,
    min: 排序[0],
    max: 排序[n - 1],
    q25: 分位(排序, 0.25),
    q75: 分位(排序, 0.75),
    t_interval: se !== null && t !== null
      ? { lower: mean - t * se, upper: mean + t * se, df: n - 1, t, method: 't_approximation_descriptive' }
      : null,
    median_bootstrap: bootstrapMedian(有效),
    positive: 有效.filter((x) => x > 1e-12).length,
    zero: 有效.filter((x) => Math.abs(x) <= 1e-12).length,
    negative: 有效.filter((x) => x < -1e-12).length,
  };
}

function 简单随机数(种子) {
  let a = 种子 >>> 0;
  return function rand() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function bootstrapMedian(values) {
  const n = values.length;
  if (n < 2) return null;
  const rand = 简单随机数(BOOTSTRAP_SEED);
  const 中位数 = [];
  for (let i = 0; i < BOOTSTRAP_ITERATIONS; i += 1) {
    const 样本 = [];
    for (let j = 0; j < n; j += 1) 样本.push(values[Math.floor(rand() * n)]);
    样本.sort((a, b) => a - b);
    中位数.push(分位(样本, 0.5));
  }
  中位数.sort((a, b) => a - b);
  return {
    lower: 分位(中位数, 0.025),
    upper: 分位(中位数, 0.975),
    iterations: BOOTSTRAP_ITERATIONS,
    seed: BOOTSTRAP_SEED,
    method: 'percentile_bootstrap_descriptive',
  };
}

function wilson95(成功, 总数) {
  if (!Number.isFinite(成功) || !Number.isFinite(总数) || 总数 <= 0) {
    return null;
  }
  const n = 总数;
  const p = 成功 / n;
  const z = 1.96;
  const z2 = z * z;
  const 分母 = 1 + z2 / n;
  const 中心 = (p + z2 / (2 * n)) / 分母;
  const 半宽 = (z * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n))) / 分母;
  return {
    lower: Math.max(0, 中心 - 半宽),
    upper: Math.min(1, 中心 + 半宽),
    method: 'wilson_95',
  };
}

function 值相同(a, b) {
  if (typeof a === 'number' || typeof b === 'number') {
    const x = Number(a);
    const y = Number(b);
    if (Number.isFinite(x) && Number.isFinite(y)) return Math.abs(x - y) <= 1e-9;
  }
  return JSON.stringify(a) === JSON.stringify(b);
}

function 共同回合最后紧张度(基线, 分支) {
  const 共同 = Math.min(基线?.回合?.length || 0, 分支?.回合?.length || 0);
  if (!共同) return null;
  const a = 基线.回合[共同 - 1];
  const b = 分支.回合[共同 - 1];
  return {
    round: 共同,
    baseline: a.紧张度,
    branch: b.紧张度,
    difference: Number(b.紧张度) - Number(a.紧张度),
  };
}

function 紧凑指标(基线, 分支, 比较) {
  const 指标 = 比较.指标;
  if (!指标) return null;
  return {
    final_tension: {
      baseline: 指标.最终紧张度.基线,
      branch: 指标.最终紧张度.分支,
      difference: 指标.最终紧张度.差值,
    },
    peak_tension: {
      baseline: 指标.峰值紧张度.基线,
      branch: 指标.峰值紧张度.分支,
      difference: 指标.峰值紧张度.差值,
    },
    round_count: {
      baseline: 指标.回合数.基线,
      branch: 指标.回合数.分支,
      difference: 指标.回合数.差值,
    },
    mean_aggression: {
      baseline: 指标.平均攻击性.基线,
      branch: 指标.平均攻击性.分支,
      difference: 指标.平均攻击性.差值,
    },
    escalation_round_share: {
      baseline: 指标.升级回合比例.基线,
      branch: 指标.升级回合比例.分支,
      difference: 指标.升级回合比例.差值,
    },
    action_difference: {
      total_decisions: 指标.行动差异.总决策数,
      different_decisions: 指标.行动差异.差异数,
      share: 指标.行动差异.差异比例,
    },
    final_trust_mean_absolute_difference: 指标.最终信任平均绝对差,
    final_threat_belief_mean_absolute_difference: 指标.最终威胁信念平均绝对差,
    outcome: 指标.结局类型,
    termination: 指标.终止原因,
    candidate_mechanisms: 指标.候选机制,
    common_horizon_final_tension: 共同回合最后紧张度(基线, 分支),
  };
}

function 运行一次(场景, template, 种子) {
  const 开始 = performance.now();
  const 基线 = 运行基准(场景, { 种子, 随机流模式 });
  const 分支 = 运行分支(场景, 基线, 输入(template), { 随机流模式 });
  const 比较 = 比较运行(基线, 分支);
  const 用时 = performance.now() - 开始;
  const 应用记录 = 分支.record?.干预应用 || [];
  const 无变化 = 应用记录.filter((x) => 值相同(x.原值, x.新值));
  const pair = {
    seed: 种子,
    baseline_run_id: 基线.baseline_run_id,
    branch_run_id: 分支.branch_run_id,
    status: 比较.status,
    comparable: 比较.comparable,
    baseline_rounds: 基线.record.回合.length,
    branch_rounds: 分支.record?.回合?.length ?? null,
    runtime_ms: 用时,
    application: {
      count: 应用记录.length,
      paths: [...new Set(应用记录.map((x) => x.路径))],
      rounds: [...new Set(应用记录.map((x) => x.回合))],
      types: [...new Set(应用记录.map((x) => x.类型))],
      no_op_count: 无变化.length,
      no_op_paths: [...new Set(无变化.map((x) => x.路径))],
      changes: 应用记录.map((x) => ({
        round: x.回合,
        path: x.路径,
        type: x.类型,
        original: x.原值,
        modified: x.新值,
        no_op: 值相同(x.原值, x.新值),
      })),
      check_passed: 分支.application_check?.通过 ?? false,
    },
    prefix_check: 分支.prefix_check,
    first_divergence: 比较.首个分歧,
    metrics: 分支.record ? 紧凑指标(基线.record, 分支.record, 比较) : null,
    warnings: [...(分支.warnings || []), ...(比较.警告 || [])].slice(0, 8),
    errors: [...(分支.errors || [])].slice(0, 8),
  };
  if (!比较.comparable) {
    pair.blocked_reason = 比较.status;
  }
  return pair;
}

function 汇总(pairs) {
  const 可比较 = pairs.filter((p) => p.comparable && p.metrics);
  const 差值 = (key) => 可比较.map((p) => {
    if (key === 'action_difference_share') return p.metrics.action_difference.share;
    if (key === 'common_horizon_final_tension') return p.metrics.common_horizon_final_tension?.difference ?? null;
    return p.metrics[key]?.difference ?? null;
  });

  const 差值统计 = {
    final_tension: 统计(差值('final_tension')),
    peak_tension: 统计(差值('peak_tension')),
    round_count: 统计(差值('round_count')),
    mean_aggression: 统计(差值('mean_aggression')),
    escalation_round_share: 统计(差值('escalation_round_share')),
    action_difference_share: 统计(差值('action_difference_share')),
    common_horizon_final_tension: 统计(差值('common_horizon_final_tension')),
  };

  const 结局变化 = 可比较.filter((p) => p.metrics.outcome.是否变化).length;
  const 结局转移 = {};
  for (const p of 可比较) {
    const key = `${p.metrics.outcome.基线} -> ${p.metrics.outcome.分支}`;
    结局转移[key] = (结局转移[key] || 0) + 1;
  }

  const 干预回合 = pairs.find((p) => p.comparable)?.application?.rounds?.[0] ?? null;
  const 首个分歧分布 = { none: 0, immediate: 0, delayed: 0, unknown: 0 };
  for (const p of 可比较) {
    if (p.first_divergence === undefined) {
      首个分歧分布.unknown += 1;
      continue;
    }
    const r = p.first_divergence?.回合 ?? null;
    if (r === null) 首个分歧分布.none += 1;
    else if (r <= 干预回合) 首个分歧分布.immediate += 1;
    else 首个分歧分布.delayed += 1;
  }

  const 机制变化 = 可比较.filter(
    (p) => (p.metrics.candidate_mechanisms.仅基线出现 || []).length
      || (p.metrics.candidate_mechanisms.仅分支出现 || []).length,
  ).length;
  const 终止变化 = 可比较.filter((p) => p.metrics.termination.是否变化).length;
  const 长度不同 = 可比较.filter((p) => p.baseline_rounds !== p.branch_rounds).length;

  const blockedReasons = {};
  for (const p of pairs.filter((x) => !x.comparable)) {
    blockedReasons[p.blocked_reason || p.status] = (blockedReasons[p.blocked_reason || p.status] || 0) + 1;
  }

  return {
    n_registered: pairs.length,
    n_comparable: 可比较.length,
    n_blocked: pairs.length - 可比较.length,
    blocked_reasons: blockedReasons,
    differences: 差值统计,
    outcome: {
      changed: 结局变化,
      unchanged: 可比较.length - 结局变化,
      proportion: 可比较.length ? 结局变化 / 可比较.length : null,
      wilson_95: wilson95(结局变化, 可比较.length),
      transitions: 结局转移,
    },
    path: {
      first_divergence: 首个分歧分布,
      pairs_with_length_difference: 长度不同,
      pairs_with_candidate_mechanism_change: 机制变化,
      pairs_with_termination_change: 终止变化,
    },
    direct_effect: {
      intervention_round: 干预回合,
      application_check_passed: 可比较.every((p) => p.application.check_passed),
      all_pairs_have_application: 可比较.every((p) => p.application.count > 0),
      no_op_pairs: 可比较.filter((p) => p.application.no_op_count > 0).length,
      no_op_application_count: 可比较.reduce((s, p) => s + p.application.no_op_count, 0),
    },
    warnings: 可比较.length < 10
      ? ['Fewer than 10 comparable pairs; intervals and means are sensitive to individual paths.']
      : [],
  };
}

function 交叉检查(场景, template) {
  const 结果 = 运行配对实验(场景, 输入(template), {
    次数: 50,
    种子: 20001,
    种子步长: 1,
    随机流模式,
  });
  return {
    schema: 结果.schema,
    n_comparable: 结果.汇总.可比较数,
    n_blocked: 结果.汇总.阻断数,
    final_tension_mean: 结果.汇总.差值统计['最终紧张度差值'].mean,
    final_tension_median: 结果.汇总.差值统计['最终紧张度差值'].median,
  };
}

function 写(路径, 内容) {
  fs.mkdirSync(path.dirname(路径), { recursive: true });
  fs.writeFileSync(路径, 内容, 'utf8');
}

function csv单元格(value) {
  const 文本 = value === null || value === undefined ? '' : String(value);
  return `"${文本.replaceAll('"', '""')}"`;
}

function 生成图(汇总列表, 随机性) {
  fs.mkdirSync(图目录, { recursive: true });

  // Figure 1: final-tension mean difference with t interval.
  {
    const 宽 = 760;
    const 高 = 340;
    const 左 = 170;
    const 右 = 40;
    const 上 = 50;
    const 下 = 60;
    const 绘图宽 = 宽 - 左 - 右;
    const 最大 = Math.max(
      1,
      ...汇总列表.map((x) => Math.max(
        Math.abs(x.differences.final_tension.mean ?? 0),
        Math.abs(x.differences.final_tension.t_interval?.lower ?? 0),
        Math.abs(x.differences.final_tension.t_interval?.upper ?? 0),
      )),
    );
    const 比例 = (v) => 左 + ((v + 最大) / (2 * 最大)) * 绘图宽;
    const 行高 = (高 - 上 - 下) / 汇总列表.length;
    const 条 = 汇总列表.map((x, i) => {
      const y = 上 + i * 行高 + 行高 * 0.2;
      const h = 行高 * 0.55;
      const 均值 = x.differences.final_tension.mean ?? 0;
      const 区间 = x.differences.final_tension.t_interval;
      const x0 = 比例(0);
      const x1 = 比例(均值);
      const 颜色 = 均值 >= 0 ? '#2f6f9f' : '#b4533c';
      const 区间线 = 区间
        ? `<line x1="${比例(区间.lower)}" y1="${y + h / 2}" x2="${比例(区间.upper)}" y2="${y + h / 2}" stroke="#333" stroke-width="1.5"/><line x1="${比例(区间.lower)}" y1="${y + h * 0.3}" x2="${比例(区间.lower)}" y2="${y + h * 0.7}" stroke="#333"/><line x1="${比例(区间.upper)}" y1="${y + h * 0.3}" x2="${比例(区间.upper)}" y2="${y + h * 0.7}" stroke="#333"/>`
        : '';
      return `<text x="18" y="${y + h * 0.7}" font-size="13">${x.experiment_id} ${x.intervention_type}</text><rect x="${Math.min(x0, x1)}" y="${y}" width="${Math.max(1, Math.abs(x1 - x0))}" height="${h}" fill="${颜色}" opacity="0.82"/>${区间线}<text x="${Math.max(比例(区间?.upper ?? 均值), x1) + 6}" y="${y + h * 0.7}" font-size="12">${均值.toFixed(2)}</text>`;
    }).join('');
    writeSvg(path.join(图目录, 'final_tension_mean_differences.svg'), `<svg xmlns="http://www.w3.org/2000/svg" width="${宽}" height="${高}" viewBox="0 0 ${宽} ${高}"><text x="20" y="24" font-size="16">Model-conditional final-tension mean difference (branch - baseline)</text><text x="20" y="42" font-size="11">Bars: mean; whiskers: descriptive t interval; not a real-world confidence interval.</text><line x1="${比例(0)}" y1="${上 - 8}" x2="${比例(0)}" y2="${高 - 下 + 8}" stroke="#777" stroke-dasharray="4 3"/>${条}<line x1="${左}" y1="${高 - 下}" x2="${宽 - 右}" y2="${高 - 下}" stroke="#333"/><text x="${左}" y="${高 - 24}" font-size="11">negative</text><text x="${比例(0) + 4}" y="${高 - 24}" font-size="11">0</text><text x="${宽 - 右 - 44}" y="${高 - 24}" font-size="11">positive</text></svg>\n`);
  }

  // Figure 2: outcome change counts.
  {
    const 宽 = 760;
    const 高 = 320;
    const 左 = 170;
    const 右 = 40;
    const 上 = 50;
    const 下 = 55;
    const 绘图宽 = 宽 - 左 - 右;
    const 最大 = Math.max(1, ...汇总列表.map((x) => x.n_comparable));
    const 行高 = (高 - 上 - 下) / 汇总列表.length;
    const 条 = 汇总列表.map((x, i) => {
      const y = 上 + i * 行高 + 行高 * 0.18;
      const h = 行高 * 0.55;
      const 变化宽 = (x.outcome.changed / 最大) * 绘图宽;
      const 未变宽 = (x.outcome.unchanged / 最大) * 绘图宽;
      return `<text x="18" y="${y + h * 0.7}" font-size="13">${x.experiment_id} ${x.intervention_type}</text><rect x="${左}" y="${y}" width="${变化宽}" height="${h}" fill="#b4533c" opacity="0.85"/><rect x="${左 + 变化宽}" y="${y}" width="${未变宽}" height="${h}" fill="#6f9c8a" opacity="0.8"/><text x="${左 + 变化宽 + 未变宽 + 6}" y="${y + h * 0.7}" font-size="12">${x.outcome.changed}/${x.n_comparable} changed</text>`;
    }).join('');
    writeSvg(path.join(图目录, 'outcome_change_counts.svg'), `<svg xmlns="http://www.w3.org/2000/svg" width="${宽}" height="${高}" viewBox="0 0 ${宽} ${高}"><text x="20" y="24" font-size="16">Outcome-label changes in paired runs</text><text x="20" y="42" font-size="11">Red: changed; green: unchanged. Labels are descriptive threshold partitions.</text>${条}<line x1="${左}" y1="${高 - 下}" x2="${左 + 绘图宽}" y2="${高 - 下}" stroke="#333"/></svg>\n`);
  }

  // Figure 3: paired/independent SD ratio.
  {
    const 宽 = 760;
    const 高 = 380;
    const 左 = 180;
    const 右 = 40;
    const 上 = 55;
    const 下 = 55;
    const 绘图宽 = 宽 - 左 - 右;
    const 行 = [];
    for (const e of 随机性.experiments) {
      for (const 模式 of ['actor_round', 'single_shared']) {
        const v = e.modes[模式].variance;
        if (v.sd_ratio_paired_over_independent === null) continue;
        行.push({ label: `${e.experiment_id} ${模式}`, value: v.sd_ratio_paired_over_independent });
      }
    }
    const 最大 = Math.max(1, ...行.map((x) => x.value));
    const 行高 = (高 - 上 - 下) / Math.max(1, 行.length);
    const 条 = 行.map((x, i) => {
      const y = 上 + i * 行高 + 行高 * 0.2;
      const h = 行高 * 0.55;
      const w = (x.value / 最大) * 绘图宽;
      return `<text x="18" y="${y + h * 0.7}" font-size="12">${x.label}</text><rect x="${左}" y="${y}" width="${w}" height="${h}" fill="#5b7fa6" opacity="0.85"/><text x="${左 + w + 6}" y="${y + h * 0.7}" font-size="11">${x.value.toFixed(2)}</text>`;
    }).join('');
    writeSvg(path.join(图目录, 'randomness_sd_ratio.svg'), `<svg xmlns="http://www.w3.org/2000/svg" width="${宽}" height="${高}" viewBox="0 0 ${宽} ${高}"><text x="20" y="24" font-size="16">SD ratio: paired seeds / independent seeds</text><text x="20" y="42" font-size="11">Final-tension difference; n=50. Descriptive for this batch, not proof of variance reduction.</text>${条}<line x1="${左 + (1 / 最大) * 绘图宽}" y1="${上 - 6}" x2="${左 + (1 / 最大) * 绘图宽}" y2="${高 - 下 + 6}" stroke="#b4533c" stroke-dasharray="4 3"/><text x="${左 + (1 / 最大) * 绘图宽 + 4}" y="${高 - 22}" font-size="11">ratio = 1</text></svg>\n`);
  }
}

function writeSvg(路径, 内容) {
  fs.mkdirSync(path.dirname(路径), { recursive: true });
  fs.writeFileSync(路径, 内容, 'utf8');
}

function 主流程() {
  验证冻结();
  if (fs.existsSync(正式目录)) {
    throw new Error(`Refusing to overwrite existing formal results: ${正式目录}`);
  }
  fs.mkdirSync(正式目录, { recursive: true });

  const 开始 = performance.now();
  const 实验结果 = [];
  for (const template of 预注册.experiments) {
    const 场景 = 加载场景(template.scenario_file);
    const pairs = [];
    for (const 种子 of SEEDS) pairs.push(运行一次(场景, template, 种子));
    const analysis = 汇总(pairs);
    const 交叉 = 交叉检查(场景, template);
    const 结果 = {
      schema: 'crisistrace-counterfactual-formal-experiment/v1',
      phase: '4.6',
      version: '1.0.0-phase4.6',
      created_at: new Date().toISOString(),
      model_version: 获取模型版本(),
      preregistration_manifest_sha256: 清单.manifest_sha256,
      experiment: {
        experiment_id: template.experiment_id,
        scenario_file: template.scenario_file,
        scenario_id: template.scenario_id,
        intervention_type: template.intervention_type,
        intervention_round: template.intervention_round,
        intervention_duration: template.intervention_duration,
        intervention_mode: template.intervention_mode,
        changes: template.changes,
        theoretical_justification: template.theoretical_justification,
        primary_outcome: template.primary_outcome,
        secondary_outcomes: template.secondary_outcomes,
        scope_limit: template.scope_limit,
      },
      design: {
        seeds: { start: 20001, end: 20050, count: 50 },
        stream_mode: 随机流模式,
        paired: true,
        baseline: 'same scenario, same seed, no intervention',
      },
      analysis,
      cross_check_paired_module: 交叉,
      pairs,
      boundary: 'Model-conditional intervention contrast. Not a real-world ATE, historical counterfactual, policy effect, or causal identification.',
    };
    实验结果.push(结果);
    写(
      path.join(正式目录, `${template.experiment_id}.json`),
      `${JSON.stringify(结果, null, 2)}\n`,
    );
    console.log(
      template.experiment_id,
      'n=', analysis.n_comparable,
      'blocked=', analysis.n_blocked,
      'meanD=', analysis.differences.final_tension.mean,
      'outcome changed=', analysis.outcome.changed,
      'cross=', 交叉.n_comparable,
    );
  }

  const 总用时 = performance.now() - 开始;
  const 随机性 = 读取JSON(path.join(原始目录, 'randomness_checks.json'));
  const 汇总列表 = 实验结果.map((x) => ({
    experiment_id: x.experiment.experiment_id,
    intervention_type: x.experiment.intervention_type,
    scenario_id: x.experiment.scenario_id,
    n_comparable: x.analysis.n_comparable,
    n_blocked: x.analysis.n_blocked,
    differences: x.analysis.differences,
    outcome: x.analysis.outcome,
    path: x.analysis.path,
    direct_effect: x.analysis.direct_effect,
    cross_check_paired_module: x.cross_check_paired_module,
  }));

  const 索引 = {
    schema: 'crisistrace-counterfactual-formal-index/v1',
    phase: '4.6',
    version: '1.0.0-phase4.6',
    created_at: new Date().toISOString(),
    model_version: 获取模型版本(),
    preregistration_manifest_sha256: 清单.manifest_sha256,
    formal_seed_block: { start: 20001, end: 20050, count: 50 },
    stream_mode: 随机流模式,
    total_runtime_ms: 总用时,
    experiment_files: 实验结果.map((x) => `results/raw/counterfactual/formal/${x.experiment.experiment_id}.json`),
    experiments: 汇总列表,
    boundary: 'Descriptive model-internal contrasts; no causal identification and no empirical validation.',
  };
  写(path.join(原始目录, 'formal_index.json'), `${JSON.stringify(索引, null, 2)}\n`);

  const 处理 = {
    schema: 'crisistrace-counterfactual-processed-summary/v1',
    phase: '4.6',
    version: '1.0.0-phase4.6',
    created_at: new Date().toISOString(),
    model_version: 获取模型版本(),
    preregistration_manifest_sha256: 清单.manifest_sha256,
    formal_seed_block: { start: 20001, end: 20050, count: 50 },
    stream_mode: 随机流模式,
    total_runtime_ms: 总用时,
    experiments: 汇总列表,
    randomness: {
      file: 'results/raw/counterfactual/randomness_checks.json',
      summary: 随机性.summary,
    },
    protocol: {
      file: 'results/raw/counterfactual/protocol_checks.json',
      summary: 读取JSON(path.join(原始目录, 'protocol_checks.json')).summary,
    },
    boundary: 'Processed summary of model-conditional contrasts. Intervals are descriptive; no real-world causal interpretation is licensed.',
  };
  写(path.join(处理后目录, 'summary.json'), `${JSON.stringify(处理, null, 2)}\n`);

  const 表头 = [
    'experiment_id', 'intervention_type', 'scenario_id', 'n_comparable', 'n_blocked',
    'final_tension_mean', 'final_tension_median', 'final_tension_t_lower', 'final_tension_t_upper',
    'final_tension_positive', 'final_tension_zero', 'final_tension_negative',
    'outcome_changed', 'outcome_change_proportion', 'outcome_wilson_lower', 'outcome_wilson_upper',
    'action_difference_share_mean', 'no_op_pairs', 'first_divergence_immediate', 'first_divergence_delayed',
    'first_divergence_none',
  ];
  const 行 = 汇总列表.map((x) => [
    x.experiment_id,
    x.intervention_type,
    x.scenario_id,
    x.n_comparable,
    x.n_blocked,
    x.differences.final_tension.mean,
    x.differences.final_tension.median,
    x.differences.final_tension.t_interval?.lower ?? null,
    x.differences.final_tension.t_interval?.upper ?? null,
    x.differences.final_tension.positive,
    x.differences.final_tension.zero,
    x.differences.final_tension.negative,
    x.outcome.changed,
    x.outcome.proportion,
    x.outcome.wilson_95?.lower ?? null,
    x.outcome.wilson_95?.upper ?? null,
    x.differences.action_difference_share.mean,
    x.direct_effect.no_op_pairs,
    x.path.first_divergence.immediate,
    x.path.first_divergence.delayed,
    x.path.first_divergence.none,
  ]);
  写(
    path.join(处理后目录, 'formal_summary.csv'),
    `${[表头, ...行].map((r) => r.map(csv单元格).join(',')).join('\n')}\n`,
  );

  生成图(汇总列表, 随机性);
  console.log(`Formal experiments complete in ${总用时.toFixed(1)} ms`);
  console.log(`Processed summary -> ${path.relative(根, path.join(处理后目录, 'summary.json'))}`);
}

主流程();

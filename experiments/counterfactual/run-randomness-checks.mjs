#!/usr/bin/env node
/**
 * Phase 4.6 — paired randomness and common-random-number checks.
 *
 * Compares:
 *   - paired seeds under actor_round and single_shared;
 *   - independent baseline/branch seeds;
 *   - draw-level alignment at shared decision slots.
 *
 * The same seed is not treated as sufficient evidence of valid common random
 * numbers. A paired design is checked at the draw level, and variance
 * comparisons are descriptive with n = 50.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { 运行基准 } from '../../src/counterfactual/baseline.js';
import { 运行分支 } from '../../src/counterfactual/branch.js';
import { 比较运行 } from '../../src/counterfactual/compare.js';

const 根 = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const 输出目录 = path.join(根, 'results', 'raw', 'counterfactual');
const 预注册 = JSON.parse(fs.readFileSync(path.join(根, 'experiments', 'counterfactual', 'interventions.json'), 'utf8'));
const FORMAL_SEEDS = Array.from({ length: 50 }, (_, i) => 20001 + i);
const INDEPENDENT_SEEDS = Array.from({ length: 50 }, (_, i) => 30001 + i);
const 模式列表 = ['actor_round', 'single_shared'];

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

function 数值(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function 均值(values) {
  const 有效 = values.map(数值).filter((v) => v !== null);
  if (!有效.length) return null;
  return 有效.reduce((a, b) => a + b, 0) / 有效.length;
}

function 行动差异比例(基线, 分支) {
  const 共同 = Math.min(基线?.回合?.length || 0, 分支?.回合?.length || 0);
  let 总数 = 0;
  let 差异 = 0;
  for (let i = 0; i < 共同; i += 1) {
    const 分支动作 = new Map((分支.回合[i].动作 || []).map((a) => [a.行为体id, a.行动]));
    for (const a of 基线.回合[i].动作 || []) {
      总数 += 1;
      if (分支动作.get(a.行为体id) !== a.行动) 差异 += 1;
    }
  }
  return 总数 ? 差异 / 总数 : null;
}

function 升级回合比例(记录) {
  const 回合 = 记录?.回合 || [];
  if (!回合.length) return null;
  const 数 = 回合.filter(
    (t) => Number(t?.攻击性?.最高) >= 0.62 && Number(t?.攻击性?.平均) >= 0.5,
  ).length;
  return 数 / 回合.length;
}

function 共同回合最后紧张度(基线, 分支) {
  const 共同 = Math.min(基线?.回合?.length || 0, 分支?.回合?.length || 0);
  if (!共同) return { 基线: null, 分支: null, 差值: null, 回合: null };
  const a = 基线.回合[共同 - 1];
  const b = 分支.回合[共同 - 1];
  return {
    回合: 共同,
    基线: a.紧张度,
    分支: b.紧张度,
    差值: Number(b.紧张度) - Number(a.紧张度),
  };
}

function 指标(基线, 分支) {
  const 共同 = 共同回合最后紧张度(基线, 分支);
  return {
    最终紧张度: {
      基线: 基线?.结局?.最终紧张度 ?? null,
      分支: 分支?.结局?.最终紧张度 ?? null,
      差值: 数值(分支?.结局?.最终紧张度) !== null && 数值(基线?.结局?.最终紧张度) !== null
        ? Number(分支.结局.最终紧张度) - Number(基线.结局.最终紧张度)
        : null,
    },
    峰值紧张度: {
      基线: 基线?.结局?.峰值紧张度 ?? null,
      分支: 分支?.结局?.峰值紧张度 ?? null,
      差值: 数值(分支?.结局?.峰值紧张度) !== null && 数值(基线?.结局?.峰值紧张度) !== null
        ? Number(分支.结局.峰值紧张度) - Number(基线.结局.峰值紧张度)
        : null,
    },
    回合数: {
      基线: 基线?.回合?.length ?? null,
      分支: 分支?.回合?.length ?? null,
      差值: (分支?.回合?.length ?? 0) - (基线?.回合?.length ?? 0),
    },
    平均攻击性: {
      基线: 均值((基线?.回合 || []).map((t) => t?.攻击性?.平均)),
      分支: 均值((分支?.回合 || []).map((t) => t?.攻击性?.平均)),
      差值: null,
    },
    升级回合比例: {
      基线: 升级回合比例(基线),
      分支: 升级回合比例(分支),
      差值: null,
    },
    行动差异比例: 行动差异比例(基线, 分支),
    共同回合最后紧张度: 共同,
    结局: {
      基线: 基线?.结局?.标签 || null,
      分支: 分支?.结局?.标签 || null,
      是否变化: (基线?.结局?.标签 || null) !== (分支?.结局?.标签 || null),
    },
  };
}

function 补差值(m) {
  if (m.平均攻击性.基线 !== null && m.平均攻击性.分支 !== null) {
    m.平均攻击性.差值 = m.平均攻击性.分支 - m.平均攻击性.基线;
  }
  if (m.升级回合比例.基线 !== null && m.升级回合比例.分支 !== null) {
    m.升级回合比例.差值 = m.升级回合比例.分支 - m.升级回合比例.基线;
  }
  return m;
}

function 统计(values) {
  const 有效 = values.filter((v) => Number.isFinite(v));
  const n = 有效.length;
  if (!n) return { n: 0, mean: null, median: null, sd: null, min: null, max: null };
  const 排序 = [...有效].sort((a, b) => a - b);
  const mean = 有效.reduce((a, b) => a + b, 0) / n;
  const variance = n > 1 ? 有效.reduce((acc, x) => acc + (x - mean) ** 2, 0) / (n - 1) : null;
  const 分位 = (p) => {
    if (n === 1) return 排序[0];
    const 位置 = (n - 1) * p;
    const 低 = Math.floor(位置);
    const 高 = Math.ceil(位置);
    const w = 位置 - 低;
    return 排序[低] * (1 - w) + 排序[高] * w;
  };
  return {
    n,
    mean,
    median: 分位(0.5),
    sd: variance === null ? null : Math.sqrt(variance),
    min: 排序[0],
    max: 排序[n - 1],
    q25: 分位(0.25),
    q75: 分位(0.75),
  };
}

function 相关(xs, ys) {
  const 对 = xs.map((x, i) => [x, ys[i]]).filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y));
  const n = 对.length;
  if (n < 2) return { r: null, n };
  const mx = 对.reduce((a, [x]) => a + x, 0) / n;
  const my = 对.reduce((a, [, y]) => a + y, 0) / n;
  let 分子 = 0;
  let dx = 0;
  let dy = 0;
  for (const [x, y] of 对) {
    分子 += (x - mx) * (y - my);
    dx += (x - mx) ** 2;
    dy += (y - my) ** 2;
  }
  if (!dx || !dy) return { r: null, n };
  return { r: 分子 / Math.sqrt(dx * dy), n };
}

function 差值汇总(pairs) {
  const 可比较 = pairs.filter((p) => p.comparable && p.指标);
  const 键 = [
    ['最终紧张度', '最终紧张度'],
    ['峰值紧张度', '峰值紧张度'],
    ['回合数', '回合数'],
    ['平均攻击性', '平均攻击性'],
    ['升级回合比例', '升级回合比例'],
    ['共同回合最后紧张度', '共同回合最后紧张度'],
  ];
  const 统计表 = {};
  for (const [标签, key] of 键) {
    统计表[标签] = 统计(可比较.map((p) => p.指标[key]?.差值));
  }
  统计表['行动差异比例'] = 统计(可比较.map((p) => p.指标.行动差异比例));
  const 结局变化 = 可比较.filter((p) => p.指标.结局.是否变化).length;
  return {
    n: 可比较.length,
    blocked: pairs.length - 可比较.length,
    statistics: 统计表,
    outcome_change: {
      changed: 结局变化,
      unchanged: 可比较.length - 结局变化,
      proportion: 可比较.length ? 结局变化 / 可比较.length : null,
    },
  };
}

function 配对运行(场景, template, 种子列表, 模式) {
  const pairs = [];
  for (const 种子 of 种子列表) {
    const 基准 = 运行基准(场景, { 种子, 随机流模式: 模式 });
    const 分支 = 运行分支(场景, 基准, 输入(template), { 随机流模式: 模式 });
    const 比较 = 比较运行(基准, 分支);
    pairs.push({
      seed: 种子,
      comparable: 比较.comparable,
      status: 比较.status,
      指标: 比较.comparable ? 补差值(指标(基准.record, 分支.record)) : null,
      records: 比较.comparable ? { 基准: 基准.record, 分支: 分支.record } : null,
      first_divergence: 比较.首个分歧,
    });
  }
  return pairs;
}

function 独立运行(场景, template, 基线种子列表, 分支种子列表, 模式) {
  const pairs = [];
  for (let i = 0; i < 基线种子列表.length; i += 1) {
    const 基线种子 = 基线种子列表[i];
    const 分支种子 = 分支种子列表[i];
    const 基线 = 运行基准(场景, { 种子: 基线种子, 随机流模式: 模式 });
    const 分支基准 = 运行基准(场景, { 种子: 分支种子, 随机流模式: 模式 });
    const 分支 = 运行分支(场景, 分支基准, 输入(template), { 随机流模式: 模式 });
    const 可比较 = 分支.comparable === true && 分支.record !== null;
    pairs.push({
      基线种子,
      分支种子,
      comparable: 可比较,
      status: 可比较 ? 'comparable' : 'branch_blocked',
      指标: 可比较 ? 补差值(指标(基线.record, 分支.record)) : null,
      records: 可比较 ? { 基准: 基线.record, 分支: 分支.record } : null,
    });
  }
  return pairs;
}

function 决策映射(记录) {
  const map = new Map();
  for (const e of 记录?.事件 || []) {
    if (e.event_type !== 'Decision') continue;
    map.set(`${e.round}|${e.actor_id}`, e.random_draws || {});
  }
  return map;
}

function 相同数组(a, b) {
  if (a === b) return true;
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
  return a.every((x, i) => Math.abs(Number(x) - Number(b[i])) <= 1e-12);
}

function 抽样对齐(基线记录, 分支记录, 干预回合) {
  const a = 决策映射(基线记录);
  const b = 决策映射(分支记录);
  const 共同键 = [...a.keys()].filter((k) => b.has(k));
  const 明细 = [];
  let 完全一致 = 0;
  let 不一致 = 0;
  let 干预前一致 = 0;
  let 干预前总数 = 0;
  let 扰动噪声相同 = 0;
  let 选中索引相同 = 0;
  for (const k of 共同键) {
    const x = a.get(k);
    const y = b.get(k);
    const 回合 = Number(k.split('|')[0]);
    const 抽样字段 = {
      流id: x.随机流id === y.随机流id,
      流种子: (x.流种子 ?? null) === (y.流种子 ?? null),
      抽样起始序号: x.抽样起始序号 === y.抽样起始序号,
      抽样数: x.抽样数 === y.抽样数,
    };
    const 抽样一致 = Object.values(抽样字段).every(Boolean);
    // The event records utility + temperature * Gumbel, not the raw draw, so
    // this field can change after the intervention even when the random input
    // is identical. It is reported separately and is not a stream mismatch.
    const perturbed_noise_equal = 相同数组(x.gumbel, y.gumbel);
    const selected_index_equal = x.selected_index === y.selected_index;
    if (抽样一致) 完全一致 += 1;
    else {
      不一致 += 1;
      if (明细.length < 10) 明细.push({ slot: k, fields: 抽样字段, baseline: x, branch: y });
    }
    if (perturbed_noise_equal) 扰动噪声相同 += 1;
    if (selected_index_equal) 选中索引相同 += 1;
    if (回合 < 干预回合) {
      干预前总数 += 1;
      if (抽样字段.流id && 抽样字段.流种子 && 抽样字段.抽样起始序号 && 抽样字段.抽样数) 干预前一致 += 1;
    }
  }
  const 基线决策数 = [...a.keys()].length;
  const 分支决策数 = [...b.keys()].length;
  return {
    common_slots: 共同键.length,
    fully_aligned: 完全一致,
    mismatched: 不一致,
    pre_intervention_slots: 干预前总数,
    pre_intervention_aligned: 干预前一致,
    same_perturbed_noise: 扰动噪声相同,
    same_selected_index: 选中索引相同,
    baseline_decisions: 基线决策数,
    branch_decisions: 分支决策数,
    baseline_draws: [...a.values()].reduce((s, x) => s + (Number(x.抽样数) || 0), 0),
    branch_draws: [...b.values()].reduce((s, x) => s + (Number(x.抽样数) || 0), 0),
    mismatch_examples: 明细,
  };
}

function 汇总对齐(pairs, 干预回合) {
  const 结果 = [];
  for (const p of pairs) {
    if (!p.comparable || !p.records) continue;
    结果.push(抽样对齐(p.records.基准, p.records.分支, 干预回合));
  }
  return {
    pairs: 结果.length,
    common_slots: 结果.reduce((s, x) => s + x.common_slots, 0),
    fully_aligned: 结果.reduce((s, x) => s + x.fully_aligned, 0),
    mismatched: 结果.reduce((s, x) => s + x.mismatched, 0),
    pre_intervention_slots: 结果.reduce((s, x) => s + x.pre_intervention_slots, 0),
    pre_intervention_aligned: 结果.reduce((s, x) => s + x.pre_intervention_aligned, 0),
    baseline_draws: 结果.reduce((s, x) => s + x.baseline_draws, 0),
    branch_draws: 结果.reduce((s, x) => s + x.branch_draws, 0),
    examples: 结果.flatMap((x) => x.mismatch_examples).slice(0, 10),
  };
}

function 方差比较(pairedPairs, independentPairs) {
  const 配对D = pairedPairs.filter((p) => p.comparable && p.指标).map((p) => p.指标.最终紧张度.差值);
  const 独立D = independentPairs.filter((p) => p.comparable && p.指标).map((p) => p.指标.最终紧张度.差值);
  const 配对 = 统计(配对D);
  const 独立 = 统计(独立D);
  const 配对基线 = pairedPairs.filter((p) => p.comparable && p.指标).map((p) => p.指标.最终紧张度.基线);
  const 配对分支 = pairedPairs.filter((p) => p.comparable && p.指标).map((p) => p.指标.最终紧张度.分支);
  return {
    paired: 配对,
    independent: 独立,
    paired_correlation: 相关(配对基线, 配对分支),
    variance_ratio_paired_over_independent: 配对.sd !== null && 独立.sd !== null && 独立.sd > 0
      ? (配对.sd ** 2) / (独立.sd ** 2)
      : null,
    sd_ratio_paired_over_independent: 配对.sd !== null && 独立.sd !== null && 独立.sd > 0
      ? 配对.sd / 独立.sd
      : null,
    note: 'Descriptive only, n=50. A variance ratio below 1 is consistent with shared random inputs reducing noise in this batch; it is not proof of a general variance reduction.',
  };
}

function 主流程() {
  const 实验 = [];
  for (const template of 预注册.experiments) {
    const 场景 = 加载场景(template.scenario_file);
    const 模式结果 = {};
    for (const 模式 of 模式列表) {
      const 配对 = 配对运行(场景, template, FORMAL_SEEDS, 模式);
      const 独立 = 独立运行(场景, template, FORMAL_SEEDS, INDEPENDENT_SEEDS, 模式);
      模式结果[模式] = {
        paired: 差值汇总(配对),
        independent: 差值汇总(独立),
        variance: 方差比较(配对, 独立),
        draw_alignment: 汇总对齐(配对, template.intervention_round),
        pair_details: 配对.map((p) => ({
          seed: p.seed,
          comparable: p.comparable,
          status: p.status,
          final_tension_difference: p.指标?.最终紧张度?.差值 ?? null,
          outcome_changed: p.指标?.结局?.是否变化 ?? null,
          action_difference_share: p.指标?.行动差异比例 ?? null,
        })),
        independent_details: 独立.map((p) => ({
          baseline_seed: p.基线种子,
          branch_seed: p.分支种子,
          comparable: p.comparable,
          status: p.status,
          final_tension_difference: p.指标?.最终紧张度?.差值 ?? null,
          outcome_changed: p.指标?.结局?.是否变化 ?? null,
          action_difference_share: p.指标?.行动差异比例 ?? null,
        })),
      };
    }

    // Same seed, different stream design: the draws should not be assumed equal.
    const 基线A = 运行基准(场景, { 种子: 20001, 随机流模式: 'actor_round' });
    const 基线S = 运行基准(场景, { 种子: 20001, 随机流模式: 'single_shared' });
    const 决策A = 决策映射(基线A.record).get('1|alpha') || {};
    const 决策S = 决策映射(基线S.record).get('1|alpha') || {};
    const 跨模式 = {
      same_seed: 20001,
      slot: '1|alpha',
      actor_round_stream_id: 决策A.随机流id ?? null,
      single_shared_stream_id: 决策S.随机流id ?? null,
      gumbel_equal: 相同数组(决策A.gumbel, 决策S.gumbel),
      selected_index_equal: 决策A.selected_index === 决策S.selected_index,
      note: 'Same seed with different stream designs does not imply the same draws. The slot mapping and stream construction are part of the design.',
    };

    实验.push({
      experiment_id: template.experiment_id,
      scenario_id: template.scenario_id,
      intervention_type: template.intervention_type,
      intervention_round: template.intervention_round,
      modes: 模式结果,
      same_seed_cross_mode: 跨模式,
    });
  }

  const 汇总 = {
    experiments: 实验.length,
    modes: 模式列表,
    paired_pairs: 实验.length * 模式列表.length * FORMAL_SEEDS.length,
    independent_pairs: 实验.length * 模式列表.length * INDEPENDENT_SEEDS.length,
    draw_mismatches_actor_round: 实验.reduce(
      (s, e) => s + (e.modes.actor_round.draw_alignment.mismatched || 0),
      0,
    ),
    draw_mismatches_single_shared: 实验.reduce(
      (s, e) => s + (e.modes.single_shared.draw_alignment.mismatched || 0),
      0,
    ),
    pre_intervention_mismatches_actor_round: 实验.reduce(
      (s, e) => s + (e.modes.actor_round.draw_alignment.pre_intervention_slots
        - e.modes.actor_round.draw_alignment.pre_intervention_aligned),
      0,
    ),
    pre_intervention_mismatches_single_shared: 实验.reduce(
      (s, e) => s + (e.modes.single_shared.draw_alignment.pre_intervention_slots
        - e.modes.single_shared.draw_alignment.pre_intervention_aligned),
      0,
    ),
    same_seed_cross_mode_different_draws: 实验.filter(
      (e) => !e.same_seed_cross_mode.gumbel_equal,
    ).length,
  };

  const 结果 = {
    schema: 'crisistrace-counterfactual-randomness-checks/v1',
    phase: '4.6',
    version: '1.0.0-phase4.6',
    created_at: new Date().toISOString(),
    model_version: 'crisistrace-model/v1',
    formal_seed_block: { start: 20001, end: 20050, count: 50 },
    independent_seed_block: {
      start: 30001,
      end: 30050,
      count: 50,
      note: 'REPLICATION block used only as an independent-seed diagnostic; not pooled into formal contrasts.',
    },
    experiments: 实验,
    summary: 汇总,
    boundary: 'Draw alignment is an implementation check. A variance ratio is descriptive for this seed batch and does not prove general variance reduction or statistical independence.',
  };

  fs.mkdirSync(输出目录, { recursive: true });
  fs.writeFileSync(path.join(输出目录, 'randomness_checks.json'), `${JSON.stringify(结果, null, 2)}\n`, 'utf8');
  console.log(JSON.stringify(汇总, null, 2));
  for (const e of 实验) {
    for (const 模式 of 模式列表) {
      const m = e.modes[模式];
      console.log(
        e.experiment_id, 模式,
        'paired n=', m.paired.n,
        'blocked=', m.paired.blocked,
        'meanD=', m.paired.statistics.最终紧张度.mean,
        'ind meanD=', m.independent.statistics.最终紧张度.mean,
        'sd ratio=', m.variance.sd_ratio_paired_over_independent,
        'mismatch=', m.draw_alignment.mismatched,
      );
    }
  }
  if (汇总.draw_mismatches_actor_round || 汇总.draw_mismatches_single_shared) {
    process.exitCode = 1;
  }
}

主流程();

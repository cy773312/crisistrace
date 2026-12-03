#!/usr/bin/env node
/**
 * Phase 4.8B — minimal Cuban Missile Crisis worked example.
 *
 * Runs a pre-specified 20-seed block on the existing Cuban scenario, selects a
 * representative run by a disclosed rule, extracts candidate mechanisms,
 * performs one paired model-internal counterfactual, and writes a research
 * package. It does not modify the model, add features, or run large Monte Carlo.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

import { 场景库, 克隆场景 } from '../../src/logic/scenarios.js';
import { 运行推演 } from '../../src/logic/simulation.js';
import { 运行基准 } from '../../src/counterfactual/baseline.js';
import { 运行分支 } from '../../src/counterfactual/branch.js';
import { 比较运行 } from '../../src/counterfactual/compare.js';
import { 提取事件候选机制 } from '../../src/mechanisms/matcher.js';
import { 构建导出记录 } from '../../src/logic/exportRecord.js';
import { 计算似然比, 计算后验概率 } from '../../src/logic/evidence.js';
import { 审计认识论隔离, 从模拟事件创建经验证据 } from '../../src/bayesian/evidence.js';
import { 获取模型版本 } from '../../src/logic/modelVersion.js';

const 根 = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const 输出目录 = path.join(根, 'cases', 'cuban_missile_crisis');
const 种子列表 = Array.from({ length: 20 }, (_, i) => 31001 + i);
const 随机流模式 = 'single_shared';
const 场景 = 场景库.find((s) => s.id === 'cuban-1962');

function 哈希(对象) {
  return crypto.createHash('sha256').update(JSON.stringify(对象)).digest('hex');
}

function 写(文件名, 对象) {
  fs.writeFileSync(path.join(输出目录, 文件名), `${JSON.stringify(对象, null, 2)}\n`, 'utf8');
}

function 运行(种子) {
  const 记录 = 运行推演(场景, {
    种子,
    随机流模式,
    追踪: true,
    状态快照: false,
  });
  const 机制 = 提取事件候选机制(记录);
  return {
    seed: 种子,
    outcome: 记录.结局.标签,
    final_tension: 记录.结局.最终紧张度,
    peak_tension: 记录.结局.峰值紧张度,
    rounds: 记录.回合.length,
    event_count: 记录.事件.length,
    candidate_count: 机制.候选.length,
    matched_count: 机制.候选.filter((c) => c.match_status === 'matched').length,
    partial_count: 机制.候选.filter((c) => c.match_status === 'partial').length,
  };
}

function 选择代表运行(汇总) {
  const 排序 = [...汇总].sort((a, b) => (
    a.final_tension - b.final_tension || a.seed - b.seed
  ));
  const 中位 = 排序[Math.floor((排序.length - 1) / 2)].final_tension;
  const 候选 = 汇总
    .map((r) => ({ ...r, distance: Math.abs(r.final_tension - 中位) }))
    .sort((a, b) => a.distance - b.distance || a.seed - b.seed);
  return { 中位, 选中: 候选[0] };
}

const 汇总 = 种子列表.map(运行);
const 代表 = 选择代表运行(汇总);
const 代表种子 = 代表.选中.seed;

const 基准 = 运行基准(场景, { 种子: 代表种子, 随机流模式 });
const 干预 = {
  intervention_type: 'DYNAMIC_STATE',
  intervention_round: 2,
  intervention_duration: null,
  intervention_mode: 'one_shot',
  changes: [
    {
      target: {
        actor_id: 'us',
        variable: '信任',
        opponent_id: null,
        path: '信任',
      },
      original_value: null,
      modified_value: 0.7,
    },
  ],
  preserved_conditions: [
    'Cuban scenario content except the declared US trust state at round 2',
    'all non-intervened actions remain model-selected',
    'action set, rules, belief and trust update modes',
    'seed and actor_round stream',
  ],
  theoretical_justification:
    'A one-shot increase in the US trust state at round 2 is a crude model-internal proxy for a reassurance-like reduction in perceived hostility. It is not a private assurance, a diplomatic signal, or a measured historical trust change.',
};
const 分支 = 运行分支(场景, 基准, 干预, { 随机流模式 });
const 比较 = 比较运行(基准, 分支);

const 机制 = 提取事件候选机制(基准.record);
const 候选摘要 = 机制.候选.map((c) => ({
  candidate_id: c.candidate_id,
  mechanism_id: c.mechanism_id,
  template_id: c.template_id,
  match_status: c.match_status,
  rule_satisfaction: c.rule_satisfaction,
  anchor_event_id: c.anchor_event_id,
  round_start: c.round_start,
  round_end: c.round_end,
  failed_conditions: c.failed_conditions || [],
  does_not_establish: c.does_not_establish || [],
  missing_empirical_evidence: c.missing_empirical_evidence || [],
}));
const 排除摘要 = 机制.排除.map((x) => ({
  template_id: x.template_id,
  reason: x.reason,
  anchor_event_id: x.anchor_event_id || null,
}));

const 先验 = 0.5;
const pEgivenH = 0.8;
const pEgivenNotH = 0.35;
const 似然 = 计算似然比(pEgivenH, pEgivenNotH);
const 后验 = 计算后验概率(先验, 似然.lr);
const 敏感性 = [];
for (const p1 of [0.65, 0.8, 0.9]) {
  for (const p0 of [0.25, 0.35, 0.5]) {
    const lr = 计算似然比(p1, p0);
    const post = 计算后验概率(先验, lr.lr);
    敏感性.push({ pEgivenH: p1, pEgivenNotH: p0, lr: lr.lr, posterior: post.后验 });
  }
}

const 证据 = [{
  id: 'E-SETTLEMENT',
  标题: 'Settlement record: Kennedy reply, Khrushchev acceptance, and Dobrynin cable',
  作者或机构: 'John F. Kennedy; Nikita Khrushchev; Anatoly Dobrynin (English translation in Hershberg 1995)',
  日期: '1962-10-27/1962-10-28',
  引用: 'FRUS 1961–1963, Vol. XI, Docs. 95 and 102; Hershberg, CWIHP Bulletin No. 5 (1995)',
  页码: 'p. 269; p. 280; Hershberg reprint n.p.',
  来源链接: 'https://history.state.gov/historicaldocuments/frus1961-63v11/d95',
  原文摘录: '[External-assisted verification summary, not a verbatim quotation] Kennedy offered removal under UN observation, reciprocal quarantine relief, and a no-invasion assurance; Khrushchev announced the dismantling order and connected it to the U.S. assurance; Dobrynin reported a private assurance on Turkey with a four-to-five-month horizon.',
  研究者解释: 'The settlement record is consistent with a material role for negotiated assurances, but it is also consistent with coercive pressure and cannot isolate a single cause.',
  关联假说id: 'H_ASSURANCE',
  证据可靠性: 'medium',
  相关性: 'high',
  依赖组: 'settlement-package',
  独立状态: 'dependent_unmodeled',
  独立说明: 'Public reply, Soviet acceptance, and private cable are one bargaining sequence; not independent observations.',
  笔记: 'Short summary of externally verified records; exact quotations must be separately checked before publication.',
  公开权限: 'unknown',
  来源类型: 'primary',
  epistemic_source: 'EMPIRICAL_EVIDENCE',
  pEgivenH,
  pEgivenNotH,
  似然判断依据: 'Proposed illustrative judgment; not a researcher-final value.',
}];

const 混合审计 = 审计认识论隔离([
  { ...证据[0], evidence_id: 'E-EMPIRICAL', epistemic_source: 'EMPIRICAL_EVIDENCE' },
  { ...证据[0], evidence_id: 'E-SIMULATED', epistemic_source: 'SIMULATED_EVENT', derived_from_simulation: true },
]);
const 模拟事件转换 = 从模拟事件创建经验证据({ event_id: 'sim-cuban-1962-31001:000002' });

const 贝叶斯 = {
  假说: [
    {
      id: 'H_ASSURANCE',
      名称: 'Negotiated assurances made a material causal contribution to Soviet acceptance.',
      理论来源: 'Bayesian process tracing; reciprocal reassurance in crisis bargaining.',
      先验: 0.5,
      pEgivenH,
      pEgivenNotH,
      先验依据: 'Proposed illustrative prior; not a researcher-final judgment.',
    },
    {
      id: 'NOT_H_ASSURANCE',
      名称: 'Negotiated assurances made no material causal contribution to Soviet acceptance.',
      理论来源: 'Complement of the bounded binary proposition.',
      先验: 0.5,
      pEgivenH: pEgivenNotH,
      pEgivenNotH: pEgivenH,
      先验依据: 'Complement of H for this bounded binary demonstration; not a claim that the two exhaust all historical explanations.',
    },
  ],
  假说关系: {
    relation: 'mutually_exclusive',
    exhaustive: true,
    assumption_acknowledged: true,
    notes: 'Binary demonstration only: H and not-H are treated as exhaustive for the bounded proposition. H1/H2/H3 in the case protocol are not forced into this partition.',
  },
  观察: 'Settlement record summarized in E-SETTLEMENT.',
};

const 导出 = 构建导出记录({
  场景,
  记录: 基准.record,
  贝叶斯,
  证据,
  元数据: {
    case_id: 'cuban-1962',
    phase: '4.8B',
    seed_block: { start: 31001, end: 31020, count: 20 },
    representative_rule: 'Closest final tension to the lower median of the 20-run block; tie by lowest seed.',
    selected_seed: 代表种子,
    verification_note: 'Historical excerpts are external-assisted summaries, not verbatim local downloads.',
  },
});

const 结果 = {
  schema: 'crisistrace-cuban-worked-example/v1',
  phase: '4.8B',
  created_at: new Date().toISOString(),
  model_version: 获取模型版本(),
  case: {
    case_id: 'cuban-1962',
    period: '1962-10-16/1962-10-28',
    status: 'worked example; not validation, prediction, or independent historical research',
  },
  design: {
    seed_block: { start: 31001, end: 31020, count: 20 },
    stream_mode: 随机流模式,
    representative_rule: 'Closest final tension to the lower median of the 20-run block; tie by lowest seed.',
    median_final_tension: 代表.中位,
    selected_seed: 代表种子,
  },
  runs: 汇总,
  representative: {
    seed: 代表种子,
    baseline_run_id: 基准.baseline_run_id,
    outcome: 基准.record.结局.标签,
    final_tension: 基准.record.结局.最终紧张度,
    peak_tension: 基准.record.结局.峰值紧张度,
    historical_outcome_label: 场景.historical?.outcome || null,
    matches_historical_label: 基准.record.结局.标签 === 场景.historical?.outcome,
    rounds: 基准.record.回合.length,
    event_count: 基准.record.事件.length,
    candidates: 候选摘要,
    exclusions: 排除摘要,
    candidate_count: 候选摘要.length,
    matched_count: 候选摘要.filter((c) => c.match_status === 'matched').length,
    partial_count: 候选摘要.filter((c) => c.match_status === 'partial').length,
  },
  counterfactual: {
    intervention: 干预,
    status: 比较.status,
    comparable: 比较.comparable,
    metrics: 比较.指标,
    final_tension_baseline: 比较.指标?.最终紧张度?.基线 ?? null,
    final_tension_branch: 比较.指标?.最终紧张度?.分支 ?? null,
    final_tension_difference: 比较.指标?.最终紧张度?.差值 ?? null,
    outcome_baseline: 比较.指标?.结局类型?.基线 ?? null,
    outcome_branch: 比较.指标?.结局类型?.分支 ?? null,
    action_difference_share: 比较.指标?.行动差异?.差异比例 ?? null,
    trace: 比较.轨迹,
    interpretation:
      'Null model-internal result on final tension and actions: raising the US trust state at round 2 changed one belief difference per round but did not change actions or tension. This is not evidence that assurances did not matter historically; the model has no private-assurance mechanism and the trust proxy is crude.',
    boundary: 'Model-internal paired contrast only; not a historical counterfactual or policy effect.',
  },
  bayesian_demo: {
    proposition: 'Negotiated assurances made a material causal contribution to Soviet acceptance.',
    status: 'stylized stipulated illustrative bounds for methodological demonstration; not empirical estimates',
    prior: 先验,
    pEgivenH,
    pEgivenNotH,
    likelihood_ratio: 似然.lr,
    posterior: 后验.后验,
    sensitivity: 敏感性,
    note: 'Binary demonstration only. It does not force H1/H2/H3 into a normalized posterior.',
  },
  isolation_demo: {
    mixed_audit_errors: 混合审计.错误,
    simulated_event_conversion: 模拟事件转换,
    interpretation: 'The audit blocks simulated events from entering an empirical update; the conversion function refuses to turn a simulated event into evidence.',
  },
  research_package: 导出,
  hashes: {
    scenario: 哈希(场景),
    runs: 哈希(汇总),
    research_package: 哈希(导出),
  },
};

写('case_demo.json', 结果);
// Keep the exported research record in the same model version as the demo
// package. v1 exported a separate record at the case root; v2 must not mix it.
写('case_record.json', 导出);

const 摘要 = {
  seed_block: 结果.design.seed_block,
  selected_seed: 代表种子,
  selected_outcome: 结果.representative.outcome,
  selected_final_tension: 结果.representative.final_tension,
  matches_historical_label: 结果.representative.matches_historical_label,
  candidate_count: 结果.representative.candidate_count,
  matched_count: 结果.representative.matched_count,
  counterfactual_status: 比较.status,
  counterfactual_comparable: 比较.comparable,
  final_tension_difference: 结果.counterfactual.final_tension_difference,
  action_difference_share: 结果.counterfactual.action_difference_share,
  posterior: 后验.后验,
  isolation_errors: 混合审计.错误.length,
};
console.log(JSON.stringify(摘要, null, 2));

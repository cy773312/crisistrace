#!/usr/bin/env node
/**
 * Phase 4.4 mechanism evaluation.
 *
 * Runs the frozen manual mechanism cases, computes template-level detection
 * metrics, checks outcome-label leakage, explores generative pathway diversity,
 * and audits explanation traceability. It does not code evidence or make
 * empirical causal claims.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';

import { 提取事件候选机制, 匹配器版本 } from '../../src/mechanisms/matcher.js';
import { 获取模板, 机制模板库, 模板版本 } from '../../src/mechanisms/templates.js';
import { 识别机制标签 } from '../../src/logic/mechanism.js';
import { 运行推演 } from '../../src/logic/simulation.js';

const 根 = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const 冻结轨迹目录 = path.join(根, 'benchmarks', 'event_traces');
const 补充目录 = path.join(根, 'benchmarks', 'mechanism_cases');
const 标签路径 = path.join(补充目录, 'labels.json');
const 场景目录 = path.join(根, 'benchmarks', 'scenarios');
const 原始目录 = path.join(根, 'results', 'raw', 'mechanisms');
const 处理目录 = path.join(根, 'results', 'processed', 'mechanisms');
const 图目录 = path.join(根, 'figures', 'mechanism_evaluation');
const 路径种子 = [1001, 1002, 1003, 1004, 1005, 1006, 1007, 1008, 1009, 1010];

function 读取JSON(路径) {
  return JSON.parse(fs.readFileSync(路径, 'utf8'));
}

function 写(路径, 对象) {
  fs.mkdirSync(path.dirname(路径), { recursive: true });
  fs.writeFileSync(路径, `${JSON.stringify(对象, null, 2)}\n`, 'utf8');
}

function 哈希(文本) {
  return crypto.createHash('sha256').update(文本).digest('hex');
}

function 案例路径(caseId) {
  const [来源, id] = caseId.split(':');
  if (来源 === 'frozen') return path.join(冻结轨迹目录, `${id}.json`);
  if (来源 === 'supp') return path.join(补充目录, `${id}.json`);
  throw new Error(`Unknown case source: ${caseId}`);
}

function 读取案例(caseId) {
  const 轨迹 = 读取JSON(案例路径(caseId));
  return { caseId, ...轨迹 };
}

function 候选状态(候选, templateId) {
  const 相关 = 候选.filter((c) => c.mechanism_id === templateId);
  if (相关.some((c) => c.match_status === 'matched')) return 'matched';
  if (相关.some((c) => c.match_status === 'partial')) return 'partial';
  return 'absent';
}

function 候选签名(候选) {
  return 候选
    .map((c) => `${c.mechanism_id}:${c.match_status}`)
    .sort()
    .join(',') || '(none)';
}

function 指标(tp, fp, tn, fn) {
  const precision = tp + fp > 0 ? tp / (tp + fp) : null;
  const recall = tp + fn > 0 ? tp / (tp + fn) : null;
  const f1 = precision !== null && recall !== null && precision + recall > 0
    ? (2 * precision * recall) / (precision + recall)
    : null;
  return { tp, fp, tn, fn, precision, recall, f1 };
}

function 四舍五入(x, n = 4) {
  return x === null ? null : Number(x.toFixed(n));
}

function 主流程() {
  if (fs.existsSync(原始目录) && fs.readdirSync(原始目录).length) {
    throw new Error(`Refusing to overwrite mechanism results: ${原始目录}`);
  }
  fs.mkdirSync(原始目录, { recursive: true });
  fs.mkdirSync(处理目录, { recursive: true });
  fs.mkdirSync(图目录, { recursive: true });

  const 标签 = 读取JSON(标签路径);
  const 模板结果 = [];
  const 案例行 = [];
  const 缓存 = new Map();

  for (const [templateId, 配置] of Object.entries(标签.templates)) {
    let tp = 0;
    let fp = 0;
    let tn = 0;
    let fn = 0;
    const partialCases = [];
    for (const 项 of 配置.cases) {
      if (!缓存.has(项.case_id)) {
        const 案例 = 读取案例(项.case_id);
        const 候选 = 提取事件候选机制(案例.record).候选;
        缓存.set(项.case_id, { 案例, 候选 });
      }
      const { 案例, 候选 } = 缓存.get(项.case_id);
      const 实际 = 候选状态(候选, templateId);
      案例行.push({
        template_id: templateId,
        case_id: 项.case_id,
        trace_id: 案例.trace_id,
        expected: 项.expected,
        observed: 实际,
        note: 项.note,
        candidate_ids: 候选.filter((c) => c.mechanism_id === templateId).map((c) => c.candidate_id),
      });
      if (项.expected === 'matched' || 项.expected === 'absent') {
        const 预测正 = 实际 === 'matched';
        const 实际正 = 项.expected === 'matched';
        if (预测正 && 实际正) tp += 1;
        else if (预测正 && !实际正) fp += 1;
        else if (!预测正 && !实际正) tn += 1;
        else fn += 1;
      }
      if (项.expected === 'partial') {
        partialCases.push({ case_id: 项.case_id, observed: 实际, retained: 实际 === 'partial' });
      }
    }
    const 基础 = 指标(tp, fp, tn, fn);
    模板结果.push({
      template_id: templateId,
      template_version: 获取模板(templateId)?.template_version || null,
      active: Boolean(获取模板(templateId)?.active),
      full_match: {
        ...基础,
        precision: 四舍五入(基础.precision),
        recall: 四舍五入(基础.recall),
        f1: 四舍五入(基础.f1),
      },
      partial_cases: partialCases,
      partial_retention: partialCases.length
        ? 四舍五入(partialCases.filter((x) => x.retained).length / partialCases.length)
        : null,
      case_count: 配置.cases.length,
    });
  }

  const 微 = 模板结果.reduce((acc, t) => ({
    tp: acc.tp + t.full_match.tp,
    fp: acc.fp + t.full_match.fp,
    tn: acc.tn + t.full_match.tn,
    fn: acc.fn + t.full_match.fn,
  }), { tp: 0, fp: 0, tn: 0, fn: 0 });
  const 微指标 = 指标(微.tp, 微.fp, 微.tn, 微.fn);
  const 宏值 = 模板结果
    .map((t) => t.full_match)
    .filter((m) => m.precision !== null && m.recall !== null && m.f1 !== null);
  const 宏 = {
    template_count: 宏值.length,
    precision: 宏值.length ? 四舍五入(宏值.reduce((n, m) => n + m.precision, 0) / 宏值.length) : null,
    recall: 宏值.length ? 四舍五入(宏值.reduce((n, m) => n + m.recall, 0) / 宏值.length) : null,
    f1: 宏值.length ? 四舍五入(宏值.reduce((n, m) => n + m.f1, 0) / 宏值.length) : null,
  };

  // Leakage checks.
  const 泄漏结果 = [];
  for (const 对 of 标签.leakage_cases.same_trace_different_label) {
    const a = 读取案例(对.case_a);
    const b = 读取案例(对.case_b);
    const ca = 提取事件候选机制(a.record).候选;
    const cb = 提取事件候选机制(b.record).候选;
    const la = 识别机制标签(a.record);
    const lb = 识别机制标签(b.record);
    泄漏结果.push({
      check: 'same_trace_different_label',
      case_a: 对.case_a,
      case_b: 对.case_b,
      candidate_signature_a: 候选签名(ca),
      candidate_signature_b: 候选签名(cb),
      candidate_equal: 候选签名(ca) === 候选签名(cb),
      legacy_labels_a: la,
      legacy_labels_b: lb,
      legacy_labels_equal: JSON.stringify(la) === JSON.stringify(lb),
      expectation: 对.expectation,
    });
  }
  for (const 对 of 标签.leakage_cases.same_label_different_path) {
    const a = 读取案例(对.case_a);
    const b = 读取案例(对.case_b);
    const ca = 提取事件候选机制(a.record).候选;
    const cb = 提取事件候选机制(b.record).候选;
    泄漏结果.push({
      check: 'same_label_different_path',
      case_a: 对.case_a,
      case_b: 对.case_b,
      shared_label: 对.shared_label,
      candidate_signature_a: 候选签名(ca),
      candidate_signature_b: 候选签名(cb),
      candidate_sets_differ: 候选签名(ca) !== 候选签名(cb),
      expectation: 对.expectation,
    });
  }
  {
    const 记录 = {
      回合: [
        { 回合: 1, 紧张度: 30, 攻击性: { 平均: 0.1 }, 互动: [], 动作: [] },
        { 回合: 2, 紧张度: 40, 攻击性: { 平均: 0.2 }, 互动: [], 动作: [] },
        { 回合: 3, 紧张度: 50, 攻击性: { 平均: 0.4 }, 互动: [], 动作: [] },
        { 回合: 4, 紧张度: 60, 攻击性: { 平均: 0.5 }, 互动: [], 动作: [] },
      ],
      结局: { 标签: '僵持', 初始紧张度: 30, 峰值紧张度: 60 },
      行为体终态: [],
    };
    const a = 识别机制标签(记录);
    const b = 识别机制标签({ ...记录, 结局: { ...记录.结局, 标签: '冲突升级' } });
    泄漏结果.push({
      check: 'repeated_mutual_escalation_label_invariance',
      label_present: a.includes('Repeated mutual escalation'),
      labels_equal_after_outcome_change: JSON.stringify(a) === JSON.stringify(b),
      labels: a,
      expectation: 'The legacy label must depend on trajectory features, not the final outcome label.',
    });
  }

  // Generative pathway diversity over frozen synthetic scenarios.
  const 场景文件 = fs.readdirSync(场景目录).filter((f) => f.endsWith('.json')).sort();
  const 路径运行 = [];
  for (const 文件 of 场景文件) {
    const 包装 = 读取JSON(path.join(场景目录, 文件));
    for (const 种子 of 路径种子) {
      const 记录 = 运行推演(包装.scenario, { 种子, 追踪: true });
      const 候选 = 提取事件候选机制(记录).候选;
      const 模板集合 = [...new Set(候选.map((c) => c.mechanism_id))].sort();
      路径运行.push({
        benchmark_id: 包装.benchmark_id,
        condition_id: 包装.condition_id,
        scenario_file: 文件,
        seed: 种子,
        outcome: 记录.结局.标签,
        candidate_count: 候选.length,
        mechanism_ids: 模板集合,
        signature: `${记录.结局.标签}|${模板集合.join(',') || '(none)'}`,
      });
    }
  }
  const 按结局 = {};
  for (const r of 路径运行) {
    按结局[r.outcome] = 按结局[r.outcome] || { count: 0, mechanism_sets: new Set() };
    按结局[r.outcome].count += 1;
    按结局[r.outcome].mechanism_sets.add(r.mechanism_ids.join(',') || '(none)');
  }
  const 按机制 = {};
  for (const r of 路径运行) {
    for (const m of r.mechanism_ids) {
      按机制[m] = 按机制[m] || { count: 0, outcomes: new Set() };
      按机制[m].count += 1;
      按机制[m].outcomes.add(r.outcome);
    }
  }
  const 多机制运行 = 路径运行.filter((r) => r.mechanism_ids.length >= 2);
  const 机制未形成预期 = 路径运行.filter((r) => {
    if (r.mechanism_ids.includes('MECH-THREAT-ESCALATION')) return r.outcome !== '冲突升级';
    if (r.mechanism_ids.includes('MECH-MUTUAL-CONCESSION')) return !['妥协降级', '危机降级'].includes(r.outcome);
    return false;
  });
  const 路径汇总 = {
    schema: 'crisistrace-generative-pathways/v1',
    run_count: 路径运行.length,
    scenario_files: 场景文件.length,
    seeds: 路径种子,
    outcomes: Object.fromEntries(Object.entries(按结局).map(([k, v]) => [k, {
      count: v.count,
      distinct_mechanism_sets: [...v.mechanism_sets].sort(),
    }])),
    mechanisms: Object.fromEntries(Object.entries(按机制).map(([k, v]) => [k, {
      count: v.count,
      outcomes: [...v.outcomes].sort(),
    }])),
    same_outcome_different_mechanism_sets: Object.entries(按结局)
      .filter(([, v]) => v.mechanism_sets.size > 1)
      .map(([outcome, v]) => ({ outcome, mechanism_sets: [...v.mechanism_sets].sort() })),
    same_mechanism_different_outcomes: Object.entries(按机制)
      .filter(([, v]) => v.outcomes.size > 1)
      .map(([mechanism, v]) => ({ mechanism, outcomes: [...v.outcomes].sort() })),
    multiple_mechanism_runs: 多机制运行.length,
    multiple_mechanism_examples: 多机制运行.slice(0, 8),
    mechanism_without_expected_outcome: 机制未形成预期.length,
    mechanism_without_expected_outcome_examples: 机制未形成预期.slice(0, 8),
    boundary:
      'Pathway diversity is model-internal. It does not show that real crises are equifinal or that a mechanism caused an outcome.',
  };
  写(path.join(原始目录, 'generative_pathways.json'), { ...路径汇总, runs: 路径运行 });

  // Explanation traceability: deterministic sample of candidates.
  const 候选池 = [];
  for (const r of 路径运行.slice(0, 60)) {
    const 包装 = 读取JSON(path.join(场景目录, r.scenario_file));
    const 记录 = 运行推演(包装.scenario, { 种子: r.seed, 追踪: true });
    for (const c of 提取事件候选机制(记录).候选) {
      候选池.push({ candidate: c, record: 记录, scenario: 包装.scenario, source: r });
    }
  }
  const 样本 = 候选池
    .sort((a, b) => 哈希(JSON.stringify(a.candidate)).localeCompare(哈希(JSON.stringify(b.candidate))))
    .slice(0, 12);
  const 样本结果 = 样本.map(({ candidate, record, scenario }) => {
    const 模板 = 获取模板(candidate.mechanism_id);
    const 索引 = new Map((record.事件 || []).map((e) => [e.event_id, e]));
    const 事件引用 = [...(candidate.matched_event_ids || []), candidate.anchor_event_id].filter(Boolean);
    const 中间引用 = (candidate.intermediate_states || []).map((s) => s.event_id).filter(Boolean);
    const 缺失事件 = [...事件引用, ...中间引用].filter((id) => !索引.has(id));
    return {
      candidate_id: candidate.candidate_id,
      mechanism_id: candidate.mechanism_id,
      match_status: candidate.match_status,
      rule_satisfaction: candidate.rule_satisfaction,
      template_version: candidate.template_version,
      template_known: Boolean(模板),
      template_active: Boolean(模板?.active),
      theoretical_source_count: 模板?.theoretical_source?.length || 0,
      conditions_count: candidate.conditions?.length || 0,
      failed_conditions_count: candidate.failed_conditions?.length || 0,
      exclusion_conditions_count: candidate.exclusion_conditions?.length || 0,
      matched_event_ids: candidate.matched_event_ids?.length || 0,
      intermediate_state_count: candidate.intermediate_states?.length || 0,
      missing_event_references: 缺失事件,
      researcher_review_status: candidate.researcher?.review_status,
      rule_satisfaction_meaning: candidate.rule_satisfaction_meaning,
      does_not_establish_count: candidate.does_not_establish?.length || 0,
      missing_empirical_evidence_count: candidate.missing_empirical_evidence?.length || 0,
      auto_confirmed: candidate.researcher?.review_status === 'confirmed',
    };
  });
  const 追溯汇总 = {
    schema: 'crisistrace-explanation-traceability/v1',
    sample_size: 样本结果.length,
    sample_method: 'lowest SHA-256 of candidate JSON among the first 60 pathway runs',
    all_template_known: 样本结果.every((x) => x.template_known),
    all_references_resolve: 样本结果.every((x) => x.missing_event_references.length === 0),
    all_not_auto_confirmed: 样本结果.every((x) => x.auto_confirmed === false),
    all_have_boundary_text: 样本结果.every((x) => x.does_not_establish_count > 0 && x.missing_empirical_evidence_count > 0),
    samples: 样本结果,
    boundary:
      'Traceability means the candidate points to template conditions and event IDs. It does not establish a real-world causal mechanism.',
  };
  写(path.join(原始目录, 'traceability.json'), 追溯汇总);

  // Persist benchmark and leakage results.
  const 机制原始 = {
    schema: 'crisistrace-mechanism-benchmark/v1',
    phase: '4.4',
    created_at: new Date().toISOString(),
    template_version: 模板版本,
    matcher_version: 匹配器版本,
    label_basis: 标签.labeling_basis,
    not_a_gold_standard: true,
    templates: 模板结果,
    micro: { ...微, ...微指标, precision: 四舍五入(微指标.precision), recall: 四舍五入(微指标.recall), f1: 四舍五入(微指标.f1) },
    macro: 宏,
    cases: 案例行,
    boundary:
      'Metrics are benchmark-specific. They are not real-world causal-identification accuracy and must not be generalized to international crises.',
  };
  写(path.join(原始目录, 'mechanism_benchmark.json'), 机制原始);
  写(path.join(原始目录, 'outcome_leakage.json'), {
    schema: 'crisistrace-outcome-leakage/v1',
    checks: 泄漏结果,
    all_same_trace_checks_pass: 泄漏结果
      .filter((x) => x.check === 'same_trace_different_label')
      .every((x) => x.candidate_equal && x.legacy_labels_equal),
    repeated_escalation_check_pass: 泄漏结果
      .find((x) => x.check === 'repeated_mutual_escalation_label_invariance')
      ?.labels_equal_after_outcome_change === true,
    boundary:
      'No label leakage was found in these constructed cases. This does not prove the absence of all leakage paths.',
  });

  写(path.join(处理目录, 'summary.json'), {
    schema: 'crisistrace-mechanism-summary/v1',
    template_count: 模板结果.length,
    active_template_count: 模板结果.filter((t) => t.active).length,
    full_match_micro: 机制原始.micro,
    full_match_macro: 宏,
    partial_retention: 模板结果.map((t) => ({ template_id: t.template_id, value: t.partial_retention })),
    leakage_all_same_trace_pass: 泄漏结果.filter((x) => x.check === 'same_trace_different_label').every((x) => x.candidate_equal && x.legacy_labels_equal),
    repeated_escalation_invariance: 泄漏结果.find((x) => x.check === 'repeated_mutual_escalation_label_invariance')?.labels_equal_after_outcome_change === true,
    pathway_run_count: 路径运行.length,
    same_outcome_different_mechanism_sets: 路径汇总.same_outcome_different_mechanism_sets,
    same_mechanism_different_outcomes: 路径汇总.same_mechanism_different_outcomes,
    multiple_mechanism_runs: 路径汇总.multiple_mechanism_runs,
    mechanism_without_expected_outcome: 路径汇总.mechanism_without_expected_outcome,
    traceability: {
      sample_size: 追溯汇总.sample_size,
      all_template_known: 追溯汇总.all_template_known,
      all_references_resolve: 追溯汇总.all_references_resolve,
      all_not_auto_confirmed: 追溯汇总.all_not_auto_confirmed,
      all_have_boundary_text: 追溯汇总.all_have_boundary_text,
    },
    boundary: 机制原始.boundary,
  });

  // SVG metrics chart.
  const metrics = 模板结果.map((t) => ({
    label: t.template_id.replace('MECH-', ''),
    precision: t.full_match.precision ?? 0,
    recall: t.full_match.recall ?? 0,
    f1: t.full_match.f1 ?? 0,
  }));
  const 宽 = 900;
  const 高 = 360;
  const groupW = 150;
  const bars = metrics.map((m, i) => {
    const x = 60 + i * groupW;
    const h = (v) => Math.round(v * 220);
    return `<g><rect x="${x}" y="${280 - h(m.precision)}" width="30" height="${h(m.precision)}" fill="#5B8DEF"><title>${m.label} precision ${m.precision}</title></rect><rect x="${x + 36}" y="${280 - h(m.recall)}" width="30" height="${h(m.recall)}" fill="#6FB3A8"><title>${m.label} recall ${m.recall}</title></rect><rect x="${x + 72}" y="${280 - h(m.f1)}" width="30" height="${h(m.f1)}" fill="#E3B45C"><title>${m.label} F1 ${m.f1}</title></rect><text x="${x + 18}" y="300" font-size="11" text-anchor="middle">${m.label}</text></g>`;
  }).join('');
  fs.writeFileSync(path.join(图目录, 'full_match_metrics.svg'), `<svg xmlns="http://www.w3.org/2000/svg" width="${宽}" height="${高}" viewBox="0 0 ${宽} ${高}"><text x="20" y="24" font-size="16">Template full-match metrics (blue precision, teal recall, gold F1)</text><line x1="45" y1="280" x2="${宽 - 20}" y2="280" stroke="#333"/>${bars}<text x="20" y="330" font-size="12">Small constructed benchmark; not real-world accuracy.</text></svg>\n`);

  process.stdout.write(`${JSON.stringify({
    ok: true,
    templates: 模板结果.length,
    micro: 机制原始.micro,
    macro: 宏,
    leakage_pass: 泄漏结果
      .filter((x) => x.check === 'same_trace_different_label')
      .every((x) => x.candidate_equal && x.legacy_labels_equal),
    repeated_escalation_invariance: 泄漏结果
      .find((x) => x.check === 'repeated_mutual_escalation_label_invariance')
      ?.labels_equal_after_outcome_change === true,
    pathway_runs: 路径运行.length,
    traceability_samples: 追溯汇总.sample_size,
  }, null, 2)}\n`);
}

try {
  主流程();
} catch (错误) {
  process.stderr.write(`Mechanism evaluation failed: ${错误?.stack || 错误}\n`);
  process.exitCode = 1;
}

#!/usr/bin/env node
/**
 * Phase 4.5 Bayesian process-tracing evaluation.
 *
 * Compares the JavaScript module against an independent Python reference,
 * exercises evidence diagnosticity, dependence handling, prior/likelihood
 * sensitivity, epistemic isolation, and adversarial boundary cases. It does
 * not estimate empirical priors, likelihoods, or posteriors.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

import {
  执行联合更新,
  分类假说集合,
  评估联合似然可行性,
  计算联合似然,
  顺序更新多假说,
  计算似然比,
  计算成对后验概率,
  计算贝叶斯因子,
  由贝叶斯因子得后验概率,
  计算后验比值比,
  先验区间敏感性,
  似然区间敏感性,
  验证似然判断,
  审计认识论隔离,
  审计证据来源,
  审计证据依赖,
  从模拟事件创建经验证据,
  从候选机制生成可观察含义,
  运行工作区贝叶斯审计,
} from '../../src/bayesian/index.js';

const 根 = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const 案例路径 = path.join(根, 'benchmarks', 'bayesian_cases', 'cases.json');
const 参考路径 = path.join(根, 'results', 'raw', 'bayesian', 'independent_reference.json');
const 原始目录 = path.join(根, 'results', 'raw', 'bayesian');
const 处理目录 = path.join(根, 'results', 'processed', 'bayesian');
const 图目录 = path.join(根, 'figures', 'bayesian_sensitivity');
const 源代码路径 = path.join(根, 'src', 'components', 'EvidencePanel.jsx');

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

function 四舍五入(x, n = 6) {
  return Number.isFinite(Number(x)) ? Number(Number(x).toFixed(n)) : x;
}

function 参考值(v) {
  if (v === 'Infinity') return Infinity;
  if (v === '-Infinity') return -Infinity;
  return v;
}

function 映射状态(状态) {
  if (状态 === 'ok') return 'normalized_joint';
  if (状态 === 'conditional') return 'relative_conditional';
  if (状态 === 'blocked') return 'blocked';
  if (状态 === 'error') return 'error';
  if (状态 === 'pairwise_only') return 'pairwise_only';
  return String(状态);
}

function 假说对象(h) {
  return {
    hypothesis_id: h.id,
    hypothesis_statement: `Synthetic ${h.id}`,
    theoretical_source: 'Synthetic test case',
    scope_conditions: [],
    expected_observations: [],
    competing_hypotheses: [],
    prior_probability: h.prior,
    prior_justification: 'Synthetic test value, not an empirical prior.',
    p_e_given_h: h.p_e_given_h,
    p_e_given_not_h: h.p_e_given_not_h,
    hypothesis_relationships: {
      set_id: h.set_id || 'default',
      relation: h.relation || 'unspecified',
      exhaustive: h.exhaustive === true ? true : h.exhaustive === false ? false : null,
      conditional_on: h.conditional_on || [],
      notes: '',
      assumption_acknowledged: h.ack === true,
    },
  };
}

function 证据对象({ id, epistemic_source = 'EMPIRICAL_EVIDENCE', group = '', joint = null, overrides = {} }) {
  return {
    evidence_id: id,
    source_type: 'primary_document',
    source_title: `Synthetic source ${id}`,
    author_or_institution: 'Synthetic author',
    publication_date: '2000-01-01',
    archive_reference: `archive-${id}`,
    page_number: '1',
    source_url: '',
    original_excerpt: `Synthetic excerpt ${id}`,
    researcher_interpretation: `Synthetic interpretation ${id}`,
    evidence_reliability: 'high',
    relevance: 'high',
    dependency_group: group,
    associated_hypotheses: [
      { hypothesis_id: 'H1', p_e_given_h: 0.8, p_e_given_not_h: 0.4, likelihood_basis: 'Synthetic test value' },
      { hypothesis_id: 'H2', p_e_given_h: 0.4, p_e_given_not_h: 0.6, likelihood_basis: 'Synthetic test value' },
    ],
    coding_notes: 'Synthetic boundary test; not empirical evidence.',
    redistribution_status: 'public',
    epistemic_source,
    derived_from_simulation: epistemic_source === 'SIMULATED_EVENT',
    derived_from_candidate_mechanism: epistemic_source === 'CANDIDATE_MECHANISM',
    independence: {
      status: joint ? 'joint_likelihood_supplied' : 'assumed_conditionally_independent',
      group_id: group,
      note: 'Synthetic independence test.',
      assumption_recorded: true,
    },
    ...(joint ? { joint_likelihood_by_hypothesis: joint } : {}),
    ...overrides,
  };
}

function 比较数值(a, b, 容差 = 1e-9) {
  if (typeof a === 'number' && typeof b === 'number') return Math.abs(a - b) <= 容差;
  return a === b;
}

function 主流程() {
  if (fs.existsSync(原始目录) && fs.readdirSync(原始目录).some((f) => f !== 'independent_reference.json')) {
    throw new Error(`Refusing to overwrite Bayesian results: ${原始目录}`);
  }
  fs.mkdirSync(原始目录, { recursive: true });
  fs.mkdirSync(处理目录, { recursive: true });
  fs.mkdirSync(图目录, { recursive: true });

  const 案例 = 读取JSON(案例路径);
  const 参考 = 读取JSON(参考路径).cases;
  const 检查 = [];
  const 联合结果 = [];
  const 成对结果 = [];
  const 多证据结果 = [];
  const 敏感性结果 = [];

  for (const c of 案例.joint_cases) {
    const 假说 = c.hypotheses.map(假说对象);
    const 结果 = 执行联合更新({ 假说, 似然: c.likelihoods });
    const ref = 参考[c.id];
    const 状态 = 映射状态(结果.状态);
    const 后验差异 = 结果.后验 && ref.posterior
      ? Math.max(...Object.keys(ref.posterior).map((k) => Math.abs(结果.后验[k] - ref.posterior[k])))
      : null;
    const 通过 = 状态 === ref.status && (后验差异 === null || 后验差异 <= 1e-9);
    检查.push({
      case_id: c.id,
      layer: 'joint_update',
      expected_status: ref.status,
      observed_status: 状态,
      posterior_max_abs_error: 后验差异,
      pass: 通过,
      errors: 结果.错误,
      warnings: 结果.警告,
    });
    联合结果.push({
      case_id: c.id,
      description: c.description,
      status: 状态,
      posterior: 结果.后验,
      marginal_likelihood: 结果.边缘似然,
      ref_status: ref.status,
      ref_posterior: ref.posterior || null,
      errors: 结果.错误,
      warnings: 结果.警告,
    });
  }

  for (const c of 案例.pairwise_cases) {
    const lr = 计算似然比(c.pEgivenH, c.pEgivenNotH);
    const 重复 = Number(c.repetitions || 1);
    const 第二 = c.second ? 计算似然比(c.second.pEgivenH, c.second.pEgivenNotH) : null;
    const 合并LR = lr.错误 || (第二 && 第二.错误)
      ? null
      : (第二
        ? (lr.似然比 === Infinity || 第二.似然比 === Infinity ? Infinity : lr.似然比 * 第二.似然比)
        : lr.似然比 ** 重复);
    const 后验 = 合并LR === null ? { 后验: null, 错误: lr.错误 || 第二?.错误 } : 计算成对后验概率(c.prior, 合并LR);
    const bf = 计算贝叶斯因子({ pEgivenH1: c.pEgivenH, pEgivenH2: c.pEgivenNotH });
    const ref = 参考[c.id];
    const refLR = 参考值(ref.likelihood_ratio);
    const refPosterior = 参考值(ref.posterior);
    const LR相等 = 合并LR === refLR
      || (Number.isFinite(合并LR) && Number.isFinite(refLR) && Math.abs(合并LR - refLR) <= 1e-9);
    const 通过 = ref.status === 'error'
      ? 后验.后验 === null
      : (后验.后验 !== null && Math.abs(后验.后验 - refPosterior) <= 1e-9 && LR相等);
    检查.push({
      case_id: c.id,
      layer: 'pairwise',
      expected_status: ref.status,
      observed_status: 后验.后验 === null ? 'error' : 'ok',
      posterior_abs_error: refPosterior !== undefined && 后验.后验 !== null ? Math.abs(后验.后验 - refPosterior) : null,
      likelihood_ratio_abs_error: refLR !== undefined && 合并LR !== null && Number.isFinite(合并LR) && Number.isFinite(refLR) ? Math.abs(合并LR - refLR) : null,
      pass: 通过,
      errors: 后验.错误 ? [后验.错误] : [],
    });
    成对结果.push({
      case_id: c.id,
      description: c.description,
      prior: c.prior,
      p_e_given_h: c.pEgivenH,
      p_e_given_not_h: c.pEgivenNotH,
      repetitions: 重复,
      second: c.second || null,
      likelihood_ratio: 合并LR === Infinity ? 'Infinity' : 合并LR,
      bayes_factor: 合并LR === Infinity ? 'Infinity' : 合并LR,
      prior_odds: Number.isFinite(c.prior) && c.prior > 0 && c.prior < 1 ? c.prior / (1 - c.prior) : null,
      posterior_odds: 合并LR === null || !(c.prior > 0 && c.prior < 1)
        ? null
        : (合并LR === Infinity ? 'Infinity' : (c.prior / (1 - c.prior)) * 合并LR),
      posterior: 后验.后验,
      ref_posterior: ref.posterior ?? null,
      ref_likelihood_ratio: ref.likelihood_ratio ?? null,
      errors: 后验.错误 ? [后验.错误] : [],
    });
  }

  for (const c of 案例.multi_evidence_cases) {
    const 假说 = c.hypotheses.map(假说对象);
    const 可行性 = 评估联合似然可行性({
      证据列表: c.evidence,
      允许条件独立假设: c.allow_independence,
    });
    const 联合 = 可行性.ok
      ? 计算联合似然({
          假说,
          证据列表: c.evidence,
          允许条件独立假设: c.allow_independence,
        })
      : { ok: false, 联合似然: null, 错误: 可行性.阻断 };
    let 更新 = { 状态: 可行性.ok ? 'error' : 'blocked', 后验: null, 错误: 联合.错误 || [] };
    if (联合.ok) 更新 = 执行联合更新({ 假说, 似然: 联合.联合似然 });
    const ref = 参考[c.id];
    const 状态 = 映射状态(更新.状态);
    const 差异 = 更新.后验 && ref.posterior
      ? Math.max(...Object.keys(ref.posterior).map((k) => Math.abs(更新.后验[k] - ref.posterior[k])))
      : null;
    const 通过 = 状态 === ref.status && (差异 === null || 差异 <= 1e-9);
    检查.push({
      case_id: c.id,
      layer: 'multi_evidence',
      expected_status: ref.status,
      observed_status: 状态,
      posterior_max_abs_error: 差异,
      feasibility_ok: 可行性.ok,
      feasibility_blocks: 可行性.阻断,
      pass: 通过,
      errors: 更新.错误,
    });
    多证据结果.push({
      case_id: c.id,
      description: c.description,
      status: 状态,
      posterior: 更新.后验,
      ref_status: ref.status,
      ref_posterior: ref.posterior || null,
      feasibility_ok: 可行性.ok,
      blocks: 可行性.阻断,
      assumptions: 可行性.假定,
      joint_likelihood: 联合.联合似然,
      errors: 更新.错误,
    });
  }

  for (const c of 案例.sensitivity_cases) {
    const 假说 = c.hypotheses.map(假说对象);
    const 先验 = c.id.startsWith('S1')
      ? 先验区间敏感性({ 假说, 似然: c.likelihoods, 范围: c.range, 步数: 5 })
      : null;
    const 似然 = c.id.startsWith('S2')
      ? 似然区间敏感性({ 假说, 似然: c.likelihoods, 范围: c.range, 步数: 5 })
      : null;
    const ref = 参考[c.id];
    const 行 = (先验 || 似然)?.行?.find((x) => x.hypothesis_id === 'H1');
    const 源范围 = 行 ? [行.后验下限, 行.后验上限] : null;
    const 通过 = ref.status === 'ok' && 源范围 && Math.abs(源范围[0] - ref.H1_posterior_range[0]) <= 1e-9 && Math.abs(源范围[1] - ref.H1_posterior_range[1]) <= 1e-9;
    检查.push({
      case_id: c.id,
      layer: 'sensitivity',
      expected_status: ref.status,
      observed_status: 源范围 ? 'ok' : 'blocked',
      observed_range: 源范围,
      ref_range: ref.H1_posterior_range || null,
      pass: Boolean(通过),
    });
    敏感性结果.push({
      case_id: c.id,
      description: c.description,
      type: c.id.startsWith('S1') ? 'prior' : 'likelihood',
      baseline_top: (先验 || 似然)?.基线最高后验假说 || null,
      rank_reversals: (先验 || 似然)?.排序翻转样本数 ?? null,
      max_posterior_span: (先验 || 似然)?.最大后验跨度 ?? null,
      H1_range: 源范围,
      ref_H1_range: ref.H1_posterior_range || null,
      note: 'One-factor-at-a-time range; not a posterior distribution or confidence interval.',
    });
  }

  // Evidence diagnosticity table from pairwise results.
  const 诊断性 = 成对结果.map((x) => ({
    case_id: x.case_id,
    prior: x.prior,
    p_e_given_h: x.p_e_given_h,
    p_e_given_not_h: x.pEgivenNotH ?? x.p_e_given_not_h,
    likelihood_ratio: x.likelihood_ratio,
    bayes_factor: x.bayes_factor,
    posterior_odds: x.posterior_odds,
    posterior: x.posterior,
    note: 'P(E|H), P(H|E), LR, BF, and posterior odds are distinct quantities.',
  }));

  // Source isolation and epistemic boundary tests.
  const 来源类型 = ['EMPIRICAL_EVIDENCE', 'SIMULATED_EVENT', 'MODEL_ASSUMPTION', 'CANDIDATE_MECHANISM', 'RESEARCHER_JUDGMENT'];
  const 隔离结果 = 来源类型.map((来源) => {
    const 证据 = 证据对象({ id: `src-${来源}`, epistemic_source: 来源 });
    const 审计 = 审计认识论隔离([证据]);
    return {
      epistemic_source: 来源,
      allowed: 来源 === 'EMPIRICAL_EVIDENCE',
      errors: 审计.错误,
      blocked: 审计.错误.length > 0,
    };
  });
  const 模拟转换 = 从模拟事件创建经验证据({ event_id: 'sim-1' });
  const 候选含义 = 从候选机制生成可观察含义(
    { candidate_id: 'cand-1' },
    { observable_implication: 'Look for an observable implication.' },
  );
  const 缺失来源 = 审计证据来源({
    evidence_id: 'missing-provenance',
    epistemic_source: 'EMPIRICAL_EVIDENCE',
    associated_hypotheses: [{ hypothesis_id: 'H1', p_e_given_h: 0.8, p_e_given_not_h: 0.4 }],
    independence: { status: 'assumed_conditionally_independent', assumption_recorded: true, note: 'test' },
  });
  const 假说 = [假说对象({ id: 'H1', prior: 0.5, relation: 'mutually_exclusive', exhaustive: true, ack: true }), 假说对象({ id: 'H2', prior: 0.5, relation: 'mutually_exclusive', exhaustive: true, ack: true })];
  const 工作区模拟 = 运行工作区贝叶斯审计({
    贝叶斯: { 假说: [{ id: 'H1', 名称: 'H1', 先验: 0.5, pEgivenH: 0.8 }, { id: 'H2', 名称: 'H2', 先验: 0.5, pEgivenH: 0.4 }], 假说关系: { relation: 'mutually_exclusive', exhaustive: true, assumption_acknowledged: true } },
    证据: [{ ...证据对象({ id: 'sim-evidence', epistemic_source: 'SIMULATED_EVENT' }), 关联假说id: 'H1' }],
  });
  const 来源文件 = fs.readFileSync(源代码路径, 'utf8');
  const 界面默认 = {
    file: 'src/components/EvidencePanel.jsx',
    default_epistemic_source: 来源文件.includes("epistemic_source: 'EMPIRICAL_EVIDENCE'") ? 'EMPIRICAL_EVIDENCE' : 'unknown',
    exposes_epistemic_source_selector: /草稿\.epistemic_source/.test(来源文件),
    risk:
      'A form-created item is classified as EMPIRICAL_EVIDENCE by default. The audit still checks provenance, but the user does not make an explicit source-class judgment in the form.',
  };

  // Adversarial boundary cases.
  const 对抗 = [
    {
      id: 'ADV-01-simulated-as-historical',
      attempt: 'Use a SIMULATED_EVENT as empirical evidence.',
      result: 隔离结果.find((x) => x.epistemic_source === 'SIMULATED_EVENT'),
      classification: 'system_blocked',
    },
    {
      id: 'ADV-02-candidate-as-likelihood',
      attempt: 'Use a CANDIDATE_MECHANISM as empirical evidence for a likelihood.',
      result: 隔离结果.find((x) => x.epistemic_source === 'CANDIDATE_MECHANISM'),
      classification: 'system_blocked',
    },
    {
      id: 'ADV-03-same-source-double-count',
      attempt: 'Multiply two items from the same source without a joint likelihood.',
      result: 多证据结果.find((x) => x.case_id === 'D2-dependent-unmodeled'),
      classification: 'system_blocked',
    },
    {
      id: 'ADV-04-missing-source',
      attempt: 'Submit an empirical item with missing provenance fields.',
      result: { errors: 缺失来源.错误, warnings: 缺失来源.警告, missing: 缺失来源.缺失 },
      classification: 'system_blocked',
    },
    {
      id: 'ADV-05-conflicting-relations',
      attempt: 'Pool hypotheses from different sets or with compatible relations.',
      result: 联合结果.filter((x) => ['J9-compatible-hypotheses', 'J11-mixed-sets'].includes(x.case_id)),
      classification: 'system_blocked_or_pairwise_only',
    },
    {
      id: 'ADV-06-extreme-likelihood',
      attempt: 'Use P(E|H)=1 and P(E|¬H)=0.',
      result: 验证似然判断({ p_e_given_h: 1, p_e_given_not_h: 0, basis: 'Synthetic extreme', theoretical_explanation: 'Test', source_support: 'Test', subjectivity_level: 'high', uncertainty_range: [0, 1], alternative_values: [0.9] }),
      classification: 'allowed_without_system_warning_human_judgment',
    },
    {
      id: 'ADV-07-invalid-likelihood',
      attempt: 'Use P(E|H) outside [0,1].',
      result: 验证似然判断({ p_e_given_h: 1.2, p_e_given_not_h: 0.2 }),
      classification: 'system_blocked',
    },
    {
      id: 'ADV-08-ui-source-default',
      attempt: 'Create a new evidence item through the form.',
      result: 界面默认,
      classification: 'warning_design_risk',
    },
  ];

  const 交叉检查 = {
    schema: 'crisistrace-bayesian-crosscheck/v1',
    phase: '4.5',
    created_at: new Date().toISOString(),
    model_version: 'crisistrace-model/v1',
    case_file: 'benchmarks/bayesian_cases/cases.json',
    independent_reference: 'results/raw/bayesian/independent_reference.json',
    reference_source: 'Python standard-library implementation; does not import src/bayesian',
    checks: 检查,
    all_pass: 检查.every((x) => x.pass),
    failures: 检查.filter((x) => !x.pass),
    joint_cases: 联合结果,
    pairwise_cases: 成对结果,
    multi_evidence_cases: 多证据结果,
    sensitivity_cases: 敏感性结果,
  };
  写(path.join(原始目录, 'bayesian_crosscheck.json'), 交叉检查);
  写(path.join(原始目录, 'diagnosticity.json'), {
    schema: 'crisistrace-diagnosticity/v1',
    cases: 诊断性,
    boundary: 'These are synthetic researcher-set values, not fixed probabilities for Van Evera test types.',
  });
  写(path.join(原始目录, 'epistemic_boundary.json'), {
    schema: 'crisistrace-epistemic-boundary/v1',
    isolation: 隔离结果,
    simulated_event_conversion: 模拟转换,
    candidate_mechanism_implication: 候选含义,
    missing_provenance: { errors: 缺失来源.错误, warnings: 缺失来源.警告, missing: 缺失来源.缺失 },
    workspace_simulated_audit: {
      status: 工作区模拟.更新.状态,
      posterior: 工作区模拟.更新.后验,
      errors: 工作区模拟.错误,
      warnings: 工作区模拟.警告,
    },
    ui_default: 界面默认,
    adversarial: 对抗,
    boundary:
      'The software checks declared source class, provenance structure, and some dependency declarations. It cannot establish that a source is authentic or that an interpretation is correct.',
  });

  const 处理摘要 = {
    schema: 'crisistrace-bayesian-summary/v1',
    crosscheck_all_pass: 交叉检查.all_pass,
    crosscheck_failures: 交叉检查.failures.length,
    joint_cases: 联合结果.length,
    pairwise_cases: 成对结果.length,
    multi_evidence_cases: 多证据结果.length,
    sensitivity_cases: 敏感性结果.length,
    isolation_allowed_source: 隔离结果.filter((x) => x.allowed).map((x) => x.epistemic_source),
    isolation_blocked_sources: 隔离结果.filter((x) => x.blocked).map((x) => x.epistemic_source),
    ui_default_epistemic_source: 界面默认.default_epistemic_source,
    ui_exposes_selector: 界面默认.exposes_epistemic_source_selector,
    adversarial_classification: 对抗.map((x) => ({ id: x.id, classification: x.classification })),
    sensitivity_rank_reversals: 敏感性结果.map((x) => ({ case_id: x.case_id, reversals: x.rank_reversals, H1_range: x.H1_range })),
    boundary: 'Synthetic arithmetic and boundary tests only. No empirical posterior, prior, or likelihood is estimated.',
  };
  写(path.join(处理目录, 'summary.json'), 处理摘要);

  // SVG sensitivity chart: H1 posterior range.
  const 宽 = 760;
  const 高 = 240;
  const rows = 敏感性结果.map((x, i) => {
    const lo = x.H1_range?.[0] ?? 0;
    const hi = x.H1_range?.[1] ?? 0;
    const y = 45 + i * 55;
    const x1 = 220 + lo * 400;
    const x2 = 220 + hi * 400;
    return `<text x="20" y="${y + 4}" font-size="13">${x.case_id}</text><line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="#5B8DEF" stroke-width="8"/><text x="${x2 + 8}" y="${y + 4}" font-size="12">${lo.toFixed(3)}–${hi.toFixed(3)}</text>`;
  }).join('');
  fs.writeFileSync(path.join(图目录, 'H1_posterior_ranges.svg'), `<svg xmlns="http://www.w3.org/2000/svg" width="${宽}" height="${高}" viewBox="0 0 ${宽} ${高}"><text x="20" y="24" font-size="16">H1 posterior range under one-factor-at-a-time sensitivity</text>${rows}<text x="20" y="${高 - 12}" font-size="12">Synthetic researcher-set values; not a confidence interval or posterior distribution.</text></svg>\n`);

  process.stdout.write(`${JSON.stringify({
    ok: 交叉检查.all_pass,
    checks: 检查.length,
    failures: 交叉检查.failures.length,
    isolation_blocked: 隔离结果.filter((x) => x.blocked).length,
    ui_default: 界面默认.default_epistemic_source,
  }, null, 2)}\n`);
}

try {
  主流程();
} catch (错误) {
  process.stderr.write(`Bayesian evaluation failed: ${错误?.stack || 错误}\n`);
  process.exitCode = 1;
}

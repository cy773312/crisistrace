/**
 * Phase 3.10 — 模块间认识论边界检查。
 *
 * 软件可以做三件明确的事：
 * 1. 阻止模拟事件、候选机制或模型假设进入经验贝叶斯更新；
 * 2. 阻止候选机制的规则满足比例被当成似然；
 * 3. 阻止反事实模型内差值被标注为现实因果效应。
 *
 * 这些检查不判断研究者证据的质量，只检查来源类型与越界标记。
 */

import { 数据来源类型 } from './constants.js';
import { 文本 } from './provenance.js';

const 允许的贝叶斯来源 = new Set([
  'EMPIRICAL_EVIDENCE',
]);

const 模拟来源标记 = new Set([
  数据来源类型.模拟输出,
  数据来源类型.候选机制,
  数据来源类型.模型假设,
]);

/**
 * 检查证据列表是否可以进入经验贝叶斯更新。
 * 返回被阻断的证据 ID；不修改证据。
 */
export function 审计证据边界(证据 = []) {
  const errors = [];
  const warnings = [];
  const blocked_evidence_ids = [];
  const checks = [];

  for (const e of Array.isArray(证据) ? 证据 : []) {
    const id = 文本(e?.id) || '(no id)';
    const source = 文本(e?.epistemic_source);
    const derivedFromSimulation = e?.derived_from_simulation === true;
    const derivedFromCandidate = e?.derived_from_candidate_mechanism === true;
    const officialSource = 文本(e?.来源类型 || e?.source_type, 'other');

    const 问题 = [];
    if (derivedFromSimulation) 问题.push('marked as derived from a simulation run');
    if (derivedFromCandidate) 问题.push('marked as derived from a candidate mechanism');
    if (!允许的贝叶斯来源.has(source)) {
      问题.push(`epistemic_source is "${source || 'unspecified'}", not EMPIRICAL_EVIDENCE`);
    }
    if (simulatedSourceType(officialSource)) {
      问题.push(`source type "${officialSource}" is model-generated, not empirical`);
    }
    if (e?.from_candidate_score === true) {
      问题.push('likelihood appears to be copied from a candidate-mechanism rule score');
    }

    if (问题.length) {
      blocked_evidence_ids.push(id);
      errors.push(`Evidence "${id}" is blocked: ${问题.join('; ')}.`);
    }
    checks.push({ evidence_id: id, allowed: 问题.length === 0, reasons: 问题 });
  }

  const 未声明来源 = (Array.isArray(证据) ? 证据 : []).filter(
    (e) => !文本(e?.epistemic_source),
  ).length;
  if (未声明来源 > 0) {
    warnings.push(`${未声明来源} evidence item(s) have no explicit epistemic source and will be blocked by the Bayesian adapter.`);
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    blocked_evidence_ids,
    checks,
  };
}

function simulatedSourceType(来源) {
  return 模拟来源标记.has(来源)
    || ['simulation', 'simulated_event', 'model_output', 'candidate_mechanism'].includes(来源);
}

/**
 * 候选机制永远不能直接转化为似然。函数存在是为了让这条边界可测试、
 * 可被 UI 调用，而不是靠文档约定。
 */
export function 候选机制可否作为似然() {
  return {
    allowed: false,
    reason:
      'Rule-satisfaction scores describe whether a model event sequence matches a template. They are not a probability of observing evidence under a hypothesis and cannot be used as P(E|H) or a likelihood ratio.',
  };
}

/**
 * 反事实模型内差值永远不能自动标注为现实因果效应。
 */
export function 反事实可否作为因果效应() {
  return {
    allowed: false,
    reason:
      'Counterfactual differences are computed within one model, scenario, and random-stream design. They are not identified real-world causal effects.',
  };
}

/**
 * 汇总整个工作区的边界状态，供溯源面板与导出使用。
 */
export function 审计工作区边界({
  证据 = [],
  贝叶斯 = null,
  事件候选机制 = null,
  反事实 = null,
} = {}) {
  const 证据审计 = 审计证据边界(证据);
  const errors = [...证据审计.errors];
  const warnings = [...证据审计.warnings];

  if (贝叶斯?.观察来源 === 'simulation_demo') {
    warnings.push('The Bayesian observation is a simulation demo; it is not independent empirical evidence.');
  }

  if (事件候选机制?.候选?.length) {
    warnings.push(
      `${事件候选机制.候选.length} event-level candidate mechanism(s) exist. Their rule scores are not likelihoods and require manual review.`,
    );
  }

  const 比较 = 反事实?.比较 || 反事实?.comparison || null;
  if (比较) {
    if (比较?.causal_effect === true || 比较?.real_world_effect === true) {
      errors.push('A counterfactual comparison is marked as a real-world causal effect. This claim is not supported by the model.');
    }
    if (!比较?.interpretation_boundary && !比较?.解释边界) {
      warnings.push('A counterfactual comparison is missing its interpretation boundary.');
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    evidence: 证据审计,
    candidate_mechanism_as_likelihood: 候选机制可否作为似然(),
    counterfactual_as_causal_effect: 反事实可否作为因果效应(),
  };
}

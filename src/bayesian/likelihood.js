/**
 * Phase 3.7 — likelihood elicitation records.
 *
 * P(E|H) in qualitative process tracing is a researcher judgment, not an
 * objective frequency estimate. Every likelihood should record its basis,
 * theoretical reading, source support, subjective uncertainty, and plausible
 * alternative values.
 */

import { 是概率, 文本 } from './constants.js';

export const 主观程度等级 = Object.freeze(['low', 'medium', 'high']);

export const 主观程度标签 = Object.freeze({
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  unstated: 'Not stated',
});

function 合法主观程度(值) {
  return 主观程度等级.includes(值) ? 值 : 'unstated';
}

function 区间(值) {
  if (!Array.isArray(值) || 值.length !== 2) return null;
  const [a, b] = 值.map(Number);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return { 下限: Math.min(a, b), 上限: Math.max(a, b) };
}

export function 规范化似然判断(判断 = {}) {
  const j = 判断 && typeof 判断 === 'object' ? 判断 : {};
  const pEgivenH = j.p_e_given_h ?? j.pEgivenH;
  const pEgivenNotH = j.p_e_given_not_h ?? j.pEgivenNotH;
  return {
    p_e_given_h: typeof pEgivenH === 'number' ? pEgivenH : Number(pEgivenH),
    p_e_given_not_h: typeof pEgivenNotH === 'number' ? pEgivenNotH : Number(pEgivenNotH),
    basis: 文本(j.basis ?? j.判断依据),
    theoretical_explanation: 文本(j.theoretical_explanation ?? j.理论解释),
    source_support: 文本(j.source_support ?? j.史料支持),
    subjectivity_level: 合法主观程度(j.subjectivity_level ?? j.主观程度),
    uncertainty_range: 区间(j.uncertainty_range ?? j.不确定性范围),
    alternative_values: Array.isArray(j.alternative_values ?? j.可替代取值)
      ? (j.alternative_values ?? j.可替代取值).map(Number).filter(Number.isFinite)
      : [],
    elicitation_note: 文本(j.elicitation_note ?? j.说明),
    claimed_objective_estimate: j.claimed_objective_estimate === true,
    p_h_given_e: j.p_h_given_e ?? j.pHgivenE,
  };
}

export function 验证似然判断(判断) {
  const j = 规范化似然判断(判断);
  const 错误 = [];
  const 警告 = [];

  if (j.p_h_given_e !== undefined && j.p_e_given_h !== undefined &&
      !Number.isFinite(j.p_e_given_h) && Number.isFinite(Number(j.p_h_given_e))) {
    错误.push('A posterior P(H|E) was supplied where P(E|H) is required. These are different quantities; use Bayes’ rule only when the prior and marginal likelihood are also specified.');
  }
  if (!是概率(j.p_e_given_h)) {
    错误.push('P(E|H) must be a finite probability in [0, 1].');
  }
  if (j.p_e_given_not_h !== undefined && !是概率(j.p_e_given_not_h)) {
    错误.push('P(E|¬H) must be a finite probability in [0, 1].');
  }
  if (!j.basis.trim()) 警告.push('No basis is recorded for the likelihood judgment.');
  if (!j.theoretical_explanation.trim()) 警告.push('No theoretical explanation is recorded for the likelihood judgment.');
  if (!j.source_support.trim()) 警告.push('No source support is recorded for the likelihood judgment.');
  if (j.subjectivity_level === 'unstated') 警告.push('The degree of subjective judgment is not stated.');
  if (!j.uncertainty_range) {
    警告.push('No plausible range is recorded for the likelihood judgment.');
  } else if (是概率(j.p_e_given_h) &&
      (j.p_e_given_h < j.uncertainty_range.下限 || j.p_e_given_h > j.uncertainty_range.上限)) {
    警告.push('The point likelihood lies outside its stated plausible range.');
  }
  if (j.alternative_values.length === 0) {
    警告.push('No alternative likelihood values are recorded.');
  }
  if (j.claimed_objective_estimate) {
    警告.push('The likelihood is described as an objective estimate. Qualitative P(E|H) values are researcher judgments unless a validated measurement model is supplied.');
  }

  return { 判断: j, 错误, 警告 };
}

/**
 * Record a likelihood judgment. This function never fills in a probability:
 * missing values stay missing so that the update is blocked rather than
 * silently defaulted.
 */
export function 记录似然判断(判断 = {}) {
  const 结果 = 验证似然判断(判断);
  return {
    ...结果.判断,
    validation_errors: 结果.错误,
    validation_warnings: 结果.警告,
    elicitation_type: 'researcher_judgment',
  };
}

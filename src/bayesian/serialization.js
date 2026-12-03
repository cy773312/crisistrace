/**
 * Phase 3.7 — serializers for the public hypothesis and evidence schemas.
 *
 * The internal normalized objects carry audit metadata (for example
 * `legacy_source_class_assumed`). The public schemas use
 * `additionalProperties: false`, so internal objects are not themselves
 * interchange documents. These functions produce schema-shaped objects and
 * drop internal audit fields.
 */

import { 是对象, 文本, 数组 } from './constants.js';
import { 规范化假说 } from './hypothesis.js';
import { 规范化经验证据 } from './evidence.js';

export function 序列化假说(假说) {
  const h = 规范化假说(假说);
  const 关系 = h.hypothesis_relationships;
  const 输出 = {
    schema: 'crisistrace-hypothesis/v1',
    hypothesis_id: h.hypothesis_id,
    hypothesis_statement: h.hypothesis_statement,
    theoretical_source: h.theoretical_source,
    scope_conditions: 数组(h.scope_conditions),
    expected_observations: 数组(h.expected_observations),
    competing_hypotheses: 数组(h.competing_hypotheses),
    prior_probability: h.prior_probability,
    prior_justification: h.prior_justification,
    hypothesis_relationships: {
      set_id: 文本(关系.set_id, 'default'),
      relation: 关系.relation,
      exhaustive: 关系.exhaustive,
      conditional_on: 数组(关系.conditional_on),
      notes: 文本(关系.notes),
      assumption_acknowledged: 关系.assumption_acknowledged === true,
    },
    epistemic_source: 'RESEARCHER_JUDGMENT',
  };
  if (typeof h.p_e_given_h === 'number' && Number.isFinite(h.p_e_given_h)) {
    输出.p_e_given_h = h.p_e_given_h;
  }
  if (typeof h.p_e_given_not_h === 'number' && Number.isFinite(h.p_e_given_not_h)) {
    输出.p_e_given_not_h = h.p_e_given_not_h;
  }
  return 输出;
}

export function 序列化证据(证据) {
  const e = 规范化经验证据(证据);
  const 输出 = {
    schema: 'crisistrace-evidence/v1',
    evidence_id: e.evidence_id,
    source_type: e.source_type,
    source_title: e.source_title,
    author_or_institution: e.author_or_institution,
    publication_date: e.publication_date,
    archive_reference: e.archive_reference,
    page_number: e.page_number,
    source_url: e.source_url,
    original_excerpt: e.original_excerpt,
    researcher_interpretation: e.researcher_interpretation,
    evidence_reliability: e.evidence_reliability,
    relevance: e.relevance,
    dependency_group: e.dependency_group,
    associated_hypotheses: e.associated_hypotheses.map((a) => {
      const 项 = { hypothesis_id: a.hypothesis_id };
      if (typeof a.p_e_given_h === 'number' && Number.isFinite(a.p_e_given_h)) 项.p_e_given_h = a.p_e_given_h;
      if (typeof a.p_e_given_not_h === 'number' && Number.isFinite(a.p_e_given_not_h)) 项.p_e_given_not_h = a.p_e_given_not_h;
      if (a.likelihood_basis) 项.likelihood_basis = a.likelihood_basis;
      return 项;
    }),
    coding_notes: e.coding_notes,
    redistribution_status: e.redistribution_status,
    epistemic_source: e.epistemic_source,
    derived_from_simulation: e.derived_from_simulation === true,
    derived_from_candidate_mechanism: e.derived_from_candidate_mechanism === true,
    independence: {
      status: e.independence.status,
      group_id: e.independence.group_id,
      note: e.independence.note,
      assumption_recorded: e.independence.assumption_recorded === true,
    },
  };
  if (是对象(证据?.joint_likelihood_by_hypothesis)) {
    输出.joint_likelihood_by_hypothesis = 证据.joint_likelihood_by_hypothesis;
  }
  return 输出;
}

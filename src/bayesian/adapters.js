/**
 * Phase 3.7 — adapters between the workspace state and the rigorous Bayesian
 * layer. Legacy workspace items are mapped explicitly; missing provenance is
 * left missing and reported, not invented.
 */

import {
  假说关系类型,
  独立状态,
  文本,
} from './constants.js';
import { 分类假说集合 } from './hypothesis.js';
import { 审计认识论隔离, 审计证据来源, 审计证据依赖 } from './evidence.js';
import { 验证似然判断 } from './likelihood.js';
import { 评估联合似然可行性 } from './multievidence.js';
import { 执行联合更新 } from './update.js';

const 来源类型映射 = {
  primary: 'primary_document',
  archival: 'archival_record',
  interview: 'interview',
  secondary: 'secondary_source',
  news: 'news_report',
  other: 'other',
};

function 关系设置(贝叶斯) {
  const r = 贝叶斯?.假说关系;
  if (!r || typeof r !== 'object') {
    return {
      relation: 'unspecified',
      exhaustive: null,
      assumption_acknowledged: false,
      notes: 'No hypothesis relationship was recorded. The adapter preserves this as unspecified; the researcher must state the relationship and whether the set is exhaustive.',
      legacy_default: true,
    };
  }
  const 合法关系 = [
    假说关系类型.互斥,
    假说关系类型.可共存,
    假说关系类型.条件性,
    'unspecified',
  ];
  const relation = 合法关系.includes(r.relation) ? r.relation : 'unspecified';
  return {
    relation,
    exhaustive: r.exhaustive === true ? true : r.exhaustive === false ? false : null,
    assumption_acknowledged: r.assumption_acknowledged === true,
    notes: 文本(r.notes),
    legacy_default: false,
  };
}

function 数值或空(值) {
  if (值 === null || 值 === undefined || 值 === '') return null;
  const n = Number(值);
  return Number.isFinite(n) ? n : null;
}

export function 从工作区构建模型({ 贝叶斯 = {}, 证据 = [] } = {}) {
  const 关系 = 关系设置(贝叶斯);
  const 假说列表 = Array.isArray(贝叶斯?.假说) ? 贝叶斯.假说 : [];
  const 假说 = 假说列表.map((h, i) => ({
    hypothesis_id: 文本(h?.id) || `H${i + 1}`,
    hypothesis_statement: 文本(h?.名称),
    theoretical_source: 文本(h?.理论来源),
    scope_conditions: Array.isArray(h?.范围条件) ? h.范围条件 : [],
    expected_observations: Array.isArray(h?.预期观察) ? h.预期观察 : [],
    competing_hypotheses: 假说列表.filter((x) => x?.id !== h?.id).map((x) => 文本(x?.id)),
    prior_probability: 数值或空(h?.先验),
    prior_justification: 文本(h?.先验依据),
    hypothesis_relationships: {
      set_id: 文本(关系.set_id, 'workspace'),
      relation: 关系.relation,
      exhaustive: 关系.exhaustive,
      conditional_on: Array.isArray(贝叶斯?.假说关系?.conditional_on) ? 贝叶斯.假说关系.conditional_on : [],
      notes: 关系.notes,
      assumption_acknowledged: 关系.assumption_acknowledged,
    },
    p_e_given_h: 数值或空(h?.pEgivenH),
    p_e_given_not_h: h?.pEgivenNotH === undefined ? undefined : 数值或空(h?.pEgivenNotH),
    legacy_relationship_default: 关系.legacy_default,
  }));

  const 证据列表 = (Array.isArray(证据) ? 证据 : []).map((e, i) => {
    const 关联 = 文本(e?.关联假说id);
    const 有旧来源类型 = 文本(e?.来源类型);
    return {
      evidence_id: 文本(e?.id) || `E${i + 1}`,
      source_type: 来源类型映射[有旧来源类型] || 有旧来源类型 || 'other',
      source_title: 文本(e?.标题),
      author_or_institution: 文本(e?.作者或机构),
      publication_date: 文本(e?.日期),
      archive_reference: 文本(e?.引用),
      page_number: 文本(e?.页码),
      source_url: 文本(e?.来源链接),
      original_excerpt: 文本(e?.原文摘录),
      researcher_interpretation: 文本(e?.研究者解释) || 文本(e?.摘要),
      evidence_reliability: 文本(e?.证据可靠性, 'unassessed'),
      relevance: 文本(e?.相关性, 'unassessed'),
      dependency_group: 文本(e?.依赖组),
      associated_hypotheses: 关联
        ? [{
            hypothesis_id: 关联,
            p_e_given_h: e?.pEgivenH,
            p_e_given_not_h: e?.pEgivenNotH,
            likelihood_basis: 文本(e?.似然判断依据),
          }]
        : [],
      coding_notes: 文本(e?.笔记),
      redistribution_status: 文本(e?.公开权限, 'unknown'),
      epistemic_source: 文本(e?.epistemic_source),
      legacy_source_class_assumed: !文本(e?.epistemic_source),
      derived_from_simulation: e?.derived_from_simulation === true,
      derived_from_candidate_mechanism: e?.derived_from_candidate_mechanism === true,
      independence: {
        status: Object.values(独立状态).includes(e?.独立状态) ? e.独立状态 : 独立状态.未知,
        group_id: 文本(e?.依赖组),
        note: 文本(e?.独立说明),
        assumption_recorded: Boolean(e?.独立说明),
      },
    };
  });

  return {
    假说,
    证据: 证据列表,
    假说关系: 关系,
    观察: 文本(贝叶斯?.观察),
  };
}

/**
 * End-to-end audit of the workspace Bayesian layer. It never changes the
 * workspace and never decides which hypothesis is true.
 */
export function 运行工作区贝叶斯审计({
  贝叶斯 = {},
  证据 = [],
  允许条件独立假设 = false,
} = {}) {
  const 模型 = 从工作区构建模型({ 贝叶斯, 证据 });
  const 分类 = 分类假说集合(模型.假说);
  const 似然 = Object.fromEntries(模型.假说.map((h) => [h.hypothesis_id, h.p_e_given_h]));
  let 更新 = 执行联合更新({ 假说: 模型.假说, 似然 });
  const 来源审计 = 模型.证据.map((e) => 审计证据来源(e));
  const 隔离审计 = 审计认识论隔离(模型.证据);
  const 依赖审计 = 审计证据依赖(模型.证据);
  const 联合似然可行性 = 评估联合似然可行性({
    证据列表: 模型.证据,
    允许条件独立假设,
  });
  const 似然审计 = 模型.证据.flatMap((e) =>
    e.associated_hypotheses.map((a) => {
      const r = 验证似然判断({
        p_e_given_h: a.p_e_given_h,
        p_e_given_not_h: a.p_e_given_not_h,
        basis: a.likelihood_basis,
      });
      return {
        evidence_id: e.evidence_id,
        hypothesis_id: a.hypothesis_id,
        错误: r.错误,
        警告: r.警告,
      };
    }),
  );

  const 证据阻断 = [
    ...隔离审计.错误,
    ...来源审计.flatMap((x) => x.错误),
  ];
  if (证据阻断.length > 0) {
    更新 = {
      ...更新,
      状态: 'blocked_by_evidence_audit',
      后验: null,
      联合后验: null,
      成对: [],
      错误: [...new Set([...(更新.错误 || []), ...证据阻断])],
      说明: 'The posterior is suppressed because the evidence audit found an epistemic-source or provenance problem.',
    };
  }

  const 错误 = [
    ...分类.错误,
    ...更新.错误,
    ...隔离审计.错误,
    ...来源审计.flatMap((x) => x.错误),
    ...联合似然可行性.阻断,
    ...似然审计.flatMap((x) => x.错误),
  ];
  const 警告 = [
    ...分类.警告,
    ...更新.警告,
    ...隔离审计.警告,
    ...来源审计.flatMap((x) => x.警告),
    ...联合似然可行性.假定,
    ...似然审计.flatMap((x) => x.警告),
    ...(模型.证据.some((e) => e.legacy_source_class_assumed)
      ? ['Some evidence items have no explicit source class. They are blocked until the researcher marks them EMPIRICAL_EVIDENCE.']
      : []),
    ...(模型.假说关系.legacy_default
      ? ['This workspace has no stated hypothesis relationship. The adapter preserves it as unspecified; the researcher must state the relationship and exhaustiveness in the Bayesian panel.']
      : []),
    ...(贝叶斯?.观察来源 === 'simulation_demo'
      ? ['The observation E was filled from a simulation outcome. It is a demo value, not independent empirical evidence.']
      : []),
  ];

  return {
    模型,
    分类,
    更新,
    来源审计,
    隔离审计,
    依赖审计,
    联合似然可行性,
    似然审计,
    错误: [...new Set(错误)],
    警告: [...new Set(警告)],
    说明: 'This audit checks structure, provenance, likelihood elicitation, and arithmetic. It does not establish that a hypothesis is true or that evidence is independent.',
  };
}

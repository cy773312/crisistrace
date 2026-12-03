/**
 * Phase 3.7 — empirical evidence schema and epistemic isolation.
 *
 * An evidence item records four different things without merging them:
 * (1) the source and the original excerpt, (2) the researcher's interpretation,
 * (3) the researcher's reliability/relevance coding, and (4) the likelihood
 * judgment. Simulated events and candidate mechanisms are not empirical
 * evidence and cannot enter an empirical update.
 */

import {
  知识来源类型,
  可进入经验更新的来源,
  证据可靠性等级,
  证据相关性等级,
  公开权限等级,
  独立状态,
  是概率,
  是对象,
  文本,
  数组,
} from './constants.js';

export const 来源类型 = Object.freeze([
  'primary_document',
  'archival_record',
  'interview',
  'secondary_source',
  'news_report',
  'dataset',
  'other',
]);

export const 来源类型标签 = Object.freeze({
  primary_document: 'Primary document',
  archival_record: 'Archival record',
  interview: 'Interview',
  secondary_source: 'Secondary source',
  news_report: 'News report',
  dataset: 'Dataset',
  other: 'Other',
});

function 合法枚举(值, 枚举表, 默认) {
  return 枚举表.includes(值) ? 值 : 默认;
}

export function 规范化关联假说(项) {
  if (typeof 项 === 'string') {
    return {
      hypothesis_id: 项,
      p_e_given_h: null,
      p_e_given_not_h: null,
      likelihood_basis: '',
    };
  }
  const o = 是对象(项) ? 项 : {};
  const pEgivenH = o.p_e_given_h ?? o.pEgivenH;
  const pEgivenNotH = o.p_e_given_not_h ?? o.pEgivenNotH;
  return {
    hypothesis_id: 文本(o.hypothesis_id ?? o.假说id),
    p_e_given_h: typeof pEgivenH === 'number' ? pEgivenH : Number(pEgivenH),
    p_e_given_not_h: typeof pEgivenNotH === 'number' ? pEgivenNotH : Number(pEgivenNotH),
    likelihood_basis: 文本(o.likelihood_basis ?? o.判断依据),
  };
}

export function 规范化经验证据(证据, 序号 = 0) {
  const e = 是对象(证据) ? 证据 : {};
  const 独立 = 是对象(e.independence) ? e.independence : {};
  const 关联 = e.associated_hypotheses ?? e.关联假说;
  const 关联列表 = Array.isArray(关联)
    ? 关联.map(规范化关联假说)
    : e.关联假说id
      ? [规范化关联假说({
          hypothesis_id: e.关联假说id,
          pEgivenH: e.pEgivenH,
          pEgivenNotH: e.pEgivenNotH,
          likelihood_basis: e.似然判断依据,
        })]
      : [];
  return {
    evidence_id: 文本(e.evidence_id ?? e.id) || `E${序号 + 1}`,
    source_type: 合法枚举(e.source_type ?? e.来源类型, 来源类型, 'other'),
    source_title: 文本(e.source_title ?? e.标题),
    author_or_institution: 文本(e.author_or_institution ?? e.作者或机构),
    publication_date: 文本(e.publication_date ?? e.日期),
    archive_reference: 文本(e.archive_reference ?? e.引用),
    page_number: 文本(e.page_number ?? e.页码),
    source_url: 文本(e.source_url ?? e.来源链接),
    original_excerpt: 文本(e.original_excerpt ?? e.原文摘录),
    researcher_interpretation: 文本(e.researcher_interpretation ?? e.研究者解释 ?? e.摘要),
    evidence_reliability: 合法枚举(e.evidence_reliability ?? e.证据可靠性, 证据可靠性等级, 'unassessed'),
    relevance: 合法枚举(e.relevance ?? e.相关性, 证据相关性等级, 'unassessed'),
    dependency_group: 文本(e.dependency_group ?? e.依赖组),
    associated_hypotheses: 关联列表,
    coding_notes: 文本(e.coding_notes ?? e.笔记),
    redistribution_status: 合法枚举(
      e.redistribution_status ?? e.公开权限,
      公开权限等级,
      'unknown',
    ),
    epistemic_source: 文本(e.epistemic_source, 'unspecified'),
    derived_from_simulation: e.derived_from_simulation === true,
    derived_from_candidate_mechanism: e.derived_from_candidate_mechanism === true,
    independence: {
      status: 合法枚举(
        e.independence?.status ?? e.独立状态,
        Object.values(独立状态),
        独立状态.未知,
      ),
      group_id: 文本(独立.group_id ?? e.依赖组),
      note: 文本(独立.note ?? e.独立说明),
      assumption_recorded: 独立.assumption_recorded === true,
    },
  };
}

/**
 * Structural source audit. It does not judge whether the source is true or
 * whether the interpretation is correct; it only checks that the provenance
 * fields needed for independent inspection are present.
 */
export function 审计证据来源(证据) {
  const e = 规范化经验证据(证据);
  const 错误 = [];
  const 警告 = [];
  const 缺失 = [];

  if (!e.source_title.trim()) 缺失.push('source_title');
  if (!e.author_or_institution.trim()) 缺失.push('author_or_institution');
  if (!e.archive_reference.trim() && !e.source_url.trim()) 缺失.push('archive_reference_or_source_url');
  if (!e.original_excerpt.trim()) 缺失.push('original_excerpt');
  if (!e.researcher_interpretation.trim()) 缺失.push('researcher_interpretation');
  if (!e.publication_date.trim()) 警告.push('Publication date is missing.');
  if (!e.page_number.trim()) 警告.push('Page or folio number is missing.');

  if (缺失.length > 0) {
    错误.push(`Evidence "${e.evidence_id}" is missing provenance fields: ${缺失.join(', ')}.`);
  }
  if (e.evidence_reliability === 'unassessed') {
    警告.push(`Evidence "${e.evidence_id}" has no researcher reliability judgment.`);
  }
  if (e.relevance === 'unassessed') {
    警告.push(`Evidence "${e.evidence_id}" has no researcher relevance judgment.`);
  }
  if (e.associated_hypotheses.length === 0) {
    错误.push(`Evidence "${e.evidence_id}" is not linked to any hypothesis.`);
  }
  if (e.redistribution_status === 'unknown') {
    警告.push(`Evidence "${e.evidence_id}" has no redistribution/permission status.`);
  }
  if (e.redistribution_status === 'restricted_not_exported' &&
      e.original_excerpt.trim()) {
    警告.push(`Evidence "${e.evidence_id}" is marked restricted but contains an original excerpt; confirm that exporting it is permitted.`);
  }
  if (!e.independence.note.trim() && e.independence.status === 独立状态.假定条件独立) {
    警告.push(`Evidence "${e.evidence_id}" asserts conditional independence without a recorded rationale.`);
  }

  return { 证据: e, 错误, 警告, 缺失 };
}

/**
 * Epistemic isolation audit. Only EMPIRICAL_EVIDENCE may enter an empirical
 * Bayesian update.
 */
export function 审计认识论隔离(证据列表) {
  const 列表 = (Array.isArray(证据列表) ? 证据列表 : []).map(规范化经验证据);
  const 错误 = [];
  const 警告 = [];
  for (const e of 列表) {
    if (!可进入经验更新的来源.includes(e.epistemic_source)) {
      错误.push(`Evidence "${e.evidence_id}" has epistemic source "${e.epistemic_source || 'unspecified'}". Only EMPIRICAL_EVIDENCE may enter an empirical Bayesian update.`);
    }
    if (e.derived_from_simulation) {
      错误.push(`Evidence "${e.evidence_id}" is derived from a simulated event and cannot serve as independent empirical evidence for the model.`);
    }
    if (e.derived_from_candidate_mechanism) {
      错误.push(`Evidence "${e.evidence_id}" is derived from a candidate mechanism and cannot serve as independent empirical evidence.`);
    }
  }
  return { 错误, 警告 };
}

/**
 * Explicit rejection path: a simulated event must never be converted into an
 * empirical evidence item automatically.
 */
export function 从模拟事件创建经验证据(模拟事件) {
  return {
    ok: false,
    epistemic_source: 知识来源类型.模拟事件,
    error: 'A simulated event cannot be converted into empirical evidence. It may motivate a hypothesis or an observable implication, but it is not independent evidence about the real world.',
    input_event_id: 文本(模拟事件?.event_id ?? 模拟事件?.id),
  };
}

/**
 * A candidate mechanism may generate an observable implication for later
 * empirical checking. The result is explicitly not evidence.
 */
export function 从候选机制生成可观察含义(候选, 环节 = {}) {
  const 含义 = 文本(环节.observable_implication ?? 环节.可观察含义);
  if (!含义.trim()) {
    return {
      ok: false,
      error: 'The candidate mechanism step has no stated observable implication.',
      epistemic_source: 知识来源类型.候选机制,
    };
  }
  return {
    ok: true,
    observable_implication: 含义,
    derived_from_candidate_id: 文本(候选?.candidate_id ?? 候选?.id),
    epistemic_source: 知识来源类型.候选机制,
    usable_as_empirical_evidence: false,
    note: 'This is a hypothesis about what to look for, not evidence that the mechanism operated.',
  };
}

/**
 * Dependency audit uses only researcher-declared dependency groups and
 * source identifiers. It does not infer dependence from text similarity.
 */
export function 审计证据依赖(证据列表) {
  const 列表 = (Array.isArray(证据列表) ? 证据列表 : []).map(规范化经验证据);
  const 组 = new Map();
  for (const e of 列表) {
    const 键 = e.dependency_group.trim() || e.independence.group_id.trim();
    if (!键) continue;
    if (!组.has(键)) 组.set(键, []);
    组.get(键).push(e.evidence_id);
  }
  const 组列表 = [...组.entries()]
    .filter(([, ids]) => ids.length > 1)
    .map(([group_id, ids]) => ({ group_id, evidence_ids: ids }));
  const 未建模 = 列表.filter((e) => e.independence.status === 独立状态.依赖未建模);
  const 未知 = 列表.filter((e) => e.independence.status === 独立状态.未知);
  const 无依据 = 列表.filter((e) =>
    e.independence.status === 独立状态.假定条件独立 && !e.independence.assumption_recorded);
  return {
    组: 组列表,
    未建模,
    未知,
    无依据,
    说明: 'Dependence groups and independence statuses are researcher declarations. The system does not infer dependence automatically.',
  };
}

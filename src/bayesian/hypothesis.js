/**
 * Phase 3.7 — hypothesis schema, normalization and set classification.
 *
 * The central methodological rule is that a normalized joint posterior
 * P(H_i|E) ∝ P(H_i)P(E|H_i) requires a mutually exclusive and exhaustive
 * hypothesis set. It is not applied automatically to compatible or
 * conditional hypotheses.
 */

import {
  假说关系类型,
  假说集合模式,
  先验和容差,
  知识来源类型,
  是概率,
  是对象,
  文本,
  数组,
} from './constants.js';

const 合法关系 = new Set(Object.values(假说关系类型));

export function 规范化假说(假说, 序号 = 0) {
  const h = 是对象(假说) ? 假说 : {};
  const 关系 = 是对象(h.hypothesis_relationships)
    ? h.hypothesis_relationships
    : 是对象(h.relationships)
      ? h.relationships
      : {};
  const 关系值 = 合法关系.has(关系.relation) ? 关系.relation : 'unspecified';
  const 完备 = 关系.exhaustive === true ? true : 关系.exhaustive === false ? false : null;
  const 先验 = h.prior_probability ?? h.先验;
  return {
    hypothesis_id: 文本(h.hypothesis_id ?? h.id) || `H${序号 + 1}`,
    hypothesis_statement: 文本(h.hypothesis_statement ?? h.statement ?? h.名称),
    theoretical_source: 文本(h.theoretical_source),
    scope_conditions: 数组(h.scope_conditions),
    expected_observations: 数组(h.expected_observations),
    competing_hypotheses: 数组(h.competing_hypotheses),
    prior_probability: 先验 === null || 先验 === undefined || 先验 === '' ? null : (typeof 先验 === 'number' ? 先验 : Number(先验)),
    prior_justification: 文本(h.prior_justification),
    hypothesis_relationships: {
      set_id: 文本(关系.set_id, 'default'),
      relation: 关系值,
      exhaustive: 完备,
      conditional_on: 数组(关系.conditional_on),
      notes: 文本(关系.notes),
      assumption_acknowledged: 关系.assumption_acknowledged === true,
    },
    epistemic_source: 知识来源类型.研究者判断,
    // Optional convenience field for a single-observation comparison. This is
    // not a property of the hypothesis; it is P(E|H_i) for the stated E.
    p_e_given_h: (h.p_e_given_h ?? h.pEgivenH) === null || (h.p_e_given_h ?? h.pEgivenH) === undefined || (h.p_e_given_h ?? h.pEgivenH) === '' ? null : (typeof h.p_e_given_h === 'number' ? h.p_e_given_h : Number(h.pEgivenH)),
    p_e_given_not_h: typeof h.p_e_given_not_h === 'number' ? h.p_e_given_not_h : Number(h.pEgivenNotH),
  };
}

export function 验证假说(假说) {
  const h = 规范化假说(假说);
  const 错误 = [];
  const 警告 = [];
  if (!h.hypothesis_id) 错误.push('Hypothesis ID is required.');
  if (!h.hypothesis_statement.trim()) 警告.push(`Hypothesis "${h.hypothesis_id}" has no statement.`);
  if (!是概率(h.prior_probability)) {
    错误.push(`Hypothesis "${h.hypothesis_id}" has a prior outside [0, 1].`);
  } else if (h.prior_probability === 0) {
    警告.push(`Hypothesis "${h.hypothesis_id}" has a zero prior. A zero prior is absorbing: no finite evidence can raise it.`);
  } else if (h.prior_probability === 1) {
    警告.push(`Hypothesis "${h.hypothesis_id}" has a prior of 1. A prior of 1 is absorbing: no finite evidence can lower it.`);
  }
  if (!h.theoretical_source.trim()) 警告.push(`Hypothesis "${h.hypothesis_id}" has no theoretical source.`);
  if (!h.prior_justification.trim()) 警告.push(`Hypothesis "${h.hypothesis_id}" has no prior justification.`);
  if (h.hypothesis_relationships.relation === 'unspecified') {
    错误.push(`Hypothesis "${h.hypothesis_id}" has no stated relationship to the other hypotheses.`);
  }
  if (h.hypothesis_relationships.relation === 假说关系类型.条件性 &&
      h.hypothesis_relationships.conditional_on.length === 0) {
    错误.push(`Conditional hypothesis "${h.hypothesis_id}" must name the hypotheses or conditions it is conditional on.`);
  }
  return { 错误, 警告 };
}

/**
 * Classify a hypothesis set and decide which Bayesian operation is valid.
 *
 * Modes:
 * - normalized_joint: mutually exclusive and exhaustive; normalized posterior is valid.
 * - relative_conditional: mutually exclusive but not asserted exhaustive; only
 *   weights conditional on the researcher's exhaustiveness assumption.
 * - pairwise_only: at least one compatible/conditional pair; no joint posterior.
 * - blocked: relationships or priors are insufficient for any joint claim.
 */
export function 分类假说集合(假说列表) {
  const 列表 = (Array.isArray(假说列表) ? 假说列表 : []).map(规范化假说);
  const 错误 = [];
  const 警告 = [];
  if (列表.length === 0) {
    return {
      模式: 假说集合模式.阻断,
      假说: [],
      互斥: false,
      完备: false,
      需要确认: false,
      错误: ['No hypotheses supplied.'],
      警告: [],
      说明: 'A Bayesian comparison requires at least two rival hypotheses.',
    };
  }

  if (列表.length < 2) {
    return {
      模式: 假说集合模式.阻断,
      假说: 列表,
      互斥: false,
      完备: false,
      需要确认: false,
      错误: ['A Bayesian comparison requires at least two rival hypotheses.'],
      警告: [],
      说明: 'With fewer than two hypotheses there is no comparative posterior to normalize.',
    };
  }

  const id集 = new Set();
  for (const h of 列表) {
    if (id集.has(h.hypothesis_id)) 错误.push(`Duplicate hypothesis ID "${h.hypothesis_id}".`);
    id集.add(h.hypothesis_id);
    const v = 验证假说(h);
    错误.push(...v.错误);
    警告.push(...v.警告);
  }

  const setIds = new Set(列表.map((h) => h.hypothesis_relationships.set_id || 'default'));
  const 混合集合 = setIds.size > 1;
  if (混合集合) {
    错误.push(`Hypotheses come from ${setIds.size} different set_id values. A single normalized posterior cannot mix hypothesis sets.`);
  }

  const 关系列表 = 列表.map((h) => h.hypothesis_relationships.relation);
  const 有未指定 = 关系列表.some((r) => r === 'unspecified');
  const 有可共存 = 关系列表.some((r) => r === 假说关系类型.可共存);
  const 有条件 = 关系列表.some((r) => r === 假说关系类型.条件性);
  const 全互斥 = 关系列表.every((r) => r === 假说关系类型.互斥);
  const 互斥 = 全互斥 && !有可共存 && !有条件 && !有未指定;

  const 完备值 = 列表.map((h) => h.hypothesis_relationships.exhaustive);
  const 明确完备 = 完备值.every((v) => v === true);
  const 明确不完备 = 完备值.some((v) => v === false);
  const 需要确认 = 互斥 && !明确完备 &&
    列表.some((h) => h.hypothesis_relationships.assumption_acknowledged === false);

  let 模式 = 假说集合模式.阻断;
  if (混合集合) {
    模式 = 假说集合模式.阻断;
  } else if (有未指定) {
    模式 = 假说集合模式.阻断;
    错误.push('Hypothesis relationships are insufficient for a joint Bayesian update.');
  } else if (有条件) {
    模式 = 假说集合模式.阻断;
    错误.push('At least one hypothesis is conditional. A conditioning model is required before any Bayesian update; the system does not invent one.');
  } else if (有可共存) {
    模式 = 假说集合模式.成对更新;
    警告.push('At least one pair of hypotheses is compatible. No joint normalized posterior is computed; only pairwise H-versus-¬H updates are available.');
  } else if (互斥 && 明确不完备) {
    模式 = 假说集合模式.阻断;
    错误.push('The hypothesis set is explicitly non-exhaustive. A normalized posterior would treat the omitted alternatives as having zero prior mass. Add the omitted alternatives or use pairwise H-versus-¬H updates.');
  } else if (互斥 && 明确完备) {
    模式 = 假说集合模式.归一化联合更新;
  } else if (互斥) {
    模式 = 假说集合模式.条件性相对权重;
    if (需要确认) {
      错误.push('The hypothesis set is mutually exclusive but exhaustiveness is not asserted. Confirm the exhaustiveness assumption or add the omitted alternatives before using a normalized posterior.');
    } else {
      警告.push('Relative weights are conditional on the listed hypothesis set being exhaustive; this is a researcher assumption, not a finding.');
      if (!明确不完备) {
        警告.push('The hypothesis set is treated as exhaustive because the researcher asserted the assumption.');
      }
    }
  } else {
    模式 = 假说集合模式.阻断;
    错误.push('Hypothesis relationships are insufficient for a joint Bayesian update.');
  }

  const 先验和 = 列表.reduce((s, h) => s + (是概率(h.prior_probability) ? h.prior_probability : 0), 0);
  if (模式 === 假说集合模式.归一化联合更新 && Math.abs(先验和 - 1) > 先验和容差) {
    错误.push(`Priors sum to ${先验和.toFixed(9)}, not 1. A normalized joint posterior requires a proper prior distribution over the exhaustive set.`);
  }
  if (模式 === 假说集合模式.条件性相对权重 && Math.abs(先验和 - 1) > 先验和容差) {
    错误.push(`Priors sum to ${先验和.toFixed(9)}, not 1. Relative weights conditional on exhaustiveness still require priors that sum to 1.`);
  }
  if (模式 === 假说集合模式.成对更新) {
    for (const h of 列表) {
      if (!(是概率(h.prior_probability) && h.prior_probability > 0 && h.prior_probability < 1)) {
        错误.push(`Pairwise update requires prior P(H) in (0, 1) for "${h.hypothesis_id}".`);
      }
    }
  }

  const 说明 = 模式 === 假说集合模式.归一化联合更新
    ? 'Mutually exclusive and exhaustive set. P(H_i|E) = P(H_i)P(E|H_i) / Σ_j P(H_j)P(E|H_j) is valid.'
    : 模式 === 假说集合模式.条件性相对权重
      ? 'Mutually exclusive but not asserted exhaustive. Weights are relative to the listed set and conditional on the exhaustiveness assumption.'
      : 模式 === 假说集合模式.成对更新
        ? 'Compatible or conditional hypotheses. Only pairwise P(H|E) against ¬H is computed; no joint posterior exists.'
        : 'No joint Bayesian claim is made for this hypothesis set.';

  return {
    模式,
    假说: 列表,
    互斥,
    完备: 明确完备,
    先验和,
    需要确认,
    错误: [...new Set(错误)],
    警告: [...new Set(警告)],
    说明,
  };
}

/**
 * Descriptive pairwise relationship matrix. It never invents a relationship:
 * unspecified entries remain unspecified.
 */
export function 假说关系矩阵(假说列表) {
  const 列表 = (Array.isArray(假说列表) ? 假说列表 : []).map(规范化假说);
  return 列表.map((a) => ({
    hypothesis_id: a.hypothesis_id,
    relationships: 列表
      .filter((b) => b.hypothesis_id !== a.hypothesis_id)
      .map((b) => ({
        target_id: b.hypothesis_id,
        relation: a.hypothesis_relationships.relation,
        source: 'set_level_relation',
      })),
  }));
}

/**
 * Phase 3.7 — Bayesian process tracing: shared constants.
 *
 * These constants separate what the researcher observed from what the model
 * generated. Only EMPIRICAL_EVIDENCE may enter an empirical Bayesian update.
 */

export const 知识来源类型 = Object.freeze({
  经验证据: 'EMPIRICAL_EVIDENCE',
  模拟事件: 'SIMULATED_EVENT',
  模型假设: 'MODEL_ASSUMPTION',
  研究者判断: 'RESEARCHER_JUDGMENT',
  候选机制: 'CANDIDATE_MECHANISM',
});

export const 知识来源标签 = Object.freeze({
  EMPIRICAL_EVIDENCE: 'Empirical evidence',
  SIMULATED_EVENT: 'Simulated event',
  MODEL_ASSUMPTION: 'Model assumption',
  RESEARCHER_JUDGMENT: 'Researcher judgment',
  CANDIDATE_MECHANISM: 'Candidate mechanism',
});

export const 可进入经验更新的来源 = Object.freeze([
  知识来源类型.经验证据,
]);

export const 假说关系类型 = Object.freeze({
  互斥: 'mutually_exclusive',
  可共存: 'compatible',
  条件性: 'conditional',
});

export const 假说关系标签 = Object.freeze({
  mutually_exclusive: 'Mutually exclusive',
  compatible: 'Compatible (can coexist)',
  conditional: 'Conditional',
  unspecified: 'Unspecified',
});

export const 假说集合模式 = Object.freeze({
  归一化联合更新: 'normalized_joint',
  条件性相对权重: 'relative_conditional',
  成对更新: 'pairwise_only',
  阻断: 'blocked',
});

export const 假说集合模式标签 = Object.freeze({
  normalized_joint: 'Normalized joint update',
  relative_conditional: 'Relative weights conditional on exhaustiveness',
  pairwise_only: 'Pairwise updates only',
  blocked: 'Blocked',
});

export const 独立状态 = Object.freeze({
  假定条件独立: 'assumed_conditionally_independent',
  依赖未建模: 'dependent_unmodeled',
  已提供联合似然: 'joint_likelihood_supplied',
  未知: 'unknown',
});

export const 独立状态标签 = Object.freeze({
  assumed_conditionally_independent: 'Conditional independence asserted by researcher',
  dependent_unmodeled: 'Dependence identified but not modeled',
  joint_likelihood_supplied: 'Joint likelihood supplied by researcher',
  unknown: 'Independence status not stated',
});

export const 证据可靠性等级 = Object.freeze(['high', 'medium', 'low', 'unassessed']);
export const 证据相关性等级 = Object.freeze(['high', 'medium', 'low', 'unassessed']);

export const 公开权限等级 = Object.freeze([
  'public',
  'quoted_fair_use',
  'restricted_not_exported',
  'unknown',
]);

export const 默认容差 = 1e-9;
export const 先验和容差 = 1e-6;

export function 是对象(值) {
  return Boolean(值) && typeof 值 === 'object' && !Array.isArray(值);
}

export function 是概率(值) {
  return typeof 值 === 'number' && Number.isFinite(值) && 值 >= 0 && 值 <= 1;
}

export function 是开区间概率(值) {
  return typeof 值 === 'number' && Number.isFinite(值) && 值 > 0 && 值 < 1;
}

export function 文本(值, 默认 = '') {
  return typeof 值 === 'string' ? 值 : 默认;
}

export function 数组(值) {
  return Array.isArray(值) ? 值.filter((x) => x !== undefined && x !== null) : [];
}

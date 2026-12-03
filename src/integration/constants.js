/**
 * Phase 3.10 — 研究整合层的共享常量。
 *
 * 这一层不产生新的学术判断。它只做四件事：
 * 1. 为场景、推演、事件、机制、证据、反事实和不确定性结果分配可核查的标识；
 * 2. 记录模块之间的真实数据依赖；
 * 3. 在软件层面阻断“模拟结果直接变成经验证据/因果效应”的越界路径；
 * 4. 生成可导入、可重跑的研究包。
 */

export const 研究包schema = 'crisistrace-research-bundle/v1';
export const 溯源schema = 'crisistrace-provenance/v1';
export const 复现schema = 'crisistrace-reproduction/v1';
export const 反事实工件schema = 'crisistrace-counterfactual-artifact/v1';
export const 不确定性工件schema = 'crisistrace-uncertainty-artifact/v1';

export const 研究包版本 = 1;

/** 工作流阶段。顺序是建议顺序，不要求每项研究全部使用。 */
export const 工作流阶段 = Object.freeze({
  场景: 'scenario',
  多主体模型: 'agent_model',
  推演: 'simulation',
  结构化事件: 'event_trace',
  候选机制: 'candidate_mechanism',
  经验证据: 'empirical_evidence',
  贝叶斯评估: 'bayesian_evaluation',
  反事实探索: 'counterfactual',
  稳健性分析: 'uncertainty',
  研究报告: 'research_export',
});

export const 工作流阶段标签 = Object.freeze({
  scenario: 'Scenario and theory',
  agent_model: 'Multi-actor model',
  simulation: 'Simulation run',
  event_trace: 'Structured event trace',
  candidate_mechanism: 'Candidate mechanisms',
  empirical_evidence: 'Independent empirical evidence',
  bayesian_evaluation: 'Bayesian evaluation',
  counterfactual: 'Counterfactual exploration',
  uncertainty: 'Uncertainty and sensitivity',
  research_export: 'Reproducible research package',
});

/** 数据来源类型。与 Bayesian 层的知识来源类型保持显式映射，不混用。 */
export const 数据来源类型 = Object.freeze({
  研究者输入: 'researcher_input',
  经验证据: 'empirical_evidence',
  模拟输出: 'simulation_output',
  候选机制: 'candidate_mechanism',
  模型假设: 'model_assumption',
  外部文献: 'external_literature',
});

export const 数据来源标签 = Object.freeze({
  researcher_input: 'Researcher input',
  empirical_evidence: 'Independent empirical evidence',
  simulation_output: 'Simulation output',
  candidate_mechanism: 'Candidate mechanism',
  model_assumption: 'Model assumption',
  external_literature: 'External literature',
});

/** 可进入经验贝叶斯更新的来源。只有独立经验证据。 */
export const 可进入经验更新 = Object.freeze([数据来源类型.经验证据]);

/** 公开/保密等级，与证据条目的公开权限一致。 */
export const 访问等级 = Object.freeze({
  公开: 'public',
  合理引用: 'quoted_fair_use',
  限制不导出: 'restricted_not_exported',
  未知: 'unknown',
});

export const 解释边界 = Object.freeze([
  '研究包记录的是研究者的显式建模假设与模型内结果，不是现实世界的预测或历史证明。',
  '模拟事件、候选机制和反事实差值不能自动进入经验证据更新，也不能自动写成因果效应。',
  '只有研究者手工编码、且来源独立于本模型的经验证据，才允许进入经验贝叶斯更新。',
  '候选机制的规则满足比例不是机制为真的概率，不能直接转化为似然或似然比。',
  '反事实比较是同一模型、同一场景、同一随机流设计下的模型内差值，不是现实因果效应。',
  '蒙特卡洛频率是模型内重复比例，不是现实事件概率。',
  '研究包可以在相同软件与模型版本下重跑；跨平台浮点差异不承诺逐位一致。',
]);

/** 复现等级。 */
export const 复现等级 = Object.freeze({
  精确: 'exact',
  数值容差: 'numerical_tolerance',
  统计: 'statistical',
  不一致: 'divergent',
  无法复现: 'not_reproducible',
});

export const 复现等级标签 = Object.freeze({
  exact: 'Exact bit-for-bit match',
  numerical_tolerance: 'Match within numerical tolerance',
  statistical: 'Statistical result reproduced',
  divergent: 'Divergent result',
  not_reproducible: 'Not reproducible from the bundle',
});

export const 默认数值容差 = 1e-9;
export const 默认统计容差 = 1e-6;

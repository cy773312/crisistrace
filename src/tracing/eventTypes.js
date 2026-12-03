/**
 * 事件类型与溯源类型（纯常量）
 *
 * 事件只记录模型内部实际发生的计算/状态变化，不自动生成因果解释。
 * 关系类型必须显式区分：时间先后、计算依赖、规则触发、数据依赖、
 * 研究者标注。任何一类都不能自动等同于现实世界的因果关系。
 */

export const 模型版本 = 'crisistrace-model/v1';

export const 事件类型 = Object.freeze({
  观察: 'Observation',
  信念更新: 'BeliefUpdate',
  决策: 'Decision',
  行动: 'Action',
  互动: 'Interaction',
  状态转移: 'StateTransition',
  环境: 'Environmental',
  干预: 'Intervention',
  终止: 'Termination',
});

export const 溯源类型 = Object.freeze({
  观察: 'observed',
  计算: 'computed',
  规则触发: 'rule_triggered',
  数据依赖: 'data_dependency',
  时间先后: 'time_order',
  研究者标注: 'researcher_annotation',
});

export const 关系类型 = Object.freeze({
  时间先后: 'time_order',
  计算依赖: 'computation_dependency',
  规则触发: 'rule_triggered',
  数据依赖: 'data_dependency',
  研究者标注: 'researcher_annotation',
});

export const 事件类型说明 = {
  [事件类型.观察]: {
    触发: '每个行为体每回合计算上下文后',
    记录时机: '行动选择之前',
    含义: '行为体实际可观察到的信息（攻击性、能力观察、上轮合作、信任）',
  },
  [事件类型.信念更新]: {
    触发: '回合末统一更新 Beta 信念与信任后',
    记录时机: '行动确定之后',
    含义: '行为体主观信念/信任的状态变化',
  },
  [事件类型.决策]: {
    触发: '每个行为体计算完候选效用与 softmax 概率后',
    记录时机: '行动选择之前',
    含义: '决策规则、输入、候选分数与随机抽样',
  },
  [事件类型.行动]: {
    触发: '行为体选定行动后',
    记录时机: '回合末更新之前',
    含义: '实际执行的行动；当前为广播行动，target_id 为 null',
  },
  [事件类型.互动]: {
    触发: '识别到互动事件时',
    记录时机: '行动确定之后',
    含义: '描述性互动模式（共振升级/共同克制等）',
  },
  [事件类型.状态转移]: {
    触发: '每回合状态更新完成后',
    记录时机: '回合末',
    含义: '回合级状态变化摘要，关联信念与环境事件',
  },
  [事件类型.环境]: {
    触发: '紧张度计算完成后',
    记录时机: '行动确定之后',
    含义: '共享紧张度的状态转移',
  },
  [事件类型.干预]: {
    触发: '研究者设定干预时（初始参数/动态状态/行动/信息/规则）',
    记录时机: '干预应用时',
    含义: '研究者设定的模型内条件，不是模型自动决策，也不是现实因果效应',
  },
  [事件类型.终止]: {
    触发: '推演结束时',
    记录时机: '最后一个回合之后',
    含义: '终止原因（最大回合/提前终止）与结局摘要',
  },
};

export const 事件类型列表 = Object.values(事件类型);
export const 溯源类型列表 = Object.values(溯源类型);
export const 关系类型列表 = Object.values(关系类型);

export const 事件必填字段 = [
  'event_id',
  'run_id',
  'scenario_id',
  'model_version',
  'sequence',
  'round',
  'event_type',
  'provenance_type',
];

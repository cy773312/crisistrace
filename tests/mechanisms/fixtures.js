/**
 * 机制匹配测试用的事件轨迹构造函数。
 *
 * 这些是人工设计的最小轨迹，只用于检查规则是否按预期触发；
 * 它们不是经验数据，也不能用于估计识别准确率。
 */

export function 创建轨迹({
  run_id = 'run-test',
  scenario_id = 'test-scenario',
  model_version = 'crisistrace-model/v1',
  信息模式 = '完全信息',
  最大回合 = 10,
  行为体 = ['A', 'B'],
} = {}) {
  let 序号 = 0;
  const 事件 = [];

  const 添加 = (覆盖 = {}) => {
    序号 += 1;
    const 事件对象 = {
      event_id: `${run_id}:${String(序号).padStart(6, '0')}`,
      run_id,
      scenario_id,
      model_version,
      sequence: 序号,
      round: 1,
      event_type: 'Observation',
      provenance_type: 'observed',
      ...覆盖,
    };
    事件.push(事件对象);
    return 事件对象;
  };

  const 记录 = {
    记录id: run_id,
    场景id: scenario_id,
    种子: 7,
    参数: { 信息模式, 最大回合, 温度: 0.3, 学习率: 0.12 },
    初始状态: 行为体.map((id) => ({ id, 名称: id, 初始信任: 0.4 })),
    回合: [],
    事件,
    结局: { 标签: '未判定', 最终紧张度: 0, 峰值紧张度: 0, 初始紧张度: 0, 转折回合: 1 },
  };

  return { 记录, 事件, 添加 };
}

export function 添加观察(t, round, actor, {
  威胁 = 0.5,
  对手能力 = {},
  对手信任 = {},
  上轮合作度 = 0.4,
} = {}) {
  return t.添加({
    event_type: 'Observation',
    round,
    actor_id: actor,
    observations: {
      威胁,
      平均对手能力: 0.5,
      上轮合作度,
      对手威胁: {},
      对手能力,
      对手信任,
      上轮对手合作: {},
      信息模式: t.记录.参数.信息模式,
    },
    provenance_type: 'observed',
  });
}

export function 添加决策(t, round, actor, {
  上下文 = {},
  选择索引 = 0,
} = {}) {
  const 观察 = t.事件.find(
    (e) => e.event_type === 'Observation' && e.round === round && e.actor_id === actor,
  );
  return t.添加({
    event_type: 'Decision',
    round,
    actor_id: actor,
    decision_rule_id: 'rule:weighted-score-softmax/v1',
    decision_inputs: {
      上下文,
      温度: 0.3,
      信息模式: t.记录.参数.信息模式,
    },
    decision_scores: [],
    random_draws: { 种子: 7, gumbel: [], selected_index: 选择索引 },
    observations: 上下文,
    provenance_type: 'computed',
    parent_event_ids: [观察?.event_id].filter(Boolean),
  });
}

export function 添加行动(t, round, actor, action, 攻击性, {
  干预 = false,
} = {}) {
  const 决策 = t.事件.find(
    (e) => e.event_type === 'Decision' && e.round === round && e.actor_id === actor,
  );
  return t.添加({
    event_type: 'Action',
    round,
    actor_id: actor,
    target_id: null,
    action,
    observations: {
      广播: true,
      行动标签: action,
      攻击性,
      选择概率: 0.5,
      实际干预: 干预,
    },
    provenance_type: 干预 ? 'researcher_annotation' : 'rule_triggered',
    parent_event_ids: [决策?.event_id].filter(Boolean),
  });
}

export function 添加环境(t, round, 前, 后, {
  互动 = [],
  攻击性统计 = {},
} = {}) {
  return t.添加({
    event_type: 'Environmental',
    round,
    observations: {
      攻击性统计: {
        平均: 攻击性统计.平均 ?? 0.5,
        最高: 攻击性统计.最高 ?? 0.6,
        ...攻击性统计,
      },
      互动事件: 互动.map((类型) => ({ 类型 })),
    },
    pre_state: { 紧张度: 前 },
    post_state: { 紧张度: 后 },
    state_delta: { 紧张度: Number((后 - 前).toFixed(4)) },
    provenance_type: 'rule_triggered',
  });
}

export function 添加互动(t, round, 类型列表) {
  return t.添加({
    event_type: 'Interaction',
    round,
    observations: { 互动: 类型列表.map((类型) => ({ 类型 })) },
    provenance_type: 'rule_triggered',
  });
}

export function 添加信念(t, round, actor, {
  信任增量 = 0,
  敌意增量 = {},
  信任 = 0.5,
  敌意 = {},
} = {}) {
  return t.添加({
    event_type: 'BeliefUpdate',
    round,
    actor_id: actor,
    observations: { 学习率: 0.12 },
    pre_state: { 信任, 敌意 },
    post_state: { 信任: Number((信任 + 信任增量).toFixed(4)), 敌意 },
    state_delta: { 信任: 信任增量, 敌意: 敌意增量 },
    provenance_type: 'data_dependency',
  });
}

export function 添加干预(t, round, actor, action) {
  return t.添加({
    event_type: 'Intervention',
    round,
    actor_id: actor,
    action,
    observations: { 来源: '研究者' },
    provenance_type: 'researcher_annotation',
  });
}

/** 构造一个“威胁感知—行动升级反馈”可匹配的两回合轨迹。 */
export function 威胁升级轨迹() {
  const t = 创建轨迹();
  添加观察(t, 1, 'A', { 威胁: 0.62, 对手能力: { B: 0.6 }, 对手信任: { B: 0.3 } });
  添加决策(t, 1, 'A', { 上下文: { 威胁: 0.62, 上轮合作度: 0.4, 对手信任: { B: 0.3 } } });
  添加行动(t, 1, 'A', 'limited', 0.64);
  添加观察(t, 1, 'B', { 威胁: 0.5, 对手能力: { A: 0.6 }, 对手信任: { A: 0.4 } });
  添加决策(t, 1, 'B', { 上下文: { 威胁: 0.5, 上轮合作度: 0.4, 对手信任: { A: 0.4 } } });
  添加行动(t, 1, 'B', 'negotiate', 0.12);
  添加环境(t, 1, 40, 47, { 互动: ['不对称施压'], 攻击性统计: { 平均: 0.38, 最高: 0.64 } });
  添加信念(t, 1, 'A', { 信任增量: 0.02, 敌意增量: { B: 0.06 }, 信任: 0.3, 敌意: { B: 0.58 } });
  添加信念(t, 1, 'B', { 信任增量: 0.01, 敌意增量: { A: 0.03 }, 信任: 0.4, 敌意: { A: 0.5 } });
  添加观察(t, 2, 'A', { 威胁: 0.7, 对手能力: { B: 0.6 }, 对手信任: { B: 0.32 } });
  添加决策(t, 2, 'A', { 上下文: { 威胁: 0.7, 上轮合作度: 0.44, 对手信任: { B: 0.32 } } });
  添加行动(t, 2, 'A', 'limited', 0.64);
  添加环境(t, 2, 47, 54, { 互动: ['共振升级'], 攻击性统计: { 平均: 0.55, 最高: 0.64 } });
  添加信念(t, 2, 'A', { 信任增量: -0.01, 敌意增量: { B: 0.05 }, 信任: 0.32, 敌意: { B: 0.64 } });
  return t;
}

/** 构造“相互让步—危机降级”可匹配的两回合轨迹。 */
export function 相互让步轨迹() {
  const t = 创建轨迹();
  添加观察(t, 1, 'A', { 威胁: 0.72, 对手能力: { B: 0.6 } });
  添加决策(t, 1, 'A', { 上下文: { 威胁: 0.72 } });
  添加行动(t, 1, 'A', 'limited', 0.64);
  添加观察(t, 1, 'B', { 威胁: 0.66, 对手能力: { A: 0.6 } });
  添加决策(t, 1, 'B', { 上下文: { 威胁: 0.66 } });
  添加行动(t, 1, 'B', 'signal', 0.34);
  添加环境(t, 1, 50, 55, { 互动: ['共振升级'] });
  添加信念(t, 1, 'A', { 信任增量: 0, 敌意增量: { B: 0 } });
  添加信念(t, 1, 'B', { 信任增量: 0, 敌意增量: { A: 0 } });
  添加观察(t, 2, 'A', { 威胁: 0.6, 对手能力: { B: 0.6 } });
  添加决策(t, 2, 'A', { 上下文: { 威胁: 0.6 } });
  添加行动(t, 2, 'A', 'concede', 0);
  添加观察(t, 2, 'B', { 威胁: 0.55, 对手能力: { A: 0.6 } });
  添加决策(t, 2, 'B', { 上下文: { 威胁: 0.55 } });
  添加行动(t, 2, 'B', 'negotiate', 0.12);
  添加环境(t, 2, 55, 44, { 互动: ['同步降级'] });
  添加互动(t, 2, ['同步降级']);
  添加信念(t, 2, 'A', { 信任增量: 0.04, 敌意增量: { B: -0.04 } });
  添加信念(t, 2, 'B', { 信任增量: 0.03, 敌意增量: { A: -0.03 } });
  return t;
}

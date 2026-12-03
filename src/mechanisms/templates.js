/**
 * 机制模板库（纯数据）
 *
 * 模板是研究者在看到具体轨迹之前设定的“可观察事件序列假设”。
 * 它们只描述：在什么范围内、哪些事件以什么顺序出现、状态如何变化。
 * 模板不包含最终结局标签，也不把匹配结果解释为现实因果机制成立。
 */

export const 模板版本 = 'mechanism-template/v1';

const 常见边界 = [
  '匹配只表示模型事件满足模板条件，不表示现实世界存在该机制。',
  '事件顺序是计算/记录顺序，不是因果识别。',
  '研究者确认只表示认可“模型内一致”，不是经验验证。',
];

const 常见缺失证据 = [
  '未关联任何外部档案、访谈、统计或案例证据。',
  '模型参数是研究者假设，不是对真实决策者的测量。',
];

function 条件(rule_id, description, rule = rule_id, { required = true, weight = 1, params = {}, exclusion = false } = {}) {
  return { rule_id, description, rule, required, weight, params, exclusion };
}

function 排除(rule_id, description) {
  return 条件(rule_id, description, rule_id, { required: false, weight: 1, exclusion: true });
}

export const 机制模板库 = [
  {
    template_version: 模板版本,
    mechanism_id: 'MECH-THREAT-ESCALATION',
    mechanism_name: '威胁感知—行动升级反馈',
    active: true,
    model_support: 'direct',
    anchor_rule: 'anchor.tension_rise_onset',
    window: { before: 0, after: 1 },
    partial_threshold: 0.5,
    max_candidates: 5,
    theoretical_source: [
      {
        citation: 'Jervis, R. (1978). Cooperation under the security dilemma. World Politics, 30(2).',
        claim: '威胁感知、行动与对手反应可能形成升级螺旋。',
        verification: 'canonical work; edition/page to verify',
      },
      {
        citation: 'Schelling, T. C. (1960). The Strategy of Conflict. Harvard University Press.',
        claim: '行动同时传递决心与威胁，影响对手后续选择。',
        verification: 'canonical work; edition/page to verify',
      },
      {
        citation: 'Machamer, P., Darden, L., & Craver, C. F. (2000). Thinking about mechanisms. Philosophy of Science, 67(1).',
        claim: '机制可由实体与活动组成的可观察序列刻画。',
        verification: 'canonical work; edition/page to verify',
      },
    ],
    scope_conditions: [
      { rule_id: 'scope.two_actors', description: '至少两个行为体。', rule: 'scope.two_actors' },
      { rule_id: 'scope.min_rounds', description: '至少两个回合。', rule: 'scope.min_rounds', params: { min: 2 } },
    ],
    required_event_types: ['Observation', 'Decision', 'Action', 'Environmental', 'BeliefUpdate'],
    event_order_constraints: [
      { before: 'Observation', after: 'Decision', description: '先观察，再决策。' },
      { before: 'Decision', after: 'Action', description: '先决策，再行动。' },
      { before: 'Action', after: 'Environmental', description: '行动后计算紧张度。' },
      { before: 'Environmental', after: 'BeliefUpdate', description: '紧张度计算后更新信念。' },
    ],
    actor_relationships: [
      { rule_id: 'same_actor', description: '观察、决策、行动与信念更新来自同一行为体。' },
      { rule_id: 'opponent_present', description: '至少存在一个对手行为体。' },
    ],
    state_conditions: [
      { key: '威胁', description: '行为体观察到的对手敌意信念。' },
      { key: '攻击性', description: '所选行动的攻击性参数。' },
      { key: '敌意', description: 'Beta 敌意信念的变化量。' },
      { key: '紧张度', description: '共享紧张度的变化量。' },
    ],
    expected_intermediate_states: [
      { id: 'threat', label: '感知威胁', event_type: 'Observation', path: 'observations.威胁' },
      { id: 'action', label: '行动强度', event_type: 'Action', path: 'observations.攻击性' },
      { id: 'hostility', label: '敌意信念变化', event_type: 'BeliefUpdate', path: 'state_delta.敌意' },
      { id: 'tension', label: '紧张度变化', event_type: 'Environmental', path: 'state_delta.紧张度' },
      { id: 'next_threat', label: '下一轮威胁感知', event_type: 'Observation', path: 'observations.威胁' },
    ],
    alternative_explanations: [
      { id: 'security-dilemma', label: '安全困境', description: '对手的防御性行动被误读为威胁。' },
      { id: 'coercive-diplomacy', label: '强制外交', description: '升级是有意施压，而非反应性螺旋。' },
      { id: 'sampling', label: '抽样噪声', description: 'softmax/Gumbel 抽样可能产生偶然的高强度行动。' },
      { id: 'parameters', label: '参数设定', description: '高威胁、低风险容忍等参数本身会提高升级概率。' },
    ],
    exclusion_conditions: [
      排除('T1.no_intervention', '轨迹中出现研究者强制行动时，不能把行动归因于模型决策规则。'),
    ],
    conditions: [
      条件('T1.obs_threat_high', '至少一个行为体观察到较高的对手敌意信念（>=0.55），并在同一回合选择高强度行动。', 'T1.obs_threat_high', { params: { threshold: 0.55 } }),
      条件('T1.action_high', '该行为体选择高攻击性行动（>=0.62）。', 'T1.action_high', { params: { threshold: 0.62 } }),
      条件('T1.tension_rise', '本轮共享紧张度上升。', 'T1.tension_rise'),
      条件('T1.belief_hostility_up', '该行为体对至少一个对手的敌意信念上升。', 'T1.belief_hostility_up'),
      条件('T1.next_obs_not_lower', '下一轮该行为体的威胁感知不低于本轮。', 'T1.next_obs_not_lower', { params: { tolerance: 0.01 } }),
      条件('T1.order', '观察→决策→行动→环境→信念更新的记录顺序成立。', 'T1.order'),
    ],
    does_not_establish: [
      '不证明行为体真实“感知到威胁”。',
      '不证明升级是有意选择或现实因果效应。',
      ...常见边界,
    ],
    missing_empirical_evidence: [...常见缺失证据, '未检验现实危机中威胁感知与升级的时序关系。'],
  },
  {
    template_version: 模板版本,
    mechanism_id: 'MECH-DETERRENCE-RESTRAINT',
    mechanism_name: '威慑信号—行为克制',
    active: true,
    model_support: 'partial',
    anchor_rule: 'anchor.signal_action',
    window: { before: 0, after: 1 },
    partial_threshold: 0.5,
    max_candidates: 5,
    theoretical_source: [
      {
        citation: 'Schelling, T. C. (1960). The Strategy of Conflict. Harvard University Press.',
        claim: '可见、可逆的威胁展示可能改变对手的成本收益。',
        verification: 'canonical work; edition/page to verify',
      },
      {
        citation: 'Jervis, R. (1978). Cooperation under the security dilemma. World Politics, 30(2).',
        claim: '信号可能被对手解读为威胁或克制意愿。',
        verification: 'canonical work; edition/page to verify',
      },
      {
        citation: 'Kydd, A. H. (2005). Trust and Mistrust in International Relations. Princeton University Press.',
        claim: '信号与信任影响合作与克制。',
        verification: 'canonical work; edition/page to verify',
      },
    ],
    scope_conditions: [
      { rule_id: 'scope.two_actors', description: '至少两个行为体。', rule: 'scope.two_actors' },
      { rule_id: 'scope.min_rounds', description: '至少两个回合。', rule: 'scope.min_rounds', params: { min: 2 } },
    ],
    required_event_types: ['Observation', 'Decision', 'Action', 'Environmental'],
    event_order_constraints: [
      { before: 'Action(signal)', after: 'Action(opponent restraint)', description: '信号行动先于对手克制行动。' },
    ],
    actor_relationships: [
      { rule_id: 'different_actors', description: '信号发出者与克制者是不同行为体。' },
    ],
    state_conditions: [
      { key: '上轮合作度', description: '对手决策上下文中包含的信号合作度。' },
      { key: '攻击性', description: '信号与克制行动的攻击性。' },
      { key: '紧张度', description: '紧张度未上升。' },
    ],
    expected_intermediate_states: [
      { id: 'signal', label: '信号行动', event_type: 'Action', path: 'observations.攻击性' },
      { id: 'observed', label: '对手决策输入', event_type: 'Decision', path: 'decision_inputs.上下文.上轮合作度' },
      { id: 'restraint', label: '对手克制', event_type: 'Action', path: 'observations.攻击性' },
      { id: 'tension', label: '紧张度变化', event_type: 'Environmental', path: 'state_delta.紧张度' },
    ],
    alternative_explanations: [
      { id: 'own-costs', label: '对手自身成本', description: '对手克制可能因为其风险容忍低或成本高。' },
      { id: 'prior-restraint', label: '既有克制', description: '对手在信号前已倾向低强度行动。' },
      { id: 'mediation', label: '第三方斡旋', description: '克制可能由第三方调解推动。' },
      { id: 'sampling', label: '抽样噪声', description: '低强度行动可能是随机抽样结果。' },
    ],
    exclusion_conditions: [
      排除('T2.no_intervention', '轨迹中出现研究者强制行动时，不能把克制归因于信号。'),
    ],
    conditions: [
      条件('T2.signal_visible', '发出者可观察、可逆的信号类行动。', 'T2.signal_visible'),
      条件('T2.opponent_restraint', '另一行为体在下一回合选择低攻击性行动（<=0.20）。', 'T2.opponent_restraint', { params: { threshold: 0.2 } }),
      条件('T2.tension_not_rising', '下一回合紧张度未明显上升。', 'T2.tension_not_rising', { params: { tolerance: 1 } }),
      条件('T2.opponent_observed_signal', '对手下一回合决策上下文包含上一回合的较高合作度（>=0.5）。', 'T2.opponent_observed_signal', { params: { threshold: 0.5 } }),
      条件('T2.order', '信号行动早于对手克制行动。', 'T2.order'),
    ],
    does_not_establish: [
      '不证明信号可信、威慑成功或对手因信号而克制。',
      '模型没有信号成本、受众成本、私下信号或欺骗。',
      ...常见边界,
    ],
    missing_empirical_evidence: [...常见缺失证据, '未编码现实威慑案例中的信号成本与可信度。'],
  },
  {
    template_version: 模板版本,
    mechanism_id: 'MECH-INCOMPLETE-INFO-ESCALATION',
    mechanism_name: '能力不完全信息下的相互升级（不主张误判）',
    active: true,
    model_support: 'partial',
    anchor_rule: 'anchor.resonance_onset',
    window: { before: 0, after: 0 },
    partial_threshold: 0.5,
    max_candidates: 5,
    theoretical_source: [
      {
        citation: 'Jervis, R. (1976). Perception and Misperception in International Politics. Princeton University Press.',
        claim: '决策者在不完全信息下可能形成错误认知并推动升级。',
        verification: 'canonical work; edition/page to verify',
      },
      {
        citation: 'Fearon, J. D. (1995). Rationalist explanations for war. International Organization, 49(3).',
        claim: '私人信息与承诺问题可以解释冲突。',
        verification: 'canonical work; edition/page to verify',
      },
    ],
    scope_conditions: [
      { rule_id: 'scope.incomplete_info', description: '信息模式为“能力不完全信息”。', rule: 'scope.incomplete_info' },
      { rule_id: 'scope.two_actors', description: '至少两个行为体。', rule: 'scope.two_actors' },
    ],
    required_event_types: ['Observation', 'Decision', 'Action', 'Environmental', 'Interaction', 'BeliefUpdate'],
    event_order_constraints: [
      { before: 'Observation', after: 'Action', description: '观察后行动。' },
      { before: 'Action', after: 'Environmental', description: '行动后计算紧张度。' },
      { before: 'Environmental', after: 'BeliefUpdate', description: '紧张度后更新信念。' },
    ],
    actor_relationships: [
      { rule_id: 'both_actors_high', description: '至少两个行为体同时高强度行动。' },
    ],
    state_conditions: [
      { key: '信息模式', description: '能力不完全信息开关。' },
      { key: '对手能力', description: '对手能力观察值为中性估计 0.5。' },
      { key: '攻击性', description: '双方行动强度。' },
      { key: '紧张度', description: '紧张度上升。' },
    ],
    expected_intermediate_states: [
      { id: 'capability', label: '能力观察', event_type: 'Observation', path: 'observations.对手能力' },
      { id: 'actions', label: '双方行动强度', event_type: 'Action', path: 'observations.攻击性' },
      { id: 'resonance', label: '共振升级', event_type: 'Interaction', path: 'observations.互动' },
      { id: 'hostility', label: '敌意信念变化', event_type: 'BeliefUpdate', path: 'state_delta.敌意' },
    ],
    alternative_explanations: [
      { id: 'security-dilemma', label: '安全困境', description: '双方防御性行动被彼此视为威胁。' },
      { id: 'coercion', label: '有意施压', description: '高强度行动可能是策略选择。' },
      { id: 'sampling', label: '抽样噪声', description: '高强度行动可能是随机抽样结果。' },
    ],
    exclusion_conditions: [
      排除('T3.no_intervention', '轨迹中出现研究者强制行动时，不能把升级归因于信息结构。'),
    ],
    conditions: [
      条件('T3.both_high', '至少两个行为体同时选择高攻击性行动（>=0.62）。', 'T3.both_high', { params: { threshold: 0.62, min: 2 } }),
      条件('T3.capability_neutral', '至少一个观察事件把对手能力记为 0.5。', 'T3.capability_neutral', { params: { value: 0.5, tolerance: 0.001 } }),
      条件('T3.tension_rise', '本轮紧张度上升。', 'T3.tension_rise'),
      条件('T3.hostility_up', '至少一个行为体的敌意信念上升。', 'T3.hostility_up'),
      条件('T3.resonance', '本轮识别出“共振升级”互动事件。', 'T3.resonance'),
      条件('T3.order', '观察→行动→环境→信念更新的记录顺序成立。', 'T3.order'),
    ],
    does_not_establish: [
      '不证明行为体发生“误判”；模型只隐藏对手能力，不表示意图误判。',
      '不证明信息不完全是升级的原因。',
      '不是不完全信息博弈或类型推断。',
      ...常见边界,
    ],
    missing_empirical_evidence: [...常见缺失证据, '未关联现实危机中的能力不确定性与误判证据。'],
  },
  {
    template_version: 模板版本,
    mechanism_id: 'MECH-TRUST-NEGOTIATION',
    mechanism_name: '信任变化—外交磋商',
    active: true,
    model_support: 'partial',
    anchor_rule: 'anchor.negotiate_action',
    window: { before: 1, after: 0 },
    partial_threshold: 0.5,
    max_candidates: 5,
    theoretical_source: [
      {
        citation: 'Kydd, A. H. (2005). Trust and Mistrust in International Relations. Princeton University Press.',
        claim: '信任影响合作与谈判意愿。',
        verification: 'canonical work; edition/page to verify',
      },
      {
        citation: 'Axelrod, R. (1984). The Evolution of Cooperation. Basic Books.',
        claim: '重复互动中的互惠可以支持合作。',
        verification: 'canonical work; edition/page to verify',
      },
      {
        citation: 'Beach, D., & Pedersen, R. B. (2013). Process-Tracing Methods. University of Michigan Press.',
        claim: '过程追踪关注机制环节的可观察含义。',
        verification: 'canonical work; edition/page to verify',
      },
    ],
    scope_conditions: [
      { rule_id: 'scope.two_actors', description: '至少两个行为体。', rule: 'scope.two_actors' },
      { rule_id: 'scope.min_rounds', description: '至少两个回合。', rule: 'scope.min_rounds', params: { min: 2 } },
    ],
    required_event_types: ['Observation', 'Decision', 'Action', 'BeliefUpdate'],
    event_order_constraints: [
      { before: 'BeliefUpdate', after: 'Decision', description: '上一轮信任更新先于本轮决策。' },
      { before: 'Decision', after: 'Action', description: '决策先于磋商行动。' },
    ],
    actor_relationships: [
      { rule_id: 'same_actor', description: '信任更新、决策与磋商行动来自同一行为体。' },
    ],
    state_conditions: [
      { key: '信任', description: '行为体信任变化量。' },
      { key: '对手信任', description: '决策上下文中的逐对手信任。' },
      { key: '行动', description: '是否选择 negotiate。' },
    ],
    expected_intermediate_states: [
      { id: 'trust', label: '信任变化', event_type: 'BeliefUpdate', path: 'state_delta.信任' },
      { id: 'decision', label: '决策输入信任', event_type: 'Decision', path: 'decision_inputs.上下文.对手信任' },
      { id: 'negotiate', label: '外交磋商', event_type: 'Action', path: 'action' },
    ],
    alternative_explanations: [
      { id: 'reciprocity', label: '互惠', description: '磋商可能是对对手合作行动的反应。' },
      { id: 'pressure', label: '压力', description: '磋商可能是成本或威胁压力下的选择。' },
      { id: 'cost-benefit', label: '成本收益', description: '磋商效用可能来自利益或成本项，而非信任。' },
      { id: 'sampling', label: '抽样噪声', description: '磋商可能是随机抽样结果。' },
    ],
    exclusion_conditions: [
      排除('T4.no_intervention', '轨迹中出现研究者强制行动时，不能把磋商归因于信任变化。'),
    ],
    conditions: [
      条件('T4.trust_up', '上一回合该行为体的信任上升。', 'T4.trust_up', { params: { threshold: 0 } }),
      条件('T4.trust_observed', '本轮决策上下文中的对手信任至少有一项 >=0.5。', 'T4.trust_observed', { params: { threshold: 0.5 } }),
      条件('T4.negotiate', '本轮选择“外交磋商”。', 'T4.negotiate'),
      条件('T4.prior_not_negotiate', '上一回合未选择“外交磋商”。', 'T4.prior_not_negotiate'),
      条件('T4.order', '信任更新早于本轮决策与行动。', 'T4.order'),
    ],
    does_not_establish: [
      '不证明信任导致磋商；信任只是加权评分的一项输入。',
      '信任是 Rescorla–Wagner 标量启发式，不是贝叶斯后验。',
      ...常见边界,
    ],
    missing_empirical_evidence: [...常见缺失证据, '未关联现实谈判中的信任测量与过程证据。'],
  },
  {
    template_version: 模板版本,
    mechanism_id: 'MECH-MUTUAL-CONCESSION',
    mechanism_name: '相互让步—危机降级',
    active: true,
    model_support: 'direct',
    anchor_rule: 'anchor.tension_fall_onset',
    window: { before: 1, after: 0 },
    partial_threshold: 0.5,
    max_candidates: 5,
    theoretical_source: [
      {
        citation: 'Zartman, I. W., & Berman, M. R. (1982). The Practical Negotiator. Yale University Press.',
        claim: '谈判中的相互让步可以推动冲突降级。',
        verification: 'canonical work; edition/page to verify',
      },
      {
        citation: 'Pruitt, D. G., & Rubin, J. Z. (1986). Social Conflict: Escalation, Stalemate, and Settlement. Random House.',
        claim: '降级需要双方行动强度的同步下降。',
        verification: 'canonical work; edition/page to verify',
      },
    ],
    scope_conditions: [
      { rule_id: 'scope.two_actors', description: '至少两个行为体。', rule: 'scope.two_actors' },
      { rule_id: 'scope.min_rounds', description: '至少两个回合。', rule: 'scope.min_rounds', params: { min: 2 } },
    ],
    required_event_types: ['Observation', 'Decision', 'Action', 'Environmental', 'Interaction'],
    event_order_constraints: [
      { before: 'Action', after: 'Environmental', description: '行动后计算紧张度。' },
      { before: 'Environmental', after: 'Interaction', description: '紧张度后识别互动事件。' },
    ],
    actor_relationships: [
      { rule_id: 'both_low', description: '至少两个行为体同时选择低强度行动。' },
    ],
    state_conditions: [
      { key: '攻击性', description: '双方行动强度。' },
      { key: '紧张度', description: '紧张度下降。' },
      { key: '互动', description: '同步降级/共同克制/第三方斡旋。' },
    ],
    expected_intermediate_states: [
      { id: 'actions', label: '双方低强度行动', event_type: 'Action', path: 'observations.攻击性' },
      { id: 'interaction', label: '降级互动', event_type: 'Interaction', path: 'observations.互动' },
      { id: 'tension', label: '紧张度回落', event_type: 'Environmental', path: 'state_delta.紧张度' },
    ],
    alternative_explanations: [
      { id: 'mediator', label: '第三方斡旋', description: '降级可能由调解者推动。' },
      { id: 'exhaustion', label: '相互疲惫', description: '降级可能因为双方成本上升。' },
      { id: 'exogenous', label: '外生冲击', description: '降级可能由模型外事件导致。' },
      { id: 'sampling', label: '抽样噪声', description: '低强度行动可能是随机抽样结果。' },
    ],
    exclusion_conditions: [
      排除('T5.no_intervention', '轨迹中出现研究者强制行动时，不能把降级归因于相互让步。'),
    ],
    conditions: [
      条件('T5.mutual_low', '至少两个行为体同时选择低攻击性行动（<=0.20）。', 'T5.mutual_low', { params: { threshold: 0.2, min: 2 } }),
      条件('T5.tension_fall', '本轮紧张度下降。', 'T5.tension_fall', { params: { threshold: 0 } }),
      条件('T5.interaction_deescalation', '本轮出现同步降级、共同克制或第三方斡旋。', 'T5.interaction_deescalation'),
      条件('T5.prior_higher', '上一回合紧张度高于本轮。', 'T5.prior_higher'),
      条件('T5.order', '行动→环境→互动事件的记录顺序成立。', 'T5.order'),
    ],
    does_not_establish: [
      '不证明双方有让步意图或现实因果效应。',
      '不把结局标签当作机制定义；模板只看回合内行动与紧张度变化。',
      ...常见边界,
    ],
    missing_empirical_evidence: [...常见缺失证据, '未关联现实谈判中的让步顺序与降级证据。'],
  },
  {
    template_version: 模板版本,
    mechanism_id: 'MECH-COMMITMENT-CONSTRAINT',
    mechanism_name: '战略承诺—行为约束（模型未实现）',
    active: false,
    model_support: 'theoretical_only',
    inactive_reason: '当前模型未实现承诺装置、受众成本、断手策略或联盟承诺，不能从事件日志中识别该机制。',
    anchor_rule: null,
    window: { before: 0, after: 0 },
    partial_threshold: 0.5,
    max_candidates: 0,
    theoretical_source: [
      {
        citation: 'Schelling, T. C. (1960). The Strategy of Conflict. Harvard University Press.',
        claim: '承诺可以通过限制自身选择来改变对手预期。',
        verification: 'canonical work; edition/page to verify',
      },
      {
        citation: 'Fearon, J. D. (1995). Rationalist explanations for war. International Organization, 49(3).',
        claim: '承诺问题可以导致冲突。',
        verification: 'canonical work; edition/page to verify',
      },
    ],
    scope_conditions: [
      { rule_id: 'model.not_implemented', description: '模型未表示承诺装置或受众成本。', rule: 'model.not_implemented' },
    ],
    required_event_types: [],
    event_order_constraints: [],
    actor_relationships: [],
    state_conditions: [],
    expected_intermediate_states: [
      { id: 'commitment', label: '承诺装置（模型未实现）', event_type: 'Action', path: 'action' },
    ],
    alternative_explanations: [
      { id: 'no-commitment', label: '无承诺装置', description: '模型没有断手策略、受众成本或联盟承诺。' },
      { id: 'cost-benefit', label: '成本收益', description: '行为约束可能只是当前效用计算的结果。' },
    ],
    exclusion_conditions: [
      排除('T6.model_not_implemented', '模型没有承诺装置、受众成本或联盟承诺，不能生成候选。'),
    ],
    conditions: [],
    does_not_establish: [
      '不证明战略承诺存在或约束了行为。',
      '模型未表示承诺成本、受众成本或断手策略。',
      ...常见边界,
    ],
    missing_empirical_evidence: [...常见缺失证据, '模型没有承诺装置，无法生成可检验的事件序列。'],
  },
];

export const 模板id列表 = 机制模板库.map((t) => t.mechanism_id);

export function 获取模板(mechanism_id) {
  return 机制模板库.find((t) => t.mechanism_id === mechanism_id) || null;
}

export function 活动模板() {
  return 机制模板库.filter((t) => t.active);
}

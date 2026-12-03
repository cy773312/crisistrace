/**
 * English display text for candidate mechanisms.
 *
 * Internal template/rule text stays Chinese for schema and test
 * compatibility; this module maps rule IDs and template IDs to English
 * for the UI and English exports.
 */

export const 英文条件描述 = {
  'T1.obs_threat_high': 'At least one actor observes opponent hostility ≥ 0.55 and then chooses a high-aggression action in the same round.',
  'T1.action_high': 'The same actor chooses an action with aggression ≥ 0.62.',
  'T1.tension_rise': 'Shared tension rises in this round.',
  'T1.belief_hostility_up': 'The actor’s hostility belief toward at least one opponent rises.',
  'T1.next_obs_not_lower': 'The actor’s threat perception in the next round is not lower than in this round.',
  'T1.order': 'Record order is Observation → Decision → Action → Environmental → BeliefUpdate.',
  'T1.no_intervention': 'A researcher-forced action appears in the episode; the model decision rule cannot be credited.',
  'T2.signal_visible': 'The sender uses an observable, reversible signal-type action.',
  'T2.opponent_restraint': 'Another actor chooses a low-aggression action (≤ 0.20) in the next round.',
  'T2.tension_not_rising': 'Tension does not rise materially in the next round.',
  'T2.opponent_observed_signal': 'The opponent’s next-round decision input contains a high prior cooperation score (≥ 0.50).',
  'T2.order': 'The signal action precedes the opponent’s restraint.',
  'T2.no_intervention': 'A researcher-forced action appears in the episode.',
  'T3.both_high': 'At least two actors simultaneously choose high-aggression actions (≥ 0.62).',
  'T3.capability_neutral': 'At least one observation records opponent capability as 0.5.',
  'T3.tension_rise': 'Tension rises in this round.',
  'T3.hostility_up': 'At least one actor’s hostility belief rises.',
  'T3.resonance': 'The “resonant escalation” interaction event is recorded in this round.',
  'T3.order': 'Record order is Observation → Action → Environmental → BeliefUpdate.',
  'T3.no_intervention': 'A researcher-forced action appears in the episode.',
  'T4.trust_up': 'The actor’s trust rose in the previous round.',
  'T4.trust_observed': 'At least one opponent-trust value in the current decision input is ≥ 0.5.',
  'T4.negotiate': 'The actor chooses “negotiate” in this round.',
  'T4.prior_not_negotiate': 'The actor did not choose “negotiate” in the previous round.',
  'T4.order': 'Trust update precedes the current decision and action.',
  'T4.no_intervention': 'A researcher-forced action appears in the episode.',
  'T5.mutual_low': 'At least two actors simultaneously choose low-aggression actions (≤ 0.20).',
  'T5.tension_fall': 'Tension falls in this round.',
  'T5.interaction_deescalation': 'A synchronized de-escalation, joint restraint, or third-party mediation event appears.',
  'T5.prior_higher': 'Tension in the previous round was higher than in this round.',
  'T5.order': 'Record order is Action → Environmental → Interaction.',
  'T5.no_intervention': 'A researcher-forced action appears in the episode.',
  'T6.model_not_implemented': 'The model does not represent commitment devices or audience costs.',
};

export const 英文排除描述 = {
  'T1.no_intervention': 'A researcher-forced action rules out attributing the action to the model decision rule.',
  'T2.no_intervention': 'A researcher-forced action rules out attributing restraint to the signal.',
  'T3.no_intervention': 'A researcher-forced action rules out attributing escalation to the information structure.',
  'T4.no_intervention': 'A researcher-forced action rules out attributing negotiation to the trust change.',
  'T5.no_intervention': 'A researcher-forced action rules out attributing de-escalation to mutual concession.',
  'T6.model_not_implemented': 'The model has no commitment device, audience cost, or alliance commitment.',
};

export const 英文中间状态 = {
  threat: 'Perceived threat',
  action: 'Action intensity',
  hostility: 'Hostility belief change',
  tension: 'Tension change',
  next_threat: 'Next-round threat perception',
  signal: 'Signal action',
  observed: 'Opponent decision input',
  restraint: 'Opponent restraint',
  capability: 'Capability observation',
  actions: 'Action intensity',
  resonance: 'Resonant escalation',
  trust: 'Trust change',
  decision: 'Decision-input trust',
  negotiate: 'Negotiation',
  interaction: 'De-escalation interaction',
  commitment: 'Commitment device (not implemented)',
};

export const 英文替代解释 = {
  'MECH-THREAT-ESCALATION': [
    { label: 'Security dilemma', description: 'Defensive actions are read as threats.' },
    { label: 'Coercive diplomacy', description: 'Escalation is intentional pressure, not a reactive spiral.' },
    { label: 'Sampling noise', description: 'Softmax/Gumbel sampling may produce an occasional high-intensity action.' },
    { label: 'Parameter settings', description: 'High threat and low risk tolerance raise escalation probability by construction.' },
  ],
  'MECH-DETERRENCE-RESTRAINT': [
    { label: 'Opponent’s own costs', description: 'Restraint may reflect low risk tolerance or high costs.' },
    { label: 'Prior restraint', description: 'The opponent was already inclined to low-intensity action before the signal.' },
    { label: 'Mediation', description: 'Restraint may be driven by third-party mediation.' },
    { label: 'Sampling noise', description: 'A low-intensity action may be a random draw.' },
  ],
  'MECH-INCOMPLETE-INFO-ESCALATION': [
    { label: 'Security dilemma', description: 'Both sides read defensive action as a threat.' },
    { label: 'Intentional pressure', description: 'High-intensity action may be a strategic choice.' },
    { label: 'Sampling noise', description: 'High-intensity action may be a random draw.' },
  ],
  'MECH-TRUST-NEGOTIATION': [
    { label: 'Reciprocity', description: 'Negotiation may respond to the opponent’s cooperative action.' },
    { label: 'Pressure', description: 'Negotiation may be chosen under cost or threat pressure.' },
    { label: 'Cost-benefit', description: 'Negotiation utility may come from interest or cost terms, not trust.' },
    { label: 'Sampling noise', description: 'Negotiation may be a random draw.' },
  ],
  'MECH-MUTUAL-CONCESSION': [
    { label: 'Mediator', description: 'De-escalation may be pushed by a mediator.' },
    { label: 'Mutual exhaustion', description: 'De-escalation may follow rising costs on both sides.' },
    { label: 'Exogenous shock', description: 'De-escalation may follow an event outside the model.' },
    { label: 'Sampling noise', description: 'Low-intensity actions may be random draws.' },
  ],
  'MECH-COMMITMENT-CONSTRAINT': [
    { label: 'No commitment device', description: 'The model has no tied hands, audience costs, or alliance commitment.' },
    { label: 'Cost-benefit', description: 'Restraint may simply reflect current utility calculation.' },
  ],
};

export const 英文不能证明 = {
  'MECH-THREAT-ESCALATION': [
    'Does not establish that actors actually perceive a threat.',
    'Does not establish that escalation is intentional or a real-world causal effect.',
    'Does not establish a real-world feedback loop.',
  ],
  'MECH-DETERRENCE-RESTRAINT': [
    'Does not establish signal credibility, deterrence success, or that the opponent restrained because of the signal.',
    'The model has no signal costs, audience costs, private signals, or deception.',
  ],
  'MECH-INCOMPLETE-INFO-ESCALATION': [
    'Does not establish misperception; the model only hides opponent capability, not intentions.',
    'Does not establish that incomplete information caused escalation.',
    'Is not an incomplete-information game or type inference.',
  ],
  'MECH-TRUST-NEGOTIATION': [
    'Does not establish that trust caused negotiation; trust is one input to weighted scoring.',
    'Trust is a Rescorla–Wagner scalar heuristic, not a Bayesian posterior.',
  ],
  'MECH-MUTUAL-CONCESSION': [
    'Does not establish mutual concession intent or a real-world causal effect.',
    'Does not use the final outcome label as the mechanism definition.',
  ],
  'MECH-COMMITMENT-CONSTRAINT': [
    'Does not establish that strategic commitment exists or constrained behavior.',
    'The model does not represent commitment costs, audience costs, or tied hands.',
  ],
};

export const 英文缺失经验证据 = {
  'MECH-THREAT-ESCALATION': [
    'No external archival, interview, statistical, or case evidence is linked.',
    'No test of the real-world timing between threat perception and escalation.',
  ],
  'MECH-DETERRENCE-RESTRAINT': [
    'No external archival, interview, statistical, or case evidence is linked.',
    'No coding of real-world signal costs or credibility.',
  ],
  'MECH-INCOMPLETE-INFO-ESCALATION': [
    'No external archival, interview, statistical, or case evidence is linked.',
    'No evidence on real-world capability uncertainty and misperception.',
  ],
  'MECH-TRUST-NEGOTIATION': [
    'No external archival, interview, statistical, or case evidence is linked.',
    'No real-world trust measurement or process evidence.',
  ],
  'MECH-MUTUAL-CONCESSION': [
    'No external archival, interview, statistical, or case evidence is linked.',
    'No real-world evidence on concession order and de-escalation.',
  ],
  'MECH-COMMITMENT-CONSTRAINT': [
    'The model has no commitment device, so no testable event sequence can be generated.',
  ],
};

export const 英文环节类型 = {
  初始条件: 'Initial conditions',
  关键决策: 'Key decision',
  互动机制: 'Interaction mechanism',
  结果: 'Outcome',
};

export function 条件描述英(rule_id, fallback) {
  return 英文条件描述[rule_id] || fallback || rule_id;
}

export function 排除描述英(rule_id, fallback) {
  return 英文排除描述[rule_id] || fallback || rule_id;
}

export function 中间状态英(id, fallback) {
  return 英文中间状态[id] || fallback || id;
}

export function 替代解释英(mechanism_id, fallback) {
  return 英文替代解释[mechanism_id] || fallback || [];
}

export function 不能证明英(mechanism_id, fallback) {
  return 英文不能证明[mechanism_id] || fallback || [];
}

export function 缺失证据英(mechanism_id, fallback) {
  return 英文缺失经验证据[mechanism_id] || fallback || [];
}

export function 环节类型英(类型, fallback) {
  return 英文环节类型[类型] || fallback || 类型;
}

export const 规则满足比例说明英 =
  'Rule satisfaction = satisfied condition weight / all non-exclusion condition weight; it is not the probability that the mechanism is true, and it is not empirical confidence.';

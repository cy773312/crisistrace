/**
 * English display terms.
 *
 * Internal model keys and outcome values remain Chinese for schema
 * compatibility; this module only maps them for English UI display.
 */

export const 英文结局 = {
  妥协降级: 'Negotiated de-escalation',
  冲突升级: 'Conflict escalation',
  危机降级: 'Crisis de-escalation',
  持续对抗: 'Sustained confrontation',
  不对称妥协: 'Asymmetric compromise',
  僵持: 'Stalemate',
};

export const 英文行动 = {
  concede: 'Concede',
  negotiate: 'Negotiate',
  signal: 'Signal',
  limited: 'Limited escalation',
  full: 'Full escalation',
  coalition: 'Build coalition',
  delay: 'Delay',
  legal: 'Legal action',
  sanction: 'Sanctions',
  exercise: 'Military exercise',
};

export const 英文行动类别 = {
  让步: 'Concession',
  谈判: 'Negotiation',
  信号: 'Signal',
  强制: 'Coercion',
  升级: 'Escalation',
  联盟: 'Coalition',
  观望: 'Delay',
  规则: 'Rules',
  经济: 'Economic',
  实力展示: 'Demonstration',
};

export const 英文角色 = {
  现状维护者: 'Status-quo actor',
  修正主义者: 'Revisionist',
  盟友: 'Ally',
  调解者: 'Mediator',
};

export const 英文事件类型 = {
  Observation: 'Observation',
  BeliefUpdate: 'Belief update',
  Decision: 'Decision',
  Action: 'Action',
  Interaction: 'Interaction',
  StateTransition: 'State transition',
  Environmental: 'Environmental',
  Intervention: 'Intervention',
  Termination: 'Termination',
};

export const 英文匹配状态 = {
  matched: 'Matched',
  partial: 'Partial match',
  excluded: 'Excluded',
};

export const 英文审阅状态 = {
  automatically_suggested: 'Automatically suggested',
  researcher_reviewed: 'Researcher reviewed',
  researcher_confirmed_model_consistent: 'Researcher confirmed model-consistent',
  researcher_rejected: 'Researcher rejected',
  requires_further_evidence: 'Requires further evidence',
};

export const 英文严重程度 = {
  高: 'High',
  中: 'Medium',
  低: 'Low',
};

export const 英文诊断类型 = {
  完整性: 'Completeness',
  一致性: 'Consistency',
  方法边界: 'Method boundary',
  对照: 'Comparison',
};

export function 英(值, 映射, 默认 = '—') {
  if (值 === null || 值 === undefined || 值 === '') return 默认;
  return 映射[值] || 值;
}

export function 结局英(标签) {
  return 英(标签, 英文结局);
}

export function 行动英(key) {
  return 英(key, 英文行动, key);
}

export function 角色英(角色) {
  return 英(角色, 英文角色);
}

export const 英文互动 = {
  共振升级: 'Resonant escalation',
  共同克制: 'Joint restraint',
  同步降级: 'Synchronized de-escalation',
  第三方斡旋: 'Third-party mediation',
  不对称施压: 'Asymmetric pressure',
};

export const 英文互动描述 = {
  '多个行为体同时提高行动强度，紧张度加速上升': 'Several actors increase action intensity at the same time, accelerating the rise in tension.',
  '所有行为体均选择低强度行动': 'All actors choose low-intensity actions.',
  '多数行为体降低行动强度，紧张度回落': 'Most actors reduce action intensity, and tension falls.',
  '调解者推动低强度互动，紧张度回落': 'A mediator promotes low-intensity interaction, and tension falls.',
  '部分行为体升级、部分行为体克制，形成不对称压力': 'Some actors escalate while others restrain, producing asymmetric pressure.',
};

export const 英文效用项 = {
  利益收益: 'Interest benefit',
  安全收益: 'Security benefit',
  信誉收益: 'Reputation benefit',
  合作收益: 'Cooperation benefit',
  行动成本: 'Action cost',
  升级风险: 'Escalation risk',
};

export const 英文目标对象 = {
  对手: 'Opponent',
  第三方: 'Third party',
  对手与第三方: 'Opponent and third parties',
  环境: 'Environment',
};

export const 英文权重来源 = {
  基础: 'Base weights',
  角色权重表: 'Role-adjusted weights',
};

export function 互动英(类型) {
  return 英(类型, 英文互动, 类型);
}

export function 互动描述英(描述) {
  return 英(描述, 英文互动描述, 描述);
}

export function 目标英(目标) {
  return 英(目标, 英文目标对象, 目标);
}

export function 权重来源英(来源) {
  return 英(来源, 英文权重来源, 来源);
}

export function 英文决策理由(分解, 威胁) {
  const 项 = Object.entries(分解 || {});
  const 收益 = 项.filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  const 成本 = 项.filter(([, v]) => v < 0).sort((a, b) => a[1] - b[1]);
  const 威胁度 = `${Math.round((Number(威胁) || 0) * 100)}%`;
  const 收益文本 = 收益.slice(0, 2).map(([k, v]) => `${英文效用项[k] || k} ${v >= 0 ? '+' : ''}${v.toFixed(2)}`);
  const 成本文本 = 成本.slice(0, 1).map(([k, v]) => `${英文效用项[k] || k} ${v.toFixed(2)}`);
  if (!收益文本.length) return `Perceived threat ${威胁度}; no benefit term is large enough to support a stronger action.`;
  return `Perceived threat ${威胁度}; main drivers: ${收益文本.join(', ')}${成本文本.length ? `; main constraint: ${成本文本.join(', ')}` : ''}.`;
}

export const 英文机制名 = {
  'MECH-THREAT-ESCALATION': 'Threat perception–action escalation feedback',
  'MECH-DETERRENCE-RESTRAINT': 'Deterrence signal–restraint',
  'MECH-INCOMPLETE-INFO-ESCALATION': 'Mutual escalation under capability-incomplete information (not misperception)',
  'MECH-TRUST-NEGOTIATION': 'Trust change–negotiation',
  'MECH-MUTUAL-CONCESSION': 'Mutual concession–crisis de-escalation',
  'MECH-COMMITMENT-CONSTRAINT': 'Strategic commitment–constraint (not implemented)',
};

export function 机制名英(id, fallback) {
  return 英文机制名[id] || fallback || id;
}

export const 英文属性 = {
  能力: 'Capability',
  决心: 'Resolve',
  风险容忍: 'Risk tolerance',
  初始信任: 'Initial trust',
  立场: 'Position',
};

export function 属性英(属性) {
  return 英(属性, 英文属性, 属性);
}


export const 英文证据强度 = {
  中立: 'Neutral',
  中性: 'Neutral',
  微弱: 'Weak',
  中等: 'Moderate',
  强: 'Strong',
  很强: 'Very strong',
  决定性: 'Decisive',
  参照: 'Reference',
  无效: 'Invalid',
};

export function 证据强度英(强度) {
  if (typeof 强度 !== 'string') return 强度;
  if (强度.startsWith('反向')) return `Against: ${英文证据强度[强度.slice(2)] || 强度.slice(2)}`;
  return 英文证据强度[强度] || 强度;
}

export const 英文变量 = {
  行动: 'Action',
  信任: 'Trust',
  立场值: 'Position value',
  累计效用: 'Cumulative utility',
  紧张度: 'Tension',
  '信念矩阵.alpha': 'Hostility belief α',
  '信念矩阵.beta': 'Hostility belief β',
  决心: 'Resolve',
  风险容忍: 'Risk tolerance',
  初始信任: 'Initial trust',
  能力: 'Capability',
  立场: 'Position',
  温度: 'Decision temperature',
  学习率: 'Learning rate',
  初始紧张度: 'Initial tension',
  初始合作度: 'Initial cooperation',
  最大回合: 'Maximum rounds',
  信息模式: 'Information mode',
};

export function 变量英(变量) {
  return 英(变量, 英文变量, 变量);
}

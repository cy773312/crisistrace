/**
 * 候选机制解释视图（纯函数）
 *
 * 只重排、汇总真实事件字段与模板文本，不调用语言模型，
 * 不生成事件或模板中不存在的因果断言。
 */

import { 事件类型 } from '../tracing/eventTypes.js';
import { 行动英, 互动英 } from '../i18n/en.js';
import { 获取模板 } from './templates.js';
import {
  行动攻击性,
  观察威胁,
  信念敌意增量,
  信任增量,
  环境增量,
  互动类型,
} from './eventChain.js';

function 数字(值, 位数 = 2) {
  return Number.isFinite(Number(值)) ? Number(值).toFixed(位数) : '—';
}

export function 事件摘要(event) {
  if (!event) return '';
  const 回合 = event.round ?? '—';
  const 行为体 = event.actor_id || 'system';
  switch (event.event_type) {
    case 事件类型.观察:
      return `Round ${回合}, ${行为体} observation: threat ${数字(观察威胁(event))}; opponent capability ${JSON.stringify(event.observations?.对手能力 || {})}`;
    case 事件类型.决策:
      return `Round ${回合}, ${行为体} decision: rule ${event.decision_rule_id || '—'}; selected index ${event.random_draws?.selected_index ?? '—'}`;
    case 事件类型.行动:
      return `Round ${回合}, ${行为体} action “${行动英(event.action) || '—'}”; aggression ${数字(行动攻击性(event))}`;
    case 事件类型.信念更新: {
      const 敌意 = 信念敌意增量(event);
      return `Round ${回合}, ${行为体} belief update: trust Δ ${数字(信任增量(event))}; hostility Δ ${JSON.stringify(敌意)}`;
    }
    case 事件类型.环境:
      return `Round ${回合}, tension ${数字(event.pre_state?.紧张度)} → ${数字(event.post_state?.紧张度)} (Δ ${数字(环境增量(event))})`;
    case 事件类型.互动:
      return `Round ${回合}, interaction: ${互动类型(event).map(互动英).join(', ') || '—'}`;
    case 事件类型.干预:
      return `Round ${回合}, researcher intervention: forced ${行为体} to execute “${行动英(event.action) || '—'}”`;
    case 事件类型.终止:
      return `Termination: ${event.observations?.原因 || '—'}`;
    default:
      return `Round ${回合}, ${行为体}, ${event.event_type}`;
  }
}

export function 解释候选机制(候选, 记录) {
  if (!候选) return null;
  const 模板 = 获取模板(候选.mechanism_id);
  const 索引 = new Map((记录?.事件 || []).map((e) => [e.event_id, e]));
  const 事件 = (候选.matched_event_ids || [])
    .map((id) => 索引.get(id))
    .filter(Boolean)
    .sort((a, b) => Number(a.sequence) - Number(b.sequence));

  return {
    candidate_id: 候选.candidate_id,
    mechanism_id: 候选.mechanism_id,
    mechanism_name: 候选.mechanism_name,
    match_status: 候选.match_status,
    rule_satisfaction: 候选.rule_satisfaction,
    rule_satisfaction_meaning: 候选.rule_satisfaction_meaning,
    theoretical_source: 模板?.theoretical_source || [],
    matched_event_ids: 候选.matched_event_ids,
    events: 事件.map((e) => ({
      event_id: e.event_id,
      sequence: e.sequence,
      round: e.round,
      event_type: e.event_type,
      actor_id: e.actor_id || null,
      action: e.action || null,
      summary: 事件摘要(e),
    })),
    conditions: 候选.conditions,
    intermediate_states: 候选.intermediate_states,
    failed_conditions: 候选.failed_conditions,
    alternative_explanations: 候选.alternative_explanations,
    exclusion_conditions: 候选.exclusion_conditions,
    does_not_establish: 候选.does_not_establish,
    missing_empirical_evidence: 候选.missing_empirical_evidence,
    researcher: 候选.researcher,
    provenance: 候选.provenance,
    解释边界: 'This view only reorders real event fields and template text; it is not causal inference and not an LLM-generated explanation.',
  };
}

/**
 * 事件查询与解释（纯函数）
 *
 * 解释只重排/汇总真实事件字段，不调用语言模型，不生成事件中不存在的
 * 因果断言。查询结果是事件子集，不改变原记录。
 */

import { 事件类型 } from './eventTypes.js';

function 匹配集合(值, 条件) {
  if (条件 === undefined || 条件 === null) return true;
  return Array.isArray(条件) ? 条件.includes(值) : 值 === 条件;
}

/** 按条件筛选事件。 */
export function 查询事件(事件列表, 条件 = {}) {
  return (事件列表 || []).filter((e) => {
    if (!匹配集合(e.run_id, 条件.run_id)) return false;
    if (!匹配集合(e.sim_id, 条件.sim_id)) return false;
    if (!匹配集合(e.actor_id, 条件.actor_id)) return false;
    if (!匹配集合(e.target_id, 条件.target_id)) return false;
    if (!匹配集合(e.round, 条件.round)) return false;
    if (!匹配集合(e.event_type, 条件.event_type)) return false;
    if (!匹配集合(e.action, 条件.action)) return false;
    if (!匹配集合(e.decision_rule_id, 条件.decision_rule_id)) return false;
    if (!匹配集合(e.provenance_type, 条件.provenance_type)) return false;
    if (条件.干预 === true && e.event_type !== 事件类型.干预) return false;
    if (条件.干预 === false && e.event_type === 事件类型.干预) return false;
    if (条件.state_key) {
      if (!e.state_delta || !Object.prototype.hasOwnProperty.call(e.state_delta, 条件.state_key)) {
        return false;
      }
    }
    if (条件.parent_event_id && !(e.parent_event_ids || []).includes(条件.parent_event_id)) {
      return false;
    }
    return true;
  });
}

export function 按行为体(事件列表, actor_id) {
  return 查询事件(事件列表, { actor_id });
}

export function 按回合(事件列表, round) {
  return 查询事件(事件列表, { round });
}

export function 按行动(事件列表, action) {
  return 查询事件(事件列表, { action });
}

export function 按实验(事件列表, run_id) {
  return 查询事件(事件列表, { run_id });
}

/** 递归收集祖先事件（按 parent_event_ids）。 */
export function 祖先事件(事件列表, event_id) {
  const 索引 = new Map((事件列表 || []).map((e) => [e.event_id, e]));
  const 结果 = [];
  const 已见 = new Set();
  const 栈 = [...(索引.get(event_id)?.parent_event_ids || [])];
  while (栈.length) {
    const id = 栈.pop();
    if (已见.has(id)) continue;
    已见.add(id);
    const e = 索引.get(id);
    if (!e) continue;
    结果.push(e);
    栈.push(...(e.parent_event_ids || []));
  }
  return 结果.sort((a, b) => a.sequence - b.sequence);
}

/** 解释一个行动事件：只汇总实际存在的决策、观察、信念更新与状态转移。 */
export function 解释行动(事件列表, event_id) {
  const 列表 = 事件列表 || [];
  const 索引 = new Map(列表.map((e) => [e.event_id, e]));
  const 目标 = 索引.get(event_id);
  if (!目标) return null;

  const 行动 = 目标.event_type === 事件类型.行动
    ? 目标
    : 列表.find(
        (e) => e.event_type === 事件类型.行动 && (e.parent_event_ids || []).includes(event_id),
      );
  if (!行动) return null;

  const 决策 = 列表.find(
    (e) => e.event_type === 事件类型.决策 && (行动.parent_event_ids || []).includes(e.event_id),
  ) || null;
  const 观察 = 决策
    ? 列表.find(
        (e) => e.event_type === 事件类型.观察 && (决策.parent_event_ids || []).includes(e.event_id),
      ) || null
    : null;
  const 信念更新 = 列表.filter(
    (e) => e.event_type === 事件类型.信念更新 && (e.related_event_ids || []).includes(行动.event_id),
  );
  const 状态转移 = 列表.filter(
    (e) => e.event_type === 事件类型.状态转移 && (e.related_event_ids || []).includes(行动.event_id),
  );
  const 干预 = 列表.find(
    (e) => e.event_type === 事件类型.干预 && (行动.related_event_ids || []).includes(e.event_id),
  ) || null;

  const 原始概率 = 决策?.decision_scores?.find((x) => x.action === 行动.action)?.probability;
  const 实际概率 = 行动.observations?.选择概率 ?? 原始概率;
  const 摘要 = [
    `第 ${行动.round} 回合，${行动.actor_id || 行动.行为体id || '行为体'}`,
    `选择「${行动.action}」`,
    决策?.decision_rule_id ? `规则 ${决策.decision_rule_id}` : null,
    实际概率 !== undefined ? `实际选择概率 ${实际概率}` : null,
    干预 && 原始概率 !== undefined ? `原抽样概率 ${原始概率}` : null,
    观察?.observations?.威胁 !== undefined ? `观察威胁 ${观察.observations.威胁}` : null,
    干预 ? '研究者干预' : null,
  ].filter(Boolean).join('；');

  return {
    事件id: 行动.event_id,
    摘要,
    观察,
    决策,
    行动,
    干预,
    信念更新,
    状态转移,
  };
}

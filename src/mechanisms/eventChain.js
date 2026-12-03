/**
 * 事件链整理（纯函数）
 *
 * 把 Phase 3.5 的事件日志整理成按回合、行为体、事件类型索引的只读视图。
 * 这里只做排序与查表，不补造事件，不推断事件之间不存在的因果关系。
 */

import { 事件类型 } from '../tracing/eventTypes.js';
import { 行动映射 } from '../decision/actionSpace.js';

export function 数值(值, 默认值 = 0) {
  const n = Number(值);
  return Number.isFinite(n) ? n : 默认值;
}

export function 整理事件链(记录) {
  const 原始 = Array.isArray(记录?.事件) ? 记录.事件 : [];
  const 事件 = 原始
    .filter((e) => e && typeof e === 'object' && e.event_id)
    .slice()
    .sort((a, b) => {
      const 序号差 = 数值(a.sequence) - 数值(b.sequence);
      if (序号差 !== 0) return 序号差;
      const 回合差 = 数值(a.round) - 数值(b.round);
      if (回合差 !== 0) return 回合差;
      return String(a.event_id).localeCompare(String(b.event_id));
    });

  const 索引 = new Map(事件.map((e) => [e.event_id, e]));
  const 按回合 = new Map();
  for (const e of 事件) {
    const 回合 = 数值(e.round);
    if (!按回合.has(回合)) 按回合.set(回合, []);
    按回合.get(回合).push(e);
  }
  const 回合列表 = [...按回合.keys()].sort((a, b) => a - b);

  return {
    记录: 记录 || null,
    事件,
    索引,
    按回合,
    回合列表,
    run_id: 记录?.记录id || 事件[0]?.run_id || '',
    scenario_id: 记录?.场景id || 事件[0]?.scenario_id || '',
    model_version: 事件[0]?.model_version || '',
    参数: 记录?.参数 && typeof 记录.参数 === 'object' ? 记录.参数 : {},
    信息模式: 记录?.参数?.信息模式 || 事件[0]?.observations?.信息模式 || '完全信息',
    有干预: 事件.some((e) => e.event_type === 事件类型.干预),
  };
}

export function 取回合事件(ctx, round, event_type, actor_id) {
  return (ctx?.按回合?.get(数值(round)) || []).filter((e) => {
    if (event_type && e.event_type !== event_type) return false;
    if (actor_id !== undefined && e.actor_id !== actor_id) return false;
    return true;
  });
}

export function 取事件(ctx, round, event_type, actor_id) {
  return 取回合事件(ctx, round, event_type, actor_id)[0] || null;
}

export function 取观察(ctx, round, actor_id) {
  return 取事件(ctx, round, 事件类型.观察, actor_id);
}

export function 取决策(ctx, round, actor_id) {
  return 取事件(ctx, round, 事件类型.决策, actor_id);
}

export function 取动作(ctx, round, actor_id) {
  return 取事件(ctx, round, 事件类型.行动, actor_id);
}

export function 取信念(ctx, round, actor_id) {
  return 取事件(ctx, round, 事件类型.信念更新, actor_id);
}

export function 取环境(ctx, round) {
  return 取事件(ctx, round, 事件类型.环境);
}

export function 取互动(ctx, round) {
  return 取事件(ctx, round, 事件类型.互动);
}

export function 取干预(ctx, round, actor_id) {
  return 取事件(ctx, round, 事件类型.干预, actor_id);
}

export function 取上一环境(ctx, round) {
  const 上一回合 = 回合列表前一项(ctx, round);
  return 上一回合 === null ? null : 取环境(ctx, 上一回合);
}

export function 回合列表前一项(ctx, round) {
  const 列表 = ctx?.回合列表 || [];
  const 序号 = 列表.indexOf(数值(round));
  if (序号 <= 0) return null;
  return 列表[序号 - 1];
}

export function 行动攻击性(event) {
  if (!event) return null;
  const 记录值 = event?.observations?.攻击性;
  if (Number.isFinite(Number(记录值))) return Number(记录值);
  const 行动 = 行动映射[event.action];
  return 行动 ? 行动.aggression : null;
}

export function 观察威胁(event) {
  const v = event?.observations?.威胁;
  return Number.isFinite(Number(v)) ? Number(v) : null;
}

export function 观察对手能力(event, opponent_id) {
  const 能力 = event?.observations?.对手能力;
  if (!能力 || typeof 能力 !== 'object') return null;
  const v = opponent_id === undefined ? Object.values(能力)[0] : 能力[opponent_id];
  return Number.isFinite(Number(v)) ? Number(v) : null;
}

export function 决策上下文(event) {
  return event?.decision_inputs?.上下文 || event?.observations || {};
}

export function 信念敌意增量(event) {
  const 增量 = event?.state_delta?.敌意;
  return 增量 && typeof 增量 === 'object' ? 增量 : {};
}

export function 信任增量(event) {
  const v = event?.state_delta?.信任;
  return Number.isFinite(Number(v)) ? Number(v) : null;
}

export function 环境增量(event) {
  const v = event?.state_delta?.紧张度;
  return Number.isFinite(Number(v)) ? Number(v) : null;
}

export function 互动类型(event) {
  return (event?.observations?.互动 || [])
    .map((x) => x?.类型)
    .filter((x) => typeof x === 'string' && x);
}

export function 行动键集合(events) {
  return new Set((events || []).map((e) => e.action).filter(Boolean));
}

export function 行为体集合(ctx) {
  const ids = new Set();
  for (const a of ctx?.记录?.初始状态 || []) {
    if (a?.id) ids.add(a.id);
  }
  for (const e of ctx?.事件 || []) {
    if (e.actor_id) ids.add(e.actor_id);
  }
  return [...ids];
}

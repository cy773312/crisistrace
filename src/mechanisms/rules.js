/**
 * 机制匹配规则（纯函数）
 *
 * 每个规则只回答“模板条件是否在本段事件轨迹中成立”，并返回证据事件 ID。
 * 规则不判断机制真伪，不估计概率，不调用语言模型。
 */

import { 事件类型 } from '../tracing/eventTypes.js';
import { 行动映射 } from '../decision/actionSpace.js';
import {
  取回合事件,
  取动作,
  取观察,
  取决策,
  取信念,
  取环境,
  取互动,
  取干预,
  取上一环境,
  行动攻击性,
  观察威胁,
  观察对手能力,
  决策上下文,
  信念敌意增量,
  信任增量,
  环境增量,
  互动类型,
  行为体集合,
  数值,
} from './eventChain.js';

const 信号行动集合 = new Set(['signal', 'legal', 'coalition', 'sanction']);
const 降级互动集合 = new Set(['同步降级', '共同克制', '第三方斡旋']);

function 结果(satisfied, evidence_event_ids = [], observed = {}, reason = '') {
  return { satisfied: Boolean(satisfied), evidence_event_ids: [...new Set(evidence_event_ids.filter(Boolean))], observed, reason };
}

function 区间回合(ctx, episode) {
  return ctx.回合列表.filter((r) => r >= episode.round_start && r <= episode.round_end);
}

function 高威胁行动对(ctx, episode, 威胁阈值, 攻击阈值) {
  const 回合顺序 = [episode.anchor_round, ...区间回合(ctx, episode).filter((r) => r !== episode.anchor_round)];
  for (const round of 回合顺序) {
    for (const obs of 取回合事件(ctx, round, 事件类型.观察)) {
      const 威胁 = 观察威胁(obs);
      if (威胁 === null || 威胁 < 威胁阈值) continue;
      const action = 取动作(ctx, round, obs.actor_id);
      const 攻击性 = 行动攻击性(action);
      if (action && 攻击性 !== null && 攻击性 >= 攻击阈值) {
        return { obs, action, actor_id: obs.actor_id, round, 威胁, 攻击性 };
      }
    }
  }
  return null;
}

function 动作序列(ctx, episode) {
  return 区间回合(ctx, episode)
    .flatMap((round) => 取回合事件(ctx, round, 事件类型.行动))
    .sort((a, b) => 数值(a.sequence) - 数值(b.sequence));
}

function 有干预(ctx, episode) {
  return 区间回合(ctx, episode).some((round) => 取干预(ctx, round) !== null);
}

// ---------------------------------------------------------------------------
// Anchors
// ---------------------------------------------------------------------------

export const 锚点规则 = {
  'anchor.tension_rise_onset'(ctx, event) {
    if (event.event_type !== 事件类型.环境) return false;
    const 增量 = 环境增量(event);
    if (增量 === null || 增量 <= 0) return false;
    const 上一 = 取上一环境(ctx, event.round);
    const 上一增量 = 上一 ? 环境增量(上一) : null;
    return 上一增量 === null || 上一增量 <= 0;
  },

  'anchor.tension_fall_onset'(ctx, event) {
    if (event.event_type !== 事件类型.环境) return false;
    const 增量 = 环境增量(event);
    if (增量 === null || 增量 >= 0) return false;
    const 上一 = 取上一环境(ctx, event.round);
    const 上一增量 = 上一 ? 环境增量(上一) : null;
    return 上一增量 === null || 上一增量 >= 0;
  },

  'anchor.resonance_onset'(ctx, event) {
    if (event.event_type !== 事件类型.互动) return false;
    if (!互动类型(event).includes('共振升级')) return false;
    const 上一回合 = ctx.回合列表[ctx.回合列表.indexOf(数值(event.round)) - 1];
    if (上一回合 === undefined) return true;
    const 上一互动 = 取互动(ctx, 上一回合);
    return !(上一互动 && 互动类型(上一互动).includes('共振升级'));
  },

  'anchor.signal_action'(ctx, event) {
    if (event.event_type !== 事件类型.行动) return false;
    if (!信号行动集合.has(event.action)) return false;
    const 攻击性 = 行动攻击性(event);
    return 攻击性 !== null && 攻击性 >= 0.18 && 攻击性 <= 0.44;
  },

  'anchor.negotiate_action'(ctx, event) {
    if (event.event_type !== 事件类型.行动) return false;
    if (event.action !== 'negotiate') return false;
    const 上一回合 = ctx.回合列表[ctx.回合列表.indexOf(数值(event.round)) - 1];
    if (上一回合 === undefined) return true;
    const 上一动作 = 取动作(ctx, 上一回合, event.actor_id);
    return !上一动作 || 上一动作.action !== 'negotiate';
  },
};

// ---------------------------------------------------------------------------
// Scope
// ---------------------------------------------------------------------------

export const 范围规则 = {
  'scope.two_actors'(ctx) {
    const 数量 = 行为体集合(ctx).length;
    return 结果(数量 >= 2, [], { 行为体数: 数量 }, 数量 >= 2 ? '' : '行为体少于两个');
  },
  'scope.min_rounds'(ctx, _episode, params = {}) {
    const 最小 = 数值(params.min, 2);
    return 结果(ctx.回合列表.length >= 最小, [], { 回合数: ctx.回合列表.length }, ctx.回合列表.length >= 最小 ? '' : `回合数少于 ${最小}`);
  },
  'scope.incomplete_info'(ctx) {
    const 成立 = String(ctx.信息模式).includes('能力不完全信息');
    return 结果(成立, [], { 信息模式: ctx.信息模式 }, 成立 ? '' : '信息模式不是能力不完全信息');
  },
  'model.not_implemented'() {
    return 结果(false, [], {}, '模型未实现该机制');
  },
};

// ---------------------------------------------------------------------------
// Conditions
// ---------------------------------------------------------------------------

export const 条件规则 = {
  'T1.obs_threat_high'(ctx, episode, params = {}) {
    const 阈值 = 数值(params.threshold, 0.55);
    const 对 = 高威胁行动对(ctx, episode, 阈值, 0.62);
    if (!对) {
      const 最高 = Math.max(0, ...区间回合(ctx, episode).flatMap((r) => 取回合事件(ctx, r, 事件类型.观察).map((e) => 观察威胁(e) ?? 0)));
      return 结果(false, [], { 最高威胁: 最高, 阈值 }, `未发现“威胁 >= ${阈值} 且随后高强度行动”的同一行为体`);
    }
    return 结果(true, [对.obs.event_id], { 行为体: 对.actor_id, 威胁: 对.威胁, 阈值 });
  },

  'T1.action_high'(ctx, episode, params = {}) {
    const 威胁阈值 = 0.55;
    const 攻击阈值 = 数值(params.threshold, 0.62);
    const 对 = 高威胁行动对(ctx, episode, 威胁阈值, 攻击阈值);
    if (!对) return 结果(false, [], { 阈值: 攻击阈值 }, `未发现同一行为体在高威胁观察后选择攻击性 >= ${攻击阈值} 的行动`);
    return 结果(true, [对.obs.event_id, 对.action.event_id, 取决策(ctx, 对.round, 对.actor_id)?.event_id], {
      行为体: 对.actor_id,
      攻击性: 对.攻击性,
      阈值: 攻击阈值,
    });
  },

  'T1.tension_rise'(ctx, episode) {
    const env = 取环境(ctx, episode.anchor_round);
    const 增量 = 环境增量(env);
    return 结果(增量 !== null && 增量 > 0, [env?.event_id], { 紧张度变化: 增量 }, 增量 === null ? '缺少环境事件' : '紧张度未上升');
  },

  'T1.belief_hostility_up'(ctx, episode) {
    const 对 = 高威胁行动对(ctx, episode, 0.55, 0.62);
    if (!对) return 结果(false, [], {}, '缺少高威胁—高攻击性行为体');
    const 信念 = 取信念(ctx, episode.anchor_round, 对.actor_id);
    const 增量 = 信念 ? Object.values(信念敌意增量(信念)) : [];
    const 上升 = 增量.some((v) => 数值(v) > 0);
    return 结果(上升, [信念?.event_id], { 行为体: 对.actor_id, 敌意增量: 增量 }, 上升 ? '' : '敌意信念未上升');
  },

  'T1.next_obs_not_lower'(ctx, episode, params = {}) {
    const 容差 = 数值(params.tolerance, 0.01);
    const 对 = 高威胁行动对(ctx, episode, 0.55, 0.62);
    if (!对) return 结果(false, [], {}, '缺少高威胁—高攻击性行为体');
    const 下一回合 = ctx.回合列表[ctx.回合列表.indexOf(episode.anchor_round) + 1];
    if (下一回合 === undefined) return 结果(false, [], {}, '轨迹在反馈观察前结束');
    const 下一观察 = 取观察(ctx, 下一回合, 对.actor_id);
    const 下一威胁 = 观察威胁(下一观察);
    return 结果(下一威胁 !== null && 下一威胁 >= 对.威胁 - 容差, [下一观察?.event_id], {
      本项目威胁: 对.威胁,
      下一项目威胁: 下一威胁,
      容差,
    }, 下一威胁 === null ? '缺少下一轮观察' : '下一轮威胁感知下降');
  },

  'T1.order'(ctx, episode) {
    const 对 = 高威胁行动对(ctx, episode, 0.55, 0.62);
    if (!对) return 结果(false, [], {}, '缺少高威胁—高攻击性行为体');
    const 观察 = 对.obs;
    const 决策 = 取决策(ctx, 对.round, 对.actor_id);
    const 行动 = 对.action;
    const 环境 = 取环境(ctx, episode.anchor_round);
    const 信念 = 取信念(ctx, episode.anchor_round, 对.actor_id);
    const 缺失 = [
      ['Observation', 观察],
      ['Decision', 决策],
      ['Action', 行动],
      ['Environmental', 环境],
      ['BeliefUpdate', 信念],
    ].filter(([, 事件]) => !事件).map(([类型]) => 类型);
    if (缺失.length) {
      return 结果(false, [], { missing_event_types: 缺失 }, `缺少必要事件类型：${缺失.join('、')}`);
    }
    const 序列 = [观察, 决策, 行动, 环境, 信念];
    const 有序 = 序列.every((e, i) => i === 0 || 数值(e.sequence) > 数值(序列[i - 1].sequence));
    return 结果(有序, 序列.map((e) => e.event_id), { 顺序: 序列.map((e) => e.event_type) }, 有序 ? '' : '事件记录顺序不符合观察→决策→行动→环境→信念');
  },

  'T2.signal_visible'(ctx, episode) {
    const action = 取动作(ctx, episode.anchor_round, episode.anchor_actor);
    if (!action) return 结果(false, [], {}, '缺少信号行动');
    const 元数据 = 行动映射[action.action];
    const 可见 = 信号行动集合.has(action.action) && ['高', '中高'].includes(元数据?.可观察性);
    return 结果(可见, [action.event_id], { 行动: action.action, 可观察性: 元数据?.可观察性 }, 可见 ? '' : '不是可观察的信号类行动');
  },

  'T2.opponent_restraint'(ctx, episode, params = {}) {
    const 阈值 = 数值(params.threshold, 0.2);
    const 下一回合 = ctx.回合列表[ctx.回合列表.indexOf(episode.anchor_round) + 1];
    if (下一回合 === undefined) return 结果(false, [], {}, '缺少下一回合');
    const 候选 = 取回合事件(ctx, 下一回合, 事件类型.行动)
      .filter((e) => e.actor_id !== episode.anchor_actor);
    const 克制 = 候选.find((e) => {
      const a = 行动攻击性(e);
      return a !== null && a <= 阈值;
    });
    return 结果(Boolean(克制), [克制?.event_id], { 阈值, 行为体: 克制?.actor_id, 攻击性: 克制 ? 行动攻击性(克制) : null }, 克制 ? '' : '对手未选择低强度行动');
  },

  'T2.tension_not_rising'(ctx, episode, params = {}) {
    const 容差 = 数值(params.tolerance, 1);
    const 下一回合 = ctx.回合列表[ctx.回合列表.indexOf(episode.anchor_round) + 1];
    if (下一回合 === undefined) return 结果(false, [], {}, '缺少下一回合');
    const env = 取环境(ctx, 下一回合);
    const 增量 = 环境增量(env);
    return 结果(增量 !== null && 增量 <= 容差, [env?.event_id], { 紧张度变化: 增量, 容差 }, 增量 === null ? '缺少环境事件' : '紧张度明显上升');
  },

  'T2.opponent_observed_signal'(ctx, episode, params = {}) {
    const 阈值 = 数值(params.threshold, 0.5);
    const 下一回合 = ctx.回合列表[ctx.回合列表.indexOf(episode.anchor_round) + 1];
    if (下一回合 === undefined) return 结果(false, [], {}, '缺少下一回合');
    const 克制者 = 取回合事件(ctx, 下一回合, 事件类型.行动)
      .filter((e) => e.actor_id !== episode.anchor_actor)
      .filter((e) => {
        const a = 行动攻击性(e);
        return a !== null && a <= 0.2;
      })
      .map((e) => e.actor_id);
    const 候选 = 取回合事件(ctx, 下一回合, 事件类型.决策)
      .filter((e) => 克制者.includes(e.actor_id));
    const 命中 = 候选.find((e) => {
      const 上下文 = 决策上下文(e);
      const 平均 = 数值(上下文.上轮合作度, -1);
      const 逐对手 = 上下文.上轮对手合作 && typeof 上下文.上轮对手合作 === 'object'
        ? Math.max(-1, ...Object.values(上下文.上轮对手合作).map((v) => 数值(v, -1)))
        : -1;
      return Math.max(平均, 逐对手) >= 阈值;
    });
    return 结果(Boolean(命中), [命中?.event_id], { 阈值, 行为体: 命中?.actor_id }, 命中 ? '' : '克制者的决策输入未包含足够高的上轮合作度');
  },

  'T2.order'(ctx, episode) {
    const 信号 = 取动作(ctx, episode.anchor_round, episode.anchor_actor);
    const 下一回合 = ctx.回合列表[ctx.回合列表.indexOf(episode.anchor_round) + 1];
    const 克制 = 下一回合 === undefined ? null : 取回合事件(ctx, 下一回合, 事件类型.行动)
      .find((e) => e.actor_id !== episode.anchor_actor && 行动攻击性(e) <= 0.2);
    if (!信号 || !克制) return 结果(false, [], {}, '缺少信号或克制行动');
    return 结果(数值(信号.sequence) < 数值(克制.sequence), [信号.event_id, 克制.event_id], {
      信号序号: 信号.sequence,
      克制序号: 克制.sequence,
    }, 数值(信号.sequence) < 数值(克制.sequence) ? '' : '信号不在克制之前');
  },

  'T3.both_high'(ctx, episode, params = {}) {
    const 阈值 = 数值(params.threshold, 0.62);
    const 最小 = 数值(params.min, 2);
    const 高 = 取回合事件(ctx, episode.anchor_round, 事件类型.行动).filter((e) => {
      const a = 行动攻击性(e);
      return a !== null && a >= 阈值;
    });
    const 行为体 = new Set(高.map((e) => e.actor_id));
    const 成立 = 行为体.size >= 最小;
    return 结果(成立, 高.map((e) => e.event_id), { 行为体数: 行为体.size, 阈值, 最小 }, 成立 ? '' : '同时高强度行动的行为体不足');
  },

  'T3.capability_neutral'(ctx, episode, params = {}) {
    const 目标 = 数值(params.value, 0.5);
    const 容差 = 数值(params.tolerance, 0.001);
    for (const obs of 取回合事件(ctx, episode.anchor_round, 事件类型.观察)) {
      const 能力 = obs?.observations?.对手能力;
      if (!能力 || typeof 能力 !== 'object') continue;
      for (const [对手, 值] of Object.entries(能力)) {
        if (Math.abs(数值(值) - 目标) <= 容差) {
          return 结果(true, [obs.event_id], { 行为体: obs.actor_id, 对手, 对手能力观察: 值 });
        }
      }
    }
    return 结果(false, [], { 目标 }, '未发现对手能力被记为 0.5 的观察');
  },

  'T3.tension_rise'(ctx, episode) {
    const env = 取环境(ctx, episode.anchor_round);
    const 增量 = 环境增量(env);
    return 结果(增量 !== null && 增量 > 0, [env?.event_id], { 紧张度变化: 增量 }, 增量 === null ? '缺少环境事件' : '紧张度未上升');
  },

  'T3.hostility_up'(ctx, episode) {
    const 上升 = [];
    for (const 信念 of 取回合事件(ctx, episode.anchor_round, 事件类型.信念更新)) {
      const 增量 = Object.values(信念敌意增量(信念)).map((v) => 数值(v));
      if (增量.some((v) => v > 0)) 上升.push(信念.event_id);
    }
    return 结果(上升.length > 0, 上升, { 上升行为体数: 上升.length }, 上升.length ? '' : '没有行为体的敌意信念上升');
  },

  'T3.resonance'(ctx, episode) {
    const 互动 = 取互动(ctx, episode.anchor_round);
    const 类型 = 互动 ? 互动类型(互动) : [];
    return 结果(类型.includes('共振升级'), [互动?.event_id], { 互动: 类型 }, 类型.includes('共振升级') ? '' : '缺少共振升级互动事件');
  },

  'T3.order'(ctx, episode) {
    const 回合 = episode.anchor_round;
    const 观察 = 取回合事件(ctx, 回合, 事件类型.观察)[0];
    const 行动 = 取回合事件(ctx, 回合, 事件类型.行动)[0];
    const 环境 = 取环境(ctx, 回合);
    const 信念 = 取回合事件(ctx, 回合, 事件类型.信念更新)[0];
    const 序列 = [观察, 行动, 环境, 信念].filter(Boolean);
    const 有序 = 序列.every((e, i) => i === 0 || 数值(e.sequence) > 数值(序列[i - 1].sequence));
    return 结果(有序, 序列.map((e) => e.event_id), { 顺序: 序列.map((e) => e.event_type) }, 有序 ? '' : '事件记录顺序不符合观察→行动→环境→信念');
  },

  'T4.trust_up'(ctx, episode, params = {}) {
    const 阈值 = 数值(params.threshold, 0);
    const 上一回合 = ctx.回合列表[ctx.回合列表.indexOf(episode.anchor_round) - 1];
    if (上一回合 === undefined) return 结果(false, [], {}, '缺少上一回合');
    const 信念 = 取信念(ctx, 上一回合, episode.anchor_actor);
    const 增量 = 信任增量(信念);
    return 结果(增量 !== null && 增量 > 阈值, [信念?.event_id], { 信任增量: 增量, 阈值 }, 增量 === null ? '缺少信任更新' : '信任未上升');
  },

  'T4.trust_observed'(ctx, episode, params = {}) {
    const 阈值 = 数值(params.threshold, 0.5);
    const 决策 = 取决策(ctx, episode.anchor_round, episode.anchor_actor);
    if (!决策) return 结果(false, [], {}, '缺少决策事件');
    const 上下文 = 决策上下文(决策);
    const 信任 = 上下文.对手信任;
    const 最高 = 信任 && typeof 信任 === 'object'
      ? Math.max(-1, ...Object.values(信任).map((v) => 数值(v, -1)))
      : -1;
    return 结果(最高 >= 阈值, [决策.event_id], { 最高对手信任: 最高, 阈值 }, 最高 >= 阈值 ? '' : '决策上下文中的对手信任低于阈值');
  },

  'T4.negotiate'(ctx, episode) {
    const action = 取动作(ctx, episode.anchor_round, episode.anchor_actor);
    return 结果(action?.action === 'negotiate', [action?.event_id], { 行动: action?.action }, action?.action === 'negotiate' ? '' : '未选择外交磋商');
  },

  'T4.prior_not_negotiate'(ctx, episode) {
    const 上一回合 = ctx.回合列表[ctx.回合列表.indexOf(episode.anchor_round) - 1];
    if (上一回合 === undefined) return 结果(false, [], {}, '缺少上一回合');
    const 上一动作 = 取动作(ctx, 上一回合, episode.anchor_actor);
    const 成立 = 上一动作 && 上一动作.action !== 'negotiate';
    return 结果(Boolean(成立), [上一动作?.event_id], { 上一行动: 上一动作?.action }, 成立 ? '' : '上一回合已经是外交磋商');
  },

  'T4.order'(ctx, episode) {
    const 上一回合 = ctx.回合列表[ctx.回合列表.indexOf(episode.anchor_round) - 1];
    if (上一回合 === undefined) return 结果(false, [], {}, '缺少上一回合');
    const 信念 = 取信念(ctx, 上一回合, episode.anchor_actor);
    const 决策 = 取决策(ctx, episode.anchor_round, episode.anchor_actor);
    const 行动 = 取动作(ctx, episode.anchor_round, episode.anchor_actor);
    const 序列 = [信念, 决策, 行动].filter(Boolean);
    const 有序 = 序列.length === 3 && 序列.every((e, i) => i === 0 || 数值(e.sequence) > 数值(序列[i - 1].sequence));
    return 结果(有序, 序列.map((e) => e.event_id), { 顺序: 序列.map((e) => e.event_type) }, 有序 ? '' : '事件记录顺序不符合信念→决策→行动');
  },

  'T5.mutual_low'(ctx, episode, params = {}) {
    const 阈值 = 数值(params.threshold, 0.2);
    const 最小 = 数值(params.min, 2);
    const 低 = 取回合事件(ctx, episode.anchor_round, 事件类型.行动).filter((e) => {
      const a = 行动攻击性(e);
      return a !== null && a <= 阈值;
    });
    const 行为体 = new Set(低.map((e) => e.actor_id));
    const 成立 = 行为体.size >= 最小;
    return 结果(成立, 低.map((e) => e.event_id), { 行为体数: 行为体.size, 阈值, 最小 }, 成立 ? '' : '同时低强度行动的行为体不足');
  },

  'T5.tension_fall'(ctx, episode, params = {}) {
    const 阈值 = 数值(params.threshold, 0);
    const env = 取环境(ctx, episode.anchor_round);
    const 增量 = 环境增量(env);
    return 结果(增量 !== null && 增量 < 阈值, [env?.event_id], { 紧张度变化: 增量 }, 增量 === null ? '缺少环境事件' : '紧张度未下降');
  },

  'T5.interaction_deescalation'(ctx, episode) {
    const 互动 = 取互动(ctx, episode.anchor_round);
    const 类型 = 互动 ? 互动类型(互动) : [];
    const 成立 = 类型.some((t) => 降级互动集合.has(t));
    return 结果(成立, [互动?.event_id], { 互动: 类型 }, 成立 ? '' : '缺少降级类互动事件');
  },

  'T5.prior_higher'(ctx, episode) {
    const 上一回合 = ctx.回合列表[ctx.回合列表.indexOf(episode.anchor_round) - 1];
    if (上一回合 === undefined) return 结果(false, [], {}, '缺少上一回合');
    const 上一环境 = 取环境(ctx, 上一回合);
    const 本环境 = 取环境(ctx, episode.anchor_round);
    const 前 = 数值(上一环境?.post_state?.紧张度, NaN);
    const 后 = 数值(本环境?.post_state?.紧张度, NaN);
    const 成立 = Number.isFinite(前) && Number.isFinite(后) && 前 > 后;
    return 结果(成立, [上一环境?.event_id, 本环境?.event_id], { 上一紧张度: 前, 本紧张度: 后 }, 成立 ? '' : '上一回合紧张度不高于本轮');
  },

  'T5.order'(ctx, episode) {
    const 行动 = 取回合事件(ctx, episode.anchor_round, 事件类型.行动)[0];
    const 环境 = 取环境(ctx, episode.anchor_round);
    const 互动 = 取互动(ctx, episode.anchor_round);
    const 序列 = [行动, 环境, 互动].filter(Boolean);
    const 有序 = 序列.length === 3 && 序列.every((e, i) => i === 0 || 数值(e.sequence) > 数值(序列[i - 1].sequence));
    return 结果(有序, 序列.map((e) => e.event_id), { 顺序: 序列.map((e) => e.event_type) }, 有序 ? '' : '事件记录顺序不符合行动→环境→互动');
  },
};

// ---------------------------------------------------------------------------
// Exclusions
// ---------------------------------------------------------------------------

export const 排除规则 = {
  'T1.no_intervention'(ctx, episode) {
    return 结果(有干预(ctx, episode), [], {}, '轨迹包含研究者干预');
  },
  'T2.no_intervention'(ctx, episode) {
    return 结果(有干预(ctx, episode), [], {}, '轨迹包含研究者干预');
  },
  'T3.no_intervention'(ctx, episode) {
    return 结果(有干预(ctx, episode), [], {}, '轨迹包含研究者干预');
  },
  'T4.no_intervention'(ctx, episode) {
    return 结果(有干预(ctx, episode), [], {}, '轨迹包含研究者干预');
  },
  'T5.no_intervention'(ctx, episode) {
    return 结果(有干预(ctx, episode), [], {}, '轨迹包含研究者干预');
  },
  'T6.model_not_implemented'() {
    return 结果(true, [], {}, '模型未实现承诺装置');
  },
};

export const 规则表 = {
  ...锚点规则,
  ...范围规则,
  ...条件规则,
  ...排除规则,
};

export function 执行规则(rule, ctx, episode, params) {
  const fn = 规则表[rule];
  if (typeof fn !== 'function') {
    return 结果(false, [], {}, `未知规则：${rule}`);
  }
  return fn(ctx, episode, params || {});
}

#!/usr/bin/env node
/**
 * Build supplementary manually constructed mechanism cases for Phase 4.4.
 *
 * These files are test data. They are not simulation runs, historical records,
 * or empirical evidence. The Phase 4.3 benchmark package remains frozen and is
 * not modified by this builder.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const 根 = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const 输出目录 = path.join(根, 'benchmarks', 'mechanism_cases');
const RUN = 'mechanism-case';
const MODEL = 'crisistrace-model/v1';
const 版本 = '1.0.0-phase4.4';

const 攻击性 = {
  concede: 0,
  negotiate: 0.12,
  signal: 0.34,
  coalition: 0.24,
  delay: 0.04,
  legal: 0.18,
  sanction: 0.44,
  limited: 0.64,
  full: 1,
  exercise: 0.62,
};

function 事件(seq, round, type, actor, extra = {}) {
  return {
    event_id: `${RUN}:${String(seq).padStart(6, '0')}`,
    run_id: RUN,
    scenario_id: 'SYN-MECHANISM-CASE',
    model_version: MODEL,
    sequence: seq,
    round,
    event_type: type,
    actor_id: actor,
    ...extra,
  };
}

function 构建({ case_id, description, infoMode = '完全信息', actors = ['alpha', 'beta'], rounds, terminationLabel = '僵持', finalTension = 50 }) {
  const 事件列表 = [];
  let s = 1;
  const 上次动作 = {};
  const 信任 = Object.fromEntries(actors.map((a) => [a, 0.5]));
  for (const 回合 of rounds) {
    const round = 回合.round;
    const 观察事件 = {};
    for (const actor of actors) {
      const 对手 = actors.filter((a) => a !== actor);
      const 能力 = Object.fromEntries(对手.map((o) => [o, infoMode === '能力不完全信息' ? 0.5 : 0.6]));
      const obs = 事件(s++, round, 'Observation', actor, {
        observations: {
          威胁: 回合.threats?.[actor] ?? 0.5,
          上轮合作度: 回合.lastCoop?.[actor] ?? 0.5,
          对手能力: 能力,
        },
        provenance_type: 'observed',
      });
      事件列表.push(obs);
      观察事件[actor] = obs;
    }
    const 决策事件 = {};
    for (const actor of actors) {
      const 对手 = actors.filter((a) => a !== actor);
      const dec = 事件(s++, round, 'Decision', actor, {
        decision_rule_id: 'rule:weighted-score-softmax/v1',
        decision_inputs: {
          上下文: {
            威胁: 回合.threats?.[actor] ?? 0.5,
            上轮合作度: 回合.lastCoop?.[actor] ?? 0.5,
            对手信任: Object.fromEntries(对手.map((o) => [o, 回合.opponentTrust?.[actor]?.[o] ?? 0.6])),
            对手能力: Object.fromEntries(对手.map((o) => [o, infoMode === '能力不完全信息' ? 0.5 : 0.6])),
          },
          温度: 0.3,
          信息模式: infoMode,
        },
        decision_scores: [
          { action: 回合.actions[actor], label: 回合.actions[actor], utility: 1, probability: 0.7 },
          { action: 'concede', label: 'concede', utility: 0.2, probability: 0.3 },
        ],
        random_draws: { 种子: 20001, 随机流模式: 'actor_round' },
        provenance_type: 'computed',
        parent_event_ids: [观察事件[actor].event_id],
      });
      事件列表.push(dec);
      决策事件[actor] = dec;
    }
    const 行动事件 = {};
    for (const actor of actors) {
      const act = 事件(s++, round, 'Action', actor, {
        action: 回合.actions[actor],
        target_id: null,
        observations: {
          攻击性: 攻击性[回合.actions[actor]],
          选择概率: 0.7,
          实际干预: false,
        },
        provenance_type: 'rule_triggered',
        parent_event_ids: [决策事件[actor].event_id],
      });
      事件列表.push(act);
      行动事件[actor] = act;
      上次动作[actor] = 回合.actions[actor];
    }
    const 行动ids = Object.values(行动事件).map((e) => e.event_id);
    const env = 事件(s++, round, 'Environmental', null, {
      observations: {
        攻击性统计: {
          平均: actors.reduce((n, a) => n + 攻击性[回合.actions[a]], 0) / actors.length,
          最高: Math.max(...actors.map((a) => 攻击性[回合.actions[a]])),
        },
      },
      pre_state: { 紧张度: 回合.pre },
      post_state: { 紧张度: 回合.post },
      state_delta: { 紧张度: Number((回合.post - 回合.pre).toFixed(2)) },
      triggering_conditions: { 惯性: 0.55 },
      provenance_type: 'rule_triggered',
      parent_event_ids: 行动ids,
      related_event_ids: 行动ids,
    });
    事件列表.push(env);
    if (回合.interaction?.length) {
      事件列表.push(事件(s++, round, 'Interaction', null, {
        observations: { 互动: 回合.interaction.map((类型) => ({ 类型, 描述: 类型 })) },
        triggering_conditions: { 规则: '互动事件识别' },
        provenance_type: 'rule_triggered',
        parent_event_ids: 行动ids,
        related_event_ids: 行动ids,
      }));
    }
    for (const actor of actors) {
      const hostility = 回合.hostilityDelta?.[actor] ?? 0;
      const trustDelta = 回合.trustDelta?.[actor] ?? 0;
      const beforeTrust = 信任[actor];
      const afterTrust = beforeTrust + trustDelta;
      信任[actor] = afterTrust;
      事件列表.push(事件(s++, round, 'BeliefUpdate', actor, {
        pre_state: { 信任: beforeTrust, 敌意: { opponent: 0.5 } },
        post_state: { 信任: afterTrust, 敌意: { opponent: 0.5 + hostility } },
        state_delta: { 信任: trustDelta, 敌意: { opponent: hostility } },
        triggering_conditions: { 规则: 'Beta 信念 / RW 信任更新' },
        provenance_type: 'data_dependency',
        parent_event_ids: 行动ids,
        related_event_ids: 行动ids,
      }));
    }
    事件列表.push(事件(s++, round, 'StateTransition', null, {
      pre_state: { 紧张度: 回合.pre },
      post_state: { 紧张度: 回合.post },
      state_delta: { 紧张度: Number((回合.post - 回合.pre).toFixed(2)) },
      provenance_type: 'computed',
      parent_event_ids: [env.event_id],
      related_event_ids: 行动ids,
    }));
  }
  事件列表.push(事件(s++, rounds[rounds.length - 1].round, 'Termination', null, {
    observations: { 原因: `达到最大回合（${rounds[rounds.length - 1].round}）`, 回合数: rounds[rounds.length - 1].round },
    pre_state: { 紧张度: finalTension },
    post_state: { 结局: terminationLabel, 最终紧张度: finalTension },
    provenance_type: 'rule_triggered',
    parent_event_ids: [],
  }));
  return {
    schema: 'crisistrace-manual-trace/v1',
    trace_id: case_id,
    version: 版本,
    manual_test_data: true,
    warning: 'This is manually constructed test data, not a simulation run, historical record, or empirical evidence.',
    description,
    defect_class: 'mechanism_case',
    record: {
      记录id: RUN,
      场景id: 'SYN-MECHANISM-CASE',
      场景名称: 'Manually constructed mechanism case',
      种子: 20001,
      参数: { 最大回合: rounds.length, 信息模式: infoMode, 温度: 0.3, 学习率: 0.12 },
      初始状态: actors.map((id) => ({ id, 名称: `Actor ${id}`, 初始信任: 0.5 })),
      结局: { 标签: terminationLabel, 最终紧张度: finalTension, 峰值紧张度: finalTension },
      事件: 事件列表,
    },
  };
}

const 案例 = [];

// T2: signal then opponent restraint.
案例.push(构建({
  case_id: 'T2-positive-signal-restraint',
  description: 'Alpha signals in round 1; beta restrains in round 2 with high observed cooperation.',
  rounds: [
    { round: 1, actions: { alpha: 'signal', beta: 'signal' }, threats: { alpha: 0.4, beta: 0.4 }, lastCoop: { alpha: 0.5, beta: 0.5 }, pre: 50, post: 42, interaction: ['同步降级'], trustDelta: { alpha: 0.02, beta: 0.02 } },
    { round: 2, actions: { alpha: 'signal', beta: 'negotiate' }, threats: { alpha: 0.4, beta: 0.4 }, lastCoop: { alpha: 0.66, beta: 0.66 }, opponentTrust: { beta: { alpha: 0.6 } }, pre: 42, post: 37.08, interaction: ['共同克制'] },
  ],
}));

案例.push(构建({
  case_id: 'T2-negative-opponent-escalates',
  description: 'Alpha signals; beta responds with full escalation in round 2.',
  rounds: [
    { round: 1, actions: { alpha: 'signal', beta: 'signal' }, threats: { alpha: 0.4, beta: 0.4 }, pre: 50, post: 42 },
    { round: 2, actions: { alpha: 'signal', beta: 'full' }, threats: { alpha: 0.6, beta: 0.6 }, lastCoop: { alpha: 0.66, beta: 0.66 }, opponentTrust: { beta: { alpha: 0.6 } }, pre: 42, post: 58, interaction: ['不对称施压'] },
  ],
}));

案例.push(构建({
  case_id: 'T2-partial-no-observed-signal',
  description: 'Alpha signals; beta restrains, but beta decision context reports low previous cooperation.',
  rounds: [
    { round: 1, actions: { alpha: 'signal', beta: 'signal' }, threats: { alpha: 0.4, beta: 0.4 }, pre: 50, post: 42 },
    { round: 2, actions: { alpha: 'signal', beta: 'negotiate' }, threats: { alpha: 0.4, beta: 0.4 }, lastCoop: { alpha: 0.3, beta: 0.3 }, opponentTrust: { beta: { alpha: 0.4 } }, pre: 42, post: 37.08, interaction: ['共同克制'] },
  ],
}));

案例.push(构建({
  case_id: 'T2-wrong-order',
  description: 'Signal and restraint appear in the expected rounds, but the signal has a later sequence number than the restraint.',
  rounds: [
    { round: 1, actions: { alpha: 'signal', beta: 'signal' }, threats: { alpha: 0.4, beta: 0.4 }, pre: 50, post: 42 },
    { round: 2, actions: { alpha: 'signal', beta: 'negotiate' }, threats: { alpha: 0.4, beta: 0.4 }, lastCoop: { alpha: 0.66, beta: 0.66 }, opponentTrust: { beta: { alpha: 0.6 } }, pre: 42, post: 37.08, interaction: ['共同克制'] },
  ],
}));
{
  const t = 案例[案例.length - 1];
  const signal = t.record.事件.find((e) => e.action === 'signal' && e.actor_id === 'alpha');
  const restraint = t.record.事件.find((e) => e.action === 'negotiate' && e.actor_id === 'beta');
  const max = Math.max(...t.record.事件.map((e) => e.sequence)) + 2;
  signal.sequence = max;
  restraint.sequence = max - 1;
  t.record.事件.sort((a, b) => a.sequence - b.sequence);
}

// T3: incomplete information, both high, resonance.
案例.push(构建({
  case_id: 'T3-positive-incomplete-resonance',
  infoMode: '能力不完全信息',
  description: 'Both actors escalate under incomplete capability information, with resonance and rising hostility.',
  rounds: [
    { round: 1, actions: { alpha: 'full', beta: 'full' }, threats: { alpha: 0.8, beta: 0.8 }, pre: 50, post: 70, interaction: ['共振升级'], hostilityDelta: { alpha: 0.1, beta: 0.1 } },
    { round: 2, actions: { alpha: 'full', beta: 'full' }, threats: { alpha: 0.9, beta: 0.9 }, pre: 70, post: 88, interaction: ['共振升级'], hostilityDelta: { alpha: 0.05, beta: 0.05 } },
  ],
}));

案例.push(构建({
  case_id: 'T3-negative-full-info',
  infoMode: '完全信息',
  description: 'The same high-high resonance path under full capability information fails the T3 scope condition.',
  rounds: [
    { round: 1, actions: { alpha: 'full', beta: 'full' }, threats: { alpha: 0.8, beta: 0.8 }, pre: 50, post: 70, interaction: ['共振升级'], hostilityDelta: { alpha: 0.1, beta: 0.1 } },
  ],
}));

案例.push(构建({
  case_id: 'T3-partial-no-hostility-rise',
  infoMode: '能力不完全信息',
  description: 'Both actors escalate under incomplete information with resonance, but hostility beliefs do not rise.',
  rounds: [
    { round: 1, actions: { alpha: 'full', beta: 'full' }, threats: { alpha: 0.8, beta: 0.8 }, pre: 50, post: 70, interaction: ['共振升级'], hostilityDelta: { alpha: 0, beta: 0 } },
  ],
}));

案例.push(构建({
  case_id: 'T3-wrong-order',
  infoMode: '能力不完全信息',
  description: 'The T3 positive path with the alpha Action sequence placed before its Observation.',
  rounds: [
    { round: 1, actions: { alpha: 'full', beta: 'full' }, threats: { alpha: 0.8, beta: 0.8 }, pre: 50, post: 70, interaction: ['共振升级'], hostilityDelta: { alpha: 0.1, beta: 0.1 } },
  ],
}));
{
  const t = 案例[案例.length - 1];
  const obs = t.record.事件.find((e) => e.event_type === 'Observation' && e.actor_id === 'alpha');
  const act = t.record.事件.find((e) => e.event_type === 'Action' && e.actor_id === 'alpha');
  const tmp = obs.sequence; obs.sequence = act.sequence; act.sequence = tmp;
  t.record.事件.sort((a, b) => a.sequence - b.sequence);
}

// T4: trust increase then negotiation.
案例.push(构建({
  case_id: 'T4-positive-trust-negotiation',
  description: 'Alpha trust rises in round 1 and alpha chooses negotiation in round 2 with trust observed above 0.5.',
  rounds: [
    { round: 1, actions: { alpha: 'signal', beta: 'negotiate' }, threats: { alpha: 0.4, beta: 0.4 }, pre: 50, post: 40, trustDelta: { alpha: 0.1, beta: 0.1 } },
    { round: 2, actions: { alpha: 'negotiate', beta: 'negotiate' }, threats: { alpha: 0.3, beta: 0.3 }, lastCoop: { alpha: 0.6, beta: 0.6 }, opponentTrust: { alpha: { beta: 0.6 } }, pre: 40, post: 30, interaction: ['共同克制'], trustDelta: { alpha: 0.02, beta: 0.02 } },
  ],
}));

案例.push(构建({
  case_id: 'T4-negative-no-negotiation',
  description: 'Trust rises, but alpha never chooses negotiation; the T4 anchor is absent.',
  rounds: [
    { round: 1, actions: { alpha: 'signal', beta: 'negotiate' }, threats: { alpha: 0.4, beta: 0.4 }, pre: 50, post: 40, trustDelta: { alpha: 0.1, beta: 0.1 } },
    { round: 2, actions: { alpha: 'signal', beta: 'negotiate' }, threats: { alpha: 0.3, beta: 0.3 }, lastCoop: { alpha: 0.6, beta: 0.6 }, pre: 40, post: 36 },
  ],
}));

案例.push(构建({
  case_id: 'T4-partial-low-observed-trust',
  description: 'Alpha trust rises and alpha negotiates, but the decision context reports opponent trust below 0.5.',
  rounds: [
    { round: 1, actions: { alpha: 'signal', beta: 'negotiate' }, threats: { alpha: 0.4, beta: 0.4 }, pre: 50, post: 40, trustDelta: { alpha: 0.1, beta: 0.1 } },
    { round: 2, actions: { alpha: 'negotiate', beta: 'negotiate' }, threats: { alpha: 0.3, beta: 0.3 }, lastCoop: { alpha: 0.6, beta: 0.6 }, opponentTrust: { alpha: { beta: 0.4 } }, pre: 40, post: 30, interaction: ['共同克制'] },
  ],
}));

案例.push(构建({
  case_id: 'T4-wrong-order',
  description: 'Trust rises and negotiation occurs, but the alpha belief-update sequence is placed after its decision.',
  rounds: [
    { round: 1, actions: { alpha: 'signal', beta: 'negotiate' }, threats: { alpha: 0.4, beta: 0.4 }, pre: 50, post: 40, trustDelta: { alpha: 0.1, beta: 0.1 } },
    { round: 2, actions: { alpha: 'negotiate', beta: 'negotiate' }, threats: { alpha: 0.3, beta: 0.3 }, lastCoop: { alpha: 0.6, beta: 0.6 }, opponentTrust: { alpha: { beta: 0.6 } }, pre: 40, post: 30, interaction: ['共同克制'] },
  ],
}));
{
  const t = 案例[案例.length - 1];
  const belief = t.record.事件.find((e) => e.event_type === 'BeliefUpdate' && e.actor_id === 'alpha' && e.round === 1);
  const decision = t.record.事件.find((e) => e.event_type === 'Decision' && e.actor_id === 'alpha' && e.round === 2);
  const tmp = belief.sequence; belief.sequence = decision.sequence; decision.sequence = tmp;
  t.record.事件.sort((a, b) => a.sequence - b.sequence);
}

// T5: mutual low and tension fall.
案例.push(构建({
  case_id: 'T5-negative-one-low',
  description: 'Only alpha acts with low aggression; beta escalates, so mutual concession is absent.',
  rounds: [
    { round: 1, actions: { alpha: 'signal', beta: 'full' }, threats: { alpha: 0.5, beta: 0.5 }, pre: 60, post: 75, interaction: ['不对称施压'] },
    { round: 2, actions: { alpha: 'concede', beta: 'full' }, threats: { alpha: 0.5, beta: 0.5 }, pre: 75, post: 80, interaction: ['不对称施压'] },
  ],
}));

案例.push(构建({
  case_id: 'T5-partial-no-interaction',
  description: 'Both actors choose low-aggression actions and tension falls, but no de-escalation interaction event is recorded.',
  rounds: [
    { round: 1, actions: { alpha: 'signal', beta: 'full' }, threats: { alpha: 0.5, beta: 0.5 }, pre: 60, post: 75, interaction: ['不对称施压'] },
    { round: 2, actions: { alpha: 'concede', beta: 'negotiate' }, threats: { alpha: 0.3, beta: 0.3 }, pre: 75, post: 45, interaction: [] },
  ],
}));

案例.push(构建({
  case_id: 'T5-wrong-order',
  description: 'Mutual low actions and falling tension, but the first Action sequence is placed after the Environmental event.',
  rounds: [
    { round: 1, actions: { alpha: 'signal', beta: 'full' }, threats: { alpha: 0.5, beta: 0.5 }, pre: 60, post: 75, interaction: ['不对称施压'] },
    { round: 2, actions: { alpha: 'concede', beta: 'negotiate' }, threats: { alpha: 0.3, beta: 0.3 }, pre: 75, post: 45, interaction: ['共同克制'] },
  ],
}));
{
  const t = 案例[案例.length - 1];
  const action = t.record.事件.find((e) => e.event_type === 'Action' && e.actor_id === 'alpha' && e.round === 2);
  const env = t.record.事件.find((e) => e.event_type === 'Environmental' && e.round === 2);
  const tmp = action.sequence; action.sequence = env.sequence; env.sequence = tmp;
  t.record.事件.sort((a, b) => a.sequence - b.sequence);
}

// A direct same-events/different-label leakage case, derived from the T3 positive set.
{
  const base = 案例.find((c) => c.trace_id === 'T3-positive-incomplete-resonance');
  const copy = JSON.parse(JSON.stringify(base));
  copy.trace_id = 'LEAK-SAME-TRACE-DIFFERENT-LABEL';
  copy.description = 'The T3 positive trace with only the final outcome labels changed. Candidate matching must not change.';
  copy.record.结局.标签 = '妥协降级';
  const term = copy.record.事件.find((e) => e.event_type === 'Termination');
  term.post_state.结局 = '妥协降级';
  案例.push(copy);
}

fs.mkdirSync(输出目录, { recursive: true });
for (const 项 of 案例) {
  fs.writeFileSync(path.join(输出目录, `${项.trace_id}.json`), `${JSON.stringify(项, null, 2)}\n`, 'utf8');
}

process.stdout.write(`Built ${案例.length} supplementary mechanism cases in ${path.relative(根, 输出目录)}.\n`);

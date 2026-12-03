import { describe, it, expect } from 'vitest';
import { 运行推演 } from '../../src/logic/simulation.js';
import { 按id获取场景 } from '../../src/logic/scenarios.js';
import { 事件类型 } from '../../src/tracing/eventTypes.js';
import {
  查询事件,
  按行为体,
  按回合,
  按行动,
  按实验,
  祖先事件,
  解释行动,
} from '../../src/tracing/query.js';

function 轨迹() {
  return 运行推演(按id获取场景('cuban-1962'), { 种子: 22 });
}

describe('事件查询 · 条件过滤', () => {
  it('按行为体、回合、类型、行动、规则与实验过滤', () => {
    const 记录 = 轨迹();
    const 事件 = 记录.事件;
    expect(按行为体(事件, 'us').every((e) => e.actor_id === 'us')).toBe(true);
    expect(按回合(事件, 3).every((e) => e.round === 3)).toBe(true);
    expect(
      查询事件(事件, { event_type: [事件类型.决策, 事件类型.行动] }).every((e) =>
        [事件类型.决策, 事件类型.行动].includes(e.event_type)),
    ).toBe(true);
    expect(按行动(事件, 'full').every((e) => e.action === 'full')).toBe(true);
    expect(
      查询事件(事件, { decision_rule_id: 'rule:weighted-score-softmax/v1' })
        .every((e) => e.event_type === 事件类型.决策),
    ).toBe(true);
    expect(按实验(事件, 记录.记录id)).toHaveLength(事件.length);
    expect(查询事件(事件, { 干预: false })).toHaveLength(事件.length);
  });

  it('按状态变化键过滤', () => {
    const 记录 = 轨迹();
    const 有紧张度 = 查询事件(记录.事件, { state_key: '紧张度' });
    expect(有紧张度.length).toBeGreaterThan(0);
    expect(有紧张度.every((e) => '紧张度' in e.state_delta)).toBe(true);
  });
});

describe('事件查询 · 解释与祖先链', () => {
  it('解释行动只汇总真实事件字段', () => {
    const 记录 = 轨迹();
    const 行动 = 查询事件(记录.事件, {
      event_type: 事件类型.行动,
      round: 1,
      actor_id: 'us',
    })[0];
    const 解释 = 解释行动(记录.事件, 行动.event_id);
    expect(解释).not.toBeNull();
    expect(解释.行动.event_id).toBe(行动.event_id);
    expect(解释.决策.decision_rule_id).toBe('rule:weighted-score-softmax/v1');
    expect(解释.观察.observations.威胁).toBeGreaterThanOrEqual(0);
    expect(解释.摘要).toContain('选择「');
    expect(解释.摘要).toContain('实际选择概率');
    expect(解释.摘要).not.toContain('大模型');
  });

  it('干预行动的解释同时给出实际概率与原抽样概率', () => {
    const 记录 = 运行推演(按id获取场景('cuban-1962'), {
      种子: 22,
      干预: { 回合: 5, 行为体id: 'ussr', 行动: 'full' },
    });
    const 行动 = 查询事件(记录.事件, {
      event_type: 事件类型.行动,
      round: 5,
      actor_id: 'ussr',
    })[0];
    const 解释 = 解释行动(记录.事件, 行动.event_id);
    expect(解释.干预).not.toBeNull();
    expect(解释.摘要).toContain('实际选择概率 1');
    expect(解释.摘要).toContain('原抽样概率');
  });

  it('祖先事件沿父链回溯到观察事件', () => {
    const 记录 = 轨迹();
    const 行动 = 查询事件(记录.事件, {
      event_type: 事件类型.行动,
      round: 1,
      actor_id: 'us',
    })[0];
    const 祖先 = 祖先事件(记录.事件, 行动.event_id);
    expect(祖先.map((e) => e.event_type)).toContain(事件类型.决策);
    expect(祖先.map((e) => e.event_type)).toContain(事件类型.观察);
  });
});

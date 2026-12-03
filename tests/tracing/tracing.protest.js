import { describe, it, expect } from 'vitest';
import { 运行推演 } from '../../src/logic/simulation.js';
import { 按id获取场景 } from '../../src/logic/scenarios.js';
import { 事件类型 } from '../../src/tracing/eventTypes.js';
import { 查询事件 } from '../../src/tracing/query.js';

const 类型 = (事件, 名称) => 事件.filter((e) => e.event_type === 名称);

describe('事件追踪 · 基本链路', () => {
  it('每回合每个行为体产生观察、决策、行动与信念更新事件', () => {
    const 记录 = 运行推演(按id获取场景('cuban-1962'), { 种子: 22 });
    const 事件 = 记录.事件;
    expect(类型(事件, 事件类型.观察)).toHaveLength(30);
    expect(类型(事件, 事件类型.决策)).toHaveLength(30);
    expect(类型(事件, 事件类型.行动)).toHaveLength(30);
    expect(类型(事件, 事件类型.信念更新)).toHaveLength(30);
    expect(类型(事件, 事件类型.环境)).toHaveLength(10);
    expect(类型(事件, 事件类型.状态转移)).toHaveLength(10);
    expect(类型(事件, 事件类型.互动)).toHaveLength(10);
    expect(类型(事件, 事件类型.终止)).toHaveLength(1);
  });

  it('观察 → 决策 → 行动的父事件关系完整', () => {
    const 记录 = 运行推演(按id获取场景('cuban-1962'), { 种子: 22 });
    const 事件 = 记录.事件;
    const 索引 = new Map(事件.map((e) => [e.event_id, e]));
    for (const 行动 of 类型(事件, 事件类型.行动)) {
      expect(行动.parent_event_ids.length).toBeGreaterThan(0);
      const 决策 = 索引.get(行动.parent_event_ids[0]);
      expect(决策.event_type).toBe(事件类型.决策);
      expect(决策.parent_event_ids.length).toBe(1);
      expect(索引.get(决策.parent_event_ids[0]).event_type).toBe(事件类型.观察);
    }
    for (const 更新 of 类型(事件, 事件类型.信念更新)) {
      expect(更新.parent_event_ids.length).toBeGreaterThan(0);
      for (const id of 更新.parent_event_ids) {
        expect(索引.get(id).event_type).toBe(事件类型.行动);
      }
    }
  });

  it('环境事件的状态变化与紧张度一致', () => {
    const 记录 = 运行推演(按id获取场景('cuban-1962'), { 种子: 22 });
    for (const e of 类型(记录.事件, 事件类型.环境)) {
      expect(e.post_state.紧张度 - e.pre_state.紧张度).toBeCloseTo(e.state_delta.紧张度, 6);
    }
  });

  it('终止事件记录原因并指向最后一个状态转移', () => {
    const 记录 = 运行推演(按id获取场景('cuban-1962'), { 种子: 22 });
    const 终止 = 类型(记录.事件, 事件类型.终止)[0];
    expect(终止.observations.原因).toContain('最大回合');
    expect(终止.parent_event_ids).toHaveLength(1);
    const 索引 = new Map(记录.事件.map((e) => [e.event_id, e]));
    expect(索引.get(终止.parent_event_ids[0]).event_type).toBe(事件类型.状态转移);
    expect(终止.post_state.结局).toBe(记录.结局.标签);
  });
});

describe('事件追踪 · 干预', () => {
  it('研究者干预产生 Intervention 事件并作为行动父事件', () => {
    const 记录 = 运行推演(按id获取场景('cuban-1962'), {
      种子: 22,
      干预: { 回合: 5, 行为体id: 'ussr', 行动: 'full' },
    });
    const 干预 = 类型(记录.事件, 事件类型.干预);
    expect(干预).toHaveLength(1);
    const 行动 = 查询事件(记录.事件, {
      event_type: 事件类型.行动,
      round: 5,
      actor_id: 'ussr',
    })[0];
    expect(行动.action).toBe('full');
    expect(行动.parent_event_ids).toContain(干预[0].event_id);
    expect(行动.related_event_ids).toContain(干预[0].event_id);
    expect(行动.provenance_type).toBe('researcher_annotation');
  });
});

describe('事件追踪 · 不改变模型行为', () => {
  it('关闭追踪后数值轨迹与开启时一致', () => {
    const 场景 = 按id获取场景('cuban-1962');
    const 开启 = 运行推演(场景, { 种子: 22 });
    const 关闭 = 运行推演(场景, { 种子: 22, 追踪: false });
    expect(关闭.事件).toEqual([]);
    expect(关闭.追踪.启用).toBe(false);
    expect(关闭.回合).toEqual(开启.回合);
    expect(关闭.结局).toEqual(开启.结局);
  });
});

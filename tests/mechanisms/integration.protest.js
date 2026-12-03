import { describe, it, expect } from 'vitest';
import { 按id获取场景 } from '../../src/logic/scenarios.js';
import { 运行推演 } from '../../src/logic/simulation.js';
import {
  提取事件候选机制,
  解释候选机制,
  应用机制审阅,
  更新审阅,
  审阅状态,
} from '../../src/mechanisms/index.js';
import {
  构建导出记录,
  导出JSON,
  导出Markdown,
} from '../../src/logic/exportRecord.js';

function 运行(id, 种子 = 22) {
  const 场景 = 按id获取场景(id);
  const 记录 = 运行推演(场景, { 种子 });
  return { 场景, 记录 };
}

describe('机制提取 · 真实事件轨迹', () => {
  it('古巴或七月危机轨迹至少产生一个可追溯候选', () => {
    const 全部 = [
      提取事件候选机制(运行('cuban-1962', 22).记录),
      提取事件候选机制(运行('july-1914', 20261030).记录),
    ];
    const 候选数 = 全部.reduce((n, r) => n + r.候选.length, 0);
    expect(候选数).toBeGreaterThan(0);
    for (const 结果 of 全部) {
      const ids = new Set(结果.候选.flatMap((c) => c.matched_event_ids));
      expect(ids.size).toBeGreaterThan(0);
    }
  });

  it('真实候选的每个事件 ID、回合与行为体都能回溯', () => {
    const { 记录 } = 运行('july-1914', 20261030);
    const 事件索引 = new Map(记录.事件.map((e) => [e.event_id, e]));
    for (const 候选 of 提取事件候选机制(记录).候选) {
      expect(候选.run_id).toBe(记录.记录id);
      expect(候选.round_start).toBeLessThanOrEqual(候选.round_end);
      for (const id of 候选.matched_event_ids) {
        const 事件 = 事件索引.get(id);
        expect(事件, id).toBeTruthy();
        expect(事件.round).toBeGreaterThanOrEqual(候选.round_start);
        expect(事件.round).toBeLessThanOrEqual(候选.round_end);
      }
    }
  });

  it('解释视图只重排真实事件字段，不生成因果结论', () => {
    const { 记录 } = 运行('july-1914', 20261030);
    const 候选 = 提取事件候选机制(记录).候选[0];
    expect(候选).toBeTruthy();
    const 解释 = 解释候选机制(候选, 记录);
    expect(解释.candidate_id).toBe(候选.candidate_id);
    expect(解释.events.length).toBeGreaterThan(0);
    expect(解释.rule_satisfaction_meaning).toContain('不是');
    expect(解释.does_not_establish.length).toBeGreaterThan(0);
    expect(解释.missing_empirical_evidence.length).toBeGreaterThan(0);
    for (const e of 解释.events) {
      expect(e.event_id).toBeTruthy();
      expect(e.summary.length).toBeGreaterThan(0);
    }
  });

  it('研究者确认后审阅状态进入候选，但不改变匹配结果', () => {
    const { 记录 } = 运行('july-1914', 20261030);
    const 结果 = 提取事件候选机制(记录);
    const 候选 = 结果.候选[0];
    const 审阅 = 更新审阅({}, 候选.candidate_id, 审阅状态.已审阅, { notes: '检查' });
    const 合并 = 应用机制审阅(结果.候选, 审阅.审阅);
    expect(合并[0].researcher.review_status).toBe(审阅状态.已审阅);
    expect(合并[0].matched_event_ids).toEqual(候选.matched_event_ids);
  });
});

describe('机制提取 · 导出', () => {
  it('JSON 与 Markdown 包含事件级候选、审阅状态与边界声明', () => {
    const { 场景, 记录 } = 运行('july-1914', 20261030);
    const 结果 = 提取事件候选机制(记录);
    const 候选 = 结果.候选[0];
    const 审阅 = 更新审阅({}, 候选.candidate_id, 审阅状态.已审阅).审阅;
    const 数据 = 构建导出记录({ 场景, 记录, 机制: null, 机制审阅: 审阅 });
    expect(数据.事件候选机制).toBeTruthy();
    expect(数据.事件候选机制.候选.length).toBeGreaterThan(0);
    expect(数据.事件候选机制.候选[0].researcher.review_status).toBe(审阅状态.已审阅);
    const 解析 = JSON.parse(导出JSON(数据));
    expect(解析.事件候选机制.schema).toBe('crisistrace-mechanism/v1');
    expect(解析.机制审阅[候选.candidate_id].review_status).toBe(审阅状态.已审阅);
    const md = 导出Markdown(数据);
    expect(md).toContain('事件级候选机制');
    expect(md).toContain('规则满足比例');
    expect(md).toContain('不是机制为真的概率');
    expect(md).toContain('未经经验验证');
  });

  it('没有事件追踪时不伪造候选', () => {
    const { 场景, 记录 } = 运行('cuban-1962', 22);
    const 无事件 = { ...记录, 事件: [] };
    const 数据 = 构建导出记录({ 场景, 记录: 无事件 });
    expect(数据.事件候选机制).toBeNull();
  });
});

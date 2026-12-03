import { describe, it, expect } from 'vitest';
import {
  提取事件候选机制,
  匹配状态,
  匹配状态标签,
  匹配器版本,
} from '../../src/mechanisms/index.js';
import {
  创建轨迹,
  添加观察,
  添加决策,
  添加行动,
  添加环境,
  添加互动,
  添加信念,
  添加干预,
  威胁升级轨迹,
  相互让步轨迹,
} from './fixtures.js';

function 按模板(结果, id) {
  return 结果.候选.filter((c) => c.mechanism_id === id);
}

describe('机制匹配 · 威胁感知—行动升级反馈', () => {
  it('匹配到从紧张度上升开始、并出现下一轮更高威胁感知的轨迹', () => {
    const { 记录 } = 威胁升级轨迹();
    const 结果 = 提取事件候选机制(记录);
    const 候选 = 按模板(结果, 'MECH-THREAT-ESCALATION');
    expect(候选.length).toBeGreaterThan(0);
    const 匹配 = 候选.find((c) => c.match_status === 匹配状态.完整);
    expect(匹配).toBeTruthy();
    expect(匹配.required_satisfied).toBe(匹配.required_total);
    expect(匹配.rule_satisfaction).toBe(1);
    expect(匹配.rule_satisfaction_meaning).toContain('不是');
    expect(匹配.matched_event_ids.length).toBeGreaterThanOrEqual(5);
  });

  it('紧张度下降的轨迹不产生升级反馈候选', () => {
    const t = 创建轨迹();
    添加观察(t, 1, 'A', { 威胁: 0.72 });
    添加决策(t, 1, 'A', { 上下文: { 威胁: 0.72 } });
    添加行动(t, 1, 'A', 'limited', 0.64);
    添加环境(t, 1, 50, 44, { 互动: [] });
    添加信念(t, 1, 'A', { 敌意增量: { B: 0.08 } });
    const 结果 = 提取事件候选机制(t.记录);
    expect(按模板(结果, 'MECH-THREAT-ESCALATION')).toHaveLength(0);
  });

  it('缺少必要信念更新时不返回候选，并记录缺失事件类型', () => {
    const t = 创建轨迹();
    添加观察(t, 1, 'A', { 威胁: 0.7 });
    添加决策(t, 1, 'A', { 上下文: { 威胁: 0.7 } });
    添加行动(t, 1, 'A', 'limited', 0.64);
    添加环境(t, 1, 40, 47);
    添加观察(t, 2, 'A', { 威胁: 0.74 });
    const 结果 = 提取事件候选机制(t.记录);
    expect(按模板(结果, 'MECH-THREAT-ESCALATION')).toHaveLength(0);
    const 排除 = 结果.排除.find((x) => x.mechanism_id === 'MECH-THREAT-ESCALATION');
    expect(排除).toBeTruthy();
    expect(排除.reasons.some((r) => r.rule_id === 'required_event_types')).toBe(true);
    expect(排除.reasons.some((r) => r.observed?.missing_event_types?.includes('BeliefUpdate'))).toBe(true);
  });

  it('缺少 Decision 时不返回完整匹配，并记录缺失事件类型', () => {
    const t = 创建轨迹();
    添加观察(t, 1, 'A', { 威胁: 0.7 });
    添加行动(t, 1, 'A', 'limited', 0.64);
    添加环境(t, 1, 40, 47);
    添加信念(t, 1, 'A', { 敌意增量: { B: 0.08 } });
    添加观察(t, 2, 'A', { 威胁: 0.74 });
    const 结果 = 提取事件候选机制(t.记录);
    expect(按模板(结果, 'MECH-THREAT-ESCALATION')).toHaveLength(0);
    const 排除 = 结果.排除.find((x) => x.mechanism_id === 'MECH-THREAT-ESCALATION');
    expect(排除).toBeTruthy();
    expect(排除.reasons.some((r) => r.observed?.missing_event_types?.includes('Decision'))).toBe(true);
  });

  it('研究者强制行动会把升级反馈候选排除', () => {
    const t = 威胁升级轨迹();
    添加干预(t, 1, 'A', 'limited');
    const 结果 = 提取事件候选机制(t.记录);
    expect(按模板(结果, 'MECH-THREAT-ESCALATION')).toHaveLength(0);
    expect(结果.排除.some((x) => x.mechanism_id === 'MECH-THREAT-ESCALATION')).toBe(true);
  });
});

describe('机制匹配 · 威慑信号—行为克制', () => {
  it('信号行动后对手下一轮克制且决策输入包含上轮合作', () => {
    const t = 创建轨迹();
    添加观察(t, 1, 'A', { 威胁: 0.5 });
    添加决策(t, 1, 'A', { 上下文: { 威胁: 0.5 } });
    添加行动(t, 1, 'A', 'signal', 0.34);
    添加观察(t, 1, 'B', { 威胁: 0.5 });
    添加决策(t, 1, 'B', { 上下文: { 威胁: 0.5 } });
    添加行动(t, 1, 'B', 'delay', 0.04);
    添加环境(t, 1, 40, 40);
    添加信念(t, 1, 'A', { 信任增量: 0, 敌意增量: { B: 0 } });
    添加信念(t, 1, 'B', { 信任增量: 0, 敌意增量: { A: 0 } });
    添加观察(t, 2, 'A', { 威胁: 0.5 });
    添加决策(t, 2, 'A', { 上下文: { 威胁: 0.5 } });
    添加行动(t, 2, 'A', 'delay', 0.04);
    添加观察(t, 2, 'B', { 威胁: 0.55, 对手信任: { A: 0.6 } });
    添加决策(t, 2, 'B', {
      上下文: { 威胁: 0.55, 上轮合作度: 0.66, 对手信任: { A: 0.6 } },
    });
    添加行动(t, 2, 'B', 'negotiate', 0.12);
    添加环境(t, 2, 40, 38);
    添加互动(t, 2, ['同步降级']);
    添加信念(t, 2, 'A', { 信任增量: 0.02, 敌意增量: { B: -0.02 } });
    添加信念(t, 2, 'B', { 信任增量: 0.02, 敌意增量: { A: -0.02 } });
    const 结果 = 提取事件候选机制(t.记录);
    const 候选 = 按模板(结果, 'MECH-DETERRENCE-RESTRAINT')[0];
    expect(候选).toBeTruthy();
    expect(候选.match_status).toBe(匹配状态.完整);
    const 克制 = 候选.conditions.find((c) => c.rule_id === 'T2.opponent_restraint');
    expect(克制.satisfied).toBe(true);
    expect(克制.evidence_event_ids.length).toBeGreaterThan(0);
  });
});

describe('机制匹配 · 能力不完全信息下的相互升级', () => {
  it('只在能力不完全信息模式下匹配，并明确不主张误判', () => {
    const t = 创建轨迹({ 信息模式: '能力不完全信息' });
    添加观察(t, 1, 'A', { 威胁: 0.45, 对手能力: { B: 0.5 } });
    添加决策(t, 1, 'A', { 上下文: { 威胁: 0.45, 信息模式: '能力不完全信息' } });
    添加行动(t, 1, 'A', 'limited', 0.64);
    添加观察(t, 1, 'B', { 威胁: 0.45, 对手能力: { A: 0.5 } });
    添加决策(t, 1, 'B', { 上下文: { 威胁: 0.45, 信息模式: '能力不完全信息' } });
    添加行动(t, 1, 'B', 'exercise', 0.62);
    添加环境(t, 1, 40, 46, { 互动: ['共振升级'] });
    添加互动(t, 1, ['共振升级']);
    添加信念(t, 1, 'A', { 敌意增量: { B: 0.04 } });
    添加信念(t, 1, 'B', { 敌意增量: { A: 0.04 } });
    const 结果 = 提取事件候选机制(t.记录);
    const 候选 = 按模板(结果, 'MECH-INCOMPLETE-INFO-ESCALATION')[0];
    expect(候选).toBeTruthy();
    expect(候选.match_status).toBe(匹配状态.完整);
    expect(候选.mechanism_name).toContain('不完全信息');
    expect(候选.does_not_establish.join(' ')).toContain('误判');
  });

  it('完全信息模式不产生该候选', () => {
    const t = 创建轨迹({ 信息模式: '完全信息' });
    添加观察(t, 1, 'A', { 威胁: 0.45, 对手能力: { B: 0.5 } });
    添加决策(t, 1, 'A', { 上下文: { 威胁: 0.45 } });
    添加行动(t, 1, 'A', 'limited', 0.64);
    添加观察(t, 1, 'B', { 威胁: 0.45, 对手能力: { A: 0.5 } });
    添加决策(t, 1, 'B', { 上下文: { 威胁: 0.45 } });
    添加行动(t, 1, 'B', 'exercise', 0.62);
    添加环境(t, 1, 40, 46, { 互动: ['共振升级'] });
    添加互动(t, 1, ['共振升级']);
    添加信念(t, 1, 'A', { 敌意增量: { B: 0.04 } });
    添加信念(t, 1, 'B', { 敌意增量: { A: 0.04 } });
    const 结果 = 提取事件候选机制(t.记录);
    expect(按模板(结果, 'MECH-INCOMPLETE-INFO-ESCALATION')).toHaveLength(0);
  });
});

describe('机制匹配 · 信任变化—外交磋商', () => {
  it('上一轮信任上升、下一轮首次选择磋商时匹配', () => {
    const t = 创建轨迹();
    添加观察(t, 1, 'A', { 威胁: 0.5 });
    添加决策(t, 1, 'A', { 上下文: { 威胁: 0.5 } });
    添加行动(t, 1, 'A', 'signal', 0.34);
    添加观察(t, 1, 'B', { 威胁: 0.5 });
    添加决策(t, 1, 'B', { 上下文: { 威胁: 0.5 } });
    添加行动(t, 1, 'B', 'limited', 0.64);
    添加环境(t, 1, 40, 41);
    添加信念(t, 1, 'A', { 信任增量: 0.05, 敌意增量: { B: -0.02 }, 信任: 0.4 });
    添加信念(t, 1, 'B', { 信任增量: 0, 敌意增量: { A: 0 } });
    添加观察(t, 2, 'A', { 威胁: 0.55, 对手信任: { B: 0.6 } });
    添加决策(t, 2, 'A', {
      上下文: { 威胁: 0.55, 上轮合作度: 0.4, 对手信任: { B: 0.6 } },
    });
    添加行动(t, 2, 'A', 'negotiate', 0.12);
    添加环境(t, 2, 41, 39);
    添加信念(t, 2, 'A', { 信任增量: 0.02, 敌意增量: { B: -0.02 } });
    const 结果 = 提取事件候选机制(t.记录);
    const 候选 = 按模板(结果, 'MECH-TRUST-NEGOTIATION')[0];
    expect(候选).toBeTruthy();
    expect(候选.match_status).toBe(匹配状态.完整);
    expect(候选.does_not_establish.join(' ')).toContain('贝叶斯');
  });
});

describe('机制匹配 · 相互让步—危机降级', () => {
  it('双方低强度行动、紧张度回落并出现同步降级时匹配', () => {
    const { 记录 } = 相互让步轨迹();
    const 结果 = 提取事件候选机制(记录);
    const 候选 = 按模板(结果, 'MECH-MUTUAL-CONCESSION')[0];
    expect(候选).toBeTruthy();
    expect(候选.match_status).toBe(匹配状态.完整);
    expect(候选.matched_event_ids.length).toBeGreaterThan(0);
  });
});

describe('机制匹配 · 战略承诺', () => {
  it('模型未实现承诺装置，因此从不自动生成候选', () => {
    const { 记录 } = 威胁升级轨迹();
    const 结果 = 提取事件候选机制(记录);
    expect(按模板(结果, 'MECH-COMMITMENT-CONSTRAINT')).toHaveLength(0);
  });
});

describe('机制匹配 · 多机制共存', () => {
  it('同一轨迹可以同时产生威慑克制与信任磋商候选', () => {
    const t = 创建轨迹();
    添加观察(t, 1, 'A', { 威胁: 0.5 });
    添加决策(t, 1, 'A', { 上下文: { 威胁: 0.5 } });
    添加行动(t, 1, 'A', 'signal', 0.34);
    添加观察(t, 1, 'B', { 威胁: 0.5 });
    添加决策(t, 1, 'B', { 上下文: { 威胁: 0.5 } });
    添加行动(t, 1, 'B', 'delay', 0.04);
    添加环境(t, 1, 40, 40);
    添加信念(t, 1, 'A', { 信任增量: 0, 敌意增量: { B: 0 } });
    添加信念(t, 1, 'B', { 信任增量: 0.05, 敌意增量: { A: -0.02 }, 信任: 0.4 });
    添加观察(t, 2, 'A', { 威胁: 0.5 });
    添加决策(t, 2, 'A', { 上下文: { 威胁: 0.5 } });
    添加行动(t, 2, 'A', 'delay', 0.04);
    添加观察(t, 2, 'B', { 威胁: 0.5, 对手信任: { A: 0.6 } });
    添加决策(t, 2, 'B', {
      上下文: { 威胁: 0.5, 上轮合作度: 0.66, 对手信任: { A: 0.6 } },
    });
    添加行动(t, 2, 'B', 'negotiate', 0.12);
    添加环境(t, 2, 40, 39);
    添加互动(t, 2, ['同步降级']);
    添加信念(t, 2, 'A', { 信任增量: 0.01, 敌意增量: { B: -0.01 } });
    添加信念(t, 2, 'B', { 信任增量: 0.02, 敌意增量: { A: -0.02 } });
    const 结果 = 提取事件候选机制(t.记录);
    const 模板 = new Set(结果.候选.map((c) => c.mechanism_id));
    expect(模板.has('MECH-DETERRENCE-RESTRAINT')).toBe(true);
    expect(模板.has('MECH-TRUST-NEGOTIATION')).toBe(true);
    expect(结果.比较.摘要.候选数).toBeGreaterThanOrEqual(2);
  });
});

describe('机制匹配 · 通用约束', () => {
  it('空轨迹返回空结果而不抛错', () => {
    const 结果 = 提取事件候选机制({ 事件: [] });
    expect(结果.候选).toEqual([]);
    expect(结果.排除).toEqual([]);
    expect(结果.matcher_version).toBe(匹配器版本);
  });

  it('同一输入两次提取结果完全一致', () => {
    const { 记录 } = 威胁升级轨迹();
    expect(提取事件候选机制(记录)).toEqual(提取事件候选机制(记录));
  });

  it('所有匹配事件 ID 都能在原始轨迹中找到', () => {
    const { 记录 } = 威胁升级轨迹();
    const ids = new Set(记录.事件.map((e) => e.event_id));
    for (const 候选 of 提取事件候选机制(记录).候选) {
      for (const id of 候选.matched_event_ids) {
        expect(ids.has(id), id).toBe(true);
      }
    }
  });

  it('匹配状态与标签覆盖完整、部分、排除', () => {
    expect(匹配状态.完整).toBe('matched');
    expect(匹配状态.部分).toBe('partial');
    expect(匹配状态.排除).toBe('excluded');
    expect(匹配状态标签[匹配状态.完整]).toContain('完整');
  });
});

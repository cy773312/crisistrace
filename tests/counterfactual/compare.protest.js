import { describe, it, expect } from 'vitest';
import { 按id获取场景, 克隆场景 } from '../../src/logic/scenarios.js';
import { 运行基准 } from '../../src/counterfactual/baseline.js';
import { 运行分支, 运行无干预分支 } from '../../src/counterfactual/branch.js';
import { 比较运行, 首个分歧, 轨迹对照 } from '../../src/counterfactual/compare.js';

const 场景 = 按id获取场景('cuban-1962');
const 基准 = 运行基准(场景, { 种子: 22 });

function 行动干预() {
  return {
    intervention_type: 'ACTION',
    intervention_round: 4,
    intervention_mode: 'one_shot',
    changes: [
      { target: { actor_id: 'ussr', variable: '行动' }, modified_value: 'concede' },
    ],
    theoretical_justification: 'Comparison example.',
  };
}

describe('比较 · 可比较的配对', () => {
  it('报告结局、紧张度、行动、信念和终止差异', () => {
    const 分支 = 运行分支(场景, 基准, 行动干预(), {});
    const c = 比较运行(基准, 分支);
    expect(c.status).toBe('comparable');
    expect(c.comparable).toBe(true);
    expect(c.指标.最终紧张度.差值).toBeTypeOf('number');
    expect(c.指标.峰值紧张度.差值).toBeTypeOf('number');
    expect(c.指标.回合数.差值).toBeTypeOf('number');
    expect(c.指标.行动差异.总决策数).toBeGreaterThan(0);
    expect(c.指标.行动差异.差异数).toBeGreaterThan(0);
    expect(c.指标.结局类型.基线).toBeTruthy();
    expect(c.指标.候选机制.基线候选数).toBeTypeOf('number');
    expect(c.指标.候选机制.说明).toContain('不是机制真伪的证据');
  });

  it('首个分歧落在干预回合，并明确不是现实因果机制', () => {
    const 分支 = 运行分支(场景, 基准, 行动干预(), {});
    const c = 比较运行(基准, 分支);
    expect(c.首个分歧.回合).toBe(4);
    expect(c.首个分歧.行动差异.length).toBeGreaterThan(0);
    expect(c.首个分歧.说明).toContain('不是现实世界的充分因果机制');
    expect(c.解释边界.join(' ')).toContain('不是现实世界的因果效应');
  });

  it('轨迹对照表逐回合给出紧张度与行动差异', () => {
    const 分支 = 运行分支(场景, 基准, 行动干预(), {});
    const 表 = 轨迹对照(基准, 分支);
    expect(表.length).toBeGreaterThanOrEqual(4);
    expect(表[0].回合).toBe(1);
    expect(表[0].动作差异).toEqual([]);
    expect(表[3].动作差异.length).toBeGreaterThan(0);
  });

  it('无干预分支的所有指标差值为零', () => {
    const n = 运行无干预分支(场景, 基准);
    const c = 比较运行(基准, n);
    expect(c.comparable).toBe(true);
    expect(c.指标.最终紧张度.差值).toBe(0);
    expect(c.指标.峰值紧张度.差值).toBe(0);
    expect(c.指标.行动差异.差异数).toBe(0);
    expect(c.首个分歧).toBeNull();
  });
});

describe('比较 · 阻断条件', () => {
  it('不同种子的运行不报告差值', () => {
    const a = 运行基准(场景, { 种子: 22 });
    const b = 运行基准(场景, { 种子: 23 });
    const c = 比较运行(a, b);
    expect(c.status).toBe('blocked_condition_mismatch');
    expect(c.comparable).toBe(false);
    expect(c.指标).toBeNull();
    expect(c.轨迹).toBeNull();
    expect(c.警告.join(' ')).toContain('不满足配对比较条件');
  });

  it('场景 id 相同但内容变化时阻断比较', () => {
    const 改场景 = 克隆场景(场景);
    改场景.行为体.find((a) => a.id === 'us').决心 = 0.1;
    const 分支 = 运行分支(改场景, 基准, 行动干预(), {});
    const c = 比较运行(基准, 分支);
    expect(c.comparable).toBe(false);
    expect(c.status).toBe('blocked_condition_mismatch');
    expect(c.条件.场景内容一致).toBe(false);
  });

  it('前缀不一致的分支被阻断', () => {
    const 分支 = 运行分支(场景, 基准, 行动干预(), {});
    const 伪造 = {
      ...分支,
      comparable: false,
      prefix_check: { ...分支.prefix_check, 一致: false, 首个不一致回合: 3 },
    };
    const c = 比较运行(基准, 伪造);
    expect(c.status).toBe('blocked_prefix_mismatch');
    expect(c.comparable).toBe(false);
    expect(c.指标).toBeNull();
  });

  it('缺少记录时返回 blocked_missing_record', () => {
    const c = 比较运行(null, null);
    expect(c.status).toBe('blocked_missing_record');
    expect(c.指标).toBeNull();
    expect(c.解释边界.length).toBeGreaterThan(0);
  });

  it('分支对象存在但没有运行记录时仍返回 blocked_missing_record', () => {
    const 未运行 = 运行分支(场景, 基准, {
      ...行动干预(),
      intervention_round: 99,
    }, {});
    expect(未运行.record).toBeNull();
    const c = 比较运行(基准, 未运行);
    expect(c.status).toBe('blocked_missing_record');
    expect(c.comparable).toBe(false);
    expect(c.指标).toBeNull();
  });

  it('首个分歧函数在没有共同回合时返回 null', () => {
    expect(首个分歧({ 回合: [] }, { 回合: [] })).toBeNull();
  });
});

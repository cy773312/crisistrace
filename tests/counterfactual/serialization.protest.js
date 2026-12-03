import { describe, it, expect } from 'vitest';
import { 按id获取场景 } from '../../src/logic/scenarios.js';
import { 运行基准 } from '../../src/counterfactual/baseline.js';
import { 运行分支 } from '../../src/counterfactual/branch.js';
import { 比较运行 } from '../../src/counterfactual/compare.js';
import {
  序列化比较,
  生成比较Markdown,
} from '../../src/counterfactual/serialization.js';

const 场景 = 按id获取场景('cuban-1962');
const 基准 = 运行基准(场景, { 种子: 22 });
const 干预 = {
  intervention_type: 'ACTION',
  intervention_round: 4,
  intervention_mode: 'one_shot',
  changes: [
    { target: { actor_id: 'ussr', variable: '行动' }, modified_value: 'concede' },
  ],
  theoretical_justification: 'Serialization example.',
};
const 分支 = 运行分支(场景, 基准, 干预, {});
const 比较 = 比较运行(基准, 分支);

describe('反事实比较 · 序列化与报告', () => {
  it('序列化比较保留条件、前缀校验、指标和边界', () => {
    const s = 序列化比较(比较);
    expect(s.schema).toBe('crisistrace-counterfactual-comparison/v1');
    expect(s.comparable).toBe(true);
    expect(s.conditions.全部一致).toBe(true);
    expect(s.prefix_check.一致).toBe(true);
    expect(s.metrics.最终紧张度.差值).toBeTypeOf('number');
    expect(s.interpretation_boundary.length).toBeGreaterThan(0);
  });

  it('Markdown 报告包含干预、指标、首个分歧和解释边界', () => {
    const md = 生成比较Markdown(比较, 分支.intervention);
    expect(md).toContain('# Counterfactual Comparison (Model-Internal)');
    expect(md).toContain('ACTION');
    expect(md).toContain('Final tension');
    expect(md).toContain('First divergence: round 4');
    expect(md).toContain('not a demonstrated real-world causal mechanism');
    expect(md).toContain('现实世界的因果效应');
  });

  it('阻断的比较在 Markdown 中明确写 Blocked，不伪造差值', () => {
    const 错配 = 比较运行(基准, 运行基准(场景, { 种子: 23 }));
    const md = 生成比较Markdown(错配, null);
    expect(md).toContain('## Blocked');
    expect(md).not.toContain('| Final tension |');
  });
});

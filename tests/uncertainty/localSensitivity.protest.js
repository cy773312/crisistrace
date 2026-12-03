import { describe, it, expect } from 'vitest';
import { 按id获取场景 } from '../../src/logic/scenarios.js';
import { 运行局部敏感性 } from '../../src/sensitivity/local.js';

const 场景 = 按id获取场景('cuban-1962');
const 参数 = [
  { actor_id: 'us', scope: 'actor', name: '决心', lower: 0, upper: 1 },
  { actor_id: 'us', scope: 'actor', name: '风险容忍', lower: 0, upper: 1 },
];

describe('局部敏感性', () => {
  it('对每个参数两个方向给出配对差值', () => {
    const r = 运行局部敏感性(场景, { 参数列表: 参数, 次数: 10, 种子: 22 });
    expect(r.ok).toBe(true);
    expect(r.rows).toHaveLength(4);
    for (const row of r.rows) {
      expect(row.paired_difference.n).toBe(10);
      expect(row.paired_difference.mean).toBeTypeOf('number');
      expect(row.standardized_delta).toBeTypeOf('number');
      expect(row.rank).toBeGreaterThanOrEqual(1);
    }
    expect(r.基准.design_id).toBeTruthy();
  });

  it('标准化效应按绝对大小排序', () => {
    const r = 运行局部敏感性(场景, { 参数列表: 参数, 次数: 10, 种子: 22 });
    const 值 = r.rows.map((x) => Math.abs(x.standardized_effect ?? 0));
    for (let i = 1; i < 值.length; i += 1) {
      expect(值[i - 1]).toBeGreaterThanOrEqual(值[i]);
    }
  });

  it('边界方向的实际变化为 0 时跳过并警告', () => {
    const r = 运行局部敏感性(场景, {
      参数列表: [{ actor_id: 'us', scope: 'actor', name: '决心', lower: 0.82, upper: 1 }],
      次数: 10,
      种子: 22,
    });
    expect(r.rows).toHaveLength(1);
    expect(r.warnings.join(' ')).toContain('实际变化为 0');
  });

  it('中位指标使用中位数之差，而不是配对均值', () => {
    const r = 运行局部敏感性(场景, {
      参数列表: [{ actor_id: 'us', scope: 'actor', name: '决心', lower: 0, upper: 1 }],
      次数: 50,
      种子: 22,
      指标: 'median_final_tension',
    });
    expect(r.ok).toBe(true);
    const row = r.rows[0];
    expect(row.metric_delta_source).toBe('headline_median_difference');
    expect(row.metric_delta).toBeCloseTo(row.variant_metric - row.baseline_metric, 10);
    expect(row.standardized_effect_ci95).toBeNull();
  });

  it('相同输入产生相同结果', () => {
    const a = 运行局部敏感性(场景, { 参数列表: 参数, 次数: 10, 种子: 22 });
    const b = 运行局部敏感性(场景, { 参数列表: 参数, 次数: 10, 种子: 22 });
    expect(a.rows.map((x) => x.metric_delta)).toEqual(b.rows.map((x) => x.metric_delta));
  });
});

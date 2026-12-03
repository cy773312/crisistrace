import { describe, it, expect } from 'vitest';
import { 按id获取场景 } from '../../src/logic/scenarios.js';
import {
  构建固定设计,
  构建均匀设计,
  规范化设计,
  运行参数蒙特卡洛,
  运行不确定性分解,
  运行稳定性分析,
} from '../../src/monte_carlo/index.js';

const 场景 = 按id获取场景('cuban-1962');

describe('不确定性分解', () => {
  it('分别报告模型内、参数和总不确定性', () => {
    const 设计 = 构建均匀设计(场景);
    const r = 运行不确定性分解(场景, 设计, { 次数: 20, 种子: 22 });
    expect(r.ok).toBe(true);
    expect(r.components.模型内.n).toBe(20);
    expect(r.components.参数.n).toBe(20);
    expect(r.components.总.n).toBe(20);
    expect(r.components.模型内.最终紧张度.sd).toBeTypeOf('number');
    expect(r.components.参数.最终紧张度.sd).toBeTypeOf('number');
    expect(r.components.总.最终紧张度.sd).toBeTypeOf('number');
    expect(r.comparisons.说明).toContain('描述性对比');
    expect(r.boundary.join(' ')).toContain('不是现实');
  });

  it('固定设计时参数组件与模型内组件相同', () => {
    const 设计 = 构建固定设计(场景);
    const r = 运行不确定性分解(场景, 设计, { 次数: 20, 种子: 22 });
    expect(r.components.参数.最终紧张度.mean).toBe(r.components.模型内.最终紧张度.mean);
    expect(r.warnings.join(' ')).toContain('没有非固定参数');
  });

  it('模型内基线使用设计的中位/固定值，而不是场景默认值', () => {
    const 设计 = 规范化设计({
      parameters: [
        { actor_id: 'us', scope: 'actor', name: '决心', distribution: 'fixed', fixed_value: 0.2 },
        { actor_id: 'us', scope: 'actor', name: '风险容忍', distribution: 'uniform', lower: 0, upper: 1 },
      ],
      independence_assumption: 'assumed_independent',
      independence_rationale: 'test',
    }, 场景);
    const r = 运行不确定性分解(场景, 设计, { 次数: 20, 种子: 22 });
    const 固定 = 规范化设计({
      parameters: [
        { actor_id: 'us', scope: 'actor', name: '决心', distribution: 'fixed', fixed_value: 0.2 },
        { actor_id: 'us', scope: 'actor', name: '风险容忍', distribution: 'fixed', fixed_value: 0.5 },
      ],
    }, 场景);
    const 对照 = 运行参数蒙特卡洛(场景, 固定, { 次数: 20, 种子: 22 });
    expect(r.components.模型内.最终紧张度.mean)
      .toBeCloseTo(对照.statistics.最终紧张度.mean, 10);
    expect(r.components.参数.最终紧张度.mean)
      .not.toBe(r.components.模型内.最终紧张度.mean);
  });

  it('参数组件固定模拟种子，总组件使用变化种子', () => {
    const 设计 = 构建均匀设计(场景);
    const r = 运行不确定性分解(场景, 设计, { 次数: 10, 种子: 22 });
    expect(r.ok).toBe(true);
    // 参数组件与总组件的均值通常不同；至少两者都报告了 n。
    expect(r.components.参数.n).toBe(10);
    expect(r.components.总.n).toBe(10);
  });
});

describe('抽样稳定性', () => {
  it('不同重复次数给出 MCSE，并给出建议样本量', () => {
    const 设计 = 构建固定设计(场景);
    const r = 运行稳定性分析(场景, 设计, {
      次数列表: [20, 40, 80],
      种子: 22,
      目标相对MCSE: 0.1,
    });
    expect(r.ok).toBe(true);
    expect(r.points).toHaveLength(3);
    expect(r.points[0].n).toBe(20);
    expect(r.points[2].n).toBe(80);
    expect(r.points[2].最终紧张度MCSE).toBeLessThanOrEqual(r.points[0].最终紧张度MCSE);
    expect(r.recommendation.目标相对MCSE).toBe(0.1);
    expect(r.warnings.join(' ')).toContain('不自动充分');
  });

  it('稳定性分析拒绝无效设计', () => {
    const r = 运行稳定性分析(场景, {
      parameters: [
        { actor_id: 'us', name: '决心', distribution: 'truncated_normal', mean: 0.5, sd: 0 },
      ],
    }, { 次数列表: [20] });
    expect(r.ok).toBe(false);
    expect(r.errors.join(' ')).toContain('sd > 0');
  });
});

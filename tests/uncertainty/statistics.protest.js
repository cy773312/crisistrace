import { describe, it, expect } from 'vitest';
import {
  分位数,
  描述统计,
  比例统计,
  自举区间,
  汇总模拟,
  t临界值95,
} from '../../src/monte_carlo/statistics.js';

describe('统计 · 描述统计', () => {
  it('分位数使用线性插值', () => {
    expect(分位数([1, 2, 3, 4], 0.5)).toBeCloseTo(2.5);
    expect(分位数([1, 2, 3, 4], 0.25)).toBeCloseTo(1.75);
    expect(分位数([1, 2, 3, 4], 0)).toBe(1);
    expect(分位数([1, 2, 3, 4], 1)).toBe(4);
  });

  it('均值、中位数、样本标准差与标准误正确', () => {
    const d = 描述统计([1, 2, 3, 4, 5]);
    expect(d.n).toBe(5);
    expect(d.mean).toBeCloseTo(3);
    expect(d.median).toBeCloseTo(3);
    expect(d.sd).toBeCloseTo(Math.sqrt(2.5));
    expect(d.standard_error).toBeCloseTo(Math.sqrt(2.5) / Math.sqrt(5));
    expect(d.mean_ci95.下限).toBeLessThan(d.mean);
    expect(d.mean_ci95.上限).toBeGreaterThan(d.mean);
  });

  it('t 临界值在 df=1、df=32 与 df>60 时正确', () => {
    expect(t临界值95(1)).toBeCloseTo(12.706);
    expect(t临界值95(30)).toBeCloseTo(2.042);
    expect(t临界值95(32)).toBeCloseTo(2.037);
    expect(t临界值95(60)).toBeCloseTo(2.0);
    expect(t临界值95(100)).toBe(1.96);
  });

  it('空数组返回 null 而不是 0', () => {
    const d = 描述统计([]);
    expect(d.n).toBe(0);
    expect(d.mean).toBeNull();
    expect(d.mean_ci95).toBeNull();
  });

  it('null/空字符串/undefined 被排除，而不是当作 0', () => {
    const d = 描述统计([null, '', undefined, 10]);
    expect(d.n).toBe(1);
    expect(d.mean).toBe(10);
    expect(d.median).toBe(10);
  });
});

describe('统计 · 比例与自举', () => {
  it('比例统计报告 MCSE 与 Wilson 区间', () => {
    const r = 比例统计(20, 100);
    expect(r.proportion).toBeCloseTo(0.2);
    expect(r.monte_carlo_standard_error).toBeCloseTo(Math.sqrt(0.2 * 0.8 / 100));
    expect(r.wilson_95.下限).toBeGreaterThan(0.1);
    expect(r.wilson_95.上限).toBeLessThan(0.35);
    expect(r.low_frequency_warning).toBeNull();
  });

  it('低频结局产生警告', () => {
    const r = 比例统计(3, 100);
    expect(r.low_frequency_warning).toContain('below 10');
  });

  it('自举区间可复现且包含中位数', () => {
    const 值 = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    const a = 自举区间(值, 'median', { iterations: 500, seed: 22 });
    const b = 自举区间(值, 'median', { iterations: 500, seed: 22 });
    expect(a.下限).toBe(b.下限);
    expect(a.上限).toBe(b.上限);
    expect(a.下限).toBeLessThanOrEqual(5.5);
    expect(a.上限).toBeGreaterThanOrEqual(5.5);
  });
});

describe('统计 · 重复运行汇总', () => {
  it('报告结局分布、模拟升级频率与统计对象', () => {
    const simulations = [
      { 结局: '冲突升级', 最终紧张度: 90, 峰值紧张度: 95, 回合数: 10, 升级回合比例: 0.8 },
      { 结局: '妥协降级', 最终紧张度: 20, 峰值紧张度: 60, 回合数: 8, 升级回合比例: 0.1 },
      { 结局: '冲突升级', 最终紧张度: 85, 峰值紧张度: 90, 回合数: 12, 升级回合比例: 0.7 },
    ];
    const r = 汇总模拟(simulations);
    expect(r.n).toBe(3);
    expect(r.结局分布.find((x) => x.标签 === '冲突升级').次数).toBe(2);
    expect(r.模拟升级频率.proportion).toBeCloseTo(2 / 3);
    expect(r.最终紧张度.mean).toBeCloseTo(65);
    expect(r.统计对象).toContain('不是现实危机总体');
    expect(r.区间说明).toContain('不是现实事件概率的置信区间');
  });

  it('中位数对象的标准误使用自举标准误，不是均值标准误', () => {
    const simulations = Array.from({ length: 40 }, (_, i) => ({
      结局: i % 2 ? '冲突升级' : '妥协降级',
      最终紧张度: i + 1,
      峰值紧张度: i + 2,
      回合数: 10,
      升级回合比例: 0.2,
    }));
    const r = 汇总模拟(simulations);
    expect(r.中位最终紧张度.standard_error)
      .toBeCloseTo(r.中位最终紧张度.bootstrap_95.标准误, 10);
    expect(r.中位最终紧张度.standard_error)
      .not.toBeCloseTo(r.最终紧张度.standard_error, 10);
  });

  it('汇总时 null 最终紧张度被排除，而不是当作 0', () => {
    const r = 汇总模拟([
      { 结局: '冲突升级', 最终紧张度: null, 峰值紧张度: 10, 回合数: 10, 升级回合比例: 0 },
      { 结局: '妥协降级', 最终紧张度: 10, 峰值紧张度: 10, 回合数: 10, 升级回合比例: 0 },
    ]);
    expect(r.最终紧张度.n).toBe(1);
    expect(r.最终紧张度.mean).toBe(10);
  });
});

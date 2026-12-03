import { describe, it, expect } from 'vitest';
import {
  测试类型贝叶斯方向,
  汇总测试方向,
} from '../../src/bayesian/index.js';

describe('Van Evera tests and Bayesian direction', () => {
  it('treats a failed hoop test as strong evidence against the hypothesis', () => {
    const r = 测试类型贝叶斯方向('hoop', 'fail');
    expect(r.可用).toBe(true);
    expect(r.更新方向).toBe('strong_against');
    expect(r.p_e_given_h_constraint).toBe('low');
    expect(r.numeric_probability_assigned).toBe(false);
  });

  it('treats a passed hoop test as weak support only', () => {
    const r = 测试类型贝叶斯方向('hoop', 'pass');
    expect(r.更新方向).toBe('weak_support');
    expect(r.p_e_given_not_h_constraint).toBe('not_constrained_low');
  });

  it('treats a passed smoking-gun test as strong support', () => {
    const r = 测试类型贝叶斯方向('smoking_gun', 'pass');
    expect(r.更新方向).toBe('strong_support');
    expect(r.p_e_given_not_h_constraint).toBe('low');
  });

  it('treats a failed smoking-gun test as weak evidence only', () => {
    const r = 测试类型贝叶斯方向('smoking_gun', 'fail');
    expect(r.更新方向).toBe('weak_against');
  });

  it('treats a doubly decisive test as decisive in both directions', () => {
    expect(测试类型贝叶斯方向('doubly_decisive', 'pass').更新方向).toBe('decisive_support');
    expect(测试类型贝叶斯方向('doubly_decisive', 'fail').更新方向).toBe('decisive_against');
  });

  it('keeps straw-in-the-wind evidence weak in both directions', () => {
    expect(测试类型贝叶斯方向('straw', 'pass').更新方向).toBe('weak_support');
    expect(测试类型贝叶斯方向('straw', 'fail').更新方向).toBe('weak_against');
  });

  it('does not assign numeric probabilities to test types', () => {
    const r = 测试类型贝叶斯方向('hoop', 'pass');
    expect(r.numeric_probability_assigned).toBe(false);
    expect(r.p_e_given_h_constraint).toBe('high');
    expect(r.边界).toMatch(/does not supply/);
  });

  it('rejects an unknown test type', () => {
    const r = 测试类型贝叶斯方向('made_up', 'pass');
    expect(r.可用).toBe(false);
    expect(r.错误).toBeTruthy();
  });

  it('summarizes coded tests without producing a posterior', () => {
    const r = 汇总测试方向([
      { id: 'E1', 标题: 'Cable', 检验类型: 'hoop', 检验结果: 'fail' },
      { id: 'E2', 标题: 'Memo', 检验类型: 'smoking_gun', 检验结果: 'pass' },
    ]);
    expect(r.行).toHaveLength(2);
    expect(r.行[0].更新方向).toBe('strong_against');
    expect(r.说明).toMatch(/does not compute a posterior/);
  });
});

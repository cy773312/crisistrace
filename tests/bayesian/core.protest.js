import { describe, it, expect } from 'vitest';
import {
  计算似然比,
  计算对数似然比,
  计算成对后验概率,
  计算先验比值,
  计算后验比值,
  计算边缘似然,
  归一化对数权重,
  对数求和指数,
  计算贝叶斯因子,
  解释贝叶斯因子,
  由贝叶斯因子得后验概率,
} from '../../src/bayesian/index.js';

describe('Bayesian numeric primitives', () => {
  it('computes a simple likelihood ratio', () => {
    expect(计算似然比(0.8, 0.2)).toEqual({ 似然比: 4, 错误: null });
    expect(计算似然比(0.5, 0)).toEqual({ 似然比: Infinity, 错误: null });
    expect(计算似然比(0, 0).似然比).toBeNull();
  });

  it('computes log likelihood ratios without losing zero', () => {
    expect(计算对数似然比(0.8, 0.2).对数似然比).toBeCloseTo(Math.log(4), 12);
    expect(计算对数似然比(0, 0.2).对数似然比).toBe(-Infinity);
  });

  it('converts prior odds, posterior odds, and posterior probability', () => {
    expect(计算先验比值(0.5).先验比值).toBeCloseTo(1, 12);
    const priorOdds = 计算先验比值(0.3).先验比值;
    expect(priorOdds).toBeCloseTo(0.3 / 0.7, 12);
    const postOdds = 计算后验比值(priorOdds, 4).后验比值;
    expect(postOdds).toBeCloseTo((0.3 / 0.7) * 4, 12);
    const post = 计算成对后验概率(0.3, 4);
    expect(post.后验).toBeCloseTo(0.24 / 0.38, 12);
  });

  it('computes the marginal likelihood of a proper two-hypothesis partition', () => {
    const r = 计算边缘似然([
      { hypothesis_id: 'H1', prior_probability: 0.5, p_e_given_h: 0.8 },
      { hypothesis_id: 'H2', prior_probability: 0.5, p_e_given_h: 0.2 },
    ]);
    expect(r.错误).toEqual([]);
    expect(r.边缘似然).toBeCloseTo(0.5, 12);
  });

  it('rejects a marginal likelihood when priors do not sum to 1', () => {
    const r = 计算边缘似然([
      { hypothesis_id: 'H1', prior_probability: 0.7, p_e_given_h: 0.8 },
      { hypothesis_id: 'H2', prior_probability: 0.7, p_e_given_h: 0.2 },
    ]);
    expect(r.边缘似然).toBeNull();
    expect(r.错误[0]).toMatch(/sum to 1/);
  });

  it('normalizes extreme log weights without underflow', () => {
    const r = 归一化对数权重([Math.log(1e-300), Math.log(1e-300)]);
    expect(r.错误).toEqual([]);
    expect(r.概率[0]).toBeCloseTo(0.5, 12);
    expect(r.概率[1]).toBeCloseTo(0.5, 12);
  });

  it('returns an error when every log weight is negative infinity', () => {
    const r = 归一化对数权重([-Infinity, -Infinity]);
    expect(r.概率).toEqual([]);
    expect(r.错误.length).toBe(1);
  });

  it('returns an error for positive infinity', () => {
    const r = 归一化对数权重([Infinity, 0]);
    expect(r.概率).toEqual([]);
    expect(r.错误.length).toBe(1);
  });

  it('log-sum-exp is stable for very different magnitudes', () => {
    expect(对数求和指数([1000, 999])).toBeCloseTo(1000 + Math.log1p(Math.exp(-1)), 10);
  });

  it('computes a simple Bayes factor and its descriptive band', () => {
    const bf = 计算贝叶斯因子({ pEgivenH1: 0.8, pEgivenH2: 0.2 });
    expect(bf.贝叶斯因子).toBeCloseTo(4, 12);
    const label = 解释贝叶斯因子(bf.贝叶斯因子);
    expect(label.方向).toBe('favors_H1');
    expect(label.强度).toBe('moderate');
    expect(解释贝叶斯因子(1).方向).toBe('neutral');
    expect(解释贝叶斯因子(0.05).方向).toBe('favors_H2');
    expect(解释贝叶斯因子(0.05).强度).toBe('strong');
  });

  it('converts a Bayes factor and priors into two-model posterior probabilities', () => {
    const r = 由贝叶斯因子得后验概率({ 贝叶斯因子: 4, 先验1: 0.5, 先验2: 0.5 });
    expect(r.错误).toBeNull();
    expect(r.后验1).toBeCloseTo(0.8, 12);
    expect(r.后验2).toBeCloseTo(0.2, 12);
  });

  it('converts an infinite Bayes factor into a decisive posterior', () => {
    const r = 由贝叶斯因子得后验概率({ 贝叶斯因子: Infinity, 先验1: 0.5, 先验2: 0.5 });
    expect(r.错误).toBeNull();
    expect(r.后验1).toBe(1);
    expect(r.后验2).toBe(0);
  });

  it('rejects two-model priors that do not sum to 1', () => {
    const r = 由贝叶斯因子得后验概率({ 贝叶斯因子: 4, 先验1: 0.6, 先验2: 0.6 });
    expect(r.后验1).toBeNull();
    expect(r.错误).toMatch(/sum to 1/);
  });

  it('rejects invalid probability inputs instead of clipping them', () => {
    expect(计算似然比(1.2, 0.2).错误).toBeTruthy();
    expect(计算似然比(Number.NaN, 0.2).错误).toBeTruthy();
    expect(计算成对后验概率(0, 4).后验).toBeNull();
    expect(计算成对后验概率(0.5, -1).后验).toBeNull();
  });
});

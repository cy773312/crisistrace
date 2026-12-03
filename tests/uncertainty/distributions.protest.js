import { describe, it, expect } from 'vitest';
import { 创建随机数 } from '../../src/logic/rng.js';
import {
  正态CDF,
  正态分位数,
  均匀抽样,
  截断正态抽样,
  截断正态矩,
  Beta抽样,
  Beta矩,
  加权抽样,
} from '../../src/monte_carlo/distributions.js';

describe('分布 · 正态 CDF/分位数', () => {
  it('标准正态 CDF 与分位数互为逆函数', () => {
    expect(正态CDF(0)).toBeCloseTo(0.5, 8);
    expect(正态分位数(0.5)).toBeCloseTo(0, 8);
    expect(正态CDF(1.959963984540054)).toBeCloseTo(0.975, 6);
    expect(正态分位数(0.975)).toBeCloseTo(1.959963984540054, 5);
    for (const p of [0.01, 0.1, 0.3, 0.7, 0.9, 0.99]) {
      expect(正态CDF(正态分位数(p))).toBeCloseTo(p, 7);
    }
  });
});

describe('分布 · 截断正态', () => {
  it('样本始终在边界内，且不在边界堆积', () => {
    const rand = 创建随机数(22);
    let 在边界 = 0;
    for (let i = 0; i < 5000; i += 1) {
      const x = 截断正态抽样(rand, 0, 1, -1, 1);
      expect(x).toBeGreaterThanOrEqual(-1);
      expect(x).toBeLessThanOrEqual(1);
      if (x === -1 || x === 1) 在边界 += 1;
    }
    expect(在边界).toBe(0);
  });

  it('大样本均值接近理论截断正态均值', () => {
    const rand = 创建随机数(7);
    const n = 20000;
    let sum = 0;
    for (let i = 0; i < n; i += 1) sum += 截断正态抽样(rand, 0, 1, -1, 1);
    const 理论 = 截断正态矩(0, 1, -1, 1).均值;
    expect(sum / n).toBeCloseTo(理论, 2);
  });

  it('标准差为 0 时返回边界内的均值', () => {
    expect(截断正态抽样(创建随机数(1), 0.5, 0, 0, 1)).toBe(0.5);
  });
});

describe('分布 · Beta 与均匀', () => {
  it('Beta 大样本均值/方差接近理论值', () => {
    const rand = 创建随机数(22);
    const n = 20000;
    const 值 = [];
    for (let i = 0; i < n; i += 1) 值.push(Beta抽样(rand, 2, 5, 0, 1));
    const 均值 = 值.reduce((a, b) => a + b, 0) / n;
    const 方差 = 值.reduce((a, b) => a + (b - 均值) ** 2, 0) / (n - 1);
    const 理论 = Beta矩(2, 5);
    expect(均值).toBeCloseTo(理论.均值, 2);
    expect(方差).toBeCloseTo(理论.方差, 3);
  });

  it('均匀抽样落在边界内', () => {
    const rand = 创建随机数(22);
    for (let i = 0; i < 1000; i += 1) {
      const x = 均匀抽样(rand, 2, 5);
      expect(x).toBeGreaterThanOrEqual(2);
      expect(x).toBeLessThan(5);
    }
  });

  it('加权抽样频率接近权重', () => {
    const rand = 创建随机数(22);
    const 计数 = [0, 0, 0];
    for (let i = 0; i < 10000; i += 1) 计数[加权抽样(rand, [0.2, 0.3, 0.5])] += 1;
    expect(计数[0] / 10000).toBeCloseTo(0.2, 2);
    expect(计数[1] / 10000).toBeCloseTo(0.3, 2);
    expect(计数[2] / 10000).toBeCloseTo(0.5, 2);
  });
});

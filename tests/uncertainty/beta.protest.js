import { describe, it, expect } from 'vitest';
import { 创建随机数 } from '../../src/logic/rng.js';
import {
  正则化不完全Beta,
  BetaCDF,
  Beta分位数,
  Beta逆变换抽样,
  Beta分布矩,
} from '../../src/monte_carlo/beta.js';

function 样本矩(样本) {
  const n = 样本.length;
  const 均值 = 样本.reduce((a, b) => a + b, 0) / n;
  const 方差 = 样本.reduce((a, b) => a + (b - 均值) ** 2, 0) / (n - 1);
  return { 均值, 方差 };
}

describe('Beta · 正则化不完全 Beta 与 CDF', () => {
  it('Beta(2,5) 在已知点上的 CDF 正确', () => {
    // 解析积分：F(x) = 30·(x²/2 - 4x³/3 + 1.5x⁴ - 0.8x⁵ + x⁶/6)
    expect(BetaCDF(0.2, 2, 5)).toBeCloseTo(0.34464, 8);
    expect(BetaCDF(0.5, 2, 5)).toBeCloseTo(0.890625, 8);
  });

  it('端点与非法输入', () => {
    expect(正则化不完全Beta(0, 2, 5)).toBe(0);
    expect(正则化不完全Beta(-0.3, 2, 5)).toBe(0);
    expect(正则化不完全Beta(1, 2, 5)).toBe(1);
    expect(正则化不完全Beta(1.2, 2, 5)).toBe(1);
    expect(Number.isNaN(正则化不完全Beta(0.5, 0, 5))).toBe(true);
    expect(Number.isNaN(正则化不完全Beta(0.5, 2, -1))).toBe(true);
    expect(Number.isNaN(正则化不完全Beta(0.5, NaN, 5))).toBe(true);
    expect(Number.isNaN(正则化不完全Beta(NaN, 2, 5))).toBe(true);
  });
});

describe('Beta · 分位数与逆变换抽样', () => {
  it('Beta(2,5) CDF 与分位数互为逆函数（1e-8）', () => {
    for (const p of [0.001, 0.01, 0.1, 0.3, 0.5, 0.7, 0.9, 0.99, 0.999]) {
      const x = Beta分位数(p, 2, 5);
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(1);
      expect(BetaCDF(x, 2, 5)).toBeCloseTo(p, 8);
    }
  });

  it('分位数端点与非法概率', () => {
    expect(Beta分位数(0, 2, 5)).toBe(0);
    expect(Beta分位数(1, 2, 5)).toBe(1);
    expect(Number.isNaN(Beta分位数(-0.1, 2, 5))).toBe(true);
    expect(Number.isNaN(Beta分位数(1.1, 2, 5))).toBe(true);
    expect(Number.isNaN(Beta分位数(0.5, 0, 5))).toBe(true);
  });

  it('Beta(0.5,0.5) 为反正弦分布：对称且中位数为 0.5', () => {
    for (const x of [0.01, 0.1, 0.25, 0.5, 0.75, 0.9, 0.99]) {
      const 左 = BetaCDF(x, 0.5, 0.5);
      const 右 = BetaCDF(1 - x, 0.5, 0.5);
      expect(左 + 右).toBeCloseTo(1, 10);
      expect(左).toBeCloseTo((2 / Math.PI) * Math.asin(Math.sqrt(x)), 8);
    }
    expect(Beta分位数(0.5, 0.5, 0.5)).toBeCloseTo(0.5, 10);
    // 反正弦分布分位数：x = sin(πp/2)²。
    expect(Beta分位数(0.25, 0.5, 0.5)).toBeCloseTo(Math.sin(Math.PI / 8) ** 2, 8);
  });

  it('极端参数不产生 NaN 且保持在 [0,1]', () => {
    for (const [a, b] of [[0.1, 0.1], [50, 50]]) {
      for (const x of [0.001, 0.01, 0.1, 0.5, 0.9, 0.99, 0.999]) {
        const cdf = BetaCDF(x, a, b);
        expect(Number.isFinite(cdf)).toBe(true);
        expect(cdf).toBeGreaterThanOrEqual(0);
        expect(cdf).toBeLessThanOrEqual(1);
        const q = Beta分位数(cdf, a, b);
        expect(Number.isFinite(q)).toBe(true);
        expect(q).toBeGreaterThanOrEqual(0);
        expect(q).toBeLessThanOrEqual(1);
      }
    }
    expect(BetaCDF(0.5, 50, 50)).toBeCloseTo(0.5, 8);
    expect(Beta分位数(0.5, 50, 50)).toBeCloseTo(0.5, 8);
  });

  it('逆变换抽样大样本均值/方差接近解析值', () => {
    const rand = 创建随机数(2024);
    const n = 20000;
    const 样本 = [];
    for (let i = 0; i < n; i += 1) 样本.push(Beta逆变换抽样(rand, 2, 5, 0, 1));

    for (const 值 of 样本) {
      expect(Number.isFinite(值)).toBe(true);
      expect(值).toBeGreaterThanOrEqual(0);
      expect(值).toBeLessThanOrEqual(1);
    }
    const 理论 = Beta分布矩(2, 5);
    expect(理论.均值).toBeCloseTo(2 / 7, 12);
    expect(理论.方差).toBeCloseTo(10 / 392, 12);
    const { 均值, 方差 } = 样本矩(样本);
    expect(均值).toBeCloseTo(理论.均值, 2);
    expect(方差).toBeCloseTo(理论.方差, 2);
  });

  it('逆变换抽样线性映射到 [lower, upper]', () => {
    const rand = 创建随机数(77);
    for (let i = 0; i < 500; i += 1) {
      const x = Beta逆变换抽样(rand, 2, 5, 2, 5);
      expect(x).toBeGreaterThanOrEqual(2);
      expect(x).toBeLessThanOrEqual(5);
    }
  });

  it('逆变换抽样非法参数返回 NaN', () => {
    const rand = 创建随机数(1);
    expect(Number.isNaN(Beta逆变换抽样(rand, 0, 1))).toBe(true);
    expect(Number.isNaN(Beta逆变换抽样(rand, 2, -1))).toBe(true);
    expect(Number.isNaN(Beta逆变换抽样(rand, 2, 5, 0, Infinity))).toBe(true);
    expect(Number.isNaN(Beta逆变换抽样(null, 2, 5))).toBe(true);
  });
});

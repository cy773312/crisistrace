import { describe, it, expect } from 'vitest';
import { 创建随机数 } from '../../src/logic/rng.js';
import { 正态分位数 } from '../../src/monte_carlo/distributions.js';
import {
  Cholesky,
  校验相关矩阵,
  构建相关矩阵,
  高斯Copula抽样,
} from '../../src/monte_carlo/copula.js';

function 皮尔逊相关(xs, ys) {
  const n = xs.length;
  const 均值x = xs.reduce((a, b) => a + b, 0) / n;
  const 均值y = ys.reduce((a, b) => a + b, 0) / n;
  let 协方差 = 0;
  let 方差x = 0;
  let 方差y = 0;
  for (let i = 0; i < n; i += 1) {
    const dx = xs[i] - 均值x;
    const dy = ys[i] - 均值y;
    协方差 += dx * dy;
    方差x += dx * dx;
    方差y += dy * dy;
  }
  if (方差x <= 0 || 方差y <= 0) return NaN;
  return 协方差 / Math.sqrt(方差x * 方差y);
}

const 正态边缘 = (name) => ({ name, ppf: (u) => 正态分位数(u) });

describe('Copula · Cholesky 与相关矩阵校验', () => {
  it('Cholesky 分解重构原矩阵（1e-10）', () => {
    const 矩阵 = [
      [1, 0.3, 0.2],
      [0.3, 1, 0.5],
      [0.2, 0.5, 1],
    ];
    const 结果 = Cholesky(矩阵);
    expect(结果.ok).toBe(true);
    expect(结果.L.length).toBe(3);
    for (let i = 0; i < 3; i += 1) {
      for (let j = 0; j < 3; j += 1) {
        let 重构 = 0;
        for (let k = 0; k < 3; k += 1) 重构 += 结果.L[i][k] * 结果.L[j][k];
        expect(重构).toBeCloseTo(矩阵[i][j], 10);
      }
      // 下三角性。
      for (let j = i + 1; j < 3; j += 1) expect(结果.L[i][j]).toBe(0);
    }
  });

  it('非正定矩阵被拒绝', () => {
    const 奇异 = Cholesky([
      [1, 1],
      [1, 1],
    ]);
    expect(奇异.ok).toBe(false);
    expect(奇异.errors.length).toBeGreaterThan(0);

    const 校验 = 校验相关矩阵([
      [1, 1],
      [1, 1],
    ]);
    expect(校验.ok).toBe(false);
    expect(校验.cholesky).toBe(null);

    const 越界 = 校验相关矩阵([
      [1, 1.2],
      [1.2, 1],
    ]);
    expect(越界.ok).toBe(false);
  });

  it('接受合法相关矩阵并拒绝不对称/对角非 1 的矩阵', () => {
    const 合法 = 校验相关矩阵(
      [
        [1, 0.8],
        [0.8, 1],
      ],
      ['甲', '乙'],
    );
    expect(合法.ok).toBe(true);
    expect(合法.cholesky[1][0]).toBeCloseTo(0.8, 12);

    const 不对称 = 校验相关矩阵([
      [1, 0.8],
      [0.5, 1],
    ]);
    expect(不对称.ok).toBe(false);

    const 对角 = 校验相关矩阵([
      [2, 0],
      [0, 1],
    ]);
    expect(对角.ok).toBe(false);
  });

  it('构建相关矩阵辅助函数', () => {
    const 矩阵 = 构建相关矩阵(['甲', '乙'], [{ from: '甲', to: '乙', r: 0.8 }]);
    expect(矩阵[0][0]).toBe(1);
    expect(矩阵[1][1]).toBe(1);
    expect(矩阵[0][1]).toBeCloseTo(0.8, 12);
    expect(矩阵[1][0]).toBeCloseTo(0.8, 12);
  });
});

describe('Copula · 抽样', () => {
  it('单位相关矩阵产生近似独立的抽样', () => {
    const rand = 创建随机数(4242);
    const marginals = [正态边缘('甲'), 正态边缘('乙')];
    const 相关 = [
      [1, 0],
      [0, 1],
    ];
    const n = 20000;
    const xs = [];
    const ys = [];
    for (let i = 0; i < n; i += 1) {
      const 结果 = 高斯Copula抽样(rand, marginals, 相关);
      expect(结果.ok).toBe(true);
      expect(结果.values.length).toBe(2);
      expect(结果.uniforms.length).toBe(2);
      xs.push(结果.values[0].value);
      ys.push(结果.values[1].value);
    }
    expect(Math.abs(皮尔逊相关(xs, ys))).toBeLessThan(0.03);
    const 均值x = xs.reduce((a, b) => a + b, 0) / n;
    const 均值y = ys.reduce((a, b) => a + b, 0) / n;
    expect(均值x).toBeCloseTo(0, 1);
    expect(均值y).toBeCloseTo(0, 1);
  });

  it('2×2 相关 0.8 的经验 Pearson 相关接近 0.8', () => {
    const rand = 创建随机数(12345);
    const marginals = [正态边缘('甲'), 正态边缘('乙')];
    const 相关 = [
      [1, 0.8],
      [0.8, 1],
    ];
    const n = 20000;
    const xs = [];
    const ys = [];
    for (let i = 0; i < n; i += 1) {
      const 结果 = 高斯Copula抽样(rand, marginals, 相关);
      expect(结果.ok).toBe(true);
      xs.push(结果.values[0].value);
      ys.push(结果.values[1].value);
    }
    expect(皮尔逊相关(xs, ys)).toBeCloseTo(0.8, 2);
  });

  it('各边缘分布的 ppf 被正确应用', () => {
    const rand = 创建随机数(99);
    const marginals = [
      { name: '均匀', ppf: (u) => u },
      正态边缘('正态'),
    ];
    const 相关 = [
      [1, 0],
      [0, 1],
    ];
    const n = 10000;
    const 均匀值 = [];
    const 正态值 = [];
    let 正态越界数 = 0;
    for (let i = 0; i < n; i += 1) {
      const 结果 = 高斯Copula抽样(rand, marginals, 相关);
      expect(结果.ok).toBe(true);
      expect(结果.values[0].name).toBe('均匀');
      expect(结果.values[1].name).toBe('正态');
      expect(结果.values[0].value).toBeGreaterThanOrEqual(0);
      expect(结果.values[0].value).toBeLessThanOrEqual(1);
      均匀值.push(结果.values[0].value);
      正态值.push(结果.values[1].value);
      if (结果.values[1].value < 0 || 结果.values[1].value > 1) 正态越界数 += 1;
    }
    expect(正态越界数).toBeGreaterThan(0);
    const 正态均值 = 正态值.reduce((a, b) => a + b, 0) / n;
    expect(正态均值).toBeCloseTo(0, 1);
    // 单位相关下均匀边缘应接近 U(0,1)。
    const 均匀均值 = 均匀值.reduce((a, b) => a + b, 0) / n;
    expect(均匀均值).toBeCloseTo(0.5, 1);
  });

  it('相同种子完全可复现', () => {
    const marginals = [正态边缘('甲'), 正态边缘('乙')];
    const 相关 = [
      [1, 0.5],
      [0.5, 1],
    ];
    const 第一次 = [];
    const 第二次 = [];
    const randA = 创建随机数(31415);
    const randB = 创建随机数(31415);
    for (let i = 0; i < 100; i += 1) {
      第一次.push(高斯Copula抽样(randA, marginals, 相关));
      第二次.push(高斯Copula抽样(randB, marginals, 相关));
    }
    expect(第二次).toEqual(第一次);
  });

  it('拒绝维数不匹配、非正定与非法 ppf', () => {
    const rand = 创建随机数(7);
    const marginals = [正态边缘('甲'), 正态边缘('乙')];

    const 维数 = 高斯Copula抽样(rand, marginals, [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ]);
    expect(维数.ok).toBe(false);

    const 非正定 = 高斯Copula抽样(rand, marginals, [
      [1, 1],
      [1, 1],
    ]);
    expect(非正定.ok).toBe(false);

    const 无ppf = 高斯Copula抽样(rand, [{ name: '缺失' }, 正态边缘('乙')], [
      [1, 0],
      [0, 1],
    ]);
    expect(无ppf.ok).toBe(false);

    const 非有限 = 高斯Copula抽样(
      rand,
      [{ name: '坏', ppf: () => NaN }, 正态边缘('乙')],
      [
        [1, 0],
        [0, 1],
      ],
    );
    expect(非有限.ok).toBe(false);
    expect(非有限.values.length).toBe(0);
  });
});

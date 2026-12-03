import { describe, it, expect } from 'vitest';
import { 运行MCMC, 评估MCMC可行性, MCMC引擎schema } from '../../src/monte_carlo/mcmc.js';

/**
 * 合成验证测试（SYNTHETIC ONLY）
 *
 * 这些测试只验证通用 MCMC 引擎的数值正确性与诊断行为。
 * 目标分布是人工构造的正态分布，不对应任何经验数据、国际危机事件或现实概率。
 */

function 标准正态对数后验(theta) {
  return -0.5 * theta[0] * theta[0];
}

describe('通用 MCMC 引擎 · 一维标准正态（合成）', () => {
  const 结果 = 运行MCMC({
    logPosterior: 标准正态对数后验,
    initial: 0,
    parameterNames: ['x'],
    proposalScale: 1,
    chains: 4,
    iterations: 8000,
    burnIn: 2000,
    thin: 1,
    seed: 20261030,
  });

  it('返回完整 schema 与完成状态', () => {
    expect(结果.ok).toBe(true);
    expect(结果.schema).toBe(MCMC引擎schema);
    expect(结果.status).toBe('COMPLETED');
    expect(结果.names).toEqual(['x']);
    expect(结果.chains).toBe(4);
    expect(结果.samples.length).toBe(4 * 6000);
    expect(结果.per_chain).toHaveLength(4);
    for (const 链 of 结果.per_chain) {
      expect(链.samples).toHaveLength(6000);
      expect(链.acceptance).toBeGreaterThan(0.05);
      expect(链.acceptance).toBeLessThan(0.8);
    }
  });

  it('后验均值、标准差与 R-hat 接近合成真值', () => {
    const [后验] = 结果.posterior;
    expect(后验.name).toBe('x');
    expect(后验.mean).toBeGreaterThan(-0.1);
    expect(后验.mean).toBeLessThan(0.1);
    expect(后验.sd).toBeGreaterThan(0.85);
    expect(后验.sd).toBeLessThan(1.15);
    expect(后验.median).toBeGreaterThan(-0.1);
    expect(后验.median).toBeLessThan(0.1);
    expect(后验.q025).toBeLessThan(0);
    expect(后验.q975).toBeGreaterThan(0);
    expect(结果.rhat[0]).toBeLessThan(1.05);
    expect(结果.ess[0]).toBeGreaterThan(400);
  });

  it('接受率诊断是逐链数组且无收敛警告', () => {
    expect(结果.acceptance).toHaveLength(4);
    expect(结果.acceptance.every((a) => a > 0.05 && a < 0.8)).toBe(true);
    expect(结果.warnings.filter((w) => w.includes('接受率'))).toHaveLength(0);
    expect(结果.warnings.filter((w) => w.includes('R-hat'))).toHaveLength(0);
    expect(结果.warnings.filter((w) => w.includes('ESS'))).toHaveLength(0);
  });

  it('每条链都有轨迹摘要与逐链样本', () => {
    for (const 链 of 结果.per_chain) {
      expect(链.trace.min).toHaveLength(1);
      expect(链.trace.max).toHaveLength(1);
      expect(链.trace.mean).toHaveLength(1);
      expect(链.trace.min[0]).toBeLessThan(链.trace.max[0]);
      expect(链.n_samples).toBe(6000);
    }
  });
});

describe('通用 MCMC 引擎 · 二维相关正态（合成）', () => {
  const 均值 = [1, -2];
  const 协方差 = [
    [1, 0.6],
    [0.6, 2],
  ];
  const 行列式 = 协方差[0][0] * 协方差[1][1] - 协方差[0][1] * 协方差[1][0];
  const 精度 = [
    [协方差[1][1] / 行列式, -协方差[0][1] / 行列式],
    [-协方差[1][0] / 行列式, 协方差[0][0] / 行列式],
  ];

  function 相关正态对数后验(theta) {
    const d0 = theta[0] - 均值[0];
    const d1 = theta[1] - 均值[1];
    const 二次型 = d0 * (精度[0][0] * d0 + 精度[0][1] * d1)
      + d1 * (精度[1][0] * d0 + 精度[1][1] * d1);
    return -0.5 * 二次型;
  }

  const 结果 = 运行MCMC({
    logPosterior: 相关正态对数后验,
    initial: [均值[0], 均值[1]],
    parameterNames: ['x1', 'x2'],
    proposalScale: [1.5, 2.0],
    chains: 4,
    iterations: 6000,
    burnIn: 1500,
    thin: 1,
    seed: 778899,
  });

  it('后验均值接近合成真值', () => {
    expect(结果.ok).toBe(true);
    expect(结果.posterior[0].mean).toBeCloseTo(均值[0], 1);
    expect(结果.posterior[1].mean).toBeCloseTo(均值[1], 1);
    expect(Math.abs(结果.posterior[0].mean - 均值[0])).toBeLessThan(0.2);
    expect(Math.abs(结果.posterior[1].mean - 均值[1])).toBeLessThan(0.25);
  });

  it('保留正相关方向', () => {
    const 池化 = 结果.samples;
    const x1 = 池化.map((p) => p[0]);
    const x2 = 池化.map((p) => p[1]);
    const m1 = x1.reduce((a, b) => a + b, 0) / x1.length;
    const m2 = x2.reduce((a, b) => a + b, 0) / x2.length;
    let 协方差样本 = 0;
    let 方差1 = 0;
    let 方差2 = 0;
    for (let i = 0; i < 池化.length; i++) {
      const d1 = x1[i] - m1;
      const d2 = x2[i] - m2;
      协方差样本 += d1 * d2;
      方差1 += d1 * d1;
      方差2 += d2 * d2;
    }
    const 相关系数 = 协方差样本 / Math.sqrt(方差1 * 方差2);
    expect(相关系数).toBeGreaterThan(0.2);
    expect(相关系数).toBeLessThan(0.7);
  });

  it('R-hat 与 ESS 可用且无强警告', () => {
    expect(结果.rhat.every((r) => r !== null && r < 1.1)).toBe(true);
    expect(结果.ess.every((e) => e !== null && e > 400)).toBe(true);
  });
});

describe('通用 MCMC 引擎 · 种子与可复现性', () => {
  function 配置(seed) {
    return {
      logPosterior: 标准正态对数后验,
      initial: 0,
      parameterNames: ['x'],
      proposalScale: 1,
      chains: 4,
      iterations: 4000,
      burnIn: 1000,
      seed,
    };
  }

  it('同一种子完全可复现', () => {
    const a = 运行MCMC(配置(424242));
    const b = 运行MCMC(配置(424242));
    expect(a.posterior).toEqual(b.posterior);
    expect(a.rhat).toEqual(b.rhat);
    expect(a.ess).toEqual(b.ess);
    expect(a.acceptance).toEqual(b.acceptance);
    expect(a.samples.slice(0, 20)).toEqual(b.samples.slice(0, 20));
  });

  it('不同种子改变抽样，但后验摘要仍然接近', () => {
    const a = 运行MCMC(配置(1001));
    const b = 运行MCMC(配置(2002));
    expect(a.samples[0]).not.toEqual(b.samples[0]);
    expect(Math.abs(a.posterior[0].mean - b.posterior[0].mean)).toBeLessThan(0.2);
    expect(Math.abs(a.posterior[0].sd - b.posterior[0].sd)).toBeLessThan(0.15);
  });
});

describe('通用 MCMC 引擎 · 输入校验', () => {
  it('缺少 logPosterior 时拒绝运行', () => {
    const r = 运行MCMC({ initial: 0, proposalScale: 1 });
    expect(r.ok).toBe(false);
    expect(Array.isArray(r.errors)).toBe(true);
    expect(r.errors.join(' ')).toContain('logPosterior');
  });

  it('logPosterior 不是函数时拒绝运行', () => {
    const r = 运行MCMC({ logPosterior: 42, initial: 0, proposalScale: 1 });
    expect(r.ok).toBe(false);
    expect(r.errors.join(' ')).toContain('logPosterior');
  });

  it('初始点含 NaN 时拒绝运行', () => {
    const r = 运行MCMC({
      logPosterior: 标准正态对数后验,
      initial: [NaN],
      proposalScale: 1,
    });
    expect(r.ok).toBe(false);
    expect(r.errors.join(' ')).toContain('initial');
  });

  it('初始点对数后验非有限时 ok 为 false', () => {
    const r = 运行MCMC({
      logPosterior: () => -Infinity,
      initial: 0,
      proposalScale: 1,
    });
    expect(r.ok).toBe(false);
    expect(r.errors.join(' ')).toContain('不是有限数');
  });

  it('proposalScale 非正数时拒绝运行', () => {
    const r = 运行MCMC({
      logPosterior: 标准正态对数后验,
      initial: 0,
      proposalScale: 0,
    });
    expect(r.ok).toBe(false);
    expect(r.errors.join(' ')).toContain('proposalScale');
  });

  it('burnIn 不小于 iterations 时拒绝运行', () => {
    const r = 运行MCMC({
      logPosterior: 标准正态对数后验,
      initial: 0,
      proposalScale: 1,
      iterations: 100,
      burnIn: 100,
    });
    expect(r.ok).toBe(false);
    expect(r.errors.join(' ')).toContain('burnIn');
  });
});

describe('通用 MCMC 引擎 · 接受率警告路径', () => {
  function 运行(scale) {
    return 运行MCMC({
      logPosterior: 标准正态对数后验,
      initial: 0,
      parameterNames: ['x'],
      proposalScale: scale,
      chains: 2,
      iterations: 2000,
      burnIn: 500,
      seed: 5150,
      targetAcceptance: [0.2, 0.6],
    });
  }

  it('步长过小时报告高接受率警告但不崩溃', () => {
    const r = 运行(0.0001);
    expect(r.ok).toBe(true);
    expect(r.status).toBe('COMPLETED');
    expect(r.acceptance.every((a) => a > 0.8)).toBe(true);
    expect(r.warnings.some((w) => w.includes('接受率') && w.includes('高于'))).toBe(true);
  });

  it('步长过大时报告低接受率警告但不崩溃', () => {
    const r = 运行(100);
    expect(r.ok).toBe(true);
    expect(r.status).toBe('COMPLETED');
    expect(r.acceptance.every((a) => a < 0.05)).toBe(true);
    expect(r.warnings.some((w) => w.includes('接受率') && w.includes('低于'))).toBe(true);
    // 所有提议几乎都被拒绝时链内方差为 0，R-hat 可为 null，但不得抛错。
    expect(r.rhat).toHaveLength(1);
  });
});

describe('MCMC 可行性评估保持默认行为', () => {
  it('默认仍为 MCMC_NOT_REQUIRED', () => {
    const r = 评估MCMC可行性();
    expect(r.status).toBe('MCMC_NOT_REQUIRED');
    expect(r.feasible_in_principle).toBe(false);
  });
});

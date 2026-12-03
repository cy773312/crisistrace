import { describe, it, expect } from 'vitest';
import { 运行校准 } from '../../src/monte_carlo/calibration.js';
import { 创建随机数 } from '../../src/logic/rng.js';

/**
 * 这些测试全部是合成（synthetic）软件行为测试。
 * 它们不构成经验校准或经验验证，也不检验现实国际关系数据。
 */

function 取值(values, key) {
  return values.find((v) => v.key === key)?.value;
}

function 线性配置(覆盖 = {}) {
  const simulate = (values) => {
    const a = 取值(values, 'a');
    const b = 取值(values, 'b');
    // 第二个目标 a_value 使 (a, b) 可识别；只有一个目标 y 时存在无穷多解。
    return { metrics: { y: 2 * a + b, a_value: a } };
  };
  return {
    parameters: [
      { key: 'a', lower: 0, upper: 5 },
      { key: 'b', lower: 0, upper: 5 },
    ],
    simulate,
    targets: [
      { name: 'y', value: 5, weight: 1 },
      { name: 'a_value', value: 2, weight: 1 },
    ],
    method: 'both',
    budget: 400,
    seed: 12345,
    targetTolerance: 1e-4,
    parameterTolerance: 0.002,
    ...覆盖,
  };
}

describe('校准 · 合成线性模型', () => {
  it('恢复 y = 2a + b 的参数（a=2, b=1）', () => {
    const r = 运行校准(线性配置());
    expect(r.ok).toBe(true);
    expect(r.status).toBe('COMPLETED');
    expect(r.schema).toBe('crisistrace-calibration/v1');
    expect(r.method).toBe('both');
    expect(r.usedEvaluations).toBeLessThanOrEqual(r.budget);
    expect(取值(r.best.values, 'a')).toBeCloseTo(2, 1);
    expect(取值(r.best.values, 'b')).toBeCloseTo(1, 1);
    expect(r.best.metrics.y).toBeCloseTo(5, 1);
    expect(r.best.residuals).toHaveLength(2);
  });

  it('报告研究者提供目标、非因果识别与非经验验证的警告和边界', () => {
    const r = 运行校准(线性配置());
    const 警告 = r.warnings.join(' ');
    expect(警告).toMatch(/researcher/i);
    expect(警告).toMatch(/not causal identification/i);
    expect(警告).toMatch(/not empirical validation/i);
    expect(r.targets.every((t) => t.source === 'researcher_supplied')).toBe(true);
    expect(r.boundary.length).toBeGreaterThan(0);
    expect(r.boundary.join(' ')).toContain('不是因果识别');
    expect(r.boundary.join(' ')).toContain('经验验证');
  });
});

describe('校准 · 合成非线性模型', () => {
  it('恢复 y = a^2 + b 的参数（a=2, b=1）', () => {
    const simulate = (values) => {
      const a = 取值(values, 'a');
      const b = 取值(values, 'b');
      return { metrics: { y: a * a + b, a_value: a } };
    };
    const r = 运行校准({
      parameters: [
        { key: 'a', lower: 0, upper: 5 },
        { key: 'b', lower: 0, upper: 5 },
      ],
      simulate,
      targets: [
        { name: 'y', value: 5, weight: 1 },
        { name: 'a_value', value: 2, weight: 1 },
      ],
      method: 'both',
      budget: 600,
      seed: 9876,
      targetTolerance: 1e-4,
      parameterTolerance: 0.0001,
    });
    expect(r.ok).toBe(true);
    expect(取值(r.best.values, 'a')).toBeCloseTo(2, 1);
    expect(取值(r.best.values, 'b')).toBeCloseTo(1, 1);
    expect(r.best.loss).toBeGreaterThanOrEqual(0);
  });
});

describe('校准 · 含噪模拟与重复种子', () => {
  it('每候选平均 3 个确定性模拟种子，并记录种子', () => {
    const simulate = (values, seed) => {
      const a = 取值(values, 'a');
      const b = 取值(values, 'b');
      const rand = 创建随机数(seed + 17);
      const noise = (rand() * 2 - 1) * 0.05;
      return { metrics: { y: 2 * a + b + noise, a_value: a } };
    };
    const r = 运行校准({
      parameters: [
        { key: 'a', lower: 0, upper: 5 },
        { key: 'b', lower: 0, upper: 5 },
      ],
      simulate,
      targets: [
        { name: 'y', value: 5, weight: 1 },
        { name: 'a_value', value: 2, weight: 1 },
      ],
      method: 'both',
      budget: 500,
      seed: 424242,
      seedsPerCandidate: 3,
      targetTolerance: 0.05,
      parameterTolerance: 0.002,
    });
    expect(r.ok).toBe(true);
    expect(r.seedsPerCandidate).toBe(3);
    expect(r.best.seeds).toHaveLength(3);
    expect(new Set(r.best.seeds).size).toBe(3);
    expect(r.history[0].seeds).toHaveLength(3);
    expect(Math.abs(取值(r.best.values, 'a') - 2)).toBeLessThan(0.3);
    expect(Math.abs(取值(r.best.values, 'b') - 1)).toBeLessThan(0.3);
  });
});

describe('校准 · 拒绝缺失或空目标', () => {
  it('缺少 targets 字段时拒绝，并说明必须由研究者提供', () => {
    const cfg = 线性配置();
    delete cfg.targets;
    const r = 运行校准(cfg);
    expect(r.ok).toBe(false);
    expect(r.errors.join(' ')).toContain('empirical targets must be supplied by the researcher');
    expect(r.boundary.length).toBeGreaterThan(0);
  });

  it('空 targets 数组时拒绝', () => {
    const r = 运行校准(线性配置({ targets: [] }));
    expect(r.ok).toBe(false);
    expect(r.errors.join(' ')).toContain('empirical targets must be supplied by the researcher');
  });

  it('缺少 simulate 或参数边界时拒绝', () => {
    const 无模拟 = 线性配置();
    delete 无模拟.simulate;
    expect(运行校准(无模拟).ok).toBe(false);

    const 无参数 = 线性配置();
    delete 无参数.parameters;
    expect(运行校准(无参数).ok).toBe(false);
  });
});

describe('校准 · 可复现与预算', () => {
  it('相同种子产生完全相同的结果', () => {
    const a = 运行校准(线性配置({ method: 'random_search', budget: 120 }));
    const b = 运行校准(线性配置({ method: 'random_search', budget: 120 }));
    expect(a.ok).toBe(true);
    expect(a.best.values).toEqual(b.best.values);
    expect(a.best.loss).toBe(b.best.loss);
    expect(a.usedEvaluations).toBe(b.usedEvaluations);
    expect(a.history.map((h) => h.loss)).toEqual(b.history.map((h) => h.loss));
  });

  it('不同种子可以产生不同搜索轨迹', () => {
    const a = 运行校准(线性配置({ method: 'random_search', budget: 80, seed: 1 }));
    const b = 运行校准(线性配置({ method: 'random_search', budget: 80, seed: 2 }));
    expect(a.history[0].values).not.toEqual(b.history[0].values);
  });

  it('usedEvaluations 不超过 budget', () => {
    const r = 运行校准(线性配置({ budget: 15, method: 'both' }));
    expect(r.ok).toBe(true);
    expect(r.usedEvaluations).toBeLessThanOrEqual(15);
  });
});

describe('校准 · 坐标搜索', () => {
  it('坐标搜索的最终损失不高于起始损失', () => {
    const r = 运行校准(线性配置({ method: 'coordinate_search', budget: 60, seed: 7 }));
    expect(r.ok).toBe(true);
    const 起始损失 = r.history[0].loss;
    expect(Number.isFinite(起始损失)).toBe(true);
    expect(r.best.loss).toBeLessThanOrEqual(起始损失 + 1e-12);
  });

  it('历史行数不超过 200 行上限', () => {
    const r = 运行校准(线性配置({ method: 'random_search', budget: 350 }));
    expect(r.ok).toBe(true);
    expect(r.history.length).toBeLessThanOrEqual(200);
  });
});

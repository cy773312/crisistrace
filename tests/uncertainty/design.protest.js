import { describe, it, expect } from 'vitest';
import { 按id获取场景 } from '../../src/logic/scenarios.js';
import { BetaCDF } from '../../src/monte_carlo/beta.js';
import {
  验证设计,
  构建固定设计,
  构建均匀设计,
  构建截断正态设计,
  构建Legacy抖动设计,
  创建参数采样器,
  应用参数值,
  读取参数值,
} from '../../src/monte_carlo/design.js';

const 场景 = 按id获取场景('cuban-1962');

describe('抽样设计 · 固定与均匀', () => {
  it('固定设计通过验证且参数值等于场景值', () => {
    const 设计 = 构建固定设计(场景);
    const r = 验证设计(设计, 场景);
    expect(r.ok).toBe(true);
    const us决心 = 设计.parameters.find((p) => p.actor_id === 'us' && p.name === '决心');
    expect(us决心.fixed_value).toBe(0.82);
    expect(读取参数值(场景, us决心)).toBe(0.82);
  });

  it('多个非固定参数缺少独立声明时阻断', () => {
    const r = 验证设计({
      parameters: [
        { actor_id: 'us', name: '决心', distribution: 'uniform', lower: 0, upper: 1 },
        { actor_id: 'us', name: '风险容忍', distribution: 'uniform', lower: 0, upper: 1 },
      ],
    }, 场景);
    expect(r.ok).toBe(false);
    expect(r.errors.join(' ')).toContain('不得默认独立');
  });

  it('显式独立声明需要理由', () => {
    const r = 验证设计({
      independence_assumption: 'assumed_independent',
      parameters: [
        { actor_id: 'us', name: '决心', distribution: 'uniform', lower: 0, upper: 1 },
        { actor_id: 'us', name: '风险容忍', distribution: 'uniform', lower: 0, upper: 1 },
      ],
    }, 场景);
    expect(r.ok).toBe(false);
    expect(r.errors.join(' ')).toContain('independence_rationale');
  });

  it('均匀设计带默认独立理由时通过', () => {
    const 设计 = 构建均匀设计(场景);
    const r = 验证设计(设计, 场景);
    expect(r.ok).toBe(true);
    expect(设计.parameters.every((p) => p.distribution === 'uniform')).toBe(true);
  });
});

describe('抽样设计 · 截断正态、Beta 与联合情景', () => {
  it('截断正态设计需要 sd > 0', () => {
    const r = 验证设计(构建截断正态设计(场景, [
      { actor_id: 'us', name: '决心', sd: 0 },
    ]), 场景);
    expect(r.ok).toBe(false);
    expect(r.errors.join(' ')).toContain('sd > 0');
  });

  it('截断正态设计通过并可从采样器抽样', () => {
    const 设计 = 构建截断正态设计(场景, [
      { actor_id: 'us', name: '决心', sd: 0.1 },
      { actor_id: 'us', name: '风险容忍', sd: 0.1 },
    ], { independence_rationale: 'test' });
    const r = 验证设计(设计, 场景);
    expect(r.ok).toBe(true);
    const 采样器 = 创建参数采样器(设计, 5, 22);
    const 组 = 采样器.全部();
    expect(组).toHaveLength(5);
    for (const x of 组) {
      expect(x.values).toHaveLength(2);
      expect(x.values.find((v) => v.name === '决心').value).toBeGreaterThanOrEqual(0);
      expect(x.values.find((v) => v.name === '决心').value).toBeLessThanOrEqual(1);
    }
  });

  it('Beta 参数被缩放到非 [0,1] 边界时给出警告', () => {
    const r = 验证设计({
      parameters: [
        { actor_id: 'us', name: '决心', distribution: 'beta', alpha: 2, beta: 5, lower: 0, upper: 1 },
      ],
    }, 场景);
    expect(r.ok).toBe(true);
    const r2 = 验证设计({
      parameters: [
        { actor_id: 'us', name: '决心', distribution: 'beta', alpha: 2, beta: 5, lower: 0.2, upper: 0.8 },
      ],
    }, 场景);
    expect(r2.ok).toBe(true);
    expect(r2.warnings.join(' ')).toContain('不是截断 Beta');
  });

  it('联合离散情景权重必须为 1，且覆盖所有参数', () => {
    const 参数 = [
      { actor_id: 'us', name: '决心', lower: 0, upper: 1 },
      { actor_id: 'us', name: '风险容忍', lower: 0, upper: 1 },
    ];
    const 好 = 验证设计({
      parameters: 参数,
      joint_distribution: {
        type: 'discrete',
        scenarios: [
          { weight: 0.5, values: [{ actor_id: 'us', name: '决心', value: 0.4 }, { actor_id: 'us', name: '风险容忍', value: 0.3 }] },
          { weight: 0.5, values: [{ actor_id: 'us', name: '决心', value: 0.8 }, { actor_id: 'us', name: '风险容忍', value: 0.6 }] },
        ],
      },
    }, 场景);
    expect(好.ok).toBe(true);
    const 坏 = 验证设计({
      parameters: 参数,
      joint_distribution: {
        type: 'discrete',
        scenarios: [
          { weight: 0.2, values: [{ actor_id: 'us', name: '决心', value: 0.4 }] },
        ],
      },
    }, 场景);
    expect(坏.ok).toBe(false);
    expect(坏.errors.join(' ')).toContain('权重之和');
    expect(坏.errors.join(' ')).toContain('缺少参数');
  });

  it('联合情景采样按权重抽取，并返回完整参数组', () => {
    const 设计 = 验证设计({
      parameters: [
        { actor_id: 'us', name: '决心', lower: 0, upper: 1 },
        { actor_id: 'us', name: '风险容忍', lower: 0, upper: 1 },
      ],
      joint_distribution: {
        type: 'discrete',
        scenarios: [
          { scenario_id: 'low', weight: 0.5, values: [{ actor_id: 'us', name: '决心', value: 0.2 }, { actor_id: 'us', name: '风险容忍', value: 0.2 }] },
          { scenario_id: 'high', weight: 0.5, values: [{ actor_id: 'us', name: '决心', value: 0.8 }, { actor_id: 'us', name: '风险容忍', value: 0.8 }] },
        ],
      },
    }, 场景).design;
    const 采样器 = 创建参数采样器(设计, 10, 22);
    const 组 = 采样器.全部();
    expect(组.some((x) => x.scenario_id === 'low')).toBe(true);
    expect(组.some((x) => x.scenario_id === 'high')).toBe(true);
    for (const x of 组) expect(x.values).toHaveLength(2);
  });
});

describe('抽样设计 · 严格校验', () => {
  it('显式 null fixed_value / mean 不被静默转成 0', () => {
    const a = 验证设计({
      parameters: [
        { actor_id: 'us', name: '决心', distribution: 'fixed', fixed_value: null },
      ],
    }, 场景);
    expect(a.ok).toBe(false);
    expect(a.errors.join(' ')).toContain('fixed_value');
    const b = 验证设计({
      parameters: [
        { actor_id: 'us', name: '决心', distribution: 'truncated_normal', mean: null, sd: 0.1 },
      ],
    }, 场景);
    expect(b.ok).toBe(false);
    expect(b.errors.join(' ')).toContain('mean');
  });

  it('未知参数名被拒绝', () => {
    const r = 验证设计({
      parameters: [
        { actor_id: 'us', name: '決心', distribution: 'uniform', lower: 0, upper: 1 },
      ],
    }, 场景);
    expect(r.ok).toBe(false);
    expect(r.errors.join(' ')).toContain('未知行为体参数');
  });

  it('重复参数键被拒绝', () => {
    const r = 验证设计({
      parameters: [
        { actor_id: 'us', name: '决心', distribution: 'fixed', fixed_value: 0.2 },
        { actor_id: 'us', name: '决心', distribution: 'fixed', fixed_value: 0.8 },
      ],
    }, 场景);
    expect(r.ok).toBe(false);
    expect(r.errors.join(' ')).toContain('重复的参数键');
  });

  it('显式空参数列表被拒绝，而不是回退到默认设计', () => {
    const r = 验证设计({ parameters: [] }, 场景);
    expect(r.ok).toBe(false);
    expect(r.errors.join(' ')).toContain('至少需要一个参数');
  });

  it('单参数 discrete_joint 被拒绝', () => {
    const r = 验证设计({
      parameters: [
        { actor_id: 'us', name: '决心', distribution: 'discrete_joint', lower: 0, upper: 1 },
      ],
    }, 场景);
    expect(r.ok).toBe(false);
    expect(r.errors.join(' ')).toContain('joint_distribution');
  });

  it('联合情景的负权重与 null 值被拒绝', () => {
    const r = 验证设计({
      parameters: [{ actor_id: 'us', name: '决心', lower: 0, upper: 1 }],
      joint_distribution: {
        type: 'discrete',
        scenarios: [
          { weight: 1.5, values: [{ actor_id: 'us', name: '决心', value: null }] },
          { weight: -0.5, values: [{ actor_id: 'us', name: '决心', value: 0.5 }] },
        ],
      },
    }, 场景);
    expect(r.ok).toBe(false);
    expect(r.errors.join(' ')).toContain('weight');
    expect(r.errors.join(' ')).toContain('缺少有限数值');
  });

  it('均匀设计保留立场默认范围 [0,100]', () => {
    const 设计 = 构建均匀设计(场景, [
      { actor_id: 'us', scope: 'actor', name: '立场' },
    ]);
    const p = 设计.parameters[0];
    expect(p.lower).toBe(0);
    expect(p.upper).toBe(100);
  });

  it('±Infinity 边界被保留，均匀分布则拒绝', () => {
    const tn = 验证设计({
      parameters: [
        {
          actor_id: 'us',
          name: '决心',
          distribution: 'truncated_normal',
          mean: 0.5,
          sd: 0.1,
          lower: -Infinity,
          upper: Infinity,
        },
      ],
    }, 场景);
    expect(tn.ok).toBe(true);
    expect(tn.design.parameters[0].lower).toBe(-Infinity);
    expect(tn.design.parameters[0].upper).toBe(Infinity);
    const u = 验证设计({
      parameters: [
        {
          actor_id: 'us',
          name: '决心',
          distribution: 'uniform',
          lower: -Infinity,
          upper: Infinity,
        },
      ],
    }, 场景);
    expect(u.ok).toBe(false);
    expect(u.errors.join(' ')).toContain('有限边界');
  });
});

describe('抽样设计 · 高斯 Copula 相关', () => {
  function 相关设计(overrides = {}) {
    return {
      parameters: [
        { actor_id: 'us', name: '决心', distribution: 'uniform', lower: 0, upper: 1 },
        { actor_id: 'us', name: '风险容忍', distribution: 'uniform', lower: 0, upper: 1 },
      ],
      correlation: {
        matrix: [[1, 0.8], [0.8, 1]],
        rationale: 'Teaching example only.',
      },
      independence_assumption: 'gaussian_copula',
      ...overrides,
    };
  }

  it('相关矩阵通过验证，采样经验相关接近 0.8', () => {
    const r = 验证设计(相关设计(), 场景);
    expect(r.ok).toBe(true);
    const 采样器 = 创建参数采样器(r.design, 5000, 22);
    const 组 = 采样器.全部();
    const xs = 组.map((x) => x.values.find((v) => v.name === '决心').value);
    const ys = 组.map((x) => x.values.find((v) => v.name === '风险容忍').value);
    const mx = xs.reduce((a, b) => a + b, 0) / xs.length;
    const my = ys.reduce((a, b) => a + b, 0) / ys.length;
    let 分子 = 0; let dx = 0; let dy = 0;
    for (let i = 0; i < xs.length; i += 1) {
      分子 += (xs[i] - mx) * (ys[i] - my);
      dx += (xs[i] - mx) ** 2;
      dy += (ys[i] - my) ** 2;
    }
    const 相关 = 分子 / Math.sqrt(dx * dy);
    expect(相关).toBeGreaterThan(0.7);
    expect(相关).toBeLessThan(0.9);
  });

  it('缺少 rationale、LHS + 相关、非正定矩阵被拒绝', () => {
    const a = 验证设计(相关设计({ correlation: { matrix: [[1, 0.8], [0.8, 1]] } }), 场景);
    expect(a.ok).toBe(false);
    expect(a.errors.join(' ')).toContain('rationale');
    const b = 验证设计(相关设计({ sampling_strategy: 'lhs' }), 场景);
    expect(b.ok).toBe(false);
    expect(b.errors.join(' ')).toContain('LHS');
    const c = 验证设计(相关设计({ correlation: { matrix: [[1, 0.9], [0.9, 1]], rationale: 'x' } }), 场景);
    // 0.9 is still positive definite for 2×2; use a non-PD matrix.
    expect(c.ok).toBe(true);
    const d = 验证设计(相关设计({ correlation: { matrix: [[1, 1], [1, 1]], rationale: 'x' } }), 场景);
    expect(d.ok).toBe(false);
  });

  it('相关结构与 joint_distribution 互斥', () => {
    const r = 验证设计(相关设计({
      joint_distribution: {
        type: 'discrete',
        scenarios: [{ weight: 1, values: [
          { actor_id: 'us', name: '决心', value: 0.5 },
          { actor_id: 'us', name: '风险容忍', value: 0.5 },
        ] }],
      },
    }), 场景);
    expect(r.ok).toBe(false);
    expect(r.errors.join(' ')).toContain('不能同时使用');
  });
});

describe('抽样设计 · 应用与 legacy 映射', () => {
  it('应用参数值只修改目标行为体', () => {
    const r = 应用参数值(场景, [
      { actor_id: 'us', scope: 'actor', name: '决心', value: 0.5 },
    ]);
    expect(r.ok).toBe(true);
    expect(r.场景.行为体.find((a) => a.id === 'us').决心).toBe(0.5);
    expect(r.场景.行为体.find((a) => a.id === 'ussr').决心).toBe(0.74);
    expect(场景.行为体.find((a) => a.id === 'us').决心).toBe(0.82);
  });

  it('legacy 抖动设计映射能力/立场/普通参数的 sd', () => {
    const 设计 = 构建Legacy抖动设计(场景, 0.1);
    const 决心 = 设计.parameters.find((p) => p.actor_id === 'us' && p.name === '决心');
    const 能力 = 设计.parameters.find((p) => p.actor_id === 'us' && p.name === '能力');
    const 立场 = 设计.parameters.find((p) => p.actor_id === 'us' && p.name === '立场');
    expect(决心.sd).toBeCloseTo(0.1);
    expect(能力.sd).toBeCloseTo(0.05);
    expect(立场.sd).toBeCloseTo(3);
    expect(设计.description).toContain('Not bit-identical');
  });

  it('Beta 参数支持 LHS 逆变换分层', () => {
    const 设计 = 验证设计({
      parameters: [
        { actor_id: 'us', name: '决心', distribution: 'beta', alpha: 2, beta: 5, lower: 0, upper: 1 },
      ],
      sampling_strategy: 'lhs',
    }, 场景).design;
    const 采样器 = 创建参数采样器(设计, 20, 22);
    const 组 = 采样器.全部();
    const 层 = 组.map((x) => Math.floor(BetaCDF(x.values[0].value, 2, 5) * 20))
      .sort((a, b) => a - b);
    expect(层).toEqual(Array.from({ length: 20 }, (_, i) => i));
  });

  it('LHS 每个参数层各出现一次，且可复现', () => {
    const 设计 = 构建均匀设计(场景, [
      { actor_id: 'us', scope: 'actor', name: '决心', lower: 0, upper: 1 },
    ], { sampling_strategy: 'lhs' });
    const a = 创建参数采样器(设计, 10, 22).全部();
    const b = 创建参数采样器(设计, 10, 22).全部();
    expect(a.map((x) => x.values[0].value)).toEqual(b.map((x) => x.values[0].value));
    const 层 = a.map((x) => Math.floor(x.values[0].value * 10)).sort((x, y) => x - y);
    expect(层).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });
});

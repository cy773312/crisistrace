import { describe, it, expect } from 'vitest';
import { 按id获取场景 } from '../../src/logic/scenarios.js';
import { 构建截断正态设计, 构建均匀设计 } from '../../src/monte_carlo/design.js';
import { 运行Morris筛选 } from '../../src/sensitivity/morris.js';
import { 评估Sobol适用性 } from '../../src/sensitivity/sobol.js';
import { 评估MCMC可行性 } from '../../src/monte_carlo/mcmc.js';

const 场景 = 按id获取场景('cuban-1962');
const 两参数设计 = 构建截断正态设计(场景, [
  { actor_id: 'us', name: '决心', sd: 0.1 },
  { actor_id: 'us', name: '风险容忍', sd: 0.1 },
], { independence_rationale: 'test' });

describe('Morris 筛选', () => {
  it('运行 r×(k+1) 次，并给出 mu/mu_star/sigma', () => {
    const r = 运行Morris筛选(场景, 两参数设计, { 轨迹数: 3, 水平数: 4, 种子: 22 });
    expect(r.ok).toBe(true);
    expect(r.k).toBe(2);
    expect(r.cost).toBe(3 * (2 + 1));
    expect(r.trajectory_details).toHaveLength(3);
    expect(r.summary).toHaveLength(2);
    for (const s of r.summary) {
      expect(s.n).toBe(3);
      expect(s.mu).toBeTypeOf('number');
      expect(s.mu_star).toBeGreaterThanOrEqual(0);
      expect(s.sigma).toBeGreaterThanOrEqual(0);
      expect(s.elementary_effects).toHaveLength(3);
    }
    expect(r.summary[0].rank).toBe(1);
    expect(r.warnings.join(' ')).toContain('不是方差分解');
  });

  it('相同输入可复现', () => {
    const a = 运行Morris筛选(场景, 两参数设计, { 轨迹数: 3, 水平数: 4, 种子: 22 });
    const b = 运行Morris筛选(场景, 两参数设计, { 轨迹数: 3, 水平数: 4, 种子: 22 });
    expect(a.summary.map((x) => x.mu_star)).toEqual(b.summary.map((x) => x.mu_star));
  });

  it('固定参数被跳过；没有非固定参数时阻断', () => {
    const r = 运行Morris筛选(场景, { parameters: [
      { actor_id: 'us', name: '决心', distribution: 'fixed', fixed_value: 0.82, lower: 0, upper: 1 },
    ] }, { 轨迹数: 3, 种子: 22 });
    expect(r.ok).toBe(false);
    expect(r.errors.join(' ')).toContain('没有非固定参数');
  });

  it('混合设计中的固定参数按 fixed_value 应用', () => {
    const 基础 = 构建截断正态设计(场景, [
      { actor_id: 'us', name: '决心', sd: 0.1 },
    ], { independence_rationale: 'test' });
    const 低 = { ...基础, parameters: [
      ...基础.parameters,
      { actor_id: 'us', scope: 'actor', name: '风险容忍', distribution: 'fixed', fixed_value: 0.3, lower: 0, upper: 1 },
    ] };
    const 高 = { ...基础, parameters: [
      ...基础.parameters,
      { actor_id: 'us', scope: 'actor', name: '风险容忍', distribution: 'fixed', fixed_value: 1, lower: 0, upper: 1 },
    ] };
    const a = 运行Morris筛选(场景, 低, { 轨迹数: 3, 种子: 22 });
    const b = 运行Morris筛选(场景, 高, { 轨迹数: 3, 种子: 22 });
    expect(a.ok).toBe(true);
    expect(b.ok).toBe(true);
    expect(a.trajectory_details[0].steps[0].metric)
      .not.toBe(b.trajectory_details[0].steps[0].metric);
    expect(b.trajectory_details[0].steps[0].actual_values
      .find((v) => v.name === '风险容忍').value).toBe(1);
  });

  it('归一化轨迹落在 p 水平网格上', () => {
    const r = 运行Morris筛选(场景, 两参数设计, { 轨迹数: 3, 水平数: 4, 种子: 22 });
    const 步长 = 1 / (4 - 1);
    for (const t of r.trajectory_details) {
      for (const step of t.steps) {
        for (const u of step.normalized_value) {
          const 层 = u / 步长;
          expect(Math.abs(层 - Math.round(层))).toBeLessThan(1e-9);
        }
      }
    }
  });

  it('Beta 参数被明确拒绝', () => {
    const r = 运行Morris筛选(场景, {
      parameters: [
        { actor_id: 'us', name: '决心', distribution: 'beta', alpha: 2, beta: 5, lower: 0, upper: 1 },
      ],
    }, { 轨迹数: 3, 种子: 22 });
    expect(r.ok).toBe(false);
    expect(r.errors.join(' ')).toContain('不支持');
  });

  it('轨迹数低于 3 时被提升到 3', () => {
    const r = 运行Morris筛选(场景, 两参数设计, { 轨迹数: 2, 种子: 22 });
    expect(r.ok).toBe(true);
    expect(r.trajectories).toBe(3);
    expect(r.warnings.join(' ')).toContain('轨迹数少于 5');
  });

  it('联合分布设计不适用', () => {
    const r = 运行Morris筛选(场景, {
      parameters: [
        { actor_id: 'us', name: '决心', lower: 0, upper: 1 },
      ],
      joint_distribution: {
        type: 'discrete',
        scenarios: [
          { weight: 1, values: [{ actor_id: 'us', name: '决心', value: 0.5 }] },
        ],
      },
    }, { 轨迹数: 3, 种子: 22 });
    expect(r.ok).toBe(false);
    expect(r.errors.join(' ')).toContain('联合分布');
  });
});

describe('Sobol 适用性评估', () => {
  it('独立、低维、固定种子、连续输出、预算充足时原则上可行', () => {
    const r = 评估Sobol适用性(场景, 两参数设计, {
      固定模拟种子: true,
      输出连续: true,
      基础样本数N: 128,
      预算运行数: 128 * (2 * 2 + 2),
    });
    expect(r.status).toBe('FEASIBLE_IN_PRINCIPLE');
    expect(r.ok).toBe(true);
    expect(r.required_runs).toBe(128 * (2 * 2 + 2));
    expect(r.reasons.join(' ')).toContain('必要条件');
  });

  it('未声明连续输出时默认条件可行', () => {
    const r = 评估Sobol适用性(场景, 两参数设计, {
      固定模拟种子: true,
      基础样本数N: 128,
      预算运行数: 1536,
    });
    expect(r.status).toBe('CONDITIONAL');
    expect(r.ok).toBe(false);
    expect(r.reasons.join(' ')).toContain('未声明连续输出');
  });

  it('联合分布不满足独立输入', () => {
    const r = 评估Sobol适用性(场景, {
      parameters: [
        { actor_id: 'us', name: '决心', lower: 0, upper: 1 },
      ],
      joint_distribution: {
        type: 'discrete',
        scenarios: [{ weight: 1, values: [{ actor_id: 'us', name: '决心', value: 0.5 }] }],
      },
    }, { 固定模拟种子: true });
    expect(r.status).toBe('NOT_FEASIBLE');
    expect(r.reasons.join(' ')).toContain('独立输入');
  });

  it('随机模型未固定种子时为条件可行', () => {
    const r = 评估Sobol适用性(场景, 两参数设计, { 基础样本数N: 128 });
    expect(r.status).toBe('CONDITIONAL');
    expect(r.reasons.join(' ')).toContain('固定模拟种子');
  });

  it('高维参数建议先做 Morris', () => {
    const 设计 = 构建均匀设计(场景);
    const r = 评估Sobol适用性(场景, 设计, { 固定模拟种子: true, 基础样本数N: 128 });
    expect(r.status).toBe('CONDITIONAL');
    expect(r.reasons.join(' ')).toContain('超过建议的 5');
  });

  it('无限边界被识别为不可行', () => {
    const r = 评估Sobol适用性(场景, {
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
    }, {
      固定模拟种子: true,
      输出连续: true,
      基础样本数N: 128,
      预算运行数: 1536,
    });
    expect(r.status).toBe('NOT_FEASIBLE');
    expect(r.conditions.finite_bounds).toBe(false);
    expect(r.reasons.join(' ')).toContain('无限边界');
  });

  it('预算不足时为条件可行', () => {
    const r = 评估Sobol适用性(场景, 两参数设计, {
      固定模拟种子: true,
      基础样本数N: 128,
      预算运行数: 100,
    });
    expect(r.status).toBe('CONDITIONAL');
    expect(r.reasons.join(' ')).toContain('预算');
  });
});

describe('MCMC 可行性', () => {
  it('默认 MCMC Not Required', () => {
    const r = 评估MCMC可行性();
    expect(r.status).toBe('MCMC_NOT_REQUIRED');
    expect(r.feasible_in_principle).toBe(false);
    expect(r.missing_conditions).toContain('empirical_data');
    expect(r.conclusion).toContain('不实施 MCMC');
  });

  it('缺失条件的原因按实际缺失项生成', () => {
    const r = 评估MCMC可行性({ empirical_data: true });
    expect(r.schema).toBe('crisistrace-mcmc-feasibility/v1');
    expect(r.feasibility).toBe('NOT_FEASIBLE');
    expect(r.reasons.join(' ')).toContain('似然函数');
    expect(r.reasons.join(' ')).not.toContain('真实经验数据集');
  });

  it('所有条件为 true 时只返回原则上可行，不自动实施', () => {
    const r = 评估MCMC可行性({
      empirical_data: true,
      likelihood: true,
      identified_parameters: true,
      priors: true,
      posterior_validation: true,
    });
    expect(r.status).toBe('FEASIBLE_IN_PRINCIPLE');
    expect(r.conclusion).toContain('不包含 MCMC 实现');
  });
});

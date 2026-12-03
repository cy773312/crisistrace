import { describe, it, expect } from 'vitest';
import { 按id获取场景 } from '../../src/logic/scenarios.js';
import {
  构建固定设计,
  构建均匀设计,
  参数种子,
  模拟种子,
  运行参数蒙特卡洛,
  运行结构情景比较,
  审计当前蒙特卡洛,
} from '../../src/monte_carlo/index.js';

const 场景 = 按id获取场景('cuban-1962');

describe('蒙特卡洛 · 固定参数与复现', () => {
  it('参数流与模拟流在 i=0 使用不相交种子', () => {
    expect(参数种子(22, 0)).not.toBe(模拟种子(22, 0));
    expect(参数种子(22, 0)).toBe(22 + 1000003);
  });

  it('固定设计重复运行完全一致', () => {
    const 设计 = 构建固定设计(场景);
    const a = 运行参数蒙特卡洛(场景, 设计, { 次数: 20, 种子: 22 });
    const b = 运行参数蒙特卡洛(场景, 设计, { 次数: 20, 种子: 22 });
    expect(a.ok).toBe(true);
    expect(a.n).toBe(20);
    expect(a.statistics.最终紧张度.mean).toBe(b.statistics.最终紧张度.mean);
    expect(a.simulations.map((x) => x.模拟种子)).toEqual(b.simulations.map((x) => x.模拟种子));
  });

  it('模拟种子按步长递增，参数固定', () => {
    const 设计 = 构建固定设计(场景);
    const r = 运行参数蒙特卡洛(场景, 设计, { 次数: 10, 种子: 22 });
    expect(r.simulations.slice(0, 3).map((x) => x.模拟种子))
      .toEqual([22, 22 + 104729, 22 + 2 * 104729]);
    for (const s of r.simulations) {
      expect(s.参数.find((p) => p.actor_id === 'us' && p.name === '决心').value).toBe(0.82);
    }
  });

  it('固定模拟种子时所有重复使用同一模拟种子', () => {
    const 设计 = 构建均匀设计(场景);
    const r = 运行参数蒙特卡洛(场景, 设计, { 次数: 5, 种子: 22, 固定模拟种子: true });
    expect(r.固定模拟种子).toBe(true);
    expect(new Set(r.simulations.map((x) => x.模拟种子)).size).toBe(1);
  });
});

describe('蒙特卡洛 · 参数不确定性与联合情景', () => {
  it('均匀设计可复现，且参数随重复变化', () => {
    const 设计 = 构建均匀设计(场景);
    const a = 运行参数蒙特卡洛(场景, 设计, { 次数: 10, 种子: 22 });
    const b = 运行参数蒙特卡洛(场景, 设计, { 次数: 10, 种子: 22 });
    expect(a.statistics.最终紧张度.mean).toBe(b.statistics.最终紧张度.mean);
    const 决心值 = new Set(a.simulations.map((x) => x.参数.find((p) => p.actor_id === 'us' && p.name === '决心').value));
    expect(决心值.size).toBeGreaterThan(1);
  });

  it('联合离散情景按权重抽取并记录情景 ID', () => {
    const 设计 = {
      parameters: [
        { actor_id: 'us', scope: 'actor', name: '决心', lower: 0, upper: 1 },
      ],
      joint_distribution: {
        type: 'discrete',
        scenarios: [
          { scenario_id: 'low', weight: 0.5, values: [{ actor_id: 'us', scope: 'actor', name: '决心', value: 0.2 }] },
          { scenario_id: 'high', weight: 0.5, values: [{ actor_id: 'us', scope: 'actor', name: '决心', value: 0.8 }] },
        ],
      },
    };
    const r = 运行参数蒙特卡洛(场景, 设计, { 次数: 20, 种子: 22 });
    expect(r.ok).toBe(true);
    const 情景 = new Set(r.simulations.map((x) => x.参数情景));
    expect(情景.has('low')).toBe(true);
    expect(情景.has('high')).toBe(true);
    for (const s of r.simulations) {
      expect(['low', 'high']).toContain(s.参数情景);
    }
  });

  it('结构情景比较记录信息模式并分别运行', () => {
    const r = 运行结构情景比较(场景, [
      { id: 'complete', label: 'Complete information', options: { 信息模式: '完全信息' } },
      { id: 'incomplete', label: 'Incomplete capability', options: { 信息模式: '能力不完全信息' } },
    ], { 次数: 10, 种子: 22 });
    expect(r.ok).toBe(true);
    expect(r.scenarios).toHaveLength(2);
    expect(r.scenarios[0].options.信息模式).toBe('完全信息');
    expect(r.scenarios[1].options.信息模式).toBe('能力不完全信息');
    expect(r.scenarios[0].statistics).not.toBeNull();
  });

  it('空结构情景列表被拒绝', () => {
    const r = 运行结构情景比较(场景, [], { 次数: 10, 种子: 22 });
    expect(r.ok).toBe(false);
    expect(r.errors.join(' ')).toContain('至少需要一个情景');
  });

  it('结构选项确实改变模型内结果', () => {
    const 设计 = 构建固定设计(场景);
    const a = 运行参数蒙特卡洛(场景, 设计, { 次数: 30, 种子: 22, 信息模式: '完全信息' });
    const b = 运行参数蒙特卡洛(场景, 设计, { 次数: 30, 种子: 22, 信息模式: '能力不完全信息' });
    expect(a.statistics.最终紧张度.mean)
      .not.toBe(b.statistics.最终紧张度.mean);
  });

  it('设计中的固定场景参数优先于同名运行选项', () => {
    const 设计 = {
      parameters: [
        { scope: 'scenario', name: '温度', distribution: 'fixed', fixed_value: 0.9, lower: 0.05, upper: 1.5 },
      ],
    };
    const a = 运行参数蒙特卡洛(场景, 设计, { 次数: 10, 种子: 22, 温度: 0.1 });
    const b = 运行参数蒙特卡洛(场景, 设计, { 次数: 10, 种子: 22 });
    const c = 运行参数蒙特卡洛(场景, {
      parameters: [
        { scope: 'scenario', name: '温度', distribution: 'fixed', fixed_value: 0.1, lower: 0.05, upper: 1.5 },
      ],
    }, { 次数: 10, 种子: 22 });
    expect(a.statistics.最终紧张度.mean).toBe(b.statistics.最终紧张度.mean);
    expect(a.statistics.最终紧张度.mean).not.toBe(c.statistics.最终紧张度.mean);
  });

  it('高斯 Copula 相关设计在运行器中保持相关结构', () => {
    const 设计 = {
      parameters: [
        { actor_id: 'us', scope: 'actor', name: '决心', distribution: 'uniform', lower: 0, upper: 1 },
        { actor_id: 'us', scope: 'actor', name: '风险容忍', distribution: 'uniform', lower: 0, upper: 1 },
      ],
      correlation: {
        matrix: [[1, 0.8], [0.8, 1]],
        rationale: 'test',
      },
      independence_assumption: 'gaussian_copula',
    };
    const r = 运行参数蒙特卡洛(场景, 设计, { 次数: 200, 种子: 22 });
    expect(r.ok).toBe(true);
    const xs = r.simulations.map((x) => x.参数.find((p) => p.name === '决心').value);
    const ys = r.simulations.map((x) => x.参数.find((p) => p.name === '风险容忍').value);
    const mx = xs.reduce((a, b) => a + b, 0) / xs.length;
    const my = ys.reduce((a, b) => a + b, 0) / ys.length;
    let 分子 = 0; let dx = 0; let dy = 0;
    for (let i = 0; i < xs.length; i += 1) {
      分子 += (xs[i] - mx) * (ys[i] - my);
      dx += (xs[i] - mx) ** 2;
      dy += (ys[i] - my) ** 2;
    }
    const 相关 = 分子 / Math.sqrt(dx * dy);
    expect(相关).toBeGreaterThan(0.6);
  });

  it('LHS 设计在运行器中保持分层并可复现', () => {
    const 设计 = 构建均匀设计(场景, [
      { actor_id: 'us', scope: 'actor', name: '决心', lower: 0, upper: 1 },
    ], { sampling_strategy: 'lhs' });
    const a = 运行参数蒙特卡洛(场景, 设计, { 次数: 20, 种子: 22 });
    const b = 运行参数蒙特卡洛(场景, 设计, { 次数: 20, 种子: 22 });
    expect(a.sampling_strategy).toBe('lhs');
    expect(a.simulations[0].参数种子).toBeNull();
    expect(a.simulations[0].参数矩阵种子).toBe(参数种子(22, 0));
    expect(a.simulations[0].参数行).toBe(0);
    expect(a.simulations.map((x) => x.参数[0].value))
      .toEqual(b.simulations.map((x) => x.参数[0].value));
    const 层 = a.simulations.map((x) => Math.floor(x.参数[0].value * 20)).sort((x, y) => x - y);
    expect(层).toEqual(Array.from({ length: 20 }, (_, i) => i));
  });

  it('Beta 设计可运行，参数在边界内', () => {
    const 设计 = {
      parameters: [
        { actor_id: 'us', scope: 'actor', name: '决心', distribution: 'beta', alpha: 2, beta: 5, lower: 0, upper: 1 },
      ],
    };
    const r = 运行参数蒙特卡洛(场景, 设计, { 次数: 10, 种子: 22 });
    expect(r.ok).toBe(true);
    for (const s of r.simulations) {
      expect(s.参数[0].value).toBeGreaterThanOrEqual(0);
      expect(s.参数[0].value).toBeLessThanOrEqual(1);
    }
  });

  it('低频结局报告计数不足警告', () => {
    const r = 运行参数蒙特卡洛(场景, 构建固定设计(场景), { 次数: 20, 种子: 22 });
    const 升级 = r.statistics.模拟升级频率;
    expect(升级.count).toBeLessThan(10);
    expect(升级.low_frequency_warning).toContain('below 10');
  });
});

describe('蒙特卡洛 · 旧实现审计', () => {
  it('审计明确指出正态后硬截断、独立假设与缺失 MCSE', () => {
    const a = 审计当前蒙特卡洛();
    expect(a.参数扰动分布).toContain('硬截断');
    expect(a.参数扰动分布).toContain('点质量');
    expect(a.抽样独立性).toContain('独立');
    expect(a.限制.join(' ')).toContain('没有蒙特卡洛标准误');
    expect(a.敏感性分析).toContain('±0.1');
  });
});

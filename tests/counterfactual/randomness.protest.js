import { describe, it, expect } from 'vitest';
import { 按id获取场景 } from '../../src/logic/scenarios.js';
import { 运行推演 } from '../../src/logic/simulation.js';
import {
  派生流种子,
  规范化随机流模式,
} from '../../src/logic/randomStreams.js';
import { 运行基准 } from '../../src/counterfactual/baseline.js';
import { 运行分支, 运行无干预分支 } from '../../src/counterfactual/branch.js';
import { 运行配对实验 } from '../../src/counterfactual/paired.js';

const 场景 = 按id获取场景('cuban-1962');

function 行动干预() {
  return {
    intervention_type: 'ACTION',
    intervention_round: 4,
    intervention_mode: 'one_shot',
    changes: [
      { target: { actor_id: 'ussr', variable: '行动' }, modified_value: 'concede' },
    ],
    theoretical_justification: 'Randomness example.',
  };
}

describe('随机流 · 派生与模式', () => {
  it('未知模式回退到单一共享流', () => {
    expect(规范化随机流模式('bogus')).toBe('single_shared');
    expect(规范化随机流模式('actor_round')).toBe('actor_round');
  });

  it('派生流种子对相同槽位稳定，对不同槽位不同', () => {
    expect(派生流种子(22, 3, 'us')).toBe(派生流种子(22, 3, 'us'));
    expect(派生流种子(22, 3, 'us')).not.toBe(派生流种子(22, 3, 'ussr'));
    expect(派生流种子(22, 3, 'us')).not.toBe(派生流种子(22, 4, 'us'));
    expect(派生流种子(23, 3, 'us')).not.toBe(派生流种子(22, 3, 'us'));
  });

  it('两种模式各自可复现，但轨迹通常不同', () => {
    const a1 = 运行推演(场景, { 种子: 22, 随机流模式: 'single_shared' });
    const a2 = 运行推演(场景, { 种子: 22, 随机流模式: 'single_shared' });
    const b1 = 运行推演(场景, { 种子: 22, 随机流模式: 'actor_round' });
    const b2 = 运行推演(场景, { 种子: 22, 随机流模式: 'actor_round' });
    expect(a1.回合.map((t) => t.紧张度)).toEqual(a2.回合.map((t) => t.紧张度));
    expect(b1.回合.map((t) => t.紧张度)).toEqual(b2.回合.map((t) => t.紧张度));
    expect(a1.回合.map((t) => t.紧张度)).not.toEqual(b1.回合.map((t) => t.紧张度));
  });

  it('决策事件记录随机流标识与抽样数量', () => {
    const a = 运行推演(场景, { 种子: 22, 随机流模式: 'single_shared' });
    const b = 运行推演(场景, { 种子: 22, 随机流模式: 'actor_round' });
    const 决策a = a.事件.find((e) => e.event_type === 'Decision' && e.round === 1);
    const 决策b = b.事件.find((e) => e.event_type === 'Decision' && e.round === 1);
    expect(决策a.random_draws.随机流模式).toBe('single_shared');
    expect(决策a.random_draws.随机流id).toBe('shared:22');
    expect(决策a.random_draws.抽样数).toBe(6);
    expect(决策b.random_draws.随机流模式).toBe('actor_round');
    expect(决策b.random_draws.随机流id).toContain('actor-round:22:1:');
    expect(决策b.random_draws.抽样起始序号).toBe(0);
    expect(决策b.random_draws.抽样数).toBe(6);
  });
});

describe('随机流 · 配对与共同随机数', () => {
  it('single_shared 下无干预分支逐位一致', () => {
    const b = 运行基准(场景, { 种子: 22, 随机流模式: 'single_shared' });
    const n = 运行无干预分支(场景, b);
    expect(n.comparable).toBe(true);
    expect(n.prefix_check.一致).toBe(true);
  });

  it('actor_round 下无干预分支逐位一致', () => {
    const b = 运行基准(场景, { 种子: 22, 随机流模式: 'actor_round' });
    const n = 运行无干预分支(场景, b);
    expect(n.comparable).toBe(true);
    expect(n.prefix_check.一致).toBe(true);
  });

  it('两种模式下行动干预都保持干预前前缀一致', () => {
    for (const 模式 of ['single_shared', 'actor_round']) {
      const b = 运行基准(场景, { 种子: 22, 随机流模式: 模式 });
      const br = 运行分支(场景, b, 行动干预(), {});
      expect(br.comparable, 模式).toBe(true);
      expect(br.prefix_check.一致, 模式).toBe(true);
      expect(br.record.随机流.模式, 模式).toBe(模式);
    }
  });

  it('配对实验报告配对相关性，且不把它写成方差下降的证明', () => {
    const p = 运行配对实验(场景, 行动干预(), {
      次数: 5,
      种子: 22,
      随机流模式: 'actor_round',
    });
    expect(p.汇总.可比较数).toBe(5);
    expect(p.汇总.随机性控制.配对相关性.n).toBe(5);
    expect(p.汇总.随机性控制.说明).toContain('不证明方差必然下降');
  });
});

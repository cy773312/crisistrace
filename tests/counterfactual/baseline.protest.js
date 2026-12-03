import { describe, it, expect } from 'vitest';
import { 按id获取场景 } from '../../src/logic/scenarios.js';
import { 运行基准, 快照指纹 } from '../../src/counterfactual/baseline.js';

const 场景 = 按id获取场景('cuban-1962');

describe('基准运行 · 可复现元数据', () => {
  it('记录模型版本、场景快照、种子、参数和决策规则', () => {
    const b = 运行基准(场景, { 种子: 22 });
    expect(b.schema).toBe('crisistrace-counterfactual-baseline/v1');
    expect(b.baseline_run_id).toContain('baseline-cuban-1962-22-');
    expect(b.model_version).toBe('crisistrace-model/v1');
    expect(b.scenario_id).toBe('cuban-1962');
    expect(b.seed).toBe(22);
    expect(b.scenario_snapshot.行为体).toHaveLength(3);
    expect(b.parameters.温度).toBeCloseTo(0.3);
    expect(b.decision_rules.选择规则).toContain('Gumbel');
    expect(b.decision_rules.随机流.模式).toBe('single_shared');
  });

  it('同场景、同选项、同种子生成相同基线标识', () => {
    const a = 运行基准(场景, { 种子: 22 });
    const b = 运行基准(场景, { 种子: 22 });
    expect(a.baseline_run_id).toBe(b.baseline_run_id);
    expect(a.content_hash).toBe(b.content_hash);
    expect(a.record.回合.map((t) => t.紧张度)).toEqual(b.record.回合.map((t) => t.紧张度));
  });

  it('不同种子生成不同基线标识与轨迹', () => {
    const a = 运行基准(场景, { 种子: 22 });
    const b = 运行基准(场景, { 种子: 23 });
    expect(a.baseline_run_id).not.toBe(b.baseline_run_id);
    expect(a.record.回合.map((t) => t.紧张度)).not.toEqual(b.record.回合.map((t) => t.紧张度));
  });

  it('包含完整事件轨迹与终止条件', () => {
    const b = 运行基准(场景, { 种子: 22 });
    expect(b.event_trace.length).toBeGreaterThan(0);
    expect(b.event_trace.some((e) => e.event_type === 'Termination')).toBe(true);
    expect(b.termination.回合数).toBe(b.record.回合.length);
    expect(b.termination.结局).toBe(b.record.结局.标签);
    expect(b.termination.原因).toContain('回合');
  });
});

describe('基准运行 · 状态快照', () => {
  it('包含第 0 回合初始快照与每回合末快照', () => {
    const b = 运行基准(场景, { 种子: 22 });
    expect(b.state_snapshots).toHaveLength(b.record.回合.length + 1);
    expect(b.state_snapshots[0].回合).toBe(0);
    expect(b.state_snapshots[0].紧张度).toBe(b.record.结局.初始紧张度);
    expect(b.state_snapshots[0].行为体.find((a) => a.id === 'us').信念矩阵.ussr.alpha).toBeGreaterThan(0);
  });

  it('快照指纹稳定且随状态变化', () => {
    const b = 运行基准(场景, { 种子: 22 });
    const first = 快照指纹(b.state_snapshots[0]);
    const last = 快照指纹(b.state_snapshots[b.state_snapshots.length - 1]);
    expect(first).toHaveLength(64);
    expect(first).not.toBe(last);
    expect(b.fingerprints[0].指纹).toBe(first);
  });

  it('actor_round 模式被记录并可复现', () => {
    const a = 运行基准(场景, { 种子: 22, 随机流模式: 'actor_round' });
    const b = 运行基准(场景, { 种子: 22, 随机流模式: 'actor_round' });
    expect(a.random_stream_mode).toBe('actor_round');
    expect(a.record.随机流.模式).toBe('actor_round');
    expect(a.record.回合.map((t) => t.紧张度)).toEqual(b.record.回合.map((t) => t.紧张度));
  });
});

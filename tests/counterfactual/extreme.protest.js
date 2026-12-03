import { describe, it, expect } from 'vitest';
import { 按id获取场景 } from '../../src/logic/scenarios.js';
import { 运行基准 } from '../../src/counterfactual/baseline.js';
import { 运行分支 } from '../../src/counterfactual/branch.js';
import { 比较运行 } from '../../src/counterfactual/compare.js';
import { 验证干预 } from '../../src/counterfactual/intervention.js';

const 场景 = 按id获取场景('cuban-1962');
const 基准 = 运行基准(场景, { 种子: 22 });

function 动态(回合, changes, overrides = {}) {
  return {
    intervention_type: 'DYNAMIC_STATE',
    intervention_round: 回合,
    intervention_mode: 'one_shot',
    changes,
    theoretical_justification: 'Extreme/timing example.',
    ...overrides,
  };
}

describe('极端干预 · 边界与非法值', () => {
  it('接受 0/100 紧张度与 0/1 信任边界值', () => {
    const r = 验证干预(动态(3, [
      { target: { variable: '紧张度' }, modified_value: 0 },
      { target: { actor_id: 'us', variable: '信任' }, modified_value: 1 },
    ]), { 场景, 基准 });
    expect(r.ok).toBe(true);
  });

  it('拒绝 NaN、Infinity 和字符串数值', () => {
    for (const 值 of [NaN, Infinity, -Infinity, 'not-a-number']) {
      const r = 验证干预(动态(3, [
        { target: { actor_id: 'us', variable: '信任' }, modified_value: 值 },
      ]), { 场景, 基准 });
      expect(r.ok, String(值)).toBe(false);
    }
  });

  it('拒绝超出范围的紧张度与负的持续时间', () => {
    const 超范围 = 验证干预(动态(3, [
      { target: { variable: '紧张度' }, modified_value: 120 },
    ]), { 场景, 基准 });
    expect(超范围.ok).toBe(false);
    const 负持续 = 验证干预(动态(3, [
      { target: { actor_id: 'us', variable: '信任' }, modified_value: 0.5 },
    ], { intervention_duration: -2 }), { 场景, 基准 });
    expect(负持续.ok).toBe(false);
    expect(负持续.errors.join(' ')).toContain('intervention_duration');
  });

  it('无变化干预产生警告但仍可运行', () => {
    const 原紧张度 = 基准.state_snapshots.find((s) => s.回合 === 1).紧张度;
    const r = 验证干预(动态(2, [
      {
        target: { variable: '紧张度' },
        original_value: 原紧张度,
        modified_value: 原紧张度,
      },
    ]), { 场景, 基准 });
    expect(r.ok).toBe(true);
    expect(r.warnings.join(' ')).toContain('无变化干预');
  });

  it('初始参数与规则参数边界值可验证', () => {
    const r = 验证干预({
      intervention_type: 'INITIAL_PARAMETER',
      intervention_round: 1,
      changes: [
        { target: { actor_id: 'us', variable: '决心' }, modified_value: 1 },
        { target: { variable: '温度' }, modified_value: 1.5 },
        { target: { variable: '学习率' }, modified_value: 0.5 },
        { target: { variable: '最大回合' }, modified_value: 30 },
      ],
      theoretical_justification: 'Boundary parameters.',
    }, { 场景, 基准 });
    expect(r.ok).toBe(true);
    expect(r.warnings.join(' ')).toContain('最大回合');
  });
});

describe('干预时点与状态恢复', () => {
  it('同一干预在不同回合产生不同的首个分歧回合', () => {
    const 早 = 运行分支(场景, 基准, 动态(2, [
      { target: { variable: '紧张度' }, modified_value: 80 },
    ]), {});
    const 晚 = 运行分支(场景, 基准, 动态(6, [
      { target: { variable: '紧张度' }, modified_value: 80 },
    ]), {});
    expect(早.comparable).toBe(true);
    expect(晚.comparable).toBe(true);
    expect(比较运行(基准, 早).首个分歧.回合).toBe(2);
    expect(比较运行(基准, 晚).首个分歧.回合).toBe(6);
  });

  it('动态状态应用记录的原值与基线快照一致，非目标状态不被写入', () => {
    const b = 运行分支(场景, 基准, 动态(4, [
      { target: { actor_id: 'us', variable: '信任' }, modified_value: 0.9 },
    ]), {});
    const 快照 = 基准.state_snapshots.find((s) => s.回合 === 3);
    const 原信任 = 快照.行为体.find((a) => a.id === 'us').信任;
    const 原对手信任 = 快照.行为体.find((a) => a.id === 'ussr').信任;
    const 应用 = b.record.干预应用.filter((x) => x.路径 === '信任');
    expect(应用).toHaveLength(1);
    expect(应用[0].行为体id).toBe('us');
    expect(应用[0].原值).toBeCloseTo(原信任, 10);
    expect(应用[0].新值).toBe(0.9);
    expect(应用.some((x) => x.行为体id === 'ussr')).toBe(false);
    // 对手信任在干预时点没有被写入；后续仍按模型规则演化。
    const 干预后快照 = b.record.状态快照.find((s) => s.回合 === 3);
    expect(干预后快照.行为体.find((a) => a.id === 'ussr').信任).toBeCloseTo(原对手信任, 10);
  });

  it('多变量动态状态干预逐项记录应用', () => {
    const b = 运行分支(场景, 基准, 动态(3, [
      { target: { actor_id: 'us', variable: '信任' }, modified_value: 0.8 },
      { target: { actor_id: 'ussr', variable: '信任' }, modified_value: 0.8 },
    ]), {});
    expect(b.comparable).toBe(true);
    const 应用 = b.record.干预应用.filter((x) => x.路径 === '信任');
    expect(应用.map((x) => x.行为体id).sort()).toEqual(['us', 'ussr']);
    expect(应用.every((x) => x.新值 === 0.8)).toBe(true);
  });
});

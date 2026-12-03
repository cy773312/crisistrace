import { describe, it, expect } from 'vitest';
import { 按id获取场景 } from '../../src/logic/scenarios.js';
import { 运行基准 } from '../../src/counterfactual/baseline.js';
import { 运行分支, 运行无干预分支 } from '../../src/counterfactual/branch.js';

const 场景 = 按id获取场景('cuban-1962');
const 基准 = 运行基准(场景, { 种子: 22 });

function 行动干预(overrides = {}) {
  return {
    intervention_type: 'ACTION',
    intervention_round: 4,
    intervention_mode: 'one_shot',
    changes: [
      {
        target: { actor_id: 'ussr', variable: '行动' },
        modified_value: 'concede',
      },
    ],
    theoretical_justification: 'Teaching example.',
    ...overrides,
  };
}

describe('分支运行 · 无干预与行动干预', () => {
  it('无干预分支与基线逐位一致', () => {
    const n = 运行无干预分支(场景, 基准);
    expect(n.comparable).toBe(true);
    expect(n.prefix_check.一致).toBe(true);
    expect(n.prefix_check.比较回合数).toBe(基准.record.回合.length);
    expect(n.record.回合.map((t) => t.紧张度)).toEqual(基准.record.回合.map((t) => t.紧张度));
  });

  it('行动干预保持干预前轨迹一致，并在指定回合改变行动', () => {
    const b = 运行分支(场景, 基准, 行动干预(), {});
    expect(b.comparable).toBe(true);
    expect(b.errors).toEqual([]);
    expect(b.prefix_check.一致).toBe(true);
    expect(b.prefix_check.比较回合数).toBe(3);
    const 动作 = b.record.回合[3].动作.find((a) => a.行为体id === 'ussr');
    expect(动作.行动).toBe('concede');
    expect(动作.干预).toBe(true);
    expect(b.record.干预应用[0]).toMatchObject({
      类型: 'ACTION',
      回合: 4,
      行为体id: 'ussr',
      原值: 'full',
      新值: 'concede',
    });
    expect(b.application_check.通过).toBe(true);
    expect(b.record.干预应用).toHaveLength(1);
    const 下一回合 = b.record.回合[4].动作.find((a) => a.行为体id === 'ussr');
    expect(下一回合.干预).toBeFalsy();
  });

  it('持续行动干预在窗口内每回合强制该行动', () => {
    const b = 运行分支(场景, 基准, 行动干预({
      intervention_duration: 2,
      intervention_mode: 'sustained',
    }), {});
    expect(b.comparable).toBe(true);
    expect(b.record.回合[3].动作.find((a) => a.行为体id === 'ussr').行动).toBe('concede');
    expect(b.record.回合[4].动作.find((a) => a.行为体id === 'ussr').行动).toBe('concede');
    expect(b.record.回合[5].动作.find((a) => a.行为体id === 'ussr').行动).not.toBe('concede');
    expect(b.record.干预应用.filter((x) => x.回合 === 4)).toHaveLength(1);
    expect(b.record.干预应用.filter((x) => x.回合 === 5)).toHaveLength(1);
  });

  it('声明的原值与基线不一致时阻断', () => {
    const 干预 = 行动干预();
    干预.changes[0].original_value = 'negotiate';
    const b = 运行分支(场景, 基准, 干预, {});
    expect(b.comparable).toBe(false);
    expect(b.errors.join(' ')).toContain('与基线值');
    expect(b.record).toBeNull();
  });
});

describe('分支运行 · 动态状态、规则与信息干预', () => {
  it('动态信任干预在干预回合应用，并记录原值/新值', () => {
    const b = 运行分支(场景, 基准, {
      intervention_type: 'DYNAMIC_STATE',
      intervention_round: 4,
      intervention_mode: 'one_shot',
      changes: [
        { target: { actor_id: 'us', variable: '信任' }, modified_value: 0.9 },
      ],
      theoretical_justification: 'State example.',
    }, {});
    expect(b.comparable).toBe(true);
    expect(b.prefix_check.一致).toBe(true);
    const 原信任 = 基准.state_snapshots
      .find((s) => s.回合 === 3)
      .行为体.find((a) => a.id === 'us').信任;
    const app = b.record.干预应用.find((x) => x.路径 === '信任');
    expect(app.回合).toBe(4);
    expect(app.原值).toBeCloseTo(原信任, 10);
    expect(app.新值).toBe(0.9);
    expect(app.模式).toBe('one_shot');
  });

  it('动态紧张度干预改变当回合计算前的紧张度', () => {
    const b = 运行分支(场景, 基准, {
      intervention_type: 'DYNAMIC_STATE',
      intervention_round: 3,
      intervention_mode: 'one_shot',
      changes: [{ target: { variable: '紧张度' }, modified_value: 80 }],
      theoretical_justification: 'Tension example.',
    }, {});
    expect(b.comparable).toBe(true);
    const app = b.record.干预应用.find((x) => x.路径 === '紧张度');
    expect(app).toMatchObject({ 回合: 3, 新值: 80 });
    expect(b.record.回合[2].紧张度).not.toBe(基准.record.回合[2].紧张度);
  });

  it('规则干预只在窗口内改变有效温度', () => {
    const b = 运行分支(场景, 基准, {
      intervention_type: 'RULE',
      intervention_round: 3,
      intervention_duration: 3,
      intervention_mode: 'sustained',
      changes: [{ target: { variable: '温度' }, modified_value: 0.8 }],
      theoretical_justification: 'Rule example.',
    }, {});
    expect(b.comparable).toBe(true);
    const 时间线 = b.record.参数时间线;
    expect(时间线.find((x) => x.回合 === 2).温度).toBeCloseTo(0.3);
    expect(时间线.find((x) => x.回合 === 3).温度).toBeCloseTo(0.8);
    expect(时间线.find((x) => x.回合 === 5).温度).toBeCloseTo(0.8);
    expect(时间线.find((x) => x.回合 === 6).温度).toBeCloseTo(0.3);
  });

  it('信息干预只在窗口内改变信息模式', () => {
    const b = 运行分支(场景, 基准, {
      intervention_type: 'INFORMATION',
      intervention_round: 3,
      intervention_duration: 2,
      intervention_mode: 'sustained',
      changes: [{ target: { variable: '信息模式' }, modified_value: '能力不完全信息' }],
      theoretical_justification: 'Information example.',
    }, {});
    expect(b.comparable).toBe(true);
    const 时间线 = b.record.参数时间线;
    expect(时间线.find((x) => x.回合 === 2).信息模式).toBe('完全信息');
    expect(时间线.find((x) => x.回合 === 3).信息模式).toBe('能力不完全信息');
    expect(时间线.find((x) => x.回合 === 4).信息模式).toBe('能力不完全信息');
    expect(时间线.find((x) => x.回合 === 5).信息模式).toBe('完全信息');
  });

  it('初始参数干预在推演前应用，并且不比较前缀', () => {
    const b = 运行分支(场景, 基准, {
      intervention_type: 'INITIAL_PARAMETER',
      intervention_round: 1,
      changes: [{ target: { actor_id: 'us', variable: '决心' }, modified_value: 0.5 }],
      theoretical_justification: 'Initial parameter example.',
    }, {});
    expect(b.comparable).toBe(true);
    expect(b.prefix_check.比较回合数).toBe(0);
    expect(b.record.场景快照.行为体.find((a) => a.id === 'us').决心).toBe(0.5);
    expect(b.record.场景快照.行为体.find((a) => a.id === 'ussr').决心).toBe(0.74);
    expect(b.record.干预应用[0].类型).toBe('INITIAL_PARAMETER');
  });
});

describe('分支运行 · 阻断条件', () => {
  it('分支继承基线的自定义运行参数', () => {
    const custom = 运行基准(场景, { 种子: 22, 最大回合: 5, 温度: 0.6 });
    const b = 运行分支(场景, custom, 行动干预({ intervention_round: 3 }), {});
    expect(b.comparable).toBe(true);
    expect(b.record.参数.最大回合).toBe(5);
    expect(b.record.参数.温度).toBeCloseTo(0.6);
    expect(b.prefix_check.一致).toBe(true);
  });

  it('初始参数修改可覆盖基线运行选项中的同名参数', () => {
    const custom = 运行基准(场景, { 种子: 22, 最大回合: 5 });
    const b = 运行分支(场景, custom, {
      intervention_type: 'INITIAL_PARAMETER',
      intervention_round: 1,
      changes: [{ target: { variable: '最大回合' }, modified_value: 8 }],
      theoretical_justification: 'Override run length.',
    }, {});
    expect(b.comparable).toBe(true);
    expect(b.record.参数.最大回合).toBe(8);
  });

  it('干预回合超出基线长度时阻断', () => {
    const short = 运行基准(场景, { 种子: 22, 最大回合: 3 });
    const b = 运行分支(场景, short, 行动干预({ intervention_round: 10 }), {});
    expect(b.comparable).toBe(false);
    expect(b.errors.join(' ')).toContain('超出基线长度');
  });

  it('baseline_run_id 不一致时阻断', () => {
    const b = 运行分支(场景, 基准, 行动干预({ baseline_run_id: 'baseline-other' }), {});
    expect(b.comparable).toBe(false);
    expect(b.errors.join(' ')).toContain('baseline_run_id');
  });

  it('缺少理论理由时阻断', () => {
    const b = 运行分支(场景, 基准, 行动干预({ theoretical_justification: '' }), {});
    expect(b.comparable).toBe(false);
    expect(b.errors.join(' ')).toContain('theoretical_justification');
  });
});

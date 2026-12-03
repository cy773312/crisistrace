import { describe, it, expect } from 'vitest';
import { 按id获取场景 } from '../../src/logic/scenarios.js';
import { 运行基准 } from '../../src/counterfactual/baseline.js';
import {
  验证干预,
  应用初始参数修改,
  编译引擎干预,
  序列化干预,
  从基准读取原值,
} from '../../src/counterfactual/intervention.js';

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
    theoretical_justification: 'Teaching example: force a concession to inspect the model path.',
    ...overrides,
  };
}

describe('干预 · 规范化与验证', () => {
  it('从基线补全行动原值并通过验证', () => {
    const r = 验证干预(行动干预(), { 场景, 基准 });
    expect(r.ok).toBe(true);
    expect(r.intervention.changes[0].original_value).toBe('full');
    expect(r.intervention.changes[0].original_value_source).toBe('baseline.round.action');
    expect(r.intervention.baseline_run_id).toBe(基准.baseline_run_id);
    expect(r.warnings.join(' ')).toContain('从基线补全');
  });

  it('缺少理论理由时拒绝', () => {
    const r = 验证干预(行动干预({ theoretical_justification: '' }), { 场景, 基准 });
    expect(r.ok).toBe(false);
    expect(r.errors.join(' ')).toContain('theoretical_justification');
  });

  it('声明的原值与基线不一致时拒绝', () => {
    const 干预 = 行动干预();
    干预.changes[0].original_value = 'negotiate';
    const r = 验证干预(干预, { 场景, 基准 });
    expect(r.ok).toBe(false);
    expect(r.errors.join(' ')).toContain('与基线值');
  });

  it('拒绝超出范围的动态信任值', () => {
    const r = 验证干预({
      intervention_type: 'DYNAMIC_STATE',
      intervention_round: 3,
      intervention_mode: 'one_shot',
      changes: [
        { target: { actor_id: 'us', variable: '信任' }, modified_value: 1.5 },
      ],
      theoretical_justification: 'Range check.',
    }, { 场景, 基准 });
    expect(r.ok).toBe(false);
    expect(r.errors.join(' ')).toContain('必须在 [0, 1] 内');
  });

  it('接受边界值，但标记为极端反事实', () => {
    const r = 验证干预({
      intervention_type: 'DYNAMIC_STATE',
      intervention_round: 3,
      intervention_mode: 'one_shot',
      changes: [
        { target: { actor_id: 'us', variable: '信任' }, modified_value: 1 },
        { target: { variable: '紧张度' }, modified_value: 100 },
      ],
      theoretical_justification: 'Boundary check.',
    }, { 场景, 基准 });
    expect(r.ok).toBe(true);
    expect(r.warnings.join(' ')).toContain('接近取值边界');
  });

  it('多变量干预标记 composite 并警告不可归因于单一变量', () => {
    const r = 验证干预({
      intervention_type: 'DYNAMIC_STATE',
      intervention_round: 3,
      intervention_mode: 'one_shot',
      changes: [
        { target: { actor_id: 'us', variable: '信任' }, modified_value: 0.8 },
        { target: { actor_id: 'ussr', variable: '信任' }, modified_value: 0.8 },
      ],
      theoretical_justification: 'Composite example.',
    }, { 场景, 基准 });
    expect(r.ok).toBe(true);
    expect(r.intervention.composite).toBe(true);
    expect(r.warnings.join(' ')).toContain('多变量复合干预');
  });

  it('拒绝不存在的行动体或行动', () => {
    const noActor = 验证干预(行动干预({
      changes: [{ target: { actor_id: 'mars', variable: '行动' }, modified_value: 'concede' }],
    }), { 场景, 基准 });
    expect(noActor.ok).toBe(false);
    const noAction = 验证干预(行动干预({
      changes: [{ target: { actor_id: 'ussr', variable: '行动' }, modified_value: 'nuke' }],
    }), { 场景, 基准 });
    expect(noAction.ok).toBe(false);
  });

  it('初始参数原值使用基线 run_options 覆盖值', () => {
    const 覆盖基准 = 运行基准(场景, { 种子: 22, 最大回合: 5 });
    const r = 从基准读取原值(
      覆盖基准,
      { 目标: { variable: '最大回合' } },
      'INITIAL_PARAMETER',
    );
    expect(r.ok).toBe(true);
    expect(r.原值).toBe(5);
    expect(r.来源).toBe('baseline.run_options');
  });

  it('初始参数干预只允许第 1 回合', () => {
    const r = 验证干预({
      intervention_type: 'INITIAL_PARAMETER',
      intervention_round: 3,
      changes: [{ target: { actor_id: 'us', variable: '决心' }, modified_value: 0.5 }],
      theoretical_justification: 'Timing check.',
    }, { 场景, 基准 });
    expect(r.ok).toBe(false);
    expect(r.errors.join(' ')).toContain('必须为 1');
  });
});

describe('干预 · 应用与编译', () => {
  it('初始参数修改只改目标行为体，不污染其他行为体', () => {
    const 验证 = 验证干预({
      intervention_type: 'INITIAL_PARAMETER',
      intervention_round: 1,
      changes: [{ target: { actor_id: 'us', variable: '决心' }, modified_value: 0.5 }],
      theoretical_justification: 'Isolation check.',
    }, { 场景, 基准 });
    const r = 应用初始参数修改(场景, 验证.intervention);
    expect(r.ok).toBe(true);
    expect(r.场景.行为体.find((a) => a.id === 'us').决心).toBe(0.5);
    expect(r.场景.行为体.find((a) => a.id === 'ussr').决心).toBe(0.74);
    expect(场景.行为体.find((a) => a.id === 'us').决心).toBe(0.82);
  });

  it('编译行动干预为引擎扩展结构', () => {
    const 验证 = 验证干预(行动干预(), { 场景, 基准 });
    const r = 编译引擎干预(验证.intervention);
    expect(r.ok).toBe(true);
    expect(r.干预).toMatchObject({
      类型: 'ACTION',
      回合: 4,
      行为体id: 'ussr',
      行动: 'concede',
      模式: 'one_shot',
    });
  });

  it('编译动态状态干预保留路径与值', () => {
    const 验证 = 验证干预({
      intervention_type: 'DYNAMIC_STATE',
      intervention_round: 3,
      intervention_mode: 'one_shot',
      changes: [
        { target: { actor_id: 'us', variable: '信念矩阵.alpha', opponent_id: 'ussr' }, modified_value: 8 },
      ],
      theoretical_justification: 'Belief check.',
    }, { 场景, 基准 });
    expect(验证.ok).toBe(true);
    const r = 编译引擎干预(验证.intervention);
    expect(r.干预.状态修改[0]).toEqual({
      actorId: 'us',
      path: '信念矩阵.ussr.alpha',
      value: 8,
    });
  });

  it('序列化去掉内部辅助字段并保留 schema 字段', () => {
    const 验证 = 验证干预(行动干预(), { 场景, 基准 });
    const s = 序列化干预(验证.intervention);
    expect(s.schema).toBe('crisistrace-intervention/v1');
    expect(s.changes[0].target).toMatchObject({ actor_id: 'ussr', variable: '行动', path: '行动' });
    expect(s.changes[0]._回合).toBeUndefined();
    expect(s.changes[0].original_value).toBe('full');
    expect(s.composite).toBe(false);
    expect(s.source).toBe('RESEARCHER');
  });
});

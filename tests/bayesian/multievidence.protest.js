import { describe, it, expect } from 'vitest';
import {
  执行联合更新,
  评估联合似然可行性,
  计算联合似然,
  顺序更新多假说,
} from '../../src/bayesian/index.js';

function h(id, prior) {
  return {
    hypothesis_id: id,
    hypothesis_statement: `Statement ${id}`,
    theoretical_source: 'Test theory',
    prior_probability: prior,
    prior_justification: 'Test justification',
    hypothesis_relationships: {
      relation: 'mutually_exclusive',
      exhaustive: true,
      assumption_acknowledged: true,
    },
  };
}

function ev(id, overrides = {}) {
  return {
    evidence_id: id,
    likelihood_by_hypothesis: { H1: 0.8, H2: 0.4 },
    dependency_group: '',
    independence: {
      status: 'assumed_conditionally_independent',
      group_id: '',
      note: 'Different agencies and different dates.',
      assumption_recorded: true,
    },
    ...overrides,
  };
}

const 假说 = [h('H1', 0.5), h('H2', 0.5)];

describe('Multiple evidence and conditional independence', () => {
  it('multiplies likelihoods only when the independence assumption is acknowledged', () => {
    const 证据 = [ev('E1'), ev('E2')];
    const 可行性 = 评估联合似然可行性({ 证据列表: 证据, 允许条件独立假设: true });
    expect(可行性.ok).toBe(true);
    const 联合 = 计算联合似然({ 假说, 证据列表: 证据, 允许条件独立假设: true });
    expect(联合.ok).toBe(true);
    expect(联合.联合似然.H1).toBeCloseTo(0.64, 12);
    expect(联合.联合似然.H2).toBeCloseTo(0.16, 12);
    const 更新 = 执行联合更新({ 假说, 似然: 联合.联合似然 });
    expect(更新.后验.H1).toBeCloseTo(0.8, 12);
  });

  it('blocks multiplication when the researcher has not acknowledged the assumption', () => {
    const 证据 = [ev('E1'), ev('E2')];
    const 可行性 = 评估联合似然可行性({ 证据列表: 证据, 允许条件独立假设: false });
    expect(可行性.ok).toBe(false);
    expect(可行性.阻断.length).toBeGreaterThan(0);
    const 联合 = 计算联合似然({ 假说, 证据列表: 证据, 允许条件独立假设: false });
    expect(联合.ok).toBe(false);
    expect(联合.联合似然).toBeNull();
  });

  it('blocks evidence declared dependent but not modeled', () => {
    const 证据 = [
      ev('E1', { independence: { status: 'dependent_unmodeled', note: 'Same cable', assumption_recorded: false } }),
      ev('E2'),
    ];
    const 可行性 = 评估联合似然可行性({ 证据列表: 证据, 允许条件独立假设: true });
    expect(可行性.ok).toBe(false);
    expect(可行性.阻断.some((x) => x.includes('dependent but no joint likelihood'))).toBe(true);
  });

  it('blocks evidence with an unstated independence status', () => {
    const 证据 = [
      ev('E1', { independence: { status: 'unknown' } }),
      ev('E2'),
    ];
    const 可行性 = 评估联合似然可行性({ 证据列表: 证据, 允许条件独立假设: true });
    expect(可行性.ok).toBe(false);
    expect(可行性.阻断.some((x) => x.includes('no stated independence status'))).toBe(true);
  });

  it('uses a researcher-supplied joint likelihood once per dependency group', () => {
    const 证据 = [
      ev('E1', {
        dependency_group: 'same-cable',
        joint_likelihood_by_hypothesis: { H1: 0.64, H2: 0.16 },
        independence: { status: 'joint_likelihood_supplied', group_id: 'same-cable', note: 'Jointly coded.', assumption_recorded: true },
      }),
      ev('E2', {
        dependency_group: 'same-cable',
        independence: { status: 'joint_likelihood_supplied', group_id: 'same-cable', note: 'Covered by E1.', assumption_recorded: true },
      }),
    ];
    const 联合 = 计算联合似然({ 假说, 证据列表: 证据, 允许条件独立假设: false });
    expect(联合.ok).toBe(true);
    expect(联合.联合似然.H1).toBeCloseTo(0.64, 12);
    expect(联合.联合似然.H2).toBeCloseTo(0.16, 12);
  });

  it('detects a dependency group declared only through independence.group_id', () => {
    const 证据 = [
      ev('E1', {
        dependency_group: '',
        independence: { status: 'assumed_conditionally_independent', group_id: 'same-cable', note: 'x', assumption_recorded: true },
      }),
      ev('E2', {
        dependency_group: '',
        independence: { status: 'assumed_conditionally_independent', group_id: 'same-cable', note: 'x', assumption_recorded: true },
      }),
    ];
    const 可行性 = 评估联合似然可行性({ 证据列表: 证据, 允许条件独立假设: true });
    expect(可行性.ok).toBe(false);
    expect(可行性.阻断.some((x) => x.includes('no joint likelihood'))).toBe(true);
  });

  it('blocks a claimed joint likelihood that is not supplied', () => {
    const 证据 = [
      ev('E1', { independence: { status: 'joint_likelihood_supplied', note: 'claimed', assumption_recorded: true } }),
      ev('E2', { independence: { status: 'joint_likelihood_supplied', note: 'claimed', assumption_recorded: true } }),
    ];
    const 可行性 = 评估联合似然可行性({ 证据列表: 证据, 允许条件独立假设: true });
    expect(可行性.ok).toBe(false);
    expect(可行性.阻断.some((x) => x.includes('does not supply one'))).toBe(true);
  });

  it('blocks a dependency group without a joint likelihood', () => {
    const 证据 = [
      ev('E1', { dependency_group: 'same-cable' }),
      ev('E2', { dependency_group: 'same-cable' }),
    ];
    const 可行性 = 评估联合似然可行性({ 证据列表: 证据, 允许条件独立假设: true });
    expect(可行性.ok).toBe(false);
    expect(可行性.阻断.some((x) => x.includes('no joint likelihood'))).toBe(true);
  });

  it('does not require an independence assumption for a single evidence item', () => {
    const 可行性 = 评估联合似然可行性({
      证据列表: [ev('E1', { independence: { status: 'unknown' } })],
      允许条件独立假设: false,
    });
    expect(可行性.ok).toBe(true);
  });

  it('updates sequentially and records each step when independence is acknowledged', () => {
    const 结果 = 顺序更新多假说({
      假说,
      证据列表: [ev('E1'), ev('E2')],
      允许条件独立假设: true,
    });
    expect(结果.步骤).toHaveLength(2);
    expect(结果.步骤[0].后验.H1).toBeCloseTo(2 / 3, 10);
    expect(结果.最终后验.H1).toBeCloseTo(0.8, 10);
    expect(结果.错误).toEqual([]);
  });

  it('refuses a joint sequential posterior when dependence is unresolved', () => {
    const 结果 = 顺序更新多假说({
      假说,
      证据列表: [
        ev('E1'),
        ev('E2', { independence: { status: 'dependent_unmodeled', note: 'Same cable', assumption_recorded: false } }),
      ],
      允许条件独立假设: false,
    });
    expect(结果.最终后验).toBeNull();
    expect(结果.步骤.some((s) => s.状态 === 'blocked_by_dependence')).toBe(true);
  });

  it('uses a joint likelihood once in a sequential update', () => {
    const 证据 = [
      ev('E1', {
        dependency_group: 'same-cable',
        joint_likelihood_by_hypothesis: { H1: 0.64, H2: 0.16 },
        independence: { status: 'joint_likelihood_supplied', group_id: 'same-cable', note: 'Jointly coded.', assumption_recorded: true },
      }),
      ev('E2', {
        dependency_group: 'same-cable',
        independence: { status: 'joint_likelihood_supplied', group_id: 'same-cable', note: 'Covered by E1.', assumption_recorded: true },
      }),
    ];
    const 结果 = 顺序更新多假说({ 假说, 证据列表: 证据, 允许条件独立假设: false });
    expect(结果.步骤).toHaveLength(1);
    expect(结果.步骤[0].evidence_id).toBe('joint_dependency_groups');
    expect(结果.最终后验.H1).toBeCloseTo(0.8, 12);
  });

  it('blocks conflicting joint likelihoods in the same dependency group', () => {
    const 证据 = [
      ev('E1', {
        dependency_group: 'g',
        joint_likelihood_by_hypothesis: { H1: 0.6, H2: 0.2 },
        independence: { status: 'joint_likelihood_supplied', group_id: 'g', note: 'E1', assumption_recorded: true },
      }),
      ev('E2', {
        dependency_group: 'g',
        joint_likelihood_by_hypothesis: { H1: 0.1, H2: 0.9 },
        independence: { status: 'joint_likelihood_supplied', group_id: 'g', note: 'E2', assumption_recorded: true },
      }),
    ];
    const 可行性 = 评估联合似然可行性({ 证据列表: 证据 });
    expect(可行性.ok).toBe(false);
    expect(可行性.阻断.join(' ')).toMatch(/conflicting joint likelihoods/);
    expect(计算联合似然({ 假说, 证据列表: 证据 }).ok).toBe(false);
  });

  it('is invariant to the order of independent evidence', () => {
    const a = 顺序更新多假说({
      假说,
      证据列表: [ev('E1', { likelihood_by_hypothesis: { H1: 0.8, H2: 0.4 } }), ev('E2', { likelihood_by_hypothesis: { H1: 0.3, H2: 0.6 } })],
      允许条件独立假设: true,
    });
    const b = 顺序更新多假说({
      假说,
      证据列表: [ev('E2', { likelihood_by_hypothesis: { H1: 0.3, H2: 0.6 } }), ev('E1', { likelihood_by_hypothesis: { H1: 0.8, H2: 0.4 } })],
      允许条件独立假设: true,
    });
    expect(a.最终后验.H1).toBeCloseTo(b.最终后验.H1, 12);
  });
});

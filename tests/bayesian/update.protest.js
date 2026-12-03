import { describe, it, expect } from 'vitest';
import {
  执行联合更新,
  计算后验比值比,
} from '../../src/bayesian/index.js';

function h(id, prior, overrides = {}) {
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
    ...overrides,
  };
}

describe('Joint Bayesian update', () => {
  it('computes a two-hypothesis posterior and marginal likelihood', () => {
    const r = 执行联合更新({
      假说: [h('H1', 0.5), h('H2', 0.5)],
      似然: { H1: 0.8, H2: 0.2 },
    });
    expect(r.状态).toBe('ok');
    expect(r.后验.H1).toBeCloseTo(0.8, 12);
    expect(r.后验.H2).toBeCloseTo(0.2, 12);
    expect(r.边缘似然).toBeCloseTo(0.5, 12);
    expect(r.错误).toEqual([]);
  });

  it('normalizes a three-hypothesis posterior', () => {
    const r = 执行联合更新({
      假说: [h('H1', 0.5), h('H2', 0.3), h('H3', 0.2)],
      似然: { H1: 0.8, H2: 0.4, H3: 0.1 },
    });
    expect(r.后验.H1).toBeCloseTo(0.4 / 0.54, 12);
    expect(r.后验.H2).toBeCloseTo(0.12 / 0.54, 12);
    expect(r.后验.H3).toBeCloseTo(0.02 / 0.54, 12);
    expect(r.后验.H1 + r.后验.H2 + r.后验.H3).toBeCloseTo(1, 12);
  });

  it('matches the analytic two-hypothesis result for prior 0.3 and LR 4', () => {
    const r = 执行联合更新({
      假说: [h('H1', 0.3), h('H2', 0.7)],
      似然: { H1: 0.8, H2: 0.2 },
    });
    expect(r.后验.H1).toBeCloseTo(0.24 / 0.38, 12);
  });

  it('gives a zero posterior to a hypothesis with zero likelihood', () => {
    const r = 执行联合更新({
      假说: [h('H1', 0.5), h('H2', 0.5)],
      似然: { H1: 0, H2: 0.5 },
    });
    expect(r.状态).toBe('ok');
    expect(r.后验.H1).toBe(0);
    expect(r.后验.H2).toBe(1);
  });

  it('returns an error when every hypothesis assigns zero likelihood', () => {
    const r = 执行联合更新({
      假说: [h('H1', 0.5), h('H2', 0.5)],
      似然: { H1: 0, H2: 0 },
    });
    expect(r.状态).toBe('error');
    expect(r.后验).toBeNull();
    expect(r.错误.some((e) => e.includes('marginal likelihood is zero'))).toBe(true);
  });

  it('keeps a zero prior at zero and warns about absorption', () => {
    const r = 执行联合更新({
      假说: [h('H1', 0), h('H2', 1)],
      似然: { H1: 0.9, H2: 0.1 },
    });
    expect(r.状态).toBe('ok');
    expect(r.后验.H1).toBe(0);
    expect(r.后验.H2).toBe(1);
    expect(r.警告.some((w) => w.includes('zero prior'))).toBe(true);
  });

  it('is numerically stable for extreme likelihoods', () => {
    const r = 执行联合更新({
      假说: [h('H1', 0.5), h('H2', 0.5)],
      似然: { H1: 1e-300, H2: 1e-299 },
    });
    expect(r.后验.H1).toBeCloseTo(1 / 11, 10);
    expect(r.后验.H2).toBeCloseTo(10 / 11, 10);
  });

  it('blocks compatible hypotheses from a joint posterior', () => {
    const compatible = (id, prior) => h(id, prior, {
      hypothesis_relationships: { relation: 'compatible', exhaustive: false },
    });
    const r = 执行联合更新({
      假说: [compatible('H1', 0.5), compatible('H2', 0.5)],
      似然: {
        H1: { p_e_given_h: 0.8, p_e_given_not_h: 0.2 },
        H2: { p_e_given_h: 0.3, p_e_given_not_h: 0.6 },
      },
    });
    expect(r.状态).toBe('pairwise_only');
    expect(r.后验).toBeNull();
    expect(r.成对.find((x) => x.hypothesis_id === 'H1').后验).toBeCloseTo(0.8, 12);
    expect(r.成对.find((x) => x.hypothesis_id === 'H2').后验).toBeCloseTo(1 / 3, 12);
  });

  it('blocks a non-exhaustive set without acknowledgement', () => {
    const notAcknowledged = (id) => h(id, 0.5, {
      hypothesis_relationships: { relation: 'mutually_exclusive', exhaustive: false, assumption_acknowledged: false },
    });
    const r = 执行联合更新({
      假说: [notAcknowledged('H1'), notAcknowledged('H2')],
      似然: { H1: 0.8, H2: 0.2 },
    });
    expect(r.状态).toBe('blocked');
    expect(r.后验).toBeNull();
  });

  it('computes conditional weights when exhaustion is acknowledged', () => {
    const acknowledged = (id) => h(id, 0.5, {
      hypothesis_relationships: { relation: 'mutually_exclusive', exhaustive: null, assumption_acknowledged: true },
    });
    const r = 执行联合更新({
      假说: [acknowledged('H1'), acknowledged('H2')],
      似然: { H1: 0.8, H2: 0.2 },
    });
    expect(r.状态).toBe('conditional');
    expect(r.条件于完备性假设).toBe(true);
    expect(r.后验.H1).toBeCloseTo(0.8, 12);
  });

  it('blocks unspecified relationships', () => {
    const r = 执行联合更新({
      假说: [
        h('H1', 0.5, { hypothesis_relationships: { relation: 'unspecified' } }),
        h('H2', 0.5, { hypothesis_relationships: { relation: 'unspecified' } }),
      ],
      似然: { H1: 0.8, H2: 0.2 },
    });
    expect(r.状态).toBe('blocked');
    expect(r.后验).toBeNull();
  });

  it('treats a null likelihood as missing, not as zero', () => {
    const r = 执行联合更新({
      假说: [h('H1', 0.5), h('H2', 0.5)],
      似然: { H1: null, H2: 0.5 },
    });
    expect(r.状态).toBe('error');
    expect(r.后验).toBeNull();
    expect(r.错误.some((e) => e.includes('invalid or missing P(E|H)'))).toBe(true);
  });

  it('rejects an invalid likelihood instead of clipping it', () => {
    const r = 执行联合更新({
      假说: [h('H1', 0.5), h('H2', 0.5)],
      似然: { H1: 1.2, H2: 0.2 },
    });
    expect(r.状态).toBe('error');
    expect(r.后验).toBeNull();
  });

  it('computes a posterior odds ratio between two hypotheses', () => {
    const r = 计算后验比值比({
      假说1: h('H1', 0.3),
      假说2: h('H2', 0.7),
      pEgivenH1: 0.8,
      pEgivenH2: 0.2,
    });
    expect(r.错误).toBeNull();
    expect(r.比值).toBeCloseTo((0.3 / 0.7) * 4, 12);
  });
});

import { describe, it, expect } from 'vitest';
import {
  规范化假说,
  验证假说,
  分类假说集合,
  假说关系矩阵,
  假说集合模式,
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

describe('Hypothesis schema and set classification', () => {
  it('normalizes a hypothesis without inventing provenance', () => {
    const n = 规范化假说({ id: 'H1', 名称: 'A', 先验: 0.4, pEgivenH: 0.7 });
    expect(n.hypothesis_id).toBe('H1');
    expect(n.hypothesis_statement).toBe('A');
    expect(n.prior_probability).toBe(0.4);
    expect(n.theoretical_source).toBe('');
    expect(n.hypothesis_relationships.relation).toBe('unspecified');
  });

  it('accepts a mutually exclusive and exhaustive set', () => {
    const r = 分类假说集合([h('H1', 0.5), h('H2', 0.5)]);
    expect(r.模式).toBe(假说集合模式.归一化联合更新);
    expect(r.互斥).toBe(true);
    expect(r.完备).toBe(true);
    expect(r.错误).toEqual([]);
  });

  it('rejects priors that do not sum to 1 for a normalized joint update', () => {
    const r = 分类假说集合([h('H1', 0.7), h('H2', 0.7)]);
    expect(r.模式).toBe(假说集合模式.归一化联合更新);
    expect(r.错误.some((e) => e.includes('sum to'))).toBe(true);
  });

  it('blocks a set explicitly declared non-exhaustive, even with acknowledgement', () => {
    const notExhaustive = (ack) => [
      h('H1', 0.5, { hypothesis_relationships: { relation: 'mutually_exclusive', exhaustive: false, assumption_acknowledged: ack } }),
      h('H2', 0.5, { hypothesis_relationships: { relation: 'mutually_exclusive', exhaustive: false, assumption_acknowledged: ack } }),
    ];
    const blocked = 分类假说集合(notExhaustive(false));
    expect(blocked.模式).toBe(假说集合模式.阻断);
    expect(blocked.错误.some((e) => e.includes('explicitly non-exhaustive'))).toBe(true);

    const acknowledged = 分类假说集合(notExhaustive(true));
    expect(acknowledged.模式).toBe(假说集合模式.阻断);
    expect(acknowledged.错误.some((e) => e.includes('explicitly non-exhaustive'))).toBe(true);
  });

  it('treats unasserted exhaustiveness as conditional only after acknowledgement', () => {
    const unasserted = (ack) => [
      h('H1', 0.5, { hypothesis_relationships: { relation: 'mutually_exclusive', exhaustive: null, assumption_acknowledged: ack } }),
      h('H2', 0.5, { hypothesis_relationships: { relation: 'mutually_exclusive', exhaustive: null, assumption_acknowledged: ack } }),
    ];
    const blocked = 分类假说集合(unasserted(false));
    expect(blocked.模式).toBe(假说集合模式.条件性相对权重);
    expect(blocked.需要确认).toBe(true);
    expect(blocked.错误.some((e) => e.includes('Confirm the exhaustiveness assumption'))).toBe(true);

    const acknowledged = 分类假说集合(unasserted(true));
    expect(acknowledged.模式).toBe(假说集合模式.条件性相对权重);
    expect(acknowledged.错误).toEqual([]);
    expect(acknowledged.警告.some((w) => w.includes('conditional on the listed hypothesis set'))).toBe(true);
  });

  it('treats compatible hypotheses as pairwise-only', () => {
    const r = 分类假说集合([
      h('H1', 0.4, { hypothesis_relationships: { relation: 'compatible', exhaustive: false } }),
      h('H2', 0.4, { hypothesis_relationships: { relation: 'compatible', exhaustive: false } }),
    ]);
    expect(r.模式).toBe(假说集合模式.成对更新);
    expect(r.互斥).toBe(false);
    expect(r.警告.some((w) => w.includes('No joint normalized posterior'))).toBe(true);
  });

  it('blocks conditional hypotheses without a conditioning model', () => {
    const r = 分类假说集合([
      h('H1', 0.4, { hypothesis_relationships: { relation: 'conditional', exhaustive: false, conditional_on: [] } }),
      h('H2', 0.6, { hypothesis_relationships: { relation: 'mutually_exclusive', exhaustive: true } }),
    ]);
    expect(r.模式).toBe(假说集合模式.阻断);
    expect(r.错误.some((e) => e.includes('must name the hypotheses'))).toBe(true);
    expect(r.错误.some((e) => e.includes('conditioning model'))).toBe(true);
  });

  it('blocks unspecified relationships', () => {
    const r = 分类假说集合([
      h('H1', 0.5, { hypothesis_relationships: { relation: 'unspecified' } }),
      h('H2', 0.5, { hypothesis_relationships: { relation: 'unspecified' } }),
    ]);
    expect(r.模式).toBe(假说集合模式.阻断);
    expect(r.错误.length).toBeGreaterThan(0);
  });

  it('blocks hypotheses from different set_id values', () => {
    const r = 分类假说集合([
      h('H1', 0.5, { hypothesis_relationships: { relation: 'mutually_exclusive', exhaustive: true, set_id: 'set-a' } }),
      h('H2', 0.5, { hypothesis_relationships: { relation: 'mutually_exclusive', exhaustive: true, set_id: 'set-b' } }),
    ]);
    expect(r.模式).toBe(假说集合模式.阻断);
    expect(r.错误.some((e) => e.includes('different set_id'))).toBe(true);
  });

  it('detects duplicate hypothesis IDs', () => {
    const r = 分类假说集合([h('H1', 0.5), h('H1', 0.5)]);
    expect(r.错误.some((e) => e.includes('Duplicate'))).toBe(true);
  });

  it('warns about absorbing zero and one priors', () => {
    const zero = 验证假说(h('H1', 0));
    expect(zero.警告.some((w) => w.includes('absorbing'))).toBe(true);
    const one = 验证假说(h('H1', 1));
    expect(one.警告.some((w) => w.includes('absorbing'))).toBe(true);
  });

  it('returns a descriptive relationship matrix without inventing relations', () => {
    const m = 假说关系矩阵([
      h('H1', 0.5),
      { hypothesis_id: 'H2', prior_probability: 0.5, hypothesis_relationships: { relation: 'unspecified' } },
    ]);
    expect(m[0].relationships[0].target_id).toBe('H2');
    expect(m[0].relationships[0].relation).toBe('mutually_exclusive');
  });
});

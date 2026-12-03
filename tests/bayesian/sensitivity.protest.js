import { describe, it, expect } from 'vitest';
import {
  先验区间敏感性,
  似然区间敏感性,
  成对敏感性,
  生成敏感性摘要,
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

describe('Prior and likelihood sensitivity', () => {
  it('reports a posterior range for one-factor prior changes', () => {
    const r = 先验区间敏感性({
      假说: [h('H1', 0.5), h('H2', 0.5)],
      似然: { H1: 0.51, H2: 0.49 },
      范围: { H1: [0.4, 0.6], H2: [0.4, 0.6] },
    });
    expect(r.错误).toEqual([]);
    const row = r.行.find((x) => x.hypothesis_id === 'H1');
    expect(row.基线后验).toBeCloseTo(0.51, 10);
    expect(row.后验下限).toBeLessThan(row.基线后验);
    expect(row.后验上限).toBeGreaterThan(row.基线后验);
    expect(r.高敏感性).toBe(true);
    expect(r.排序翻转样本数).toBeGreaterThan(0);
  });

  it('reports a posterior range for one-factor likelihood changes', () => {
    const r = 似然区间敏感性({
      假说: [h('H1', 0.5), h('H2', 0.5)],
      似然: { H1: 0.51, H2: 0.49 },
      范围: { H1: [0.4, 0.6], H2: [0.4, 0.6] },
    });
    const row = r.行.find((x) => x.hypothesis_id === 'H1');
    expect(row.后验跨度).toBeGreaterThan(0.05);
    expect(r.高敏感性).toBe(true);
  });

  it('does not report sensitivity for a blocked hypothesis set', () => {
    const r = 先验区间敏感性({
      假说: [
        h('H1', 0.5),
        { ...h('H2', 0.5), hypothesis_relationships: { relation: 'unspecified' } },
      ],
      似然: { H1: 0.5, H2: 0.5 },
    });
    expect(r.行).toEqual([]);
    expect(r.错误.length).toBeGreaterThan(0);
  });

  it('reports a pairwise H-versus-¬H posterior range', () => {
    const r = 成对敏感性({
      先验: 0.5,
      pEgivenH: 0.8,
      pEgivenNotH: 0.2,
      先验范围: [0.4, 0.6],
      pEgivenH范围: [0.7, 0.9],
      pEgivenNotH范围: [0.1, 0.3],
      步数: 5,
    });
    expect(r.错误).toEqual([]);
    expect(r.行).toHaveLength(3);
    const priorRow = r.行.find((x) => x.parameter === 'prior');
    expect(priorRow.基线后验).toBeCloseTo(0.8, 10);
    expect(priorRow.后验下限).toBeLessThan(priorRow.基线后验);
    expect(priorRow.后验上限).toBeGreaterThan(priorRow.基线后验);
  });

  it('returns both prior and likelihood summaries', () => {
    const r = 生成敏感性摘要({
      假说: [h('H1', 0.5), h('H2', 0.5)],
      似然: { H1: 0.6, H2: 0.4 },
    });
    expect(r.先验.样本数).toBeGreaterThan(1);
    expect(r.似然.样本数).toBeGreaterThan(1);
    expect(r.说明).toMatch(/do not validate/);
  });
});

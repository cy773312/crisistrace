import { describe, it, expect } from 'vitest';
import {
  从工作区构建模型,
  运行工作区贝叶斯审计,
} from '../../src/bayesian/index.js';
import { 规范化贝叶斯 } from '../../src/logic/validation.js';

function workspace(overrides = {}) {
  return {
    贝叶斯: {
      观察: 'The crisis moved toward negotiation.',
      假说: [
        { id: 'h1', 名称: 'Deterrence worked', 先验: 0.5, pEgivenH: 0.8, 先验依据: 'Prior theory and case literature.' },
        { id: 'h2', 名称: 'Mutual restraint', 先验: 0.5, pEgivenH: 0.2, 先验依据: 'Rival reading of the same case.' },
      ],
      假说关系: {
        relation: 'mutually_exclusive',
        exhaustive: true,
        assumption_acknowledged: true,
      },
    },
    证据: [
      {
        id: 'e1',
        标题: 'Memorandum',
        来源类型: 'primary',
        作者或机构: 'National Archives',
        日期: '1962-10-16',
        引用: 'Box 1, Folder 2',
        页码: '12',
        原文摘录: 'The president directed further discussion.',
        研究者解释: 'The researcher reads this as a restraint signal.',
        关联假说id: 'h1',
        pEgivenH: 0.8,
        pEgivenNotH: 0.2,
        证据可靠性: 'high',
        相关性: 'high',
        公开权限: 'public',
        epistemic_source: 'EMPIRICAL_EVIDENCE',
        独立状态: 'assumed_conditionally_independent',
        独立说明: 'Only one item; independence is not at issue.',
      },
    ],
    ...overrides,
  };
}

describe('Workspace adapter', () => {
  it('maps legacy hypothesis fields without inventing provenance', () => {
    const m = 从工作区构建模型(workspace());
    expect(m.假说[0].hypothesis_id).toBe('h1');
    expect(m.假说[0].theoretical_source).toBe('');
    expect(m.证据[0].source_type).toBe('primary_document');
    expect(m.证据[0].associated_hypotheses[0].p_e_given_h).toBe(0.8);
  });

  it('preserves an unstated legacy relationship as unspecified and blocks it', () => {
    const w = workspace();
    delete w.贝叶斯.假说关系;
    const r = 运行工作区贝叶斯审计(w);
    expect(r.模型.假说关系.relation).toBe('unspecified');
    expect(r.错误.some((e) => e.includes('no stated relationship'))).toBe(true);
    expect(r.警告.some((x) => x.includes('preserves it as unspecified'))).toBe(true);
  });

  it('preserves unasserted exhaustiveness and blocks until acknowledged', () => {
    const w = workspace();
    w.贝叶斯.假说关系 = {
      relation: 'mutually_exclusive',
      exhaustive: null,
      assumption_acknowledged: false,
    };
    const r = 运行工作区贝叶斯审计(w);
    expect(r.模型.假说关系.exhaustive).toBeNull();
    expect(r.错误.some((e) => e.includes('Confirm the exhaustiveness assumption'))).toBe(true);
    expect(r.更新.后验).toBeNull();
  });

  it('does not coerce an explicit unspecified relationship', () => {
    const w = workspace();
    w.贝叶斯.假说关系 = {
      relation: 'unspecified',
      exhaustive: true,
      assumption_acknowledged: true,
    };
    const r = 运行工作区贝叶斯审计(w);
    expect(r.模型.假说关系.relation).toBe('unspecified');
    expect(r.错误.some((e) => e.includes('no stated relationship'))).toBe(true);
    expect(r.更新.后验).toBeNull();
  });

  it('passes a confirmed, fully sourced workspace with one evidence item', () => {
    const r = 运行工作区贝叶斯审计(workspace());
    expect(r.错误).toEqual([]);
    expect(r.更新.状态).toBe('ok');
    expect(r.更新.后验.h1).toBeCloseTo(0.8, 12);
  });

  it('maps an unknown legacy independence status to unknown and blocks', () => {
    const w = workspace();
    const 第二 = JSON.parse(JSON.stringify(w.证据[0]));
    第二.id = 'e2';
    第二.标题 = 'Second memorandum';
    第二.独立状态 = 'bogus';
    w.证据.push(第二);
    const r = 运行工作区贝叶斯审计(w);
    expect(r.模型.证据[1].independence.status).toBe('unknown');
    expect(r.联合似然可行性.ok).toBe(false);
  });

  it('rejects a simulated event and suppresses the posterior', () => {
    const w = workspace();
    w.证据[0].epistemic_source = 'SIMULATED_EVENT';
    const r = 运行工作区贝叶斯审计(w);
    expect(r.错误.some((e) => e.includes('Only EMPIRICAL_EVIDENCE'))).toBe(true);
    expect(r.更新.状态).toBe('blocked_by_evidence_audit');
    expect(r.更新.后验).toBeNull();
  });

  it('does not mutate the workspace', () => {
    const w = workspace();
    const before = JSON.stringify(w);
    运行工作区贝叶斯审计(w);
    expect(JSON.stringify(w)).toBe(before);
  });

  it('reports missing provenance instead of filling it in', () => {
    const w = workspace();
    w.证据[0].作者或机构 = '';
    w.证据[0].原文摘录 = '';
    const r = 运行工作区贝叶斯审计(w);
    expect(r.错误.some((e) => e.includes('author_or_institution'))).toBe(true);
    expect(r.错误.some((e) => e.includes('original_excerpt'))).toBe(true);
  });
});


describe('Workspace normalization preserves invalid inputs', () => {
  it('does not coerce an invalid relation or numeric strings into a normalized posterior', () => {
    const 贝叶斯 = 规范化贝叶斯({
      观察: 'x',
      假说: [
        { id: 'h1', 名称: 'A', 先验: 'oops', pEgivenH: 'oops' },
        { id: 'h2', 名称: 'B', 先验: 1, pEgivenH: 0.5 },
      ],
      假说关系: { relation: 'bogus', exhaustive: true, assumption_acknowledged: true },
    });
    expect(贝叶斯.假说[0].先验).toBeNull();
    expect(贝叶斯.假说[0].pEgivenH).toBeNull();
    expect(贝叶斯.假说关系.relation).toBe('unspecified');
    const 审计 = 运行工作区贝叶斯审计(贝叶斯);
    expect(审计.分类.模式).not.toBe('normalized_joint');
    expect(审计.更新.后验).toBeNull();
    expect(审计.错误.length).toBeGreaterThan(0);
  });
});

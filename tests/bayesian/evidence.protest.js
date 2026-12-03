import { describe, it, expect } from 'vitest';
import {
  审计证据来源,
  审计认识论隔离,
  审计证据依赖,
  从模拟事件创建经验证据,
  从候选机制生成可观察含义,
  知识来源类型,
} from '../../src/bayesian/index.js';

function e(overrides = {}) {
  return {
    evidence_id: 'E1',
    source_type: 'primary_document',
    source_title: 'Memorandum',
    author_or_institution: 'National Archives',
    publication_date: '1962-10-16',
    archive_reference: 'Box 1, Folder 2',
    page_number: '12',
    source_url: '',
    original_excerpt: 'The president directed further discussion.',
    researcher_interpretation: 'The researcher reads this as a restraint signal.',
    evidence_reliability: 'high',
    relevance: 'high',
    dependency_group: '',
    associated_hypotheses: [{ hypothesis_id: 'H1', p_e_given_h: 0.8, p_e_given_not_h: 0.2 }],
    coding_notes: '',
    redistribution_status: 'public',
    epistemic_source: 'EMPIRICAL_EVIDENCE',
    derived_from_simulation: false,
    derived_from_candidate_mechanism: false,
    independence: {
      status: 'assumed_conditionally_independent',
      group_id: '',
      note: 'The two items come from different agencies.',
      assumption_recorded: true,
    },
    ...overrides,
  };
}

describe('Evidence provenance and epistemic isolation', () => {
  it('passes a fully sourced empirical evidence item', () => {
    const r = 审计证据来源(e());
    expect(r.错误).toEqual([]);
  });

  it('requires the original excerpt and the researcher interpretation', () => {
    expect(审计证据来源(e({ original_excerpt: '' })).错误.length).toBe(1);
    expect(审计证据来源(e({ researcher_interpretation: '' })).错误.length).toBe(1);
  });

  it('requires an archive reference or a URL', () => {
    const r = 审计证据来源(e({ archive_reference: '', source_url: '' }));
    expect(r.错误.some((x) => x.includes('archive_reference_or_source_url'))).toBe(true);
  });

  it('warns when reliability, relevance, or permission status is unassessed', () => {
    const r = 审计证据来源(e({ evidence_reliability: 'unassessed', relevance: 'unassessed', redistribution_status: 'unknown' }));
    expect(r.警告.length).toBeGreaterThanOrEqual(3);
  });

  it('warns when a restricted source still carries an excerpt', () => {
    const r = 审计证据来源(e({ redistribution_status: 'restricted_not_exported' }));
    expect(r.警告.some((x) => x.includes('restricted'))).toBe(true);
  });

  it('accepts only EMPIRICAL_EVIDENCE in an empirical update', () => {
    expect(审计认识论隔离([e()]).错误).toEqual([]);
    for (const source of [
      知识来源类型.模拟事件,
      知识来源类型.模型假设,
      知识来源类型.研究者判断,
      知识来源类型.候选机制,
    ]) {
      const r = 审计认识论隔离([e({ epistemic_source: source })]);
      expect(r.错误.length).toBe(1);
    }
  });

  it('rejects evidence derived from simulation or a candidate mechanism', () => {
    expect(审计认识论隔离([e({ derived_from_simulation: true })]).错误.length).toBe(1);
    expect(审计认识论隔离([e({ derived_from_candidate_mechanism: true })]).错误.length).toBe(1);
  });

  it('refuses to convert a simulated event into empirical evidence', () => {
    const r = 从模拟事件创建经验证据({ event_id: 'run:000001' });
    expect(r.ok).toBe(false);
    expect(r.epistemic_source).toBe(知识来源类型.模拟事件);
    expect(r.error).toMatch(/cannot be converted/);
  });

  it('allows a candidate mechanism to generate an observable implication, not evidence', () => {
    const r = 从候选机制生成可观察含义(
      { candidate_id: 'C1' },
      { 可观察含义: 'If the mechanism operated, we should find a contemporaneous cable.' },
    );
    expect(r.ok).toBe(true);
    expect(r.usable_as_empirical_evidence).toBe(false);
    expect(r.epistemic_source).toBe(知识来源类型.候选机制);
  });

  it('rejects a candidate mechanism step with no observable implication', () => {
    const r = 从候选机制生成可观察含义({ candidate_id: 'C1' }, {});
    expect(r.ok).toBe(false);
  });

  it('audits dependency groups as researcher declarations', () => {
    const r = 审计证据依赖([
      e({ evidence_id: 'E1', dependency_group: 'same-cable' }),
      e({ evidence_id: 'E2', dependency_group: 'same-cable' }),
      e({ evidence_id: 'E3', dependency_group: '' }),
    ]);
    expect(r.组).toHaveLength(1);
    expect(r.组[0].evidence_ids).toEqual(['E1', 'E2']);
  });

  it('flags declared-but-unmodeled dependence', () => {
    const r = 审计证据依赖([
      e({ evidence_id: 'E1', independence: { status: 'dependent_unmodeled' } }),
    ]);
    expect(r.未建模).toHaveLength(1);
  });
});

import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { 序列化假说, 序列化证据 } from '../../src/bayesian/index.js';

function 读取schema(文件名) {
  const 路径 = fileURLToPath(new URL(`../../schemas/${文件名}`, import.meta.url));
  return JSON.parse(fs.readFileSync(路径, 'utf8'));
}

describe('Hypothesis and evidence JSON schemas', () => {
  it('defines a hypothesis schema with the required Phase 3.7 fields', () => {
    const s = 读取schema('hypothesis.schema.json');
    expect(s.$schema).toContain('2020-12');
    expect(s.properties.schema.const).toBe('crisistrace-hypothesis/v1');
    for (const key of [
      'hypothesis_id',
      'hypothesis_statement',
      'theoretical_source',
      'scope_conditions',
      'expected_observations',
      'competing_hypotheses',
      'prior_probability',
      'prior_justification',
      'hypothesis_relationships',
    ]) {
      expect(s.properties).toHaveProperty(key);
    }
    expect(s.properties.hypothesis_relationships.properties.relation.enum).toContain('compatible');
    expect(s.properties.hypothesis_relationships.properties.exhaustive.type).toContain('null');
  });

  it('defines an evidence schema that separates excerpt and interpretation', () => {
    const s = 读取schema('evidence.schema.json');
    expect(s.properties.schema.const).toBe('crisistrace-evidence/v1');
    for (const key of [
      'evidence_id',
      'source_type',
      'source_title',
      'author_or_institution',
      'publication_date',
      'archive_reference',
      'page_number',
      'source_url',
      'original_excerpt',
      'researcher_interpretation',
      'evidence_reliability',
      'relevance',
      'dependency_group',
      'associated_hypotheses',
      'coding_notes',
      'epistemic_source',
      'independence',
    ]) {
      expect(s.properties).toHaveProperty(key);
    }
    expect(s.properties.epistemic_source.enum).toContain('EMPIRICAL_EVIDENCE');
    expect(s.properties.epistemic_source.enum).toContain('SIMULATED_EVENT');
    expect(s.allOf).toHaveLength(1);
  });

  it('serializes internal objects into schema-shaped documents', () => {
    const h = 序列化假说({
      hypothesis_id: 'H1',
      hypothesis_statement: 'H1',
      prior_probability: 0.5,
      prior_justification: 'Prior',
      hypothesis_relationships: {
        relation: 'mutually_exclusive',
        exhaustive: true,
        assumption_acknowledged: true,
      },
      legacy_relationship_default: true,
    });
    expect(h.schema).toBe('crisistrace-hypothesis/v1');
    expect(h).not.toHaveProperty('legacy_relationship_default');
    expect(h.hypothesis_relationships.relation).toBe('mutually_exclusive');

    const e = 序列化证据({
      evidence_id: 'E1',
      source_type: 'primary_document',
      source_title: 'Memo',
      author_or_institution: 'Archive',
      archive_reference: 'Box 1',
      original_excerpt: 'Excerpt',
      researcher_interpretation: 'Interpretation',
      epistemic_source: 'EMPIRICAL_EVIDENCE',
      associated_hypotheses: [{ hypothesis_id: 'H1', p_e_given_h: 0.8 }],
      independence: { status: 'assumed_conditionally_independent' },
      legacy_source_class_assumed: true,
    });
    expect(e.schema).toBe('crisistrace-evidence/v1');
    expect(e).not.toHaveProperty('legacy_source_class_assumed');
    expect(e.epistemic_source).toBe('EMPIRICAL_EVIDENCE');
  });

  it('requires empirical evidence to be marked as not derived from simulation', () => {
    const s = 读取schema('evidence.schema.json');
    const clause = s.allOf[0];
    expect(clause.if.properties.epistemic_source.const).toBe('EMPIRICAL_EVIDENCE');
    expect(clause.then.properties.derived_from_simulation.const).toBe(false);
    expect(clause.then.properties.derived_from_candidate_mechanism.const).toBe(false);
  });
});

import { describe, it, expect } from 'vitest';
import fs from 'fs';
import {
  机制模板库,
  模板版本,
  获取模板,
} from '../../src/mechanisms/templates.js';

const 模板必填字段 = [
  'mechanism_id',
  'mechanism_name',
  'theoretical_source',
  'scope_conditions',
  'required_event_types',
  'event_order_constraints',
  'actor_relationships',
  'state_conditions',
  'expected_intermediate_states',
  'alternative_explanations',
  'exclusion_conditions',
];

describe('机制模板库', () => {
  it('包含 Phase 3.6 要求的六个机制方向', () => {
    expect(机制模板库).toHaveLength(6);
    const ids = 机制模板库.map((t) => t.mechanism_id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toContain('MECH-THREAT-ESCALATION');
    expect(ids).toContain('MECH-DETERRENCE-RESTRAINT');
    expect(ids).toContain('MECH-INCOMPLETE-INFO-ESCALATION');
    expect(ids).toContain('MECH-TRUST-NEGOTIATION');
    expect(ids).toContain('MECH-MUTUAL-CONCESSION');
    expect(ids).toContain('MECH-COMMITMENT-CONSTRAINT');
  });

  it('每个模板都有理论来源、范围条件、事件与替代解释', () => {
    for (const 模板 of 机制模板库) {
      for (const 字段 of 模板必填字段) {
        expect(模板[字段], `${模板.mechanism_id}.${字段}`).toBeDefined();
      }
      expect(模板.theoretical_source.length).toBeGreaterThan(0);
      expect(模板.alternative_explanations.length).toBeGreaterThan(0);
      expect(模板.exclusion_conditions.length).toBeGreaterThan(0);
      expect(模板.expected_intermediate_states.length).toBeGreaterThan(0);
      expect(模板.template_version).toBe(模板版本);
    }
  });

  it('模板条件带稳定规则 ID、描述与权重', () => {
    for (const 模板 of 机制模板库) {
      for (const 条件 of 模板.conditions || []) {
        expect(条件.rule_id).toMatch(/^[A-Z0-9-]+\./);
        expect(条件.description.length).toBeGreaterThan(0);
        expect(typeof 条件.required).toBe('boolean');
        expect(条件.weight).toBeGreaterThan(0);
        expect(typeof 条件.rule).toBe('string');
      }
    }
  });

  it('战略承诺模板明确标记为模型未实现，不自动生成候选', () => {
    const 承诺 = 获取模板('MECH-COMMITMENT-CONSTRAINT');
    expect(承诺.active).toBe(false);
    expect(承诺.model_support).toBe('theoretical_only');
    expect(承诺.inactive_reason).toContain('未');
    expect(承诺.does_not_establish.join(' ')).toContain('承诺');
  });

  it('模板不以最终结局标签作为匹配条件', () => {
    for (const 模板 of 机制模板库) {
      const 文本 = JSON.stringify(模板);
      expect(文本).not.toContain('结局.标签');
      expect(文本).not.toContain('冲突升级最终紧张度');
    }
  });

  it('每个模板都声明不能证明什么', () => {
    for (const 模板 of 机制模板库) {
      expect(模板.does_not_establish.length).toBeGreaterThan(0);
      expect(模板.missing_empirical_evidence.length).toBeGreaterThan(0);
    }
  });
});

describe('机制 schema 文件', () => {
  it('JSON Schema 可解析且包含模板与候选定义', () => {
    const schema = JSON.parse(fs.readFileSync('./schemas/mechanism.schema.json', 'utf8'));
    expect(schema.$schema).toContain('2020-12');
    expect(schema.$defs.template.required).toEqual(
      expect.arrayContaining(['mechanism_id', 'mechanism_name', 'theoretical_source']),
    );
    expect(schema.properties.schema.const).toBe('crisistrace-mechanism/v1');
    expect(schema.properties.match_status.enum).toEqual(['matched', 'partial', 'excluded']);
    expect(schema.$defs.review.properties.review_status.enum).toEqual([
      'automatically_suggested',
      'researcher_reviewed',
      'researcher_confirmed_model_consistent',
      'researcher_rejected',
      'requires_further_evidence',
    ]);
  });
});

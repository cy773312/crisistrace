import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { 按id获取场景 } from '../../src/logic/scenarios.js';
import { 运行基准 } from '../../src/counterfactual/baseline.js';
import { 验证干预, 序列化干预 } from '../../src/counterfactual/intervention.js';

const schema = JSON.parse(
  readFileSync(new URL('../../schemas/intervention.schema.json', import.meta.url), 'utf8'),
);

describe('干预 schema · 结构', () => {
  it('使用 JSON Schema 2020-12 并声明核心必填字段', () => {
    expect(schema.$schema).toContain('2020-12');
    for (const 字段 of [
      'schema',
      'intervention_id',
      'baseline_run_id',
      'intervention_type',
      'application_stage',
      'intervention_round',
      'intervention_mode',
      'changes',
      'affected_variables',
      'theoretical_justification',
      'composite',
      'source',
    ]) {
      expect(schema.required).toContain(字段);
    }
    expect(schema.additionalProperties).toBe(false);
  });

  it('干预类型与模式枚举完整', () => {
    expect(schema.properties.intervention_type.enum).toEqual([
      'INITIAL_PARAMETER',
      'DYNAMIC_STATE',
      'ACTION',
      'INFORMATION',
      'RULE',
    ]);
    expect(schema.properties.intervention_mode.enum).toEqual(['one_shot', 'sustained']);
    expect(schema.properties.application_stage.enum).toEqual(['BEFORE_RUN', 'ROUND_START']);
  });

  it('changes 与 target 的结构约束可被检查', () => {
    expect(schema.properties.changes.minItems).toBe(1);
    expect(schema.$defs.change.required).toEqual([
      'target',
      'original_value',
      'modified_value',
    ]);
    expect(schema.$defs.target.required).toEqual(['actor_id', 'variable', 'path']);
    expect(schema.$defs.change.additionalProperties).toBe(false);
  });
});

describe('干预 schema · 序列化实例', () => {
  it('序列化干预包含 schema 要求的字段且没有内部辅助字段', () => {
    const 场景 = 按id获取场景('cuban-1962');
    const 基准 = 运行基准(场景, { 种子: 22 });
    const 验证 = 验证干预({
      intervention_type: 'ACTION',
      intervention_round: 4,
      intervention_mode: 'one_shot',
      changes: [
        { target: { actor_id: 'ussr', variable: '行动' }, modified_value: 'concede' },
      ],
      theoretical_justification: 'Schema example.',
    }, { 场景, 基准 });
    const s = 序列化干预(验证.intervention);
    for (const 字段 of schema.required) {
      expect(s[字段]).not.toBeUndefined();
    }
    expect(s.schema).toBe('crisistrace-intervention/v1');
    expect(s.changes[0]._回合).toBeUndefined();
    expect(s.changes[0]._基线原值).toBeUndefined();
  });
});

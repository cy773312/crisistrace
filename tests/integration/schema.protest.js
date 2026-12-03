import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { 构建研究包, 研究包schema } from '../../src/integration/index.js';
import { 古巴场景, 运行示例, 机制示例 } from './fixtures.js';

const schema = JSON.parse(
  readFileSync(new URL('../../schemas/research_bundle.schema.json', import.meta.url), 'utf8'),
);

describe('research_bundle.schema.json', () => {
  it('声明正确的 schema id 与必需字段', () => {
    expect(schema.$schema).toContain('json-schema.org');
    expect(schema.properties.schema.const).toBe(研究包schema);
    expect(schema.required).toContain('study');
    expect(schema.required).toContain('provenance');
    expect(schema.required).toContain('validation');
  });

  it('构建出的研究包包含 schema 要求的全部顶层字段', () => {
    const { 场景, 记录 } = 运行示例(22);
    const 包 = 构建研究包({ 场景, 记录, 机制: 机制示例(场景, 记录) });
    for (const key of schema.required) {
      expect(包, `missing ${key}`).toHaveProperty(key);
    }
    expect(包.schema).toBe(schema.properties.schema.const);
  });

  it('工件定义覆盖反事实与不确定性模块', () => {
    expect(schema.$defs.counterfactualArtifact.properties.schema.const)
      .toBe('crisistrace-counterfactual-artifact/v1');
    expect(schema.$defs.uncertaintyArtifact.properties.schema.const)
      .toBe('crisistrace-uncertainty-artifact/v1');
  });
});

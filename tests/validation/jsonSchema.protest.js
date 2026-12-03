import { describe, it, expect } from 'vitest';
import {
  验证结构,
  验证研究包结构,
  结构schema名称,
} from '../../src/validation/jsonSchema.js';
import { 规范化场景 } from '../../src/logic/validation.js';
import { 按id获取场景, 克隆场景 } from '../../src/logic/scenarios.js';
import { 运行推演 } from '../../src/logic/simulation.js';
import { 构建运行追踪 } from '../../src/tracing/runTrace.js';
import { 提取事件候选机制 } from '../../src/mechanisms/index.js';
import { 构建研究包 } from '../../src/integration/index.js';
import { 序列化假说, 序列化证据 } from '../../src/bayesian/serialization.js';
import { 规范化干预, 序列化干预 } from '../../src/counterfactual/intervention.js';

function 古巴() {
  return 按id获取场景('cuban-1962');
}

describe('JSON Schema 运行时校验', () => {
  it('全部冻结 schema 都可编译', () => {
    expect(结构schema名称).toEqual([
      'scenario',
      'event',
      'run',
      'evidence',
      'hypothesis',
      'intervention',
      'mechanism',
      'research_bundle',
    ]);
    for (const 名称 of 结构schema名称) {
      expect(() => 验证结构(名称, {})).not.toThrow();
    }
  });

  it('Scenario：规范化预设通过，缺失行为体数值被拒绝', () => {
    const 场景 = 规范化场景(古巴());
    expect(验证结构('scenario', 场景).ok).toBe(true);
    const 坏 = 克隆场景(场景);
    delete 坏.行为体[0].能力;
    const 结果 = 验证结构('scenario', 坏);
    expect(结果.ok).toBe(false);
    expect(结果.errors.join(' ')).toMatch(/能力/);
  });

  it('Event 与 Run：真实轨迹通过，删除必填字段被拒绝', () => {
    const 记录 = 运行推演(古巴(), { 种子: 22 });
    expect(验证结构('event', 记录.事件[0]).ok).toBe(true);
    expect(验证结构('run', 构建运行追踪(记录)).ok).toBe(true);
    const 坏事件 = { ...记录.事件[0] };
    delete 坏事件.event_id;
    expect(验证结构('event', 坏事件).ok).toBe(false);
  });

  it('Mechanism：真实候选通过，篡改 match_status 被拒绝', () => {
    const 记录 = 运行推演(古巴(), { 种子: 22 });
    const 候选 = 提取事件候选机制(记录).候选;
    expect(候选.length).toBeGreaterThan(0);
    expect(验证结构('mechanism', 候选[0]).ok).toBe(true);
    expect(验证结构('mechanism', { ...候选[0], match_status: 'verified' }).ok).toBe(false);
  });

  it('Hypothesis 与 Evidence：序列化输出通过，非法枚举被拒绝', () => {
    const 假说 = 序列化假说({
      id: 'h1',
      hypothesis_statement: 'Coercive diplomacy produced the settlement.',
      prior_probability: 0.4,
      prior_justification: 'Researcher prior.',
      hypothesis_relationships: { relation: 'mutually_exclusive' },
    });
    expect(验证结构('hypothesis', 假说).ok).toBe(true);
    expect(验证结构('hypothesis', { ...假说, prior_probability: 1.4 }).ok).toBe(false);

    const 证据 = 序列化证据({
      id: 'e1',
      标题: 'Excerpt',
      原文摘录: 'Text',
      研究者解释: 'Interpretation',
      来源类型: 'primary_document',
      关联假说: [{ hypothesis_id: 'h1' }],
      独立状态: 'unknown',
      epistemic_source: 'EMPIRICAL_EVIDENCE',
    });
    expect(验证结构('evidence', 证据).ok).toBe(true);
    expect(验证结构('evidence', { ...证据, epistemic_source: 'SIMULATION' }).ok).toBe(false);
  });

  it('Intervention：序列化输出通过，缺失 changes 被拒绝', () => {
    const 干预 = 规范化干预({
      intervention_type: 'ACTION',
      intervention_round: 3,
      intervention_mode: 'one_shot',
      intervention_duration: 1,
      changes: [{
        target: { actor_id: 'us', variable: '行动' },
        modified_value: 'concede',
      }],
      theoretical_justification: 'Schema fixture.',
      baseline_run_id: 'baseline-x',
      scenario: 古巴(),
    });
    const 文档 = 序列化干预(干预);
    expect(验证结构('intervention', 文档).ok).toBe(true);
    expect(验证结构('intervention', { ...文档, changes: [] }).ok).toBe(false);
  });

  it('Research Bundle：真实研究包通过，缺少 study_id 被拒绝', () => {
    const 场景 = 规范化场景(古巴());
    const 记录 = 运行推演(场景, { 种子: 22 });
    const 包 = 构建研究包({ 场景, 记录 });
    expect(验证研究包结构(包).ok).toBe(true);
    const 坏 = JSON.parse(JSON.stringify(包));
    delete 坏.study.study_id;
    const 结果 = 验证研究包结构(坏);
    expect(结果.ok).toBe(false);
    expect(结果.errors.join(' ')).toMatch(/study_id/);
  });

  it('Schema 通过不代表科学有效：一个结构合法但空洞的场景仍通过 schema', () => {
    const 场景 = 规范化场景({
      id: 'empty',
      name: '',
      行为体: [
        { id: 'a', 名称: 'A', 能力: 0.5, 决心: 0.5, 风险容忍: 0.5, 初始信任: 0.5, 立场: 50, 利益: [] },
        { id: 'b', 名称: 'B', 能力: 0.5, 决心: 0.5, 风险容忍: 0.5, 初始信任: 0.5, 立场: 50, 利益: [] },
      ],
    });
    expect(验证结构('scenario', 场景).ok).toBe(true);
  });
});

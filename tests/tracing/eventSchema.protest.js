import { describe, it, expect } from 'vitest';
import fs from 'fs';
import {
  模型版本,
  事件类型,
  事件类型列表,
  溯源类型,
  溯源类型列表,
  事件必填字段,
  事件类型说明,
} from '../../src/tracing/eventTypes.js';
import { 运行推演 } from '../../src/logic/simulation.js';
import { 按id获取场景 } from '../../src/logic/scenarios.js';
import { 构建运行追踪 } from '../../src/tracing/runTrace.js';

describe('事件 schema · 常量与文件', () => {
  it('事件类型与溯源类型覆盖 Phase 3.5 要求', () => {
    expect(事件类型列表).toEqual([
      'Observation',
      'BeliefUpdate',
      'Decision',
      'Action',
      'Interaction',
      'StateTransition',
      'Environmental',
      'Intervention',
      'Termination',
    ]);
    expect(溯源类型列表).toEqual([
      'observed',
      'computed',
      'rule_triggered',
      'data_dependency',
      'time_order',
      'researcher_annotation',
    ]);
    expect(Object.keys(事件类型说明)).toHaveLength(事件类型列表.length);
    expect(模型版本).toContain('crisistrace');
  });

  it('JSON Schema 文件可解析且字段一致', () => {
    const event = JSON.parse(fs.readFileSync('./schemas/event.schema.json', 'utf8'));
    const run = JSON.parse(fs.readFileSync('./schemas/run.schema.json', 'utf8'));
    expect(event.required).toEqual(事件必填字段);
    expect(event.properties.event_type.enum).toEqual(事件类型列表);
    expect(event.properties.provenance_type.enum).toEqual(溯源类型列表);
    expect(run.properties.schema.const).toBe('crisistrace-trace/v1');
    expect(run.required).toContain('events');
  });
});

describe('事件 schema · 实际记录', () => {
  it('每个事件有唯一 ID、稳定顺序与必填字段', () => {
    const 记录 = 运行推演(按id获取场景('cuban-1962'), { 种子: 22 });
    const 事件 = 记录.事件;
    expect(事件.length).toBeGreaterThan(0);
    const ids = new Set();
    let 上一序号 = 0;
    for (const e of 事件) {
      for (const 字段 of 事件必填字段) {
        expect(e[字段]).toBeDefined();
        expect(e[字段]).not.toBe('');
      }
      expect(ids.has(e.event_id)).toBe(false);
      ids.add(e.event_id);
      expect(e.sequence).toBeGreaterThan(上一序号);
      上一序号 = e.sequence;
      expect(e.run_id).toBe(记录.记录id);
      expect(e.scenario_id).toBe('cuban-1962');
      expect(事件类型列表).toContain(e.event_type);
      expect(溯源类型列表).toContain(e.provenance_type);
    }
  });

  it('运行级溯源封装包含模型版本、种子、参数与事件数', () => {
    const 记录 = 运行推演(按id获取场景('cuban-1962'), { 种子: 22 });
    const 追踪 = 构建运行追踪(记录);
    expect(追踪.schema).toBe('crisistrace-trace/v1');
    expect(追踪.run_id).toBe(记录.记录id);
    expect(追踪.model_version).toBe(模型版本);
    expect(追踪.seed).toBe(22);
    expect(追踪.event_count).toBe(记录.事件.length);
    expect(追踪.events).toHaveLength(记录.事件.length);
  });
});

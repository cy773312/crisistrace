import { describe, it, expect } from 'vitest';
import {
  研究标识,
  场景指纹,
  构建溯源图,
  验证溯源引用,
} from '../../src/integration/index.js';
import { 提取事件候选机制 } from '../../src/mechanisms/index.js';
import { 古巴场景, 运行示例, 机制示例, 贝叶斯示例, 证据示例 } from './fixtures.js';

describe('研究标识', () => {
  it('同一场景、种子和模型版本得到同一 study_id', () => {
    const { 场景, 记录 } = 运行示例(22);
    const a = 研究标识({ 场景, 记录 });
    const b = 研究标识({ 场景: 古巴场景(), 记录 });
    expect(a.study_id).toBe(b.study_id);
    expect(a.scenario_fingerprint).toBe(场景指纹(场景));
    expect(a.run_id).toBe(记录.记录id);
  });

  it('种子或场景变化会改变 study_id', () => {
    const { 场景, 记录 } = 运行示例(22);
    const a = 研究标识({ 场景, 记录 });
    const b = 研究标识({ 场景, 记录: { ...记录, 种子: 23 } });
    const 改场景 = { ...场景, name: `${场景.name} (modified)` };
    const c = 研究标识({ 场景: 改场景, 记录 });
    expect(a.study_id).not.toBe(b.study_id);
    expect(a.study_id).not.toBe(c.study_id);
  });
});

describe('溯源图与引用校验', () => {
  it('为真实存在的模块建立依赖边', () => {
    const { 场景, 记录 } = 运行示例(22);
    const 机制 = 机制示例(场景, 记录);
    const 事件候选 = 提取事件候选机制(记录);
    const graph = 构建溯源图({
      场景,
      记录,
      机制,
      事件候选机制: 事件候选,
      贝叶斯: 贝叶斯示例(),
      证据: 证据示例(),
    });
    const types = graph.nodes.map((n) => n.type);
    expect(types).toContain('scenario');
    expect(types).toContain('simulation_run');
    expect(types).toContain('event_trace');
    expect(types).toContain('candidate_mechanism_chain');
    expect(types).toContain('evidence');
    expect(types).toContain('bayesian_evaluation');
    const runEdge = graph.edges.find((e) => e.to.startsWith('run:'));
    expect(runEdge.from).toMatch(/^scenario:/);
    const evidenceNode = graph.nodes.find((n) => n.type === 'evidence');
    expect(evidenceNode.source).toBe('empirical_evidence');
    expect(evidenceNode.depends_on).toEqual([]);
  });

  it('有效引用通过检查', () => {
    const { 场景, 记录 } = 运行示例(22);
    const 机制 = 机制示例(场景, 记录);
    const 检查 = 验证溯源引用({
      场景,
      记录,
      机制,
      事件候选机制: 提取事件候选机制(记录),
      贝叶斯: 贝叶斯示例(),
      证据: 证据示例(),
    });
    expect(检查.ok).toBe(true);
    expect(检查.errors).toEqual([]);
  });

  it('机制链指向另一次运行时报告引用错误', () => {
    const { 场景, 记录 } = 运行示例(22);
    const 机制 = { ...机制示例(场景, 记录), 记录id: 'sim-other-run' };
    const 检查 = 验证溯源引用({ 场景, 记录, 机制 });
    expect(检查.ok).toBe(false);
    expect(检查.errors.join(' ')).toMatch(/mechanism_run_match/);
  });

  it('事件候选引用不存在的事件时报告错误', () => {
    const { 场景, 记录 } = 运行示例(22);
    const 候选 = 提取事件候选机制(记录);
    const 篡改 = {
      ...候选,
      候选: 候选.候选.length
        ? [{ ...候选.候选[0], matched_event_ids: ['event-does-not-exist'] }]
        : [{ candidate_id: 'fake', matched_event_ids: ['event-does-not-exist'] }],
    };
    const 检查 = 验证溯源引用({ 场景, 记录, 事件候选机制: 篡改 });
    expect(检查.ok).toBe(false);
    expect(检查.errors.join(' ')).toMatch(/event_candidate_event_ids/);
  });

  it('证据关联不存在的机制环节时报告错误', () => {
    const { 场景, 记录 } = 运行示例(22);
    const 机制 = 机制示例(场景, 记录);
    const 证据 = [{ ...证据示例()[0], 关联环节id: 'm-does-not-exist' }];
    const 检查 = 验证溯源引用({
      场景,
      记录,
      机制,
      贝叶斯: 贝叶斯示例(),
      证据,
    });
    expect(检查.ok).toBe(true);
    expect(检查.warnings.join(' ')).toMatch(/absent from the current chain/);
    expect(检查.checks.find((c) => c.check === 'evidence_mechanism_links').ok).toBe(false);
  });

  it('证据关联不存在的假说时报告错误', () => {
    const { 场景, 记录 } = 运行示例(22);
    const 证据 = [{ ...证据示例()[0], 关联假说id: 'h-missing' }];
    const 检查 = 验证溯源引用({
      场景,
      记录,
      机制: 机制示例(场景, 记录),
      贝叶斯: 贝叶斯示例(),
      证据,
    });
    expect(检查.ok).toBe(false);
    expect(检查.errors.join(' ')).toMatch(/evidence_hypothesis_links/);
  });

  it('推演记录与当前场景不匹配时报告错误', () => {
    const { 场景, 记录 } = 运行示例(22);
    const 检查 = 验证溯源引用({
      场景: { ...场景, id: 'another-scenario' },
      记录,
    });
    expect(检查.ok).toBe(false);
    expect(检查.errors.join(' ')).toMatch(/run_scenario_match/);
  });
});

import { describe, it, expect } from 'vitest';
import {
  构建研究包,
  验证研究包,
  从研究包恢复状态,
  研究包schema,
  反事实工件schema,
  不确定性工件schema,
} from '../../src/integration/index.js';
import { 提取事件候选机制 } from '../../src/mechanisms/index.js';
import {
  运行基准,
  运行分支,
  比较运行,
} from '../../src/counterfactual/index.js';
import {
  构建固定设计,
  运行参数蒙特卡洛,
} from '../../src/monte_carlo/index.js';
import {
  古巴场景,
  运行示例,
  机制示例,
  贝叶斯示例,
  证据示例,
} from './fixtures.js';

function 小型不确定性(场景) {
  const 设计 = 构建固定设计(场景);
  const 结果 = 运行参数蒙特卡洛(场景, 设计, { 次数: 20, 种子: 22, 保留轨迹: false });
  return {
    设计类型: 'fixed',
    次数: 20,
    幅度: 0.1,
    设计,
    结果,
    分解: null,
    结构: null,
    稳定: null,
    局部: null,
    morris: null,
    sobol分析: null,
    mcmc运行: null,
    校准结果: null,
  };
}

function 小型反事实(场景, 记录) {
  const 基准 = 运行基准(场景, { 种子: 22 });
  const 干预 = {
    intervention_type: 'ACTION',
    intervention_round: 3,
    intervention_mode: 'one_shot',
    intervention_duration: 1,
    changes: [{ target: { actor_id: 场景.行为体[0].id, variable: '行动' }, modified_value: 'concede' }],
    theoretical_justification: 'Test fixture: force a concession to inspect the model-internal path.',
  };
  const 分支 = 运行分支(场景, 基准, 干预, { 随机流模式: 'single_shared' });
  const 比较 = 分支.record ? 比较运行(基准, 分支) : null;
  return {
    随机流: 'single_shared',
    类型: 'ACTION',
    干预,
    理论说明: 干预.theoretical_justification,
    基准,
    分支,
    比较,
    配对: null,
    错误: '',
  };
}

describe('Research Bundle 构建与校验', () => {
  it('将各模块放进同一文档并记录真实绑定', () => {
    const { 场景, 记录 } = 运行示例(22);
    const 机制 = 机制示例(场景, 记录);
    const 事件候选 = 提取事件候选机制(记录);
    const 包 = 构建研究包({
      场景,
      记录,
      机制,
      贝叶斯: 贝叶斯示例(),
      证据: 证据示例(),
      反事实: 小型反事实(场景, 记录),
      不确定性: 小型不确定性(场景),
      备注: 'Integration test note.',
    });
    expect(包.schema).toBe(研究包schema);
    expect(包.study.study_id).toMatch(/^study-/);
    expect(包.study.run_id).toBe(记录.记录id);
    expect(包.artifacts.run.记录id).toBe(记录.记录id);
    expect(包.artifacts.counterfactual.schema).toBe(反事实工件schema);
    expect(包.artifacts.uncertainty.schema).toBe(不确定性工件schema);
    expect(包.bindings.scenario_to_run.run_id).toBe(记录.记录id);
    expect(包.bindings.run_to_events.event_count).toBe(记录.事件.length);
    expect(包.bindings.run_to_mechanism_chain.step_count).toBe(机制.环节.length);
    expect(包.bindings.evidence_to_bayesian.evidence_ids).toContain('e-1');
    expect(包.provenance.nodes.some((n) => n.type === 'counterfactual_comparison')).toBe(true);
    expect(包.provenance.nodes.some((n) => n.type === 'uncertainty_analysis')).toBe(true);
    expect(包.researcher_notes).toBe('Integration test note.');
  });

  it('未运行反事实时面板空对象不会阻断研究包', () => {
    const { 场景, 记录 } = 运行示例(22);
    const 包 = 构建研究包({
      场景,
      记录,
      机制: 机制示例(场景, 记录),
      反事实: { 随机流: 'single_shared', 类型: 'ACTION', 基准: null, 比较: null, 配对: null },
    });
    expect(包.artifacts.counterfactual).toBeNull();
    expect(验证研究包(包).ok).toBe(true);
  });

  it('通过结构、引用和边界校验', () => {
    const { 场景, 记录 } = 运行示例(22);
    const 机制 = 机制示例(场景, 记录);
    const 包 = 构建研究包({
      场景,
      记录,
      机制,
      贝叶斯: 贝叶斯示例(),
      证据: 证据示例(),
      不确定性: 小型不确定性(场景),
    });
    const 验证 = 验证研究包(包);
    expect(验证.ok).toBe(true);
    expect(验证.errors).toEqual([]);
  });

  it('篡改事件候选引用后校验失败', () => {
    const { 场景, 记录 } = 运行示例(22);
    const 机制 = 机制示例(场景, 记录);
    const 包 = 构建研究包({ 场景, 记录, 机制, 证据: 证据示例() });
    if (包.artifacts.event_candidates?.候选?.length) {
      包.artifacts.event_candidates.候选[0].matched_event_ids = ['missing-event-id'];
    } else {
      包.artifacts.event_candidates = {
        run_id: 记录.记录id,
        候选: [{ candidate_id: 'fake', anchor_event_id: 'missing-event-id', matched_event_ids: [] }],
        排除: [],
      };
    }
    const 验证 = 验证研究包(包);
    expect(验证.ok).toBe(false);
    expect(验证.errors.join(' ')).toMatch(/event_candidate_event_ids/);
  });

  it('拒绝错误 schema', () => {
    const 验证 = 验证研究包({ schema: 'something-else' });
    expect(验证.ok).toBe(false);
  });

  it('拒绝缺少必需元数据的研究包', () => {
    const { 场景, 记录 } = 运行示例(22);
    const 包 = 构建研究包({ 场景, 记录, 机制: 机制示例(场景, 记录) });
    for (const key of ['software', 'model', 'bindings', 'access', 'boundaries', 'validation']) {
      const 副本 = JSON.parse(JSON.stringify(包));
      delete 副本[key];
      expect(验证研究包(副本).ok, key).toBe(false);
    }
  });

  it('限制导出的证据只保留脱敏摘录', () => {
    const { 场景, 记录 } = 运行示例(22);
    const 证据 = [{ ...证据示例()[0], 公开权限: 'restricted_not_exported' }];
    const 包 = 构建研究包({ 场景, 记录, 机制: 机制示例(场景, 记录), 证据 });
    expect(包.artifacts.evidence[0].原文摘录).toBe('[redacted: restricted source]');
    expect(包.artifacts.evidence[0].摘要).toBe('[redacted: restricted source]');
    expect(包.artifacts.evidence[0].笔记).toBe('[redacted: restricted source]');
    expect(包.access.restricted_evidence_ids).toContain('e-1');
  });

  it('从研究包恢复关键状态', () => {
    const { 场景, 记录 } = 运行示例(22);
    const 机制 = 机制示例(场景, 记录);
    const 包 = 构建研究包({
      场景,
      记录,
      机制,
      贝叶斯: 贝叶斯示例(),
      证据: 证据示例(),
      不确定性: 小型不确定性(场景),
      备注: 'Restore me.',
    });
    const 恢复 = 从研究包恢复状态(包);
    expect(恢复.场景.id).toBe(场景.id);
    expect(恢复.记录.记录id).toBe(记录.记录id);
    expect(恢复.机制.记录id).toBe(机制.记录id);
    expect(恢复.贝叶斯.假说.length).toBe(2);
    expect(恢复.证据[0].id).toBe('e-1');
    expect(恢复.不确定性.设计.parameters.every((p) => p.distribution === 'fixed')).toBe(true);
    expect(恢复.备注).toBe('Restore me.');
  });

  it('相同内容得到相同 bundle_id，不因运行耗时变化', () => {
    const { 场景, 记录 } = 运行示例(22);
    const a = 构建研究包({
      场景,
      记录,
      机制: 机制示例(场景, 记录),
      贝叶斯: 贝叶斯示例(),
      证据: 证据示例(),
      不确定性: 小型不确定性(场景),
    });
    const b = 构建研究包({
      场景,
      记录,
      机制: 机制示例(场景, 记录),
      贝叶斯: 贝叶斯示例(),
      证据: 证据示例(),
      不确定性: 小型不确定性(场景),
    });
    expect(a.bundle_id).toBe(b.bundle_id);
  });

  it('工件被篡改后校验失败', () => {
    const { 场景, 记录 } = 运行示例(22);
    const 包 = 构建研究包({
      场景,
      记录,
      机制: 机制示例(场景, 记录),
      贝叶斯: 贝叶斯示例(),
      证据: 证据示例(),
    });
    包.artifacts.evidence[0].标题 = 'tampered';
    const 验证 = 验证研究包(包);
    expect(验证.ok).toBe(false);
    expect(验证.errors.join(' ')).toMatch(/content hash/);
  });

  it('经过 JSON 序列化后仍可恢复', () => {
    const { 场景, 记录 } = 运行示例(22);
    const 包 = 构建研究包({
      场景,
      记录,
      机制: 机制示例(场景, 记录),
      贝叶斯: 贝叶斯示例(),
      证据: 证据示例(),
    });
    const 副本 = JSON.parse(JSON.stringify(包));
    const 恢复 = 从研究包恢复状态(副本);
    expect(恢复.记录.记录id).toBe(记录.记录id);
    expect(验证研究包(副本).ok).toBe(true);
  });
});

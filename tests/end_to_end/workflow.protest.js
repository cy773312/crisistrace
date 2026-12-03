import { describe, it, expect } from 'vitest';
import {
  构建研究包,
  验证研究包,
  从研究包恢复状态,
  复现运行,
  复现蒙特卡洛,
  复现等级,
  审计证据边界,
  研究包schema,
} from '../../src/integration/index.js';
import { 解析导入记录 } from '../../src/logic/importRecord.js';
import { 提取事件候选机制, 应用机制审阅 } from '../../src/mechanisms/index.js';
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
} from '../integration/fixtures.js';

function 完整研究() {
  const { 场景, 记录 } = 运行示例(22);
  const 机制 = 机制示例(场景, 记录);
  const 事件候选 = 提取事件候选机制(记录);
  const 审阅 = 应用机制审阅(事件候选.候选, {});
  const 贝叶斯 = 贝叶斯示例();
  const 证据 = 证据示例();

  const 基准 = 运行基准(场景, { 种子: 22 });
  const 干预 = {
    intervention_type: 'ACTION',
    intervention_round: 3,
    intervention_mode: 'one_shot',
    intervention_duration: 1,
    changes: [{ target: { actor_id: 场景.行为体[0].id, variable: '行动' }, modified_value: 'concede' }],
    theoretical_justification: 'End-to-end fixture: force one concession to inspect the model-internal branch.',
  };
  const 分支 = 运行分支(场景, 基准, 干预, { 随机流模式: 'single_shared' });
  const 比较 = 分支.record ? 比较运行(基准, 分支) : null;
  const 反事实 = {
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

  const 设计 = 构建固定设计(场景);
  const 结果 = 运行参数蒙特卡洛(场景, 设计, { 次数: 20, 种子: 22, 保留轨迹: false });
  const 不确定性 = {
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

  return {
    场景,
    记录,
    机制,
    事件候选,
    审阅,
    贝叶斯,
    证据,
    反事实,
    不确定性,
  };
}

describe('端到端研究工作流', () => {
  it('场景 → 推演 → 事件 → 候选机制 → 证据 → 贝叶斯 → 反事实 → 不确定性 → 研究包', () => {
    const 研究 = 完整研究();
    const 包 = 构建研究包({
      场景: 研究.场景,
      记录: 研究.记录,
      机制: 研究.机制,
      机制审阅: {},
      贝叶斯: 研究.贝叶斯,
      证据: 研究.证据,
      反事实: 研究.反事实,
      不确定性: 研究.不确定性,
      备注: 'End-to-end workflow.',
    });
    expect(包.schema).toBe(研究包schema);
    expect(验证研究包(包).ok).toBe(true);

    // 所有绑定指向真实存在的标识，而不是仅有一个界面对象。
    expect(包.bindings.scenario_to_run.run_id).toBe(研究.记录.记录id);
    expect(包.bindings.run_to_events.event_ids.length).toBeGreaterThan(0);
    expect(包.bindings.run_to_mechanism_chain.step_ids.length).toBe(研究.机制.环节.length);
    expect(包.bindings.evidence_to_bayesian.hypothesis_ids).toEqual(['h1', 'h2']);
    expect(包.bindings.baseline_to_comparison.baseline_run_id).toBe(研究.反事实.基准.baseline_run_id);
    expect(包.bindings.scenario_to_uncertainty.scenario_id).toBe(研究.场景.id);

    const nodeIds = new Set(包.provenance.nodes.map((n) => n.id));
    expect(nodeIds.has(`run:${研究.记录.记录id}`)).toBe(true);
    expect(nodeIds.has(`events:${研究.记录.记录id}`)).toBe(true);
    expect(nodeIds.has(`evidence:e-1`)).toBe(true);
    expect(nodeIds.has(`counterfactual-baseline:${研究.反事实.基准.baseline_run_id}`)).toBe(true);
  });

  it('导出为 JSON 后可由导入器完整恢复，并重跑复现', () => {
    const 研究 = 完整研究();
    const 包 = 构建研究包({
      场景: 研究.场景,
      记录: 研究.记录,
      机制: 研究.机制,
      贝叶斯: 研究.贝叶斯,
      证据: 研究.证据,
      反事实: 研究.反事实,
      不确定性: 研究.不确定性,
      备注: 'Round-trip test.',
    });
    const 原文 = JSON.stringify(包, null, 2);
    const 导入 = 解析导入记录(原文);
    expect(导入.ok).toBe(true);
    expect(导入.格式).toBe(研究包schema);
    const s = 导入.状态;
    expect(s.场景.id).toBe(研究.场景.id);
    expect(s.记录.记录id).toBe(研究.记录.记录id);
    expect(s.机制.环节.length).toBe(研究.机制.环节.length);
    expect(s.贝叶斯.假说.length).toBe(2);
    expect(s.证据[0].id).toBe('e-1');
    expect(s.反事实.基准.baseline_run_id).toBe(研究.反事实.基准.baseline_run_id);
    expect(s.不确定性.结果.n).toBe(20);
    expect(s.备注).toBe('Round-trip test.');

    const 复现 = 复现运行(s.场景, s.记录);
    expect(复现.level).toBe(复现等级.精确);
    const mc = 复现蒙特卡洛(s.场景, s.不确定性);
    expect(mc.level).toBe(复现等级.精确);
  });

  it('恢复后的证据仍是经验来源，模拟与候选机制未混入', () => {
    const 研究 = 完整研究();
    const 包 = 构建研究包({
      场景: 研究.场景,
      记录: 研究.记录,
      机制: 研究.机制,
      贝叶斯: 研究.贝叶斯,
      证据: 研究.证据,
      反事实: 研究.反事实,
      不确定性: 研究.不确定性,
    });
    const 恢复 = 从研究包恢复状态(包);
    expect(恢复.证据).toHaveLength(1);
    expect(恢复.证据[0].epistemic_source).toBe('EMPIRICAL_EVIDENCE');
    expect(恢复.证据[0].derived_from_simulation).toBe(false);
    expect(恢复.证据[0].derived_from_candidate_mechanism).toBe(false);
    expect(审计证据边界(恢复.证据).ok).toBe(true);

    const 候选ids = new Set(包.artifacts.event_candidates.候选.map((c) => c.candidate_id));
    expect(候选ids.size).toBeGreaterThan(0);
    expect(恢复.证据.some((e) => 候选ids.has(e.id))).toBe(false);
  });

  it('大于 4 MB 的研究包仍可导入', () => {
    const 研究 = 完整研究();
    const 包 = 构建研究包({
      场景: 研究.场景,
      记录: 研究.记录,
      机制: 研究.机制,
      贝叶斯: 研究.贝叶斯,
      证据: 研究.证据,
    });
    包.metadata.padding = 'x'.repeat(4_500_000);
    const 原文 = JSON.stringify(包);
    expect(原文.length).toBeGreaterThan(4_000_000);
    const 导入 = 解析导入记录(原文);
    expect(导入.ok).toBe(true);
    expect(导入.状态.记录.记录id).toBe(研究.记录.记录id);
  });

  it('模拟事件作为证据时研究包校验失败，不能被导入', () => {
    const 研究 = 完整研究();
    const 模拟证据 = [{
      ...证据示例()[0],
      epistemic_source: 'SIMULATED_EVENT',
      derived_from_simulation: true,
    }];
    const 包 = 构建研究包({
      场景: 研究.场景,
      记录: 研究.记录,
      机制: 研究.机制,
      贝叶斯: 研究.贝叶斯,
      证据: 模拟证据,
    });
    const 验证 = 验证研究包(包);
    expect(验证.ok).toBe(false);
    const 导入 = 解析导入记录(JSON.stringify(包));
    expect(导入.ok).toBe(false);
    expect(导入.error).toMatch(/研究包校验失败/);
  });

  it('反事实基线、推演记录和不确定性共享同一场景与种子，无数据污染', () => {
    const 研究 = 完整研究();
    expect(研究.反事实.基准.scenario_id).toBe(研究.场景.id);
    expect(研究.反事实.基准.seed).toBe(研究.记录.种子);
    expect(研究.反事实.基准.record.记录id).not.toBe(研究.记录.记录id);
    expect(研究.反事实.基准.record.场景id).toBe(研究.场景.id);
    expect(研究.不确定性.设计.parameters.every((p) => p.distribution === 'fixed')).toBe(true);
    expect(研究.不确定性.结果.seed).toBe(22);
    // 反事实分支与主推演是不同运行，不能把分支记录当成主记录。
    expect(研究.反事实.分支.record.记录id).not.toBe(研究.记录.记录id);
  });
});

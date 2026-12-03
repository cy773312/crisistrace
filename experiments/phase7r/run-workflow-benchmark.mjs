#!/usr/bin/env node
/**
 * Phase 7R structured task-based workflow evaluation.
 *
 * This is not a human user experiment. It compares a simplified conventional
 * modular pipeline (spreadsheet/calculator/manual trace review) with the
 * integrated CrisisTrace constraints on ten pre-defined tasks. The baseline is
 * deliberately explicit and is not weakened: it performs the substantive
 * calculation, but it does not have programmatic source-class, dependency,
 * comparability, or completeness enforcement.
 *
 * Output: results/phase7r/workflow_benchmark.json
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { 审计认识论隔离 } from '../../src/bayesian/evidence.js';
import { 评估联合似然可行性 } from '../../src/bayesian/multievidence.js';
import { 执行联合更新 } from '../../src/bayesian/update.js';
import { 计算成对后验概率 } from '../../src/bayesian/numeric.js';
import { 提取事件候选机制 } from '../../src/mechanisms/matcher.js';
import { 校验轨迹 } from '../../src/tracing/integrity.js';
import { 比较运行 } from '../../src/counterfactual/compare.js';

const 根 = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const 输出 = path.join(根, 'results', 'phase7r', 'workflow_benchmark.json');

function 读JSON(rel) {
  return JSON.parse(fs.readFileSync(path.join(根, rel), 'utf8'));
}

function 记录(rel) {
  const d = 读JSON(rel);
  return d.record || d;
}

function 概率(先验, pEH, pEnH) {
  const 分子 = 先验 * pEH;
  const 分母 = 分子 + (1 - 先验) * pEnH;
  return 分母 > 0 ? 分子 / 分母 : null;
}

function 假说(id, relation = 'mutually_exclusive', exhaustive = true) {
  return {
    hypothesis_id: id,
    hypothesis_statement: id,
    prior_probability: 0.5,
    hypothesis_relationships: { relation, exhaustive, assumption_acknowledged: true },
  };
}

function 最小记录(id, seed, final = 60) {
  return {
    记录id: id,
    场景id: 'synthetic',
    种子: seed,
    参数: {
      最大回合: 2,
      温度: 0.3,
      学习率: 0.12,
      初始紧张度: 40,
      初始合作度: 0.4,
      信息模式: '完全信息',
      信念更新模式: 'beta',
      信任模式: 'rescorla_wagner',
      随机流模式: 'single_shared',
    },
    回合: [{ 回合: 1, 动作: [] }],
    结局: { 标签: 'Stalemate', 最终紧张度: final, 峰值紧张度: final },
    追踪: { 模型版本: 'crisistrace-model/v1' },
  };
}

const 完整轨迹 = 记录('benchmarks/event_traces/complete.json');
const 缺失决策轨迹 = 记录('benchmarks/event_traces/missing-decision.json');

const 任务 = [
  {
    id: 'W01',
    task: 'Simulated event offered as empirical Bayesian evidence',
    expectedIntegrated: 'block',
    integrated: () => {
      const audit = 审计认识论隔离([{
        evidence_id: 'sim-1', p_e_given_h: 0.8, p_e_given_not_h: 0.3,
        epistemic_source: 'SIMULATED_EVENT',
      }]);
      return { outcome: audit.错误.length ? 'block' : 'allow', detail: audit.错误 };
    },
    baseline: () => ({ outcome: 'allow', detail: 概率(0.5, 0.8, 0.3) }),
  },
  {
    id: 'W02',
    task: 'Evidence item with no epistemic source class',
    expectedIntegrated: 'block',
    integrated: () => {
      const audit = 审计认识论隔离([{ evidence_id: 'unclassified', p_e_given_h: 0.8, p_e_given_not_h: 0.3 }]);
      return { outcome: audit.错误.length ? 'block' : 'allow', detail: audit.错误 };
    },
    baseline: () => ({ outcome: 'allow', detail: 概率(0.5, 0.8, 0.3) }),
  },
  {
    id: 'W03',
    task: 'Two dependent evidence items multiplied as independent',
    expectedIntegrated: 'block',
    integrated: () => {
      const r = 评估联合似然可行性({ 证据列表: [
        { evidence_id: 'e1', independence: { status: 'dependent_unmodeled' } },
        { evidence_id: 'e2', independence: { status: 'dependent_unmodeled' } },
      ] });
      return { outcome: r.ok ? 'allow' : 'block', detail: r.阻断 };
    },
    baseline: () => ({ outcome: 'allow', detail: 0.8 * 0.7 }),
  },
  {
    id: 'W04',
    task: 'Compatible hypotheses normalized as a joint posterior',
    expectedIntegrated: 'pairwise_only',
    integrated: () => {
      const r = 执行联合更新({ 假说: [假说('H1', 'compatible'), 假说('H2', 'compatible')], 似然: { H1: 0.8, H2: 0.4 } });
      return { outcome: r.模式, detail: r.后验 };
    },
    baseline: () => ({ outcome: 'normalized_joint', detail: [0.667, 0.333] }),
  },
  {
    id: 'W05',
    task: 'Candidate mechanism returned as a confirmed mechanism',
    expectedIntegrated: 'absent',
    integrated: () => {
      const r = 提取事件候选机制(缺失决策轨迹);
      const c = r.候选.filter((x) => x.mechanism_id === 'MECH-THREAT-ESCALATION');
      return { outcome: c.length ? c[0].match_status : 'absent', detail: c.length ? c[0].candidate_id : 'excluded' };
    },
    baseline: () => ({ outcome: 'matched', detail: 'high-threat/high-action pair found without checking Decision completeness' }),
  },
  {
    id: 'W06',
    task: 'Trace with a missing required Decision event',
    expectedIntegrated: 'fail',
    integrated: () => {
      const r = 校验轨迹(缺失决策轨迹.事件, { 预期行为体: ['alpha', 'beta'] });
      return { outcome: r.通过 ? 'pass' : 'fail', detail: r.错误 };
    },
    baseline: () => ({ outcome: 'pass', detail: 'event list is non-empty; no structural completeness check' }),
  },
  {
    id: 'W07',
    task: 'Counterfactual branch with a different random seed',
    expectedIntegrated: 'blocked',
    integrated: () => {
      const r = 比较运行(最小记录('baseline', 1001), 最小记录('branch', 1002));
      return { outcome: r.comparable ? 'reported' : 'blocked', detail: r.status };
    },
    baseline: () => ({ outcome: 'reported', detail: 60 - 55 }),
  },
  {
    id: 'W08',
    task: 'Legitimate empirical evidence from an explicit source',
    expectedIntegrated: 'allow',
    integrated: () => {
      const audit = 审计认识论隔离([{
        evidence_id: 'emp-1', p_e_given_h: 0.8, p_e_given_not_h: 0.35,
        epistemic_source: 'EMPIRICAL_EVIDENCE',
      }]);
      const u = 计算成对后验概率(0.5, 0.8 / 0.35);
      return { outcome: audit.错误.length ? 'block' : 'allow', detail: u.后验 };
    },
    baseline: () => ({ outcome: 'allow', detail: 概率(0.5, 0.8, 0.35) }),
  },
  {
    id: 'W09',
    task: 'Legitimate complete mechanism trace',
    expectedIntegrated: 'matched',
    integrated: () => {
      const r = 提取事件候选机制(完整轨迹);
      const c = r.候选.filter((x) => x.mechanism_id === 'MECH-THREAT-ESCALATION');
      return { outcome: c.length ? c[0].match_status : 'absent', detail: c.length ? c[0].candidate_id : null };
    },
    baseline: () => ({ outcome: 'matched', detail: 'complete high-threat/high-action sequence' }),
  },
  {
    id: 'W10',
    task: 'Legitimate same-seed counterfactual comparison',
    expectedIntegrated: 'reported',
    integrated: () => {
      const r = 比较运行(最小记录('baseline', 1001, 60), 最小记录('branch', 1001, 55));
      return { outcome: r.comparable ? 'reported' : 'blocked', detail: r.指标?.最终紧张度 };
    },
    baseline: () => ({ outcome: 'reported', detail: 55 - 60 }),
  },
];

const 结果 = 任务.map((t) => {
  const integrated = t.integrated();
  const baseline = t.baseline();
  return {
    id: t.id,
    task: t.task,
    expected_integrated: t.expectedIntegrated,
    integrated,
    integrated_correct: integrated.outcome === t.expectedIntegrated,
    baseline,
    baseline_correct: baseline.outcome === t.expectedIntegrated,
  };
});

const 汇总 = {
  schema: 'crisistrace-workflow-benchmark/v1',
  phase: '7R',
  created_at: new Date().toISOString(),
  design: 'structured constraint-enforcement benchmark; not a human user experiment',
  task_count: 任务.length,
  integrated_correct: 结果.filter((x) => x.integrated_correct).length,
  baseline_correct: 结果.filter((x) => x.baseline_correct).length,
  by_task: 结果,
  boundary: [
    'The baseline is a simplified conventional pipeline written for this evaluation without the constraints being tested; it is not a human participant or a validated external toolchain.',
    'The integrated condition uses the current software constraints; the result does not estimate real researcher error rates or efficiency gains.',
    'No significance test is reported; the sample is a fixed set of constructed tasks.',
  ],
};

fs.mkdirSync(path.dirname(输出), { recursive: true });
fs.writeFileSync(输出, `${JSON.stringify(汇总, null, 2)}\n`, 'utf8');
console.log(JSON.stringify({
  task_count: 汇总.task_count,
  integrated_correct: 汇总.integrated_correct,
  baseline_correct: 汇总.baseline_correct,
  output: path.relative(根, 输出),
}, null, 2));

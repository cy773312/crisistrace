#!/usr/bin/env node
/**
 * Phase 4.6 — candidate-mechanism pathway diagnostic.
 *
 * The mechanism matcher sees Intervention events that the baseline does not
 * have. This script measures how much of the raw baseline/branch candidate
 * difference is produced by those extra events, and how much remains when the
 * Intervention events are removed for the comparison.
 *
 * This is a diagnostic, not a formal outcome and not evidence that a mechanism
 * is true.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { 运行基准 } from '../../src/counterfactual/baseline.js';
import { 运行分支 } from '../../src/counterfactual/branch.js';
import { 提取事件候选机制 } from '../../src/mechanisms/matcher.js';

const 根 = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const 输出 = path.join(根, 'results', 'raw', 'counterfactual', 'mechanism_pathway_check.json');
const 预注册 = JSON.parse(fs.readFileSync(path.join(根, 'experiments', 'counterfactual', 'interventions.json'), 'utf8'));
const SEEDS = Array.from({ length: 50 }, (_, i) => 20001 + i);
const 随机流模式 = 'actor_round';

function 读取JSON(路径) {
  return JSON.parse(fs.readFileSync(路径, 'utf8'));
}

function 加载场景(相对路径) {
  return 读取JSON(path.join(根, 相对路径)).scenario;
}

function 深拷贝(值) {
  return JSON.parse(JSON.stringify(值));
}

function 输入(template) {
  return {
    intervention_type: template.intervention_type,
    intervention_round: template.intervention_round,
    intervention_duration: template.intervention_duration,
    intervention_mode: template.intervention_mode,
    changes: 深拷贝(template.changes),
    preserved_conditions: template.preserved_conditions,
    theoretical_justification: template.theoretical_justification,
  };
}

function 签名(记录) {
  const 结果 = 提取事件候选机制(记录);
  const 候选 = (结果.候选 || []).map((c) => `${c.mechanism_id}:${c.match_status}`);
  return {
    count: 候选.length,
    signature: 候选.slice().sort(),
    by_template: 候选.reduce((acc, x) => {
      const [id, status] = x.split(':');
      acc[id] = acc[id] || { matched: 0, partial: 0 };
      acc[id][status] = (acc[id][status] || 0) + 1;
      return acc;
    }, {}),
  };
}

function 相同(a, b) {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

function 分布(values) {
  return values.reduce((acc, v) => {
    acc[v] = (acc[v] || 0) + 1;
    return acc;
  }, {});
}

function 主流程() {
  const experiments = [];
  for (const template of 预注册.experiments) {
    const 场景 = 加载场景(template.scenario_file);
    const pairs = [];
    for (const 种子 of SEEDS) {
      const 基线 = 运行基准(场景, { 种子, 随机流模式 });
      const 分支 = 运行分支(场景, 基线, 输入(template), { 随机流模式 });
      if (!分支.comparable || !分支.record) {
        pairs.push({ seed: 种子, comparable: false, status: 分支.errors });
        continue;
      }
      const 基线签名 = 签名(基线.record);
      const 原始分支签名 = 签名(分支.record);
      const 过滤分支记录 = {
        ...分支.record,
        事件: 分支.record.事件.filter((e) => e.event_type !== 'Intervention'),
      };
      const 过滤分支签名 = 签名(过滤分支记录);
      const 干预事件数 = 分支.record.事件.filter((e) => e.event_type === 'Intervention').length;
      const 首个分歧 = (() => {
        const a = 基线.record.回合;
        const b = 分支.record.回合;
        const 共同 = Math.min(a.length, b.length);
        for (let i = 0; i < 共同; i += 1) {
          const 分支动作 = new Map((b[i].动作 || []).map((x) => [x.行为体id, x.行动]));
          const 行动不同 = (a[i].动作 || []).some((x) => 分支动作.get(x.行为体id) !== x.行动);
          if (行动不同 || Number(a[i].紧张度) !== Number(b[i].紧张度)) return a[i].回合;
        }
        return null;
      })();
      pairs.push({
        seed: 种子,
        comparable: true,
        intervention_events: 干预事件数,
        baseline: 基线签名,
        raw_branch: 原始分支签名,
        filtered_branch: 过滤分支签名,
        raw_differs: !相同(基线签名.signature, 原始分支签名.signature),
        filtered_equal: 相同(基线签名.signature, 过滤分支签名.signature),
        filtered_differs: !相同(基线签名.signature, 过滤分支签名.signature),
        first_divergence_round: 首个分歧,
      });
    }
    const ok = pairs.filter((p) => p.comparable);
    const summary = {
      experiment_id: template.experiment_id,
      intervention_type: template.intervention_type,
      n: ok.length,
      baseline_candidate_counts: 分布(ok.map((p) => p.baseline.count)),
      raw_branch_candidate_counts: 分布(ok.map((p) => p.raw_branch.count)),
      filtered_branch_candidate_counts: 分布(ok.map((p) => p.filtered_branch.count)),
      raw_differs: ok.filter((p) => p.raw_differs).length,
      raw_branch_zero_while_baseline_positive: ok.filter(
        (p) => p.raw_branch.count === 0 && p.baseline.count > 0,
      ).length,
      filtered_equal: ok.filter((p) => p.filtered_equal).length,
      filtered_differs: ok.filter((p) => p.filtered_differs).length,
      pairs_without_first_divergence: ok.filter((p) => p.first_divergence_round === null).length,
      pairs_without_first_divergence_but_raw_diff: ok.filter(
        (p) => p.first_divergence_round === null && p.raw_differs,
      ).length,
      pairs_without_first_divergence_but_filtered_diff: ok.filter(
        (p) => p.first_divergence_round === null && p.filtered_differs,
      ).length,
    };
    experiments.push({ ...summary, pairs });
    console.log(template.experiment_id, summary);
  }

  const result = {
    schema: 'crisistrace-counterfactual-mechanism-pathway-check/v1',
    phase: '4.6',
    version: '1.0.0-phase4.6',
    created_at: new Date().toISOString(),
    model_version: 'crisistrace-model/v1',
    seeds: { start: 20001, end: 20050, count: 50 },
    stream_mode: 随机流模式,
    experiments,
    boundary: 'Zero raw branch counts reflect the templates\' no_intervention exclusion, a deliberate attribution guard. Candidate mechanisms are deterministic matcher outputs, not verified causal mechanisms. Filtering Intervention events is a diagnostic, not a replacement for the production trace.',
  };
  fs.mkdirSync(path.dirname(输出), { recursive: true });
  fs.writeFileSync(输出, `${JSON.stringify(result, null, 2)}\n`, 'utf8');
  console.log(`Wrote ${path.relative(根, 输出)}`);
}

主流程();

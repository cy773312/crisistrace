#!/usr/bin/env node
/**
 * Paper-level numerical audit.
 *
 * Compares the v2 experiment outputs against the retained manuscript numbers
 * recorded in paper/REPRODUCTION_EXPECTATIONS.json. Deterministic case values
 * are checked exactly; statistical means/frequencies use predefined absolute
 * tolerances. Any failure exits non-zero. This is not independent replication.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  默认模型版本,
  获取模型版本,
  设置模型版本,
} from '../src/logic/modelVersion.js';
import {
  应用界面模型版本,
  界面模型版本,
} from '../src/logic/uiModelVersion.js';

const 根 = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const 读 = (p) => JSON.parse(fs.readFileSync(path.join(根, p), 'utf8'));
const 期望 = 读('paper/REPRODUCTION_EXPECTATIONS.json');
const 容差 = 期望.tolerances;
const 失败 = [];
const 通过 = [];

function 检查(名称, 实际, 期望值, 容差类型 = 'exact') {
  let ok;
  if (容差类型 === 'exact') {
    ok = 实际 === 期望值;
  } else {
    const t = 容差类型 === 'mean' ? 容差.absolute_mean : 容差.absolute_frequency;
    ok = Number.isFinite(Number(实际)) && Math.abs(Number(实际) - Number(期望值)) <= t;
  }
  (ok ? 通过 : 失败).push({ 名称, 实际, 期望: 期望值, 容差类型 });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${名称}: actual=${实际} expected=${期望值} (${容差类型})`);
}

// Case: deterministic selected run.
const 案例 = 读('cases/cuban_missile_crisis/v2/case_demo.json').representative;
检查('case.seed', 案例.seed, 期望.case.seed);
检查('case.outcome', 案例.outcome, 期望.case.outcome);
检查('case.final_tension', 案例.final_tension, 期望.case.final_tension);
检查('case.peak_tension', 案例.peak_tension, 期望.case.peak_tension);
检查('case.candidate_count', 案例.candidate_count, 期望.case.candidate_count);
检查('case.matched_count', 案例.matched_count, 期望.case.matched_count);
检查('case.matches_historical_label', 案例.matches_historical_label, 期望.case.matches_historical_label);

// The exported v2 case record must be the same model version as the demo.
const 案例记录 = 读('cases/cuban_missile_crisis/v2/case_record.json');
检查('case_record.model_version', 案例记录.推演?.模型版本, 'crisistrace-model/v2.0.0-prng');
检查('case_record.seed', 案例记录.推演?.种子, 期望.case.seed);
检查('case_record.final_tension', 案例记录.推演?.结局?.最终紧张度, 期望.case.final_tension);

// The browser entry must select v2 even though the library default stays v1.
const 原模型版本 = 获取模型版本();
检查('ui.library_default_constant', 默认模型版本, 'crisistrace-model/v1');
检查('ui.declared_model_version', 界面模型版本, 'crisistrace-model/v2.0.0-prng');
检查('ui.applied_model_version', 应用界面模型版本(), 'crisistrace-model/v2.0.0-prng');
检查('ui.active_model_version', 获取模型版本(), 'crisistrace-model/v2.0.0-prng');
设置模型版本(原模型版本);

// Counterfactual paired experiments.
const 反事实 = 读('results-v2/processed/counterfactual/summary.json');
for (const 实验 of 反事实.experiments) {
  const e = 期望.counterfactual[实验.experiment_id];
  if (!e) continue;
  检查(`${实验.experiment_id}.mean_D`, 实验.differences.final_tension.mean, e.mean_final_tension_difference, 'mean');
  检查(`${实验.experiment_id}.outcome_changed`, 实验.outcome.changed, e.outcome_changed);
  检查(`${实验.experiment_id}.n_comparable`, 实验.n_comparable, e.n_comparable);
}

// Randomness experiment.
const 随机 = 读('results-v2/raw/monte_carlo/randomness_experiment.json');
for (const 实验 of 随机.experiments) {
  const e = 期望.randomness[实验.scenario_id];
  if (!e) continue;
  检查(`randomness.${实验.scenario_id}.escalation`, 实验.primary.escalation.proportion, e.escalation_frequency, 'frequency');
  检查(`randomness.${实验.scenario_id}.mean_tension`, 实验.primary.final_tension.mean, e.mean_final_tension, 'mean');
}

// Parameter uncertainty.
const 参数 = 读('results-v2/raw/monte_carlo/parameter_uncertainty.json');
for (const [名称, e] of Object.entries(期望.parameter)) {
  const r = 参数.runs[名称];
  if (!r) { 失败.push({ 名称: `parameter.${名称}`, 实际: 'missing', 期望: 'present' }); continue; }
  检查(`parameter.${名称}.escalation`, r.statistics['模拟升级频率'].proportion, e.escalation_frequency, 'frequency');
  检查(`parameter.${名称}.mean_tension`, r.statistics['最终紧张度'].mean, e.mean_final_tension, 'mean');
}

// Sensitivity top-1.
const 局部 = 读('results-v2/raw/sensitivity/local_sensitivity.json');
const 莫里斯 = 读('results-v2/raw/sensitivity/morris.json');
检查('sensitivity.local_top1', 局部.ranking_comparison[0].ranking[0].key, 期望.sensitivity.local_top1);
检查('sensitivity.morris_top1', 莫里斯.ranking_comparison[0].ranking[0].key, 期望.sensitivity.morris_top1);

// Workflow conformance.
const 工作流 = 读('results-v2/phase7r/workflow_benchmark.json');
检查('workflow.task_count', 工作流.task_count, 期望.workflow_conformance.task_count);
检查('workflow.integrated_correct', 工作流.integrated_correct, 期望.workflow_conformance.integrated_correct);
检查('workflow.baseline_correct', 工作流.baseline_correct, 期望.workflow_conformance.baseline_correct);

// Pilot and trace counts.
const 预试 = 读('results-v2/pilot/phase4.3-pilot/summary.json');
检查('pilot.runs', 预试.run_count, 期望.pilot.runs);
检查('pilot.problems', (预试.problems || []).length, 期望.pilot.problems);
const 追踪 = 读('results-v2/raw/tracing/trace_evaluation.json');
检查('trace.runs', 追踪.run_count, 期望.trace.runs);
检查('trace.failures', (追踪.failures || []).length, 0);

console.log(`\n${通过.length} passed, ${失败.length} failed.`);
if (失败.length) {
  console.error('Paper-level numerical audit FAILED. Do not mark publication-ready.');
  process.exit(1);
}
console.log('Paper-level numerical audit PASSED for the retained v2 checks.');

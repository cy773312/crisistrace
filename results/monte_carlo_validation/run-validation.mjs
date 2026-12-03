/**
 * Phase 3.9 蒙特卡洛/敏感性验证脚本。
 *
 * 运行：
 *   cd pro
 *   node results/monte_carlo_validation/run-validation.mjs
 *
 * 输出只包含模型内结果；不是现实概率或因果估计。
 */

import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { 场景库 } from '../../src/logic/scenarios.js';
import {
  构建固定设计,
  构建均匀设计,
  构建截断正态设计,
  运行参数蒙特卡洛,
  运行不确定性分解,
  运行稳定性分析,
  审计当前蒙特卡洛,
} from '../../src/monte_carlo/index.js';
import {
  运行局部敏感性,
  运行Morris筛选,
  评估Sobol适用性,
} from '../../src/sensitivity/index.js';
import { 评估MCMC可行性 } from '../../src/monte_carlo/mcmc.js';

const 输出目录 = dirname(fileURLToPath(import.meta.url));
const 场景 = 场景库[0];

function 计时(fn) {
  const start = performance.now();
  const 结果 = fn();
  return { 结果, 毫秒: Number((performance.now() - start).toFixed(1)) };
}

function 摘要(r) {
  if (!r?.ok) return { ok: false, errors: r?.errors || [] };
  return {
    ok: true,
    n: r.n,
    sampling_strategy: r.sampling_strategy,
    seed: r.seed,
    simulated_escalation_frequency: r.statistics.模拟升级频率,
    final_tension: r.statistics.最终紧张度,
    peak_tension: r.statistics.峰值紧张度,
    rounds: r.statistics.回合数,
    warnings: r.warnings,
    performance: r.performance,
  };
}

const fixed设计 = 构建固定设计(场景);
const uniform设计 = 构建均匀设计(场景);
const tn设计 = 构建截断正态设计(场景, [
  { actor_id: 'us', name: '决心', sd: 0.1 },
  { actor_id: 'us', name: '风险容忍', sd: 0.1 },
  { actor_id: 'ussr', name: '决心', sd: 0.1 },
  { actor_id: 'ussr', name: '风险容忍', sd: 0.1 },
  { actor_id: 'cuba', name: '决心', sd: 0.1 },
], {
  independence_rationale:
    'Validation example only: parameters are treated as independent for the benchmark.',
});

const 固定 = 计时(() => 运行参数蒙特卡洛(场景, fixed设计, { 次数: 200, 种子: 20261030 }));
const 均匀 = 计时(() => 运行参数蒙特卡洛(场景, uniform设计, { 次数: 200, 种子: 20261030 }));
const 截断 = 计时(() => 运行参数蒙特卡洛(场景, tn设计, { 次数: 200, 种子: 20261030 }));
const 分解 = 计时(() => 运行不确定性分解(场景, tn设计, { 次数: 200, 种子: 20261030 }));
const 稳定 = 计时(() => 运行稳定性分析(场景, tn设计, {
  次数列表: [50, 100, 200, 400],
  种子: 20261030,
  目标相对MCSE: 0.1,
}));
const 局部 = 计时(() => 运行局部敏感性(场景, {
  次数: 100,
  种子: 20261030,
  参数列表: [
    { actor_id: 'us', scope: 'actor', name: '决心', lower: 0, upper: 1 },
    { actor_id: 'us', scope: 'actor', name: '风险容忍', lower: 0, upper: 1 },
    { actor_id: 'us', scope: 'actor', name: '初始信任', lower: 0, upper: 1 },
    { actor_id: 'ussr', scope: 'actor', name: '决心', lower: 0, upper: 1 },
    { actor_id: 'ussr', scope: 'actor', name: '风险容忍', lower: 0, upper: 1 },
  ],
}));
const morris = 计时(() => 运行Morris筛选(场景, tn设计, {
  轨迹数: 10,
  水平数: 4,
  种子: 20261030,
}));
const sobol = 评估Sobol适用性(场景, tn设计, {
  固定模拟种子: true,
  输出连续: true, // mean final tension is the intended continuous output
  基础样本数N: 512,
  预算运行数: 20000,
});
const mcmc = 评估MCMC可行性({});
const 审计 = 审计当前蒙特卡洛();

const 报告 = {
  schema: 'crisistrace-monte-carlo-validation/v1',
  generated_at: new Date().toISOString(),
  scenario: 场景.id,
  seed: 20261030,
  audit: 审计,
  runs: {
    fixed: { ...摘要(固定.结果), wall_time_ms: 固定.毫秒 },
    uniform: { ...摘要(均匀.结果), wall_time_ms: 均匀.毫秒 },
    truncated_normal: { ...摘要(截断.结果), wall_time_ms: 截断.毫秒 },
    decomposition: {
      ok: 分解.结果.ok,
      wall_time_ms: 分解.毫秒,
      components: 分解.结果.components,
      comparisons: 分解.结果.comparisons,
      warnings: 分解.结果.warnings,
    },
    stability: {
      ok: 稳定.结果.ok,
      wall_time_ms: 稳定.毫秒,
      points: 稳定.结果.points,
      recommendation: 稳定.结果.recommendation,
      warnings: 稳定.结果.warnings,
    },
    local_sensitivity: {
      ok: 局部.结果.ok,
      wall_time_ms: 局部.毫秒,
      baseline: 局部.结果.基准,
      rows: 局部.结果.rows,
      warnings: 局部.结果.warnings,
    },
    morris: {
      ok: morris.结果.ok,
      wall_time_ms: morris.毫秒,
      cost: morris.结果.cost,
      summary: morris.结果.summary,
      warnings: morris.结果.warnings,
    },
    sobol_feasibility: sobol,
    mcmc_feasibility: mcmc,
  },
  boundary: [
    'All frequencies are model-internal under the specified design and seeds.',
    'They are not real-world probabilities or causal effects.',
    'Local sensitivity is not global importance; Morris is not variance decomposition.',
  ],
};

writeFileSync(join(输出目录, 'monte_carlo_validation.json'), JSON.stringify(报告, null, 2));

const csv行 = [];
csv行.push('section,item,n,value,mcse,ci_low,ci_high');
for (const [名称, 运行] of Object.entries({
  fixed: 固定.结果,
  uniform: 均匀.结果,
  truncated_normal: 截断.结果,
})) {
  if (!运行.ok) continue;
  const p = 运行.statistics.模拟升级频率;
  csv行.push(`${名称},simulated_escalation_frequency,${p.n},${p.proportion},${p.monte_carlo_standard_error},${p.wilson_95?.下限},${p.wilson_95?.上限}`);
  const t = 运行.statistics.最终紧张度;
  csv行.push(`${名称},mean_final_tension,${t.n},${t.mean},${t.standard_error},${t.mean_ci95?.下限},${t.mean_ci95?.上限}`);
}
for (const p of 稳定.结果.points || []) {
  csv行.push(`stability,mean_final_tension,${p.n},${p.最终紧张度均值},${p.最终紧张度MCSE},,`);
}
for (const r of 局部.结果.rows || []) {
  csv行.push(`local_sensitivity,${r.actor_id}:${r.name}:${r.direction},${r.paired_difference.n},${r.metric_delta},${r.paired_difference.standard_error},${r.paired_difference.ci95?.下限},${r.paired_difference.ci95?.上限}`);
}
for (const s of morris.结果.summary || []) {
  csv行.push(`morris,${s.key},${s.n},${s.mu_star},${s.sigma},,`);
}
writeFileSync(join(输出目录, 'monte_carlo_validation.csv'), `${csv行.join('\n')}\n`);

const md = [];
md.push('# Monte Carlo Validation Summary');
md.push('');
md.push(`- Scenario: ${场景.id}`);
md.push(`- Base seed: 20261030`);
md.push(`- Generated: ${报告.generated_at}`);
md.push('');
md.push('> All values are model-internal under the specified parameter design and seed schedule. They are not real-world probabilities or causal effects.');
md.push('');
md.push('## Runs');
md.push('');
md.push('| Design | n | Simulated escalation | Mean final tension | MCSE | Wall time (ms) |');
md.push('| --- | ---: | ---: | ---: | ---: | ---: |');
for (const [名称, 运行] of Object.entries({
  fixed: 固定.结果,
  uniform: 均匀.结果,
  truncated_normal: 截断.结果,
})) {
  if (!运行.ok) continue;
  const p = 运行.statistics.模拟升级频率;
  const t = 运行.statistics.最终紧张度;
  md.push(`| ${名称} | ${运行.n} | ${p.proportion?.toFixed(3)} | ${t.mean?.toFixed(2)} | ${t.standard_error?.toFixed(2)} | ${运行.performance?.wall_time_ms ?? ''} |`);
}
md.push('');
md.push('## Uncertainty decomposition');
md.push('');
md.push('| Component | Mean final tension | SD | MCSE |');
md.push('| --- | ---: | ---: | ---: |');
for (const [名称, 组件] of Object.entries(分解.结果.components || {})) {
  md.push(`| ${名称} | ${组件.最终紧张度?.mean?.toFixed(2)} | ${组件.最终紧张度?.sd?.toFixed(2)} | ${组件.最终紧张度?.standard_error?.toFixed(2)} |`);
}
md.push('');
md.push('Descriptive comparison only; not an additive variance decomposition.');
md.push('');
md.push('## Stability');
md.push('');
md.push('| n | Simulated escalation | MCSE | Mean final tension | MCSE |');
md.push('| ---: | ---: | ---: | ---: | ---: |');
for (const p of 稳定.结果.points || []) {
  md.push(`| ${p.n} | ${p.模拟升级频率?.toFixed(3)} | ${p.升级频率MCSE?.toFixed(3)} | ${p.最终紧张度均值?.toFixed(2)} | ${p.最终紧张度MCSE?.toFixed(2)} |`);
}
md.push('');
md.push(`Recommendation: ${JSON.stringify(稳定.结果.recommendation)}`);
md.push('');
md.push('## Local sensitivity (top 8)');
md.push('');
md.push('| Rank | Parameter | Direction | Metric delta | Paired MCSE | Standardized effect |');
md.push('| ---: | --- | ---: | ---: | ---: | ---: |');
for (const r of (局部.结果.rows || []).slice(0, 8)) {
  md.push(`| ${r.rank} | ${r.actor_id}:${r.name} | ${r.direction} | ${r.metric_delta?.toFixed(3)} | ${r.paired_difference.standard_error?.toFixed(3)} | ${r.standardized_effect?.toFixed(2)} |`);
}
md.push('');
md.push('## Morris screening');
md.push('');
md.push('| Rank | Parameter | mu_star | sigma |');
md.push('| ---: | --- | ---: | ---: |');
for (const s of morris.结果.summary || []) {
  md.push(`| ${s.rank} | ${s.key} | ${s.mu_star?.toFixed(3)} | ${s.sigma?.toFixed(3)} |`);
}
md.push('');
md.push('## Method feasibility');
md.push('');
md.push(`- Sobol: **${sobol.status}**; required runs ${sobol.required_runs}; reasons: ${sobol.reasons.join(' ')}`);
md.push(`- MCMC: **${mcmc.status}**; ${mcmc.conclusion}`);
md.push('');
md.push('## Old implementation audit');
md.push('');
md.push(`- Perturbation: ${审计.参数扰动分布}`);
md.push(`- Independence: ${审计.抽样独立性}`);
md.push(`- Repetitions: ${审计.重复运行次数}`);
md.push(`- Limits: ${审计.限制.join(' ')}`);
writeFileSync(join(输出目录, 'VALIDATION_SUMMARY.md'), `${md.join('\n')}\n`);

console.log(JSON.stringify({
  fixed: 固定.毫秒,
  uniform: 均匀.毫秒,
  truncated: 截断.毫秒,
  decomposition: 分解.毫秒,
  stability: 稳定.毫秒,
  local: 局部.毫秒,
  morris: morris.毫秒,
  sobol: sobol.status,
  mcmc: mcmc.status,
}, null, 2));

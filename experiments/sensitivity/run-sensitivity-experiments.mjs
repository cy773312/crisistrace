#!/usr/bin/env node
/**
 * Phase 4.7 — local sensitivity, Morris screening, and Sobol variance
 * decomposition on the frozen synthetic scenario.
 *
 * All methods operate on declared researcher distributions. Local rankings are
 * not global importance; Morris sigma is not proof of interaction; Sobol
 * indices are not real-world causal contributions.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { 运行局部敏感性 } from '../../src/sensitivity/local.js';
import { 运行Morris筛选 } from '../../src/sensitivity/morris.js';
import { 评估Sobol适用性, 运行Sobol分析 } from '../../src/sensitivity/sobol.js';
import { 验证设计, 应用参数值 } from '../../src/monte_carlo/design.js';
import { 运行推演 } from '../../src/logic/simulation.js';
import { 获取模型版本 } from '../../src/logic/modelVersion.js';

const 根 = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const 设计文件 = JSON.parse(fs.readFileSync(path.join(根, 'experiments', 'monte_carlo', 'design.json'), 'utf8'));
const 场景信息 = 设计文件.scenarios.primary;
const 场景 = JSON.parse(fs.readFileSync(path.join(根, 场景信息.file), 'utf8')).scenario;
const 输出目录 = path.join(根, 'results', 'raw', 'sensitivity');
const 均匀源 = 设计文件.parameter_designs.uniform;
const 均匀验证 = 验证设计({
  description: 均匀源.label,
  sampling_strategy: 均匀源.sampling_strategy,
  independence_assumption: 均匀源.independence_assumption,
  independence_rationale: 均匀源.independence_rationale,
  parameters: 均匀源.parameters,
}, 场景);
if (!均匀验证.ok) throw new Error(`Uniform design invalid: ${均匀验证.errors.join('; ')}`);
const 均匀设计 = 均匀验证.design;

function 写(name, value) {
  fs.mkdirSync(输出目录, { recursive: true });
  fs.writeFileSync(path.join(输出目录, `${name}.json`), `${JSON.stringify(value, null, 2)}\n`, 'utf8');
}

function 排名(rows, key) {
  return rows
    .filter((r) => Number.isFinite(r[key]))
    .slice()
    .sort((a, b) => Math.abs(b[key]) - Math.abs(a[key]))
    .map((r, i) => ({ key: r.key || r.name, name: r.name, rank: i + 1, value: r[key] }));
}

function 主流程() {
  const 局部运行 = [];
  for (const 幅度 of 设计文件.local_sensitivity.magnitudes) {
    const r = 运行局部敏感性(场景, {
      参数列表: 均匀设计.parameters,
      扰动幅度: { mode: 设计文件.local_sensitivity.mode, value: 幅度 },
      指标: 设计文件.local_sensitivity.metric,
      次数: 设计文件.local_sensitivity.replications,
      种子: 设计文件.local_sensitivity.base_seed,
      bootstrap_iterations: 500,
    });
    局部运行.push({ magnitude: 幅度, result: r });
  }
  const 局部排名 = 局部运行.map((x) => ({
    magnitude: x.magnitude,
    ranking: 排名(x.result.rows || [], 'standardized_effect'),
    rows: x.result.rows,
  }));
  写('local_sensitivity', {
    schema: 'crisistrace-local-sensitivity-experiment/v1',
    phase: '4.7',
    created_at: new Date().toISOString(),
    model_version: 获取模型版本(),
    scenario: 场景信息,
    design: 均匀设计,
    runs: 局部运行.map((x) => ({ magnitude: x.magnitude, result: x.result })),
    ranking_comparison: 局部排名,
    boundary: 'Local one-factor analysis at declared magnitudes. Rankings depend on the base point, perturbation size, and parameter scale; they are not global variable importance.',
  });

  const morrisRuns = [];
  for (const seed of 设计文件.morris.stability_seeds) {
    const r = 运行Morris筛选(场景, 均匀设计, {
      轨迹数: 设计文件.morris.trajectories,
      水平数: 设计文件.morris.levels,
      指标: 设计文件.morris.metric,
      种子: seed,
    });
    morrisRuns.push({ seed, result: r });
  }
  const morrisRanks = morrisRuns.map((x) => ({
    seed: x.seed,
    ranking: 排名(x.result.summary || [], 'mu_star'),
    summary: x.result.summary,
  }));
  写('morris', {
    schema: 'crisistrace-morris-experiment/v1',
    phase: '4.7',
    created_at: new Date().toISOString(),
    model_version: 获取模型版本(),
    scenario: 场景信息,
    design: 均匀设计,
    settings: 设计文件.morris,
    runs: morrisRuns,
    ranking_comparison: morrisRanks,
    boundary: 'Morris is a screening method. mu_star is not a Sobol first-order index; sigma mixes nonlinearity and interaction and does not prove interaction.',
  });

  if (process.env.CRISISTRACE_SKIP_SOBOL !== '1') {
  const sobolEval = (paramValues, seed) => {
    const 应用 = 应用参数值(场景, paramValues);
    if (!应用.ok) throw new Error(应用.errors.join('; '));
    return Number(运行推演(应用.场景, { 种子: seed, 追踪: false }).结局.最终紧张度);
  };
  const sobolFeasibility = 评估Sobol适用性(场景, 均匀设计, {
    基础样本数N: 设计文件.sobol.N,
    预算运行数: 设计文件.sobol.N * (2 * 均匀设计.parameters.filter((p) => p.distribution !== 'fixed').length + 2) * 设计文件.sobol.replications,
    输出连续: true,
    固定模拟种子: true,
  });
  const sobolRuns = [];
  for (const seed of [设计文件.sobol.base_seed, 设计文件.sobol.stability_seed]) {
    const r = 运行Sobol分析(sobolEval, 均匀设计, {
      基础样本数N: 设计文件.sobol.N,
      种子: seed,
      输出连续: true,
      重复种子数: 设计文件.sobol.replications,
      bootstrap: 设计文件.sobol.bootstrap,
    });
    sobolRuns.push({ seed, result: r });
  }
  function indexTable(rows) {
    return Object.fromEntries((rows || []).map((x) => [x.key, x]));
  }
  const comparison = sobolRuns.length === 2 && sobolRuns.every((x) => x.result.ok)
    ? {
      first_order: sobolRuns[0].result.first_order.map((a, i) => {
        const b = sobolRuns[1].result.first_order[i];
        return { key: a.key, run_a: a.estimate, run_b: b?.estimate, difference: (b?.estimate ?? 0) - a.estimate };
      }),
      total_effect: sobolRuns[0].result.total_effect.map((a, i) => {
        const b = sobolRuns[1].result.total_effect[i];
        return { key: a.key, run_a: a.estimate, run_b: b?.estimate, difference: (b?.estimate ?? 0) - a.estimate };
      }),
      note: 'Two independent two-seed Sobol runs at N=16384. Differences are seed-arrangement and finite-sample variation, not a formal test.',
    }
    : null;
  写('sobol', {
    schema: 'crisistrace-sobol-experiment/v1',
    phase: '4.7',
    created_at: new Date().toISOString(),
    model_version: 获取模型版本(),
    scenario: 场景信息,
    design: 均匀设计,
    settings: 设计文件.sobol,
    feasibility: sobolFeasibility,
    runs: sobolRuns,
    comparison,
    boundary: 'Sobol indices are variance shares under the declared independent uniform design and seed arrangement. They are not real-world causal contributions; model noise is reduced by two inner seeds but not eliminated.',
  });

  console.log('local rankings', 局部排名.map((x) => ({ magnitude: x.magnitude, top: x.ranking.slice(0, 3) })));
  console.log('morris rankings', morrisRanks.map((x) => ({ seed: x.seed, top: x.ranking.slice(0, 3) })));
  console.log('sobol', sobolRuns.map((x) => ({ seed: x.seed, ok: x.result.ok, N: x.result.N, status: x.result.status })));
  } else {
    console.log('sobol skipped by CRISISTRACE_SKIP_SOBOL=1');
  }
}

主流程();

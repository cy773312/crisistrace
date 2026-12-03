#!/usr/bin/env node
/**
 * Phase 4.7 — parameter uncertainty, sample-size planning, nested variance
 * decomposition, and structural comparison.
 *
 * Parameter distributions are researcher assumptions, not empirical
 * posteriors. The nested decomposition uses a balanced one-way random-effects
 * ANOVA and reports raw negative variance components rather than truncating
 * them silently.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { 运行推演 } from '../../src/logic/simulation.js';
import {
  规范化设计,
  验证设计,
  应用参数值,
  构建固定设计,
  创建参数采样器,
} from '../../src/monte_carlo/design.js';
import {
  运行参数蒙特卡洛,
  运行稳定性分析,
  运行结构情景比较,
} from '../../src/monte_carlo/run.js';
import { 参数种子, 模拟种子 } from '../../src/monte_carlo/seeds.js';
import { 创建模型随机数 } from '../../src/logic/rngFactory.js';
import { 获取模型版本 } from '../../src/logic/modelVersion.js';

const 根 = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const 设计文件 = JSON.parse(fs.readFileSync(path.join(根, 'experiments', 'monte_carlo', 'design.json'), 'utf8'));
const 场景信息 = 设计文件.scenarios.primary;
const 场景 = JSON.parse(fs.readFileSync(path.join(根, 场景信息.file), 'utf8')).scenario;
const 输出目录 = path.join(根, 'results', 'raw', 'monte_carlo');
const N = 设计文件.sample_size.formal_n;
const BASE = 设计文件.sample_size.base_seed;

function 写(name, value) {
  fs.mkdirSync(输出目录, { recursive: true });
  fs.writeFileSync(path.join(输出目录, `${name}.json`), `${JSON.stringify(value, null, 2)}\n`, 'utf8');
}

function 设计对象(名称) {
  const 源 = 设计文件.parameter_designs[名称];
  if (名称 === 'discrete') {
    const 参数 = 源.joint_distribution.scenarios[0].values.map((v) => ({
      ...v,
      distribution: 'fixed',
      fixed_value: v.value,
    }));
    const 输入 = {
      description: 源.label,
      sampling_strategy: 源.sampling_strategy,
      independence_assumption: 源.independence_assumption,
      independence_rationale: 源.independence_rationale,
      parameters: 参数,
      joint_distribution: 源.joint_distribution,
    };
    const 验证 = 验证设计(输入, 场景);
    if (!验证.ok) throw new Error(`Discrete design invalid: ${验证.errors.join('; ')}`);
    return 验证.design;
  }
  const 验证 = 验证设计({
    description: 源.label,
    sampling_strategy: 源.sampling_strategy,
    independence_assumption: 源.independence_assumption,
    independence_rationale: 源.independence_rationale,
    parameters: 源.parameters,
  }, 场景);
  if (!验证.ok) throw new Error(`${名称} design invalid: ${验证.errors.join('; ')}`);
  return 验证.design;
}

function 紧凑运行(结果) {
  return {
    ok: 结果.ok,
    schema: 结果.schema,
    design: 结果.design,
    n: 结果.n,
    seed: 结果.seed,
    sampling_strategy: 结果.sampling_strategy,
    固定模拟种子: 结果.固定模拟种子,
    model_options: 结果.模型选项,
    statistics: 结果.statistics,
    performance: 结果.performance,
    warnings: 结果.warnings,
    boundary: 结果.boundary,
    simulation_count: 结果.simulations.length,
    first_simulations: 结果.simulations.slice(0, 3),
    simulation_fields_note: 'Per-run rows are omitted from the raw archive; the design, seed schedule, and n deterministically reproduce them.',
  };
}

function 单次指标(记录) {
  return {
    final_tension: Number(记录.结局.最终紧张度),
    peak_tension: Number(记录.结局.峰值紧张度),
    round_count: 记录.回合.length,
    outcome: 记录.结局.标签,
  };
}

function 统计(values) {
  const 有效 = values.filter((v) => Number.isFinite(v));
  const n = 有效.length;
  if (!n) return { n: 0 };
  const 排序 = [...有效].sort((a, b) => a - b);
  const mean = 有效.reduce((a, b) => a + b, 0) / n;
  const variance = n > 1 ? 有效.reduce((s, x) => s + (x - mean) ** 2, 0) / (n - 1) : null;
  return {
    n,
    mean,
    variance,
    sd: variance === null ? null : Math.sqrt(variance),
    min: 排序[0],
    max: 排序[n - 1],
    q025: 排序[Math.floor((n - 1) * 0.025)],
    q975: 排序[Math.ceil((n - 1) * 0.975)],
  };
}

function 嵌套分解(设计, m, r, 基础种子) {
  const 采样器 = 创建参数采样器(设计, m, 参数种子(基础种子, 0));
  const 外层 = 采样器.全部();
  const 内层种子 = Array.from({ length: r }, (_, k) => 模拟种子(基础种子, k));
  const 单元 = [];
  for (const 参数组 of 外层) {
    const 应用 = 应用参数值(场景, 参数组.values);
    if (!应用.ok) throw new Error(应用.errors.join('; '));
    const values = [];
    for (const seed of 内层种子) {
      const rec = 运行推演(应用.场景, { 种子: seed, 追踪: false });
      values.push(单次指标(rec));
    }
    单元.push({ parameter_row: 参数组, values });
  }

  function 组件(units) {
    const mm = units.length;
    const 最终 = units.map((u) => u.values.map((v) => v.final_tension));
    const 条件均值 = 最终.map((xs) => xs.reduce((a, b) => a + b, 0) / xs.length);
    const 条件方差 = 最终.map((xs) => {
      const mean = xs.reduce((a, b) => a + b, 0) / xs.length;
      return xs.reduce((s, x) => s + (x - mean) ** 2, 0) / (xs.length - 1);
    });
    const 总均值 = 条件均值.reduce((a, b) => a + b, 0) / mm;
    const SSB = r * 条件均值.reduce((s, x) => s + (x - 总均值) ** 2, 0);
    const SSW = 条件方差.reduce((s, v) => s + (r - 1) * v, 0);
    const MSB = SSB / (mm - 1);
    const MSW = SSW / (mm * (r - 1));
    const sigma2_within = MSW;
    const sigma2_between = (MSB - MSW) / r;
    const 全部 = 最终.flat();
    const 全部均值 = 全部.reduce((a, b) => a + b, 0) / 全部.length;
    const 总样本方差 = 全部.reduce((s, x) => s + (x - 全部均值) ** 2, 0) / (全部.length - 1);
    return {
      m: mm,
      r,
      grand_mean: 总均值,
      SSB,
      SSW,
      MSB,
      MSW,
      sigma2_within,
      sigma2_between,
      total_component_sum: sigma2_between + sigma2_within,
      total_sample_variance: 总样本方差,
      between_share_raw: sigma2_between / (sigma2_between + sigma2_within),
      within_share_raw: sigma2_within / (sigma2_between + sigma2_within),
      negative_between_component: sigma2_between < 0,
      conditional_means: 统计(条件均值),
      conditional_variances: 统计(条件方差),
    };
  }

  const 原始 = 组件(单元);
  const 自举 = [];
  const rand = 创建模型随机数(20261204, 'mc');
  for (let b = 0; b < 1000; b += 1) {
    const 重采样 = [];
    for (let i = 0; i < m; i += 1) 重采样.push(单元[Math.floor(rand() * m)]);
    const c = 组件(重采样);
    自举.push({
      sigma2_between: c.sigma2_between,
      sigma2_within: c.sigma2_within,
      between_share_raw: c.between_share_raw,
      within_share_raw: c.within_share_raw,
    });
  }
  function 分位(列表, p) {
    const s = [...列表].sort((a, b) => a - b);
    return s[Math.min(s.length - 1, Math.max(0, Math.floor((s.length - 1) * p)))];
  }
  const 区间 = (key) => ({
    lower: 分位(自举.map((x) => x[key]), 0.025),
    upper: 分位(自举.map((x) => x[key]), 0.975),
    method: 'cluster_bootstrap_over_outer_parameter_samples',
    iterations: 自举.length,
    seed: 20261204,
  });
  return {
    原始,
    bootstrap_intervals: {
      sigma2_between: 区间('sigma2_between'),
      sigma2_within: 区间('sigma2_within'),
      between_share_raw: 区间('between_share_raw'),
      within_share_raw: 区间('within_share_raw'),
    },
    estimator_note:
      'Balanced one-way random-effects ANOVA. sigma2_within=MSW; sigma2_between=(MSB-MSW)/r. Raw negative components are reported, not truncated. The cluster bootstrap resamples outer parameter rows; it is an estimator-error diagnostic, not a population interval.',
  };
}

function 主流程() {
  const 固定 = 构建固定设计(场景);
  const 均匀 = 设计对象('uniform');
  const Beta = 设计对象('beta');
  const 离散 = 设计对象('discrete');

  const 选项 = { 次数: N, 种子: BASE, 保留轨迹: false, bootstrap_iterations: 500 };
  const 运行 = {
    fixed: 运行参数蒙特卡洛(场景, 固定, 选项),
    uniform: 运行参数蒙特卡洛(场景, 均匀, 选项),
    beta: 运行参数蒙特卡洛(场景, Beta, 选项),
    discrete: 运行参数蒙特卡洛(场景, 离散, 选项),
  };
  写('parameter_uncertainty', {
    schema: 'crisistrace-parameter-uncertainty/v1',
    phase: '4.7',
    created_at: new Date().toISOString(),
    model_version: 获取模型版本(),
    scenario: 场景信息,
    n_requested: N,
    base_seed: BASE,
    designs: {
      fixed: 固定,
      uniform: 均匀,
      beta: Beta,
      discrete: 离散,
    },
    runs: Object.fromEntries(Object.entries(运行).map(([k, v]) => [k, 紧凑运行(v)])),
    boundary: 'Parameter distributions are researcher assumptions. This is not an empirical posterior and not a real-world probability.',
  });

  const 试运行 = 运行稳定性分析(场景, 均匀, {
    次数列表: 设计文件.sample_size.pilot_n,
    种子: BASE,
    目标相对MCSE: 设计文件.sample_size.target.final_tension_relative_mcse,
    保留轨迹: false,
  });
  写('sample_size', {
    schema: 'crisistrace-sample-size/v1',
    phase: '4.7',
    created_at: new Date().toISOString(),
    model_version: 获取模型版本(),
    scenario: 场景信息,
    design: 均匀,
    pilot: 试运行,
    formal_n: N,
    rule: 设计文件.sample_size.rule,
    boundary: 'Pilot estimates are not merged into formal estimates. Suggested n is a planning heuristic under the stated design and target.',
  });

  const 分解 = 嵌套分解(
    均匀,
    设计文件.nested_decomposition.outer_parameter_samples,
    设计文件.nested_decomposition.inner_random_replications,
    设计文件.nested_decomposition.base_seed,
  );
  写('decomposition', {
    schema: 'crisistrace-nested-decomposition/v1',
    phase: '4.7',
    created_at: new Date().toISOString(),
    model_version: 获取模型版本(),
    scenario: 场景信息,
    design: 均匀,
    outer_parameter_samples: 设计文件.nested_decomposition.outer_parameter_samples,
    inner_random_replications: 设计文件.nested_decomposition.inner_random_replications,
    base_seed: 设计文件.nested_decomposition.base_seed,
    inner_seed_rule: 设计文件.nested_decomposition.inner_seed_rule,
    ...分解,
    boundary: 'Nested model-internal decomposition. It is not an empirical variance decomposition and does not identify real-world causal contributions.',
  });

  const 结构 = 运行结构情景比较(
    场景,
    设计文件.structural.settings.map((s) => ({
      id: s.id,
      label: s.label,
      options: s.options,
    })),
    { 次数: 设计文件.structural.replications, 种子: 设计文件.structural.base_seed, 保留轨迹: false },
  );
  写('structural_uncertainty', {
    schema: 'crisistrace-structural-uncertainty/v1',
    phase: '4.7',
    created_at: new Date().toISOString(),
    model_version: 获取模型版本(),
    scenario: 场景信息,
    settings: 设计文件.structural.settings,
    comparison: 结构,
    boundary: 'Only existing approved model settings are compared. No alternative model is invented. Differences are not real-world causal effects.',
  });

  console.log('parameter uncertainty complete', Object.fromEntries(Object.entries(运行).map(([k, v]) => [k, { ok: v.ok, n: v.n, esc: v.statistics?.模拟升级频率?.proportion, mean: v.statistics?.最终紧张度?.mean }])));
  console.log('nested decomposition', 分解.原始);
  console.log('structural', 结构.scenarios.map((s) => ({ id: s.scenario_id, ok: s.ok, esc: s.statistics?.模拟升级频率?.proportion, mean: s.statistics?.最终紧张度?.mean })));
}

主流程();

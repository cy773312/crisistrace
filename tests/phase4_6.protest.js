import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

import { 运行基准 } from '../src/counterfactual/baseline.js';
import { 运行分支 } from '../src/counterfactual/branch.js';
import { 比较运行 } from '../src/counterfactual/compare.js';
import { 提取事件候选机制 } from '../src/mechanisms/matcher.js';

const 根 = path.resolve(import.meta.dirname, '..');
const 原始目录 = path.join(根, 'results', 'raw', 'counterfactual');
const 正式目录 = path.join(原始目录, 'formal');
const 处理目录 = path.join(根, 'results', 'processed', 'counterfactual');
const 预注册目录 = path.join(根, 'experiments', 'counterfactual');

function 读JSON(路径) {
  return JSON.parse(fs.readFileSync(路径, 'utf8'));
}

function 摘要(路径) {
  return crypto.createHash('sha256').update(fs.readFileSync(路径)).digest('hex');
}

function 加载场景(相对路径) {
  return 读JSON(path.join(根, 相对路径)).scenario;
}

function 输入(template) {
  return {
    intervention_type: template.intervention_type,
    intervention_round: template.intervention_round,
    intervention_duration: template.intervention_duration,
    intervention_mode: template.intervention_mode,
    changes: template.changes,
    preserved_conditions: template.preserved_conditions,
    theoretical_justification: template.theoretical_justification,
  };
}

describe('Phase 4.6 counterfactual artifacts', () => {
  it('freezes the pre-registration and intervention definitions', () => {
    const 清单 = 读JSON(path.join(预注册目录, 'MANIFEST.json'));
    expect(清单.schema).toBe('crisistrace-counterfactual-preregistration-manifest/v1');
    expect(清单.artifacts.length).toBe(9);
    for (const 工件 of 清单.artifacts) {
      expect(摘要(path.join(根, 工件.path)), 工件.path).toBe(工件.sha256);
    }
    const 预注册 = 读JSON(path.join(预注册目录, 'interventions.json'));
    expect(预注册.experiments).toHaveLength(5);
    expect(new Set(预注册.experiments.map((x) => x.intervention_type)).size).toBe(5);
  });

  it('passes the protocol, null-control, and t-interval checks', () => {
    const 检查 = 读JSON(path.join(原始目录, 'protocol_checks.json'));
    expect(检查.summary.total).toBe(30);
    expect(检查.summary.all_passed).toBe(true);
    expect(检查.null_control.total).toBe(50);
    expect(检查.null_control.passed).toBe(50);
    const 未运行 = 检查.checks.find((c) => c.id === 'BRANCH-NOT-RUN');
    expect(未运行.passed).toBe(true);
    expect(未运行.details.status).toBe('blocked_missing_record');
    const t检验 = 检查.checks.find((c) => c.id === 'T-CRITICAL-INTERVAL');
    expect(t检验.passed).toBe(true);
  });

  it('wires all five intervention types at the protocol seed', () => {
    const 预注册 = 读JSON(path.join(预注册目录, 'interventions.json'));
    for (const template of 预注册.experiments) {
      const 场景 = 加载场景(template.scenario_file);
      const 基准 = 运行基准(场景, { 种子: 20001, 随机流模式: 'actor_round' });
      const 分支 = 运行分支(场景, 基准, 输入(template), { 随机流模式: 'actor_round' });
      const 比较 = 比较运行(基准, 分支);
      expect(分支.comparable, template.experiment_id).toBe(true);
      expect(分支.application_check.通过, template.experiment_id).toBe(true);
      expect(比较.status, template.experiment_id).toBe('comparable');
      expect(
        分支.record.干预应用.some((x) => x.类型 === template.intervention_type),
        template.experiment_id,
      ).toBe(true);
    }
  });

  it('runs all five formal experiments over the registered seed block', () => {
    const 索引 = 读JSON(path.join(原始目录, 'formal_index.json'));
    expect(索引.experiments).toHaveLength(5);
    expect(索引.formal_seed_block).toEqual({ start: 20001, end: 20050, count: 50 });
    for (const 实验 of 索引.experiments) {
      const 原文 = 读JSON(path.join(正式目录, `${实验.experiment_id}.json`));
      expect(原文.pairs).toHaveLength(50);
      expect(原文.analysis.n_comparable).toBe(50);
      expect(原文.analysis.n_blocked).toBe(0);
      expect(原文.cross_check_paired_module.n_comparable).toBe(50);
      expect(原文.cross_check_paired_module.final_tension_mean).toBeCloseTo(
        原文.analysis.differences.final_tension.mean,
        10,
      );
      const p = 原文.pairs[0];
      expect(p.metrics.final_tension.difference).toBeCloseTo(
        p.metrics.final_tension.branch - p.metrics.final_tension.baseline,
        10,
      );
      expect(p.metrics.action_difference.share).toBeGreaterThanOrEqual(0);
      expect(p.metrics.action_difference.share).toBeLessThanOrEqual(1);
      expect(p.application.check_passed).toBe(true);
      const 无变化对数 = 原文.pairs.filter(
        (x) => x.comparable && x.application.no_op_count > 0,
      ).length;
      expect(原文.analysis.direct_effect.no_op_pairs).toBe(无变化对数);
    }
  });

  it('reports first-divergence and outcome-change counts without leakage', () => {
    for (const 文件 of fs.readdirSync(正式目录).filter((f) => /^CF-\d+\.json$/.test(f))) {
      const 原文 = 读JSON(path.join(正式目录, 文件));
      const 首个 = 原文.analysis.path.first_divergence;
      expect(首个.none + 首个.immediate + 首个.delayed + 首个.unknown).toBe(50);
      const 结局 = 原文.analysis.outcome;
      expect(结局.changed + 结局.unchanged).toBe(50);
      expect(结局.proportion).toBeCloseTo(结局.changed / 50, 10);
      expect(结局.wilson_95.lower).toBeLessThanOrEqual(结局.proportion);
      expect(结局.wilson_95.upper).toBeGreaterThanOrEqual(结局.proportion);
    }
  });

  it('checks paired versus independent seeds and draw alignment', () => {
    const 检查 = 读JSON(path.join(原始目录, 'randomness_checks.json'));
    expect(检查.summary.paired_pairs).toBe(500);
    expect(检查.summary.independent_pairs).toBe(500);
    expect(检查.summary.draw_mismatches_actor_round).toBe(0);
    expect(检查.summary.draw_mismatches_single_shared).toBe(0);
    expect(检查.summary.pre_intervention_mismatches_actor_round).toBe(0);
    expect(检查.summary.pre_intervention_mismatches_single_shared).toBe(0);
    expect(检查.summary.same_seed_cross_mode_different_draws).toBe(5);
    for (const 实验 of 检查.experiments) {
      for (const 模式 of ['actor_round', 'single_shared']) {
        const m = 实验.modes[模式];
        expect(m.paired.n).toBe(50);
        expect(m.independent.n).toBe(50);
        expect(m.variance.paired_correlation.n).toBe(50);
        expect(m.variance.variance_ratio_paired_over_independent).toBeTypeOf('number');
        expect(m.draw_alignment.common_slots).toBeGreaterThan(0);
        expect(m.draw_alignment.fully_aligned).toBe(m.draw_alignment.common_slots);
      }
    }
  });

  it('reproduces the formal statistics with the independent Python check', () => {
    const 检查 = 读JSON(path.join(原始目录, 'independent_analysis_check.json'));
    expect(检查.all_pass).toBe(true);
    expect(检查.checks).toHaveLength(5);
    for (const c of 检查.checks) {
      expect(c.statistics_ok, c.experiment_id).toBe(true);
      expect(c.t_interval_ok, c.experiment_id).toBe(true);
      expect(c.bootstrap_median_ok, c.experiment_id).toBe(true);
      expect(c.outcome_wilson_ok, c.experiment_id).toBe(true);
      expect(c.first_divergence_ok, c.experiment_id).toBe(true);
    }
  });

  it('intentionally excludes intervention traces from mechanism candidates', () => {
    const 预注册 = 读JSON(path.join(预注册目录, 'interventions.json'));
    const template = 预注册.experiments.find((x) => x.experiment_id === 'CF-04');
    const 场景 = 加载场景(template.scenario_file);
    const 基准 = 运行基准(场景, { 种子: 20001, 随机流模式: 'actor_round' });
    const 分支 = 运行分支(场景, 基准, 输入(template), { 随机流模式: 'actor_round' });
    const 基线候选 = 提取事件候选机制(基准.record);
    const 分支结果 = 提取事件候选机制(分支.record);
    expect(基线候选.候选.length).toBeGreaterThan(0);
    expect(分支结果.候选).toHaveLength(0);
    expect(分支结果.排除.length).toBeGreaterThan(0);
    expect(分支结果.排除.every(
      (x) => x.match_status === 'excluded'
        && x.reasons.some((r) => r.rule_id.endsWith('.no_intervention')),
    )).toBe(true);
  });

  it('records the intervention-event exclusion in raw candidate comparison', () => {
    const 检查 = 读JSON(path.join(原始目录, 'mechanism_pathway_check.json'));
    expect(检查.experiments).toHaveLength(5);
    for (const id of ['CF-04', 'CF-05']) {
      const e = 检查.experiments.find((x) => x.experiment_id === id);
      expect(e.raw_branch_zero_while_baseline_positive).toBeGreaterThan(0);
      expect(e.filtered_equal).toBeGreaterThan(0);
    }
    for (const id of ['CF-03', 'CF-04', 'CF-05']) {
      const e = 检查.experiments.find((x) => x.experiment_id === id);
      expect(e.pairs_without_first_divergence_but_filtered_diff).toBe(0);
    }
  });

  it('keeps the model-conditional boundary explicit', () => {
    const 摘要结果 = 读JSON(path.join(处理目录, 'summary.json'));
    expect(摘要结果.boundary).toContain('no real-world causal interpretation');
    expect(摘要结果.protocol.summary.all_passed).toBe(true);
    for (const 实验 of 摘要结果.experiments) {
      expect(实验.differences.final_tension.t_interval.method).toBe('t_approximation_descriptive');
      expect(实验.differences.final_tension.median_bootstrap.method).toBe('percentile_bootstrap_descriptive');
    }
  });
});

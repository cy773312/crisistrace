import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const 根 = path.resolve(import.meta.dirname, '..');
const 原始MC = path.join(根, 'results', 'raw', 'monte_carlo');
const 原始Sens = path.join(根, 'results', 'raw', 'sensitivity');
const 处理后 = path.join(根, 'results', 'processed', 'uncertainty');

function 读JSON(p) {
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

describe('Phase 4.7 Monte Carlo and sensitivity artifacts', () => {
  it('records the RNG assessment and known seed collision', () => {
    const r = 读JSON(path.join(原始MC, 'rng_assessment.json'));
    expect(r.schema).toBe('crisistrace-rng-assessment/v1');
    expect(r.pooled.chi_square.pass).toBe(true);
    expect(r.pooled.ks.pass).toBe(true);
    expect(r.pooled.autocorrelation.all_within).toBe(true);
    const n5000 = r.seed_domain_overlap.find((x) => x.n === 5000);
    expect(n5000.collisions).toBe(1);
    expect(r.derived_stream_collisions.collisions).toBe(0);
    const zero = r.seed_behavior.find((x) => x.label === 'zero');
    const replacement = r.seed_behavior.find((x) => x.label === 'zero-replacement');
    expect(zero.first).toEqual(replacement.first);
  });

  it('runs the randomness experiment at n=5000 per scenario', () => {
    const r = 读JSON(path.join(原始MC, 'randomness_experiment.json'));
    expect(r.experiments).toHaveLength(2);
    for (const e of r.experiments) {
      expect(e.primary.n).toBe(5000);
      expect(e.stability_seed.n).toBe(5000);
      expect(e.diagnostic_single_shared.n).toBe(5000);
      expect(e.primary.escalation.proportion).toBeGreaterThan(0);
      expect(e.primary.escalation.proportion).toBeLessThan(1);
      expect(e.primary.final_tension.mean).toBeGreaterThan(0);
      expect(e.primary.candidate_any.proportion).toBe(1);
      expect(Object.keys(e.primary.candidate_template_counts).length).toBeGreaterThan(0);
    }
  });

  it('runs all four parameter designs and records the seed collision warning', () => {
    const p = 读JSON(path.join(原始MC, 'parameter_uncertainty.json'));
    expect(Object.keys(p.runs).sort()).toEqual(['beta', 'discrete', 'fixed', 'uniform']);
    for (const [name, run] of Object.entries(p.runs)) {
      expect(run.ok, name).toBe(true);
      expect(run.n, name).toBe(5000);
      expect(run.statistics.模拟升级频率.proportion, name).toBeGreaterThan(0);
      expect(run.warnings.some((w) => /Seed-domain collision/i.test(w)), name).toBe(true);
    }
    expect(p.runs.uniform.design.independence_assumption).toBe('assumed_independent');
    expect(p.runs.discrete.design.joint_distribution.type).toBe('discrete');
  });

  it('records the pilot, formal n, and nested decomposition', () => {
    const s = 读JSON(path.join(原始MC, 'sample_size.json'));
    expect(s.formal_n).toBe(5000);
    expect(s.pilot.points.map((x) => x.n)).toEqual([200, 500, 1000, 2000]);
    const d = 读JSON(path.join(原始MC, 'decomposition.json'));
    expect(d.outer_parameter_samples).toBe(300);
    expect(d.inner_random_replications).toBe(10);
    expect(d.原始.sigma2_within).toBeGreaterThan(0);
    expect(d.原始.sigma2_between).toBeGreaterThan(0);
    expect(d.原始.negative_between_component).toBe(false);
    expect(Math.abs(d.原始.total_component_sum - d.原始.total_sample_variance)
      / d.原始.total_sample_variance).toBeLessThan(0.01);
    expect(d.bootstrap_intervals.sigma2_between.lower).toBeLessThan(d.bootstrap_intervals.sigma2_between.upper);
  });

  it('records local and Morris rankings without promoting them to variance shares', () => {
    const l = 读JSON(path.join(原始Sens, 'local_sensitivity.json'));
    expect(l.runs).toHaveLength(3);
    for (const run of l.runs) {
      expect(run.result.ok).toBe(true);
      expect(run.result.rows.length).toBeGreaterThan(0);
      expect(run.result.rows[0].key).toContain('风险容忍');
    }
    const m = 读JSON(path.join(原始Sens, 'morris.json'));
    expect(m.runs).toHaveLength(3);
    for (const run of m.runs) {
      expect(run.result.ok).toBe(true);
      expect(run.result.k).toBe(5);
      expect(run.result.summary[0].key).toContain('风险容忍');
      expect(run.result.summary[0].mu_star).toBeGreaterThan(0);
      expect(run.result.summary[0].sigma).toBeGreaterThan(0);
    }
  });

  it('runs Sobol at N=16384 and reports instability rather than a robust ranking', () => {
    const s = 读JSON(path.join(原始Sens, 'sobol.json'));
    expect(s.runs).toHaveLength(2);
    for (const run of s.runs) {
      expect(run.result.ok).toBe(true);
      expect(run.result.N).toBe(16384);
      expect(run.result.status).toBe('COMPLETED');
      expect(run.result.first_order.length).toBe(5);
      expect(run.result.total_effect.length).toBe(5);
    }
    expect(s.comparison).not.toBeNull();
    expect(s.comparison.first_order.some((x) => Math.abs(x.difference) > 0.3)).toBe(true);
    const negative = s.runs.some((run) => run.result.first_order.some((x) => x.estimate < 0));
    expect(negative).toBe(true);
    const summary = 读JSON(path.join(处理后, 'summary.json'));
    expect(summary.sobol.stability.stable).toBe(false);
    expect(summary.sobol.stability.max_abs_index_difference).toBeGreaterThan(0.3);
  });

  it('records structural comparisons and the MCMC boundary', () => {
    const st = 读JSON(path.join(原始MC, 'structural_uncertainty.json'));
    expect(st.comparison.scenarios).toHaveLength(4);
    for (const s of st.comparison.scenarios) expect(s.ok).toBe(true);
    const summary = 读JSON(path.join(处理后, 'summary.json'));
    expect(summary.mcmc.use).toBe('not used');
    expect(summary.boundary).toContain('No result is a real-world probability');
  });
});

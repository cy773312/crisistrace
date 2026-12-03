import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const 根 = path.resolve(import.meta.dirname, '..');
const 案例目录 = path.join(根, 'benchmarks', 'bayesian_cases');
const 原始目录 = path.join(根, 'results', 'raw', 'bayesian');

function 读JSON(路径) {
  return JSON.parse(fs.readFileSync(路径, 'utf8'));
}

function 摘要(路径) {
  return crypto.createHash('sha256').update(fs.readFileSync(路径)).digest('hex');
}

describe('Phase 4.5 Bayesian evaluation artifacts', () => {
  it('contains a frozen case file with the required case families', () => {
    const 案例 = 读JSON(path.join(案例目录, 'cases.json'));
    expect(案例.schema).toBe('crisistrace-bayesian-cases/v1');
    expect(案例.joint_cases.length).toBe(14);
    expect(案例.pairwise_cases.length).toBe(9);
    expect(案例.multi_evidence_cases.length).toBe(7);
    expect(案例.sensitivity_cases.length).toBe(2);
    const 清单 = 读JSON(path.join(案例目录, 'MANIFEST.json'));
    expect(清单.status).toBe('frozen');
    for (const 文件 of 清单.files) {
      expect(摘要(path.join(根, 文件.path)), 文件.path).toBe(文件.sha256);
    }
  });

  it('passes all independent cross-checks', () => {
    const 检查 = 读JSON(path.join(原始目录, 'bayesian_crosscheck.json'));
    expect(检查.all_pass).toBe(true);
    expect(检查.checks).toHaveLength(32);
    expect(检查.failures).toEqual([]);
    expect(检查.reference_source).toMatch(/does not import src\/bayesian/i);
  });

  it('keeps P(E|H), posterior, LR, BF, and odds distinct', () => {
    const 诊断 = 读JSON(path.join(原始目录, 'diagnosticity.json'));
    const 强 = 诊断.cases.find((c) => c.case_id === 'P2-strong-support');
    expect(强.p_e_given_h).toBe(0.9);
    expect(强.p_e_given_not_h).toBe(0.1);
    expect(强.likelihood_ratio).toBe(9);
    expect(强.bayes_factor).toBe(9);
    expect(强.posterior).toBeCloseTo(0.794117647, 8);
    const 冲突 = 诊断.cases.find((c) => c.case_id === 'P5-conflicting-items');
    expect(冲突.likelihood_ratio).toBe(1);
    expect(冲突.bayes_factor).toBe(1);
    expect(冲突.posterior).toBeCloseTo(0.4, 8);
  });

  it('blocks unmodeled dependence and uses a supplied joint likelihood once', () => {
    const 检查 = 读JSON(path.join(原始目录, 'bayesian_crosscheck.json'));
    const d2 = 检查.multi_evidence_cases.find((c) => c.case_id === 'D2-dependent-unmodeled');
    expect(d2.status).toBe('blocked');
    expect(d2.posterior).toBeNull();
    const d3 = 检查.multi_evidence_cases.find((c) => c.case_id === 'D3-joint-likelihood');
    expect(d3.status).toBe('normalized_joint');
    expect(d3.posterior.H1).toBeCloseTo(0.823529411, 8);
    const d7 = 检查.multi_evidence_cases.find((c) => c.case_id === 'D7-correct-joint-difference');
    expect(d7.posterior.H1).toBeCloseTo(0.6, 8);
  });

  it('blocks four unauthorized source classes and records the UI default risk', () => {
    const 边界 = 读JSON(path.join(原始目录, 'epistemic_boundary.json'));
    expect(边界.isolation.filter((x) => x.allowed).map((x) => x.epistemic_source)).toEqual(['EMPIRICAL_EVIDENCE']);
    expect(边界.isolation.filter((x) => x.blocked)).toHaveLength(4);
    expect(边界.simulated_event_conversion.ok).toBe(false);
    expect(边界.candidate_mechanism_implication.usable_as_empirical_evidence).toBe(false);
    expect(边界.ui_default.default_epistemic_source).toBe('EMPIRICAL_EVIDENCE');
    expect(边界.ui_default.exposes_epistemic_source_selector).toBe(false);
  });

  it('retains sensitivity ranges without presenting them as confidence intervals', () => {
    const 检查 = 读JSON(path.join(原始目录, 'bayesian_crosscheck.json'));
    const s1 = 检查.sensitivity_cases.find((c) => c.case_id === 'S1-prior');
    expect(s1.H1_range[0]).toBeCloseTo(0.36, 8);
    expect(s1.H1_range[1]).toBeCloseTo(0.9, 8);
    expect(s1.rank_reversals).toBe(1);
    expect(s1.note).toMatch(/not a posterior distribution/i);
  });
});

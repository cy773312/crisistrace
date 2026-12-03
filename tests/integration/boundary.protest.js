import { describe, it, expect } from 'vitest';
import {
  审计证据边界,
  审计工作区边界,
  候选机制可否作为似然,
  反事实可否作为因果效应,
} from '../../src/integration/index.js';
import { 证据示例 } from './fixtures.js';

describe('证据来源边界', () => {
  it('独立经验证据可以通过', () => {
    const 审计 = 审计证据边界(证据示例());
    expect(审计.ok).toBe(true);
    expect(审计.blocked_evidence_ids).toEqual([]);
  });

  it('未声明来源的证据被阻断', () => {
    const 证据 = [{ ...证据示例()[0], epistemic_source: '' }];
    const 审计 = 审计证据边界(证据);
    expect(审计.ok).toBe(false);
    expect(审计.blocked_evidence_ids).toEqual(['e-1']);
  });

  it('模拟输出的证据被阻断，即使来源类型写成 primary', () => {
    const 证据 = [{
      ...证据示例()[0],
      epistemic_source: 'SIMULATED_EVENT',
      derived_from_simulation: true,
    }];
    const 审计 = 审计证据边界(证据);
    expect(审计.ok).toBe(false);
    expect(审计.errors.join(' ')).toMatch(/derived from a simulation/);
  });

  it('候选机制派生的证据被阻断', () => {
    const 证据 = [{
      ...证据示例()[0],
      epistemic_source: 'CANDIDATE_MECHANISM',
      derived_from_candidate_mechanism: true,
    }];
    const 审计 = 审计证据边界(证据);
    expect(审计.ok).toBe(false);
    expect(审计.blocked_evidence_ids).toContain('e-1');
  });

  it('候选机制规则分数不能作为似然', () => {
    const 证据 = [{
      ...证据示例()[0],
      from_candidate_score: true,
      似然判断依据: 'rule_satisfaction = 0.75',
    }];
    const 审计 = 审计证据边界(证据);
    expect(审计.ok).toBe(false);
    expect(审计.errors.join(' ')).toMatch(/candidate-mechanism rule score/);
  });
});

describe('跨模块边界声明', () => {
  it('候选机制永远不能被声明为似然', () => {
    const r = 候选机制可否作为似然();
    expect(r.allowed).toBe(false);
    expect(r.reason).toMatch(/not a probability/);
  });

  it('反事实差值永远不能被声明为现实因果效应', () => {
    const r = 反事实可否作为因果效应();
    expect(r.allowed).toBe(false);
    expect(r.reason).toMatch(/not identified real-world causal effects/);
  });

  it('把反事实比较标成因果效应会阻断工作区', () => {
    const 审计 = 审计工作区边界({
      证据: 证据示例(),
      反事实: {
        比较: {
          comparable: true,
          causal_effect: true,
          interpretation_boundary: ['model-internal only'],
        },
      },
    });
    expect(审计.ok).toBe(false);
    expect(审计.errors.join(' ')).toMatch(/real-world causal effect/);
  });

  it('缺少解释边界的反事实产生警告但不伪造错误', () => {
    const 审计 = 审计工作区边界({
      证据: 证据示例(),
      反事实: { 比较: { comparable: true } },
    });
    expect(审计.ok).toBe(true);
    expect(审计.warnings.join(' ')).toMatch(/interpretation boundary/);
  });
});

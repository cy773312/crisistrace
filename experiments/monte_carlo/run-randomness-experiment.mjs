#!/usr/bin/env node
/**
 * Phase 4.7 — model-internal randomness experiment.
 *
 * Fixes every model parameter and changes only the random stream. Reports
 * descriptive outcome frequencies, tension distributions, round counts, and
 * candidate-mechanism frequencies. No result is a real-world probability.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { 运行推演 } from '../../src/logic/simulation.js';
import { 提取事件候选机制 } from '../../src/mechanisms/matcher.js';
import { 描述统计, 比例统计 } from '../../src/monte_carlo/statistics.js';
import { 获取模型版本 } from '../../src/logic/modelVersion.js';

const 根 = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const 设计 = JSON.parse(fs.readFileSync(path.join(根, 'experiments', 'monte_carlo', 'design.json'), 'utf8'));
const 输出 = path.join(根, 'results', 'raw', 'monte_carlo', 'randomness_experiment.json');
const 场景列表 = [设计.scenarios.primary, 设计.scenarios.secondary];

function 读取场景(file) {
  return JSON.parse(fs.readFileSync(path.join(根, file), 'utf8')).scenario;
}

function 候选摘要(记录) {
  const 结果 = 提取事件候选机制(记录);
  const 按模板 = {};
  for (const c of 结果.候选 || []) {
    按模板[c.mechanism_id] = (按模板[c.mechanism_id] || 0) + 1;
  }
  return {
    count: (结果.候选 || []).length,
    by_template: 按模板,
    excluded: (结果.排除 || []).length,
  };
}

function 运行集合(场景, 模式, n, 基础种子) {
  const 结局 = {};
  const 最终 = [];
  const 峰值 = [];
  const 回合 = [];
  const 候选次数 = [];
  const 候选模板 = {};
  const 结局计数 = {};
  for (let i = 0; i < n; i += 1) {
    const 种子 = 基础种子 + i;
    const 记录 = 运行推演(场景, { 种子, 随机流模式: 模式, 追踪: true });
    结局[记录.结局.标签] = (结局[记录.结局.标签] || 0) + 1;
    最终.push(记录.结局.最终紧张度);
    峰值.push(记录.结局.峰值紧张度);
    回合.push(记录.回合.length);
    const c = 候选摘要(记录);
    候选次数.push(c.count);
    for (const [k, v] of Object.entries(c.by_template)) {
      候选模板[k] = (候选模板[k] || 0) + v;
    }
    const key = `${记录.结局.标签}`;
    结局计数[key] = (结局计数[key] || 0) + 1;
  }
  const 升级 = 比例统计(结局['冲突升级'] || 0, n);
  const 候选任意 = 比例统计(候选次数.filter((x) => x > 0).length, n);
  return {
    stream_mode: 模式,
    n,
    base_seed: 基础种子,
    outcome_counts: 结局,
    outcome_frequencies: Object.fromEntries(
      Object.entries(结局).map(([k, v]) => [k, v / n]),
    ),
    escalation: 升级,
    final_tension: 描述统计(最终),
    peak_tension: 描述统计(峰值),
    round_count: 描述统计(回合),
    candidate_any: 候选任意,
    candidate_count: 描述统计(候选次数),
    candidate_template_counts: 候选模板,
    split_half: (() => {
      const half = Math.floor(n / 2);
      const a = 最终.slice(0, half);
      const b = 最终.slice(half);
      return {
        first_n: half,
        second_n: n - half,
        final_tension_first: 描述统计(a),
        final_tension_second: 描述统计(b),
        final_tension_difference: (描述统计(b).mean ?? 0) - (描述统计(a).mean ?? 0),
        final_tension_difference_mcse: Math.sqrt(
          (描述统计(a).standard_error ?? 0) ** 2 + (描述统计(b).standard_error ?? 0) ** 2,
        ),
        note: 'Split-half descriptive difference; the halves are not independent samples from a population.',
      };
    })(),
  };
}

function 主流程() {
  const 结果 = [];
  for (const 场景信息 of 场景列表) {
    const 场景 = 读取场景(场景信息.file);
    const 主 = 运行集合(场景, 'actor_round', 设计.randomness.replications, 设计.randomness.base_seed);
    const 稳定性 = 运行集合(场景, 'actor_round', 设计.randomness.replications, 设计.randomness.stability_base_seed);
    const 诊断 = 运行集合(场景, 'single_shared', 设计.randomness.replications, 设计.randomness.base_seed);
    结果.push({
      benchmark_id: 场景信息.id,
      scenario_id: 场景.id,
      scenario_file: 场景信息.file,
      fixed_parameters: 场景.parameters,
      actor_parameters: 场景.行为体.map((a) => ({
        id: a.id,
        决心: a.决心,
        风险容忍: a.风险容忍,
        初始信任: a.初始信任,
        能力: a.能力,
        立场: a.立场,
      })),
      primary: 主,
      stability_seed: 稳定性,
      diagnostic_single_shared: 诊断,
      comparison: {
        escalation_frequency_difference: (诊断.escalation.proportion ?? 0) - (主.escalation.proportion ?? 0),
        final_tension_mean_difference: (诊断.final_tension.mean ?? 0) - (主.final_tension.mean ?? 0),
        stability_escalation_frequency_difference: (稳定性.escalation.proportion ?? 0) - (主.escalation.proportion ?? 0),
        stability_final_tension_mean_difference: (稳定性.final_tension.mean ?? 0) - (主.final_tension.mean ?? 0),
        note: 'The stream designs and base-seed runs are not pooled. Differences are design-dependent model-internal differences, not random-sample tests.',
      },
    });
  }
  const 输出对象 = {
    schema: 'crisistrace-randomness-experiment/v1',
    phase: '4.7',
    version: 设计.version,
    created_at: new Date().toISOString(),
    model_version: 获取模型版本(),
    design: 设计.randomness,
    experiments: 结果,
    boundary: 'All frequencies and distributions are model-internal, conditional on fixed parameters, seeds, and stream design. They are not real-world crisis probabilities.',
  };
  fs.mkdirSync(path.dirname(输出), { recursive: true });
  fs.writeFileSync(输出, `${JSON.stringify(输出对象, null, 2)}\n`, 'utf8');
  for (const e of 结果) {
    console.log(e.benchmark_id, e.primary.outcome_counts, e.primary.final_tension.mean, e.primary.escalation.proportion, e.primary.candidate_any.proportion);
  }
}

主流程();

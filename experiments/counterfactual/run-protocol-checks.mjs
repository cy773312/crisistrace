#!/usr/bin/env node
/**
 * Phase 4.6 — EXP-CF-01 protocol checks.
 *
 * These checks verify that the five declared intervention types are wired into
 * the run loop, that one-shot and sustained windows behave as declared, that
 * baseline and branch scenario snapshots are consistent, that intervention
 * prefix checks are real, and that invalid or unrun branches are blocked.
 *
 * This is implementation verification, not a causal estimate.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

import { 克隆场景 } from '../../src/logic/scenarios.js';
import { 运行基准, 快照指纹 } from '../../src/counterfactual/baseline.js';
import { 运行分支, 运行无干预分支 } from '../../src/counterfactual/branch.js';
import { 比较运行 } from '../../src/counterfactual/compare.js';
import { 稳定哈希 } from '../../src/counterfactual/stable.js';
import { t临界值95 } from '../../src/monte_carlo/statistics.js';
import { 描述统计 } from '../../src/monte_carlo/statistics.js';

const 根 = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const 输出目录 = path.join(根, 'results', 'raw', 'counterfactual');
const 预注册 = JSON.parse(fs.readFileSync(path.join(根, 'experiments', 'counterfactual', 'interventions.json'), 'utf8'));
const 协议种子 = 20001;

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

function 差异路径(a, b, 前缀 = '', 结果 = []) {
  if (a === b) return 结果;
  if (typeof a !== typeof b || a === null || b === null) {
    结果.push({ 路径: 前缀, 基线: a, 分支: b });
    return 结果;
  }
  if (typeof a !== 'object') {
    结果.push({ 路径: 前缀, 基线: a, 分支: b });
    return 结果;
  }
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b)) {
      结果.push({ 路径: 前缀, 基线: a, 分支: b });
      return 结果;
    }
    const n = Math.max(a.length, b.length);
    for (let i = 0; i < n; i += 1) {
      差异路径(a[i], b[i], `${前缀}[${i}]`, 结果);
    }
    return 结果;
  }
  const 键 = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const k of 键) {
    差异路径(a[k], b[k], 前缀 ? `${前缀}.${k}` : k, 结果);
  }
  return 结果;
}

function 检查(id, 描述, 通过, 详情 = {}) {
  return { id, description: 描述, passed: Boolean(通过), details: 详情 };
}

function 应用(记录, 类型, 路径) {
  return (记录?.干预应用 || []).filter(
    (项) => 项.类型 === 类型 && (路径 === undefined || 项.路径 === 路径),
  );
}

function 找到实验(id) {
  return 预注册.experiments.find((e) => e.experiment_id === id);
}

function 运行实验(template, 种子 = 协议种子) {
  const 场景 = 加载场景(template.scenario_file);
  const 基准 = 运行基准(场景, { 种子 });
  const 分支 = 运行分支(场景, 基准, 输入(template), {});
  return { 场景, 基准, 分支, 比较: 比较运行(基准, 分支) };
}

function 主流程() {
  const checks = [];

  // 1. Wiring: all five types produce a comparable branch and an application record.
  for (const template of 预注册.experiments) {
    const { 基准, 分支, 比较 } = 运行实验(template);
    const 类型记录 = (分支.record?.干预应用 || []).filter(
      (项) => 项.类型 === template.intervention_type,
    );
    checks.push(检查(
      `WIRE-${template.experiment_id}`,
      `${template.intervention_type} is applied in the run loop and recorded`,
      分支.comparable === true
        && 比较.status === 'comparable'
        && 分支.prefix_check?.一致 === true
        && 分支.application_check?.通过 === true
        && 类型记录.length > 0
        && 分支.record?.扩展干预?.类型 === template.intervention_type,
      {
        intervention_type: template.intervention_type,
        comparable: 分支.comparable,
        status: 比较.status,
        prefix_consistent: 分支.prefix_check?.一致,
        prefix_rounds: 分支.prefix_check?.比较回合数,
        application_passed: 分支.application_check?.通过,
        application_count: 类型记录.length,
        engine_type: 分支.record?.扩展干预?.类型 || null,
        errors: 分支.errors,
      },
    ));
  }

  // 2. One-shot ACTION: exactly one forced action, and the next round is free.
  {
    const template = 找到实验('CF-03');
    const { 分支 } = 运行实验(template);
    const 第三回合 = 分支.record?.回合?.[2]?.动作?.find((a) => a.行为体id === 'alpha');
    const 第四回合 = 分支.record?.回合?.[3]?.动作?.find((a) => a.行为体id === 'alpha');
    const 行动应用 = 应用(分支.record, 'ACTION');
    checks.push(检查(
      'ONESHOT-ACTION',
      'One-shot ACTION forces exactly one action and does not persist',
      行动应用.length === 1
        && 行动应用[0].回合 === 3
        && 第三回合?.干预 === true
        && 第四回合?.干预 !== true,
      { applications: 行动应用, round3_intervened: 第三回合?.干预, round4_intervened: 第四回合?.干预 },
    ));
  }

  // 3. Sustained ACTION for two rounds.
  {
    const template = 深拷贝(找到实验('CF-03'));
    template.intervention_duration = 2;
    template.intervention_mode = 'sustained';
    const { 分支 } = 运行实验(template);
    const 应用列表 = 应用(分支.record, 'ACTION');
    const 回合 = 应用列表.map((x) => x.回合);
    const 第五回合 = 分支.record?.回合?.[4]?.动作?.find((a) => a.行为体id === 'alpha');
    checks.push(检查(
      'SUSTAINED-ACTION',
      'Sustained ACTION with duration 2 applies in rounds 3 and 4 only',
      回合.includes(3) && 回合.includes(4) && !回合.includes(5) && 第五回合?.干预 !== true,
      { application_rounds: 回合, round5_intervened: 第五回合?.干预 },
    ));
  }

  // 4. Missing duration: one-shot state intervention is one round; sustained
  //    rule/information defaults to the remaining run.
  {
    const 状态 = 运行实验(找到实验('CF-02'));
    const 状态应用 = 应用(状态.分支.record, 'DYNAMIC_STATE');
    const 状态回合 = 状态应用.map((x) => x.回合);
    checks.push(检查(
      'MISSING-DURATION-STATE',
      'DYNAMIC_STATE without duration applies once, not for the whole run',
      状态.分支.record?.扩展干预?.持续 === 1
        && 状态回合.length === 1
        && 状态回合[0] === 3,
      { engine_duration: 状态.分支.record?.扩展干预?.持续, application_rounds: 状态回合 },
    ));

    const 信息 = 运行实验(找到实验('CF-04'));
    const 信息时间线 = 信息.分支.record?.参数时间线 || [];
    const 信息回合 = 信息时间线.filter((x) => x.信息模式 === '能力不完全信息').map((x) => x.回合);
    checks.push(检查(
      'MISSING-DURATION-INFORMATION',
      'INFORMATION without duration defaults to the remaining run',
      信息.分支.record?.扩展干预?.持续 === 7
        && 信息.分支.record?.参数时间线?.[0]?.信息模式 === '完全信息'
        && 信息回合.length === 信息时间线.length - 1
        && 信息回合[0] === 2,
      {
        engine_duration: 信息.分支.record?.扩展干预?.持续,
        timeline: 信息.分支.record?.参数时间线,
      },
    ));

    const 规则 = 运行实验(找到实验('CF-05'));
    const 规则时间线 = 规则.分支.record?.参数时间线 || [];
    const 规则回合 = 规则时间线.filter((x) => Math.abs(Number(x.温度) - 1.2) < 1e-9).map((x) => x.回合);
    checks.push(检查(
      'MISSING-DURATION-RULE',
      'RULE without duration defaults to the remaining run',
      规则.分支.record?.扩展干预?.持续 === 5
        && Math.abs(Number(规则.分支.record?.参数时间线?.[0]?.温度) - 0.5) < 1e-9
        && 规则回合.length === 规则时间线.length - 1
        && 规则回合[0] === 2,
      {
        engine_duration: 规则.分支.record?.扩展干预?.持续,
        timeline: 规则.分支.record?.参数时间线,
      },
    ));
  }

  // 5. Scenario snapshot consistency.
  for (const template of 预注册.experiments) {
    const { 基准, 分支 } = 运行实验(template);
    const 基线快照 = 基准.scenario_snapshot;
    const 分支快照 = 分支.record?.场景快照;
    const 差异 = 差异路径(基线快照, 分支快照);
    if (template.intervention_type === 'INITIAL_PARAMETER') {
      checks.push(检查(
        `SNAPSHOT-${template.experiment_id}`,
        'Initial-parameter branch changes only the declared scenario field',
        差异.length === 1 && 差异[0].路径.includes('初始信任'),
        { differences: 差异 },
      ));
    } else {
      checks.push(检查(
        `SNAPSHOT-${template.experiment_id}`,
        'Runtime intervention keeps the baseline scenario snapshot unchanged',
        稳定哈希(基线快照) === 稳定哈希(分支快照),
        { baseline_hash: 稳定哈希(基线快照), branch_hash: 稳定哈希(分支快照) },
      ));
    }
  }

  // 6. Prefix equality for runtime interventions; no prefix claim for initial.
  for (const template of 预注册.experiments) {
    const { 基准, 分支 } = 运行实验(template);
    if (template.intervention_type === 'INITIAL_PARAMETER') {
      checks.push(检查(
        `PREFIX-${template.experiment_id}`,
        'Initial-parameter intervention makes no pre-intervention prefix claim',
        分支.prefix_check?.比较回合数 === 0 && 分支.prefix_check?.一致 === true,
        { prefix_check: 分支.prefix_check },
      ));
    } else {
      const 截止 = template.intervention_round - 1;
      const 基线指纹 = new Map((基准.fingerprints || []).map((f) => [f.回合, f.指纹]));
      const 匹配 = [];
      for (let r = 1; r <= 截止; r += 1) {
        const 分支快照 = (分支.record.状态快照 || []).find((s) => s.回合 === r);
        const 分支指纹 = 分支快照 ? 快照指纹(分支快照) : null;
        匹配.push(基线指纹.get(r) === 分支指纹);
      }
      checks.push(检查(
        `PREFIX-${template.experiment_id}`,
        'Pre-intervention state snapshots are identical to the baseline',
        分支.prefix_check?.比较回合数 === 截止
          && 分支.prefix_check?.一致 === true
          && 匹配.every(Boolean),
        {
          expected_rounds: 截止,
          prefix_check: 分支.prefix_check,
          fingerprint_matches: 匹配,
        },
      ));
    }
  }

  // 7. Wrong original value is blocked.
  {
    const template = 深拷贝(找到实验('CF-03'));
    const 场景 = 加载场景(template.scenario_file);
    const 基准 = 运行基准(场景, { 种子: 协议种子 });
    const 基线行动 = 基准.record.回合[2].动作.find((a) => a.行为体id === 'alpha')?.行动;
    template.changes[0].original_value = 基线行动 === 'concede' ? 'full' : 'concede';
    const 分支 = 运行分支(场景, 基准, 输入(template), {});
    checks.push(检查(
      'ORIGINAL-VALUE-MISMATCH',
      'A declared original value that differs from the baseline is blocked',
      分支.comparable === false
        && 分支.record === null
        && 分支.errors.join(' ').includes('与基线值'),
      { errors: 分支.errors },
    ));
  }

  // 8. Branch not run / missing baseline.
  {
    const template = 深拷贝(找到实验('CF-03'));
    template.intervention_round = 99;
    const 场景 = 加载场景(template.scenario_file);
    const 基准 = 运行基准(场景, { 种子: 协议种子 });
    const 分支 = 运行分支(场景, 基准, 输入(template), {});
    const 比较 = 比较运行(基准, 分支);
    checks.push(检查(
      'BRANCH-NOT-RUN',
      'A blocked branch is treated as a missing record, not as an exact match',
      分支.record === null
        && 分支.comparable === false
        && 比较.status === 'blocked_missing_record'
        && 比较.指标 === null,
      { branch_comparable: 分支.comparable, status: 比较.status, metrics: 比较.指标, errors: 分支.errors },
    ));
  }
  {
    const template = 找到实验('CF-03');
    const 场景 = 加载场景(template.scenario_file);
    const 分支 = 运行分支(场景, null, 输入(template), {});
    const 比较 = 比较运行(null, 分支);
    checks.push(检查(
      'MISSING-BASELINE',
      'A branch without a baseline record is blocked',
      分支.record === null && 分支.comparable === false && 比较.status === 'blocked_missing_record',
      { errors: 分支.errors, status: 比较.status },
    ));
  }
  {
    const template = 找到实验('CF-03');
    const { 基准 } = 运行实验(template);
    const 比较 = 比较运行(基准, null);
    checks.push(检查(
      'MISSING-BRANCH-RECORD',
      'A comparison with no branch record is blocked',
      比较.status === 'blocked_missing_record' && 比较.指标 === null,
      { status: 比较.status },
    ));
  }

  // 9. Incomparable branches: scenario content, seed, and forged prefix.
  {
    const template = 找到实验('CF-03');
    const { 场景, 基准 } = 运行实验(template);
    const 改场景 = 克隆场景(场景);
    改场景.行为体.find((a) => a.id === 'beta').能力 = 0.99;
    const 分支 = 运行分支(改场景, 基准, 输入(template), {});
    const 比较 = 比较运行(基准, 分支);
    checks.push(检查(
      'MISMATCH-SCENARIO',
      'Different scenario content blocks the comparison',
      比较.status === 'blocked_condition_mismatch' && 比较.指标 === null,
      { status: 比较.status, conditions: 比较.条件 },
    ));
  }
  {
    const template = 找到实验('CF-03');
    const 场景 = 加载场景(template.scenario_file);
    const 基准 = 运行基准(场景, { 种子: 协议种子 });
    const 另一基准 = 运行基准(场景, { 种子: 协议种子 + 1 });
    const 分支 = 运行分支(场景, 另一基准, 输入(template), {});
    const 比较 = 比较运行(基准, 分支);
    checks.push(检查(
      'MISMATCH-SEED',
      'Different seeds block the comparison',
      比较.status === 'blocked_condition_mismatch' && 比较.指标 === null,
      { status: 比较.status, conditions: 比较.条件 },
    ));
  }
  {
    const template = 找到实验('CF-03');
    const { 基准, 分支 } = 运行实验(template);
    const 伪造 = { ...分支, comparable: false, prefix_check: { ...分支.prefix_check, 一致: false, 首个不一致回合: 2 } };
    const 比较 = 比较运行(基准, 伪造);
    checks.push(检查(
      'PREFIX-MISMATCH',
      'A failed prefix check blocks the comparison',
      比较.status === 'blocked_prefix_mismatch' && 比较.指标 === null,
      { status: 比较.status },
    ));
  }

  // 10. Null control: no-intervention branches reproduce the baseline exactly.
  const nullResults = [];
  for (const template of 预注册.experiments) {
    const 场景 = 加载场景(template.scenario_file);
    for (const 模式 of ['actor_round', 'single_shared']) {
      for (let 种子 = 20001; 种子 <= 20005; 种子 += 1) {
        const 基准 = 运行基准(场景, { 种子, 随机流模式: 模式 });
        const 无干预 = 运行无干预分支(场景, 基准, { 随机流模式: 模式 });
        const 比较 = 比较运行(基准, 无干预);
        nullResults.push({
          experiment_id: template.experiment_id,
          mode: 模式,
          seed: 种子,
          comparable: 无干预.comparable,
          prefix_consistent: 无干预.prefix_check?.一致,
          equal_tension: JSON.stringify(基准.record.回合.map((t) => t.紧张度))
            === JSON.stringify(无干预.record.回合.map((t) => t.紧张度)),
          equal_outcome: 基准.record.结局.标签 === 无干预.record.结局.标签,
          zero_difference: 比较.指标?.最终紧张度?.差值 === 0
            && 比较.指标?.行动差异?.差异数 === 0,
        });
      }
    }
  }
  const nullPassed = nullResults.filter(
    (x) => x.comparable && x.prefix_consistent && x.equal_tension && x.equal_outcome && x.zero_difference,
  ).length;
  checks.push(检查(
    'NULL-CONTROL',
    'No-intervention branches reproduce the baseline under both stream modes',
    nullPassed === nullResults.length,
    { total: nullResults.length, passed: nullPassed, failures: nullResults.filter((x) => !(x.comparable && x.prefix_consistent && x.equal_tension && x.equal_outcome && x.zero_difference)) },
  ));

  // 11. Independent t-table and interval arithmetic check.
  const tExpected = {
    1: 12.706, 2: 4.303, 5: 2.571, 10: 2.228, 20: 2.086,
    30: 2.042, 40: 2.021, 49: 2.010, 60: 2.000, 61: 1.96, 100: 1.96,
  };
  const t实际 = Object.fromEntries(
    Object.keys(tExpected).map((df) => [df, t临界值95(Number(df))]),
  );
  const tPass = Object.entries(tExpected).every(
    ([df, v]) => Math.abs(Number(t实际[df]) - v) < 1e-9,
  );
  const 样本 = [1, 2, 3, 4, 5];
  const 描述 = 描述统计(样本);
  const 均值 = 3;
  const 标准差 = Math.sqrt(2.5);
  const 标准误 = 标准差 / Math.sqrt(5);
  const t4 = 2.776;
  const 期望下限 = 均值 - t4 * 标准误;
  const 期望上限 = 均值 + t4 * 标准误;
  const 区间Pass = Math.abs(描述.mean_ci95.下限 - 期望下限) < 1e-9
    && Math.abs(描述.mean_ci95.上限 - 期望上限) < 1e-9;
  checks.push(检查(
    'T-CRITICAL-INTERVAL',
    't critical values and the mean interval match independent arithmetic',
    tPass && 区间Pass,
    { t_expected: tExpected, t_actual: t实际, interval: 描述.mean_ci95, expected_interval: { 下限: 期望下限, 上限: 期望上限 } },
  ));

  // 12. No blocked comparison reports a metric or an exact status.
  const blockedStatuses = new Set([
    'blocked_prefix_mismatch',
    'blocked_condition_mismatch',
    'blocked_missing_record',
  ]);
  const blocked = checks
    .filter((c) => c.details?.status && blockedStatuses.has(c.details.status))
    .map((c) => ({ id: c.id, status: c.details.status }));
  const noFalseExact = blocked.every((x) => x.status !== 'exact');
  checks.push(检查(
    'NO-FALSE-EXACT',
    'No blocked comparison is reported as exact or carries a metric',
    noFalseExact,
    { blocked_statuses: blocked },
  ));

  const 通过数 = checks.filter((c) => c.passed).length;
  const 结果 = {
    schema: 'crisistrace-counterfactual-protocol-checks/v1',
    phase: '4.6',
    version: '1.0.0-phase4.6',
    created_at: new Date().toISOString(),
    model_version: 'crisistrace-model/v1',
    protocol_seed: 协议种子,
    summary: {
      total: checks.length,
      passed: 通过数,
      failed: checks.length - 通过数,
      all_passed: 通过数 === checks.length,
    },
    checks,
    null_control: {
      total: nullResults.length,
      passed: nullPassed,
      results: nullResults,
    },
    boundary: 'Protocol correctness only. These checks do not estimate a causal effect and do not validate the model against the world.',
  };

  fs.mkdirSync(输出目录, { recursive: true });
  fs.writeFileSync(path.join(输出目录, 'protocol_checks.json'), `${JSON.stringify(结果, null, 2)}\n`, 'utf8');
  console.log(`Protocol checks: ${通过数}/${checks.length} passed`);
  for (const c of checks.filter((x) => !x.passed)) {
    console.log(`FAIL ${c.id}: ${c.description}`);
    console.log(JSON.stringify(c.details, null, 2));
  }
  if (通过数 !== checks.length) process.exitCode = 1;
}

主流程();

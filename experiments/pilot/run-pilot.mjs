#!/usr/bin/env node
/**
 * Phase 4.3 pilot runner.
 *
 * The pilot checks scenario legality, loading, trace integrity, mechanism
 * extraction, bundle export, reproducibility, and running cost before the
 * benchmark is frozen. Pilot results are not confirmatory and must not be
 * merged into formal experiments.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';

import { 验证结构 } from '../../src/validation/jsonSchema.js';
import { 验证引擎输入 } from '../../src/logic/engineInput.js';
import { 运行推演 } from '../../src/logic/simulation.js';
import { 提取候选机制 } from '../../src/logic/mechanism.js';
import { 提取事件候选机制 } from '../../src/mechanisms/matcher.js';
import { 校验轨迹 } from '../../src/tracing/integrity.js';
import { 构建研究包, 验证研究包 } from '../../src/integration/index.js';
import { 获取模型版本 } from '../../src/logic/modelVersion.js';

const 根 = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const 场景目录 = path.join(根, 'benchmarks', 'scenarios');
const 轨迹目录 = path.join(根, 'benchmarks', 'event_traces');
const 输出目录 = path.join(根, 'results', 'pilot', 'phase4.3-pilot');
const 运行目录 = path.join(输出目录, 'runs');
const PILOT_SEEDS = [1001, 1002];

function 哈希(文本) {
  return crypto.createHash('sha256').update(文本).digest('hex');
}

function 稳定文本(值) {
  if (Array.isArray(值)) return `[${值.map(稳定文本).join(',')}]`;
  if (值 && typeof 值 === 'object') {
    return `{${Object.keys(值).sort().map((k) => `${JSON.stringify(k)}:${稳定文本(值[k])}`).join(',')}}`;
  }
  return JSON.stringify(值);
}

function 读取JSON(路径) {
  return JSON.parse(fs.readFileSync(路径, 'utf8'));
}

function 深拷贝(值) {
  return JSON.parse(JSON.stringify(值));
}

function 应用条件(包装对象, 条件) {
  const 场景 = 深拷贝(包装对象.scenario);
  if (条件.parameter_overrides) {
    场景.parameters = { ...场景.parameters, ...条件.parameter_overrides };
  }
  if (条件.actor_overrides) {
    for (const [id, 覆盖] of Object.entries(条件.actor_overrides)) {
      const actor = 场景.行为体.find((a) => a.id === id);
      if (actor) Object.assign(actor, 覆盖);
    }
  }
  return {
    场景,
    条件,
    选项: {
      ...(条件.option_overrides || {}),
      种子: PILOT_SEEDS[0],
      ...(条件.intervention ? { 干预: 条件.intervention } : {}),
    },
  };
}

function 条件列表(包装对象) {
  if (!Array.isArray(包装对象.conditions) || 包装对象.conditions.length === 0) {
    return [{ condition_id: 'BASE', description: 'Base scenario.' }];
  }
  return 包装对象.conditions;
}

function 运行(场景, 选项) {
  const 开始 = performance.now();
  const 记录 = 运行推演(场景, 选项);
  const 用时 = performance.now() - 开始;
  return { 记录, 用时 };
}

function 机制摘要(记录) {
  const 结果 = 提取事件候选机制(记录);
  const 按模板 = {};
  for (const 候选 of 结果.候选) {
    按模板[候选.mechanism_id] = 按模板[候选.mechanism_id] || { matched: 0, partial: 0, total: 0 };
    按模板[候选.mechanism_id][候选.match_status] += 1;
    按模板[候选.mechanism_id].total += 1;
  }
  return {
    候选数: 结果.候选.length,
    排除数: 结果.排除.length,
    按模板,
    候选ID: 结果.候选.map((c) => ({
      mechanism_id: c.mechanism_id,
      match_status: c.match_status,
      rule_satisfaction: c.rule_satisfaction,
      round_start: c.round_start,
      round_end: c.round_end,
    })),
  };
}

function 写运行文件(名称, 对象) {
  写(path.join(运行目录, `${名称}.json`), 对象);
}

function 写(路径, 对象) {
  fs.mkdirSync(path.dirname(路径), { recursive: true });
  fs.writeFileSync(路径, `${JSON.stringify(对象, null, 2)}\n`, 'utf8');
}

function 主流程() {
  if (fs.existsSync(输出目录)) {
    throw new Error(`Refusing to overwrite pilot directory: ${输出目录}`);
  }
  fs.mkdirSync(运行目录, { recursive: true });

  const 场景文件 = fs.readdirSync(场景目录).filter((f) => f.endsWith('.json')).sort();
  const 场景结果 = [];
  const 问题 = [];

  for (const 文件 of 场景文件) {
    const 包装对象 = 读取JSON(path.join(场景目录, 文件));
    const 结构 = 验证结构('scenario', 包装对象.scenario);
    if (!结构.ok) 问题.push({ file: 文件, layer: 'scenario_schema', errors: 结构.errors });
    const 条件结果 = [];
    for (const 条件 of 条件列表(包装对象)) {
      const { 场景, 选项 } = 应用条件(包装对象, 条件);
      const 输入 = 验证引擎输入(场景, 选项);
      if (!输入.ok) {
        问题.push({ file: 文件, condition: 条件.condition_id, layer: 'engine_input', errors: 输入.errors });
        continue;
      }
      const 条件id = `${包装对象.benchmark_id}${包装对象.condition_id === 'BASE' ? '' : `-${包装对象.condition_id}`}-${条件.condition_id}`;
      const 种子结果 = [];
      for (const 种子 of PILOT_SEEDS) {
        const 当前选项 = { ...选项, 种子 };
        const 第一次 = 运行(场景, 当前选项);
        const 第二次 = 运行(场景, 当前选项);
        const 记录文本 = 稳定文本(第一次.记录);
        const 复现 = 哈希(记录文本) === 哈希(稳定文本(第二次.记录));
        const 事件 = 第一次.记录.事件 || [];
        const 校验 = 校验轨迹(事件, {
          run_id: 第一次.记录.记录id,
          预期行为体: 场景.行为体.map((a) => a.id),
          预期干预: Boolean(条件.intervention || 选项.扩展干预),
        });
        const 机制 = 机制摘要(第一次.记录);
        const 事件文本 = JSON.stringify(事件);
        const 包 = 构建研究包({
          场景,
          记录: 第一次.记录,
          机制: 提取候选机制(第一次.记录),
          机制审阅: {},
          贝叶斯: null,
          证据: [],
          备注: `Phase 4.3 pilot ${条件id} seed ${种子}`,
          元数据: { experiment_id: `pilot-${条件id}-${种子}`, pre_registration: null },
        });
        const 包校验 = 验证研究包(包);
        if (!包校验.ok) 问题.push({ file: 文件, condition: 条件.condition_id, seed: 种子, layer: 'bundle', errors: 包校验.errors });
        种子结果.push({
          seed: 种子,
          outcome: 第一次.记录.结局.标签,
          finalTension: 第一次.记录.结局.最终紧张度,
          peakTension: 第一次.记录.结局.峰值紧张度,
          rounds: 第一次.记录.回合.length,
          earlyTermination: (第一次.记录.事件 || []).some(
            (e) => e.event_type === 'Termination' && String(e.observations?.原因 || '').includes('提前终止'),
          ),
          runId: 第一次.记录.记录id,
          reproducibilityEqual: 复现,
          durationMs: Number(第一次.用时.toFixed(3)),
          eventCount: 事件.length,
          eventBytes: Buffer.byteLength(事件文本, 'utf8'),
          traceIntegrity: {
            pass: 校验.通过,
            errors: 校验.错误.length,
            warnings: 校验.警告.length,
            sampleErrors: 校验.错误.slice(0, 5),
          },
          mechanism: 机制,
          bundleValid: 包校验.ok,
          recordHash: 哈希(记录文本),
        });
        if (种子 === PILOT_SEEDS[0]) {
          写运行文件(`${条件id}-seed${种子}`, {
            schema: 'crisistrace-pilot-run/v1',
            benchmark_id: 包装对象.benchmark_id,
            condition_id: 条件.condition_id,
            scenario_file: 文件,
            manual_test_data: false,
            boundary:
              'Pilot run for software and benchmark feasibility. Not a formal experiment, empirical finding, prediction, or causal effect.',
            record: 第一次.记录,
          });
        }
      }
      条件结果.push({
        condition_id: 条件.condition_id,
        description: 条件.description || '',
        options: 条件.option_overrides || {},
        intervention: 条件.intervention || null,
        seeds: 种子结果,
      });
    }
    场景结果.push({
      benchmark_id: 包装对象.benchmark_id,
      condition_id: 包装对象.condition_id,
      file: 文件,
      research_purpose: 包装对象.research_purpose,
      expected_properties: 包装对象.expected_model_properties,
      conditions: 条件结果,
    });
  }

  // Manual traces: integrity and matcher behavior.
  const 标签 = 读取JSON(path.join(轨迹目录, 'labels.json'));
  const 轨迹结果 = [];
  for (const 文件 of fs.readdirSync(轨迹目录).filter((f) => f.endsWith('.json') && f !== 'labels.json').sort()) {
    const 轨迹 = 读取JSON(path.join(轨迹目录, 文件));
    const 记录 = 轨迹.record;
    const 校验 = 校验轨迹(记录.事件, {
      run_id: 记录.记录id,
      预期行为体: 记录.事件.some((e) => e.event_type !== 'Termination') ? ['alpha', 'beta'] : undefined,
    });
    const 机制 = 机制摘要(记录);
    const 标签项 = 标签.traces[轨迹.trace_id] || { expected_integrity_errors: [], expected_candidates: [] };
    轨迹结果.push({
      trace_id: 轨迹.trace_id,
      file: 文件,
      manual_test_data: true,
      defect_class: 轨迹.defect_class,
      integrityPass: 校验.通过,
      integrityErrors: 校验.错误,
      integrityWarnings: 校验.警告,
      expectedIntegrityErrors: 标签项.expected_integrity_errors,
      candidates: 机制.候选ID,
      expectedCandidates: 标签项.expected_candidates,
      candidateCount: 机制.候选数,
      excludedCount: 机制.排除数,
    });
  }

  // Paired baseline/intervention/null checks for SYN-11.
  const 配对结果 = [];
  const 配对文件 = 场景文件.find((f) => f === 'SYN-11.json');
  if (配对文件) {
    const 包装对象 = 读取JSON(path.join(场景目录, 配对文件));
    const 条件表 = Object.fromEntries(条件列表(包装对象).map((c) => [c.condition_id, c]));
    const 种子 = PILOT_SEEDS[0];
    const 运行条件 = (id) => {
      const { 场景, 选项 } = 应用条件(包装对象, 条件表[id]);
      return 运行(场景, { ...选项, 种子 });
    };
    const 基线 = 运行条件('BASE');
    const 干预 = 运行条件('ACTION-R3-FULL');
    const 空干预 = 运行条件('NULL-INITIAL-PARAMETER');
    const 前缀 = (记录) => 稳定文本(记录.回合.filter((t) => t.回合 < 3));
    const 事件前缀 = (记录) => 稳定文本(
      记录.事件
        .filter((e) => e.round === null || e.round < 3)
        .map((e) => {
          const { event_id: _id, run_id: _run, parent_event_ids: _p, related_event_ids: _r, ...其余 } = e;
          return 其余;
        }),
    );
    配对结果.push({
      pair_id: 'SYN-11-PAIR-SEED-1001',
      baseline_run: 基线.记录.记录id,
      intervention_run: 干预.记录.记录id,
      null_run: 空干预.记录.记录id,
      prefix_rounds_equal: 前缀(基线.记录) === 前缀(干预.记录),
      prefix_events_equal: 事件前缀(基线.记录) === 事件前缀(干预.记录),
      null_rounds_equal: 稳定文本(基线.记录.回合) === 稳定文本(空干预.记录.回合),
      baseline_outcome: 基线.记录.结局.标签,
      intervention_outcome: 干预.记录.结局.标签,
      null_outcome: 空干预.记录.结局.标签,
      baseline_final: 基线.记录.结局.最终紧张度,
      intervention_final: 干预.记录.结局.最终紧张度,
      null_final: 空干预.记录.结局.最终紧张度,
      boundary:
        'A paired model-internal comparison is not a causal effect estimate; the intervention is a researcher-set condition.',
    });
  }

  // Simple controls.
  const 控制 = 读取JSON(path.join(根, 'benchmarks', 'controls', 'CONTROLS.json'));
  const 控制结果 = 控制.controls.map((c) => ({
    control_id: c.control_id,
    type: c.type,
    reference: c.reference,
    recorded: true,
    note: 'See scenario/trace results for the operational check.',
  }));

  const 摘要 = {
    schema: 'crisistrace-pilot-summary/v1',
    phase: '4.3',
    created_at: new Date().toISOString(),
    model_version: 获取模型版本(),
    benchmark_version: '1.0.0-phase4.3',
    pilot_seeds: PILOT_SEEDS,
    not_confirmatory: true,
    warning:
      'Pilot results are feasibility and software checks. They are not formal experimental results and must not be pooled with confirmatory runs.',
    scenario_count: 场景文件.length,
    condition_count: 场景结果.reduce((n, s) => n + s.conditions.length, 0),
    run_count: 场景结果.reduce((n, s) => n + s.conditions.reduce((m, c) => m + c.seeds.length, 0), 0),
    scenarios: 场景结果,
    manual_traces: 轨迹结果,
    paired_checks: 配对结果,
    controls: 控制结果,
    problems: 问题,
    adjustments: [],
    limitations: [
      'Only two pilot seeds per condition were run.',
      'The benchmark-author labels are not independent human inter-coder labels.',
      'Mechanism matching is deterministic rule matching, not causal identification.',
      'No historical case is used.',
    ],
  };
  写(path.join(输出目录, 'summary.json'), 摘要);

  process.stdout.write(`${JSON.stringify({
    ok: true,
    output: 输出目录,
    scenario_files: 场景文件.length,
    conditions: 摘要.condition_count,
    runs: 摘要.run_count,
    problems: 问题.length,
    trace_files: 轨迹结果.length,
  }, null, 2)}\n`);
}

try {
  主流程();
} catch (错误) {
  process.stderr.write(`Pilot failed: ${错误?.stack || 错误}\n`);
  process.exitCode = 1;
}

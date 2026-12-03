#!/usr/bin/env node
/**
 * Filesystem-backed experiment runner.
 *
 * Purpose: run one pre-specified, model-internal experiment and write the
 * original record, the Research Bundle, the resolved manifest, environment
 * information, and SHA-256 checksums to a directory on disk. Browser
 * localStorage is not used as the scientific record.
 *
 * This runner does not code evidence, does not interpret outcomes, and does
 * not create empirical claims. Those remain researcher actions.
 *
 * Usage:
 *   node scripts/run-experiment.mjs --manifest phase4/experiments/example.json
 *   node scripts/run-experiment.mjs --scenario cuban-1962 --seed 22 --out experiments/runs/demo
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { 场景库, 按id获取场景, 克隆场景 } from '../src/logic/scenarios.js';
import { 规范化场景 } from '../src/logic/validation.js';
import { 运行推演 } from '../src/logic/simulation.js';
import { 提取候选机制 } from '../src/logic/mechanism.js';
import { 构建研究包, 验证研究包 } from '../src/integration/index.js';
import { 验证引擎输入 } from '../src/logic/engineInput.js';

const 项目根 = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const 默认输出根 = path.join(项目根, 'experiments', 'runs');

function 解析参数(argv) {
  const 结果 = {};
  for (let i = 0; i < argv.length; i += 1) {
    const 项 = argv[i];
    if (!项.startsWith('--')) throw new Error(`Unexpected argument: ${项}`);
    const 键 = 项.slice(2);
    const 值 = argv[i + 1];
    if (值 === undefined || 值.startsWith('--')) throw new Error(`Missing value for --${键}`);
    结果[键] = 值;
    i += 1;
  }
  return 结果;
}

function 读取清单(路径) {
  const 原文 = fs.readFileSync(路径, 'utf8');
  const 数据 = JSON.parse(原文);
  if (!数据 || typeof 数据 !== 'object' || Array.isArray(数据)) {
    throw new Error('Manifest must be a JSON object.');
  }
  return 数据;
}

function 解析场景(清单, 参数) {
  if (清单.scenario) {
    const 场景 = 规范化场景(清单.scenario);
    return { 场景, 来源: 'manifest.scenario' };
  }
  const id = 参数.scenario || 清单.scenario_id;
  if (!id) throw new Error('Provide scenario.scenario_id, scenario.scenario, or --scenario.');
  const 预设 = 场景库.find((s) => s.id === id);
  if (!预设) {
    throw new Error(`Unknown scenario "${id}". Available: ${场景库.map((s) => s.id).join(', ')}.`);
  }
  return { 场景: 规范化场景(克隆场景(预设)), 来源: `preset:${id}` };
}

function 环境信息() {
  let commit = 'unknown';
  try {
    commit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: 项目根 }).toString().trim();
  } catch {
    // A source snapshot without git metadata is still runnable; the commit is
    // then recorded as unknown rather than invented.
  }
  return {
    captured_at: new Date().toISOString(),
    os: process.platform,
    arch: process.arch,
    node: process.version,
    npm: process.env.npm_config_user_agent || null,
    python: (() => {
      try {
        return execFileSync('python3', ['--version'], { cwd: 项目根 }).toString().trim();
      } catch {
        return null;
      }
    })(),
    git_commit: commit,
    model_version: 'crisistrace-model/v1',
    bundle_schema: 'crisistrace-research-bundle/v1',
    note: 'Record the actual dependency lockfile and OS build with archived experiments.',
  };
}

function 摘要(文本) {
  return crypto.createHash('sha256').update(文本).digest('hex');
}

function 写文件(路径, 内容) {
  fs.mkdirSync(path.dirname(路径), { recursive: true });
  fs.writeFileSync(路径, 内容, 'utf8');
}

function 主流程() {
  const 参数 = 解析参数(process.argv.slice(2));
  const 清单路径 = 参数.manifest ? path.resolve(参数.manifest) : null;
  const 清单 = 清单路径 ? 读取清单(清单路径) : {};
  const { 场景, 来源 } = 解析场景(清单, 参数);
  const 实验id = String(
    参数['experiment-id'] || 清单.experiment_id || `experiment-${场景.id}-${Date.now()}`,
  ).trim();
  if (!/^[A-Za-z0-9._-]+$/.test(实验id)) {
    throw new Error('experiment_id may contain only letters, digits, dot, underscore, and hyphen.');
  }

  const 种子 = 参数.seed ?? 清单.seed ?? 20261030;
  const 选项 = {
    ...(清单.options || {}),
    种子,
  };
  const 校验 = 验证引擎输入(场景, 选项);
  if (!校验.ok) {
    throw new Error(`Engine input rejected:\n- ${校验.errors.join('\n- ')}`);
  }

  const 输出 = 参数.out
    ? path.resolve(参数.out)
    : path.join(默认输出根, 实验id);
  if (fs.existsSync(输出)) {
    throw new Error(`Refusing to overwrite existing experiment directory: ${输出}`);
  }
  const 临时 = `${输出}.tmp-${process.pid}-${Date.now()}`;
  fs.mkdirSync(临时, { recursive: true });

  try {
    const 记录 = 运行推演(场景, 选项);
    const 机制 = 提取候选机制(记录, 场景);
    const 研究包 = 构建研究包({
      场景,
      记录,
      机制,
      机制审阅: {},
      贝叶斯: null,
      证据: [],
      备注: String(清单.notes || ''),
      元数据: {
        experiment_id: 实验id,
        manifest: 清单路径,
        scenario_source: 来源,
        pre_registration: 清单.pre_registration || null,
        researcher: 清单.researcher || null,
      },
    });
    const 包校验 = 验证研究包(研究包);
    if (!包校验.ok) {
      throw new Error(`Research bundle validation failed:\n- ${包校验.errors.join('\n- ')}`);
    }

    const 环境 = 环境信息();
    const 实验记录 = {
      schema: 'crisistrace-experiment-run/v1',
      experiment_id: 实验id,
      created_at: new Date().toISOString(),
      manifest_path: 清单路径,
      scenario_source: 来源,
      scenario_id: 场景.id,
      seed: 记录.种子,
      options: 选项,
      engine_warnings: 校验.warnings,
      run_id: 记录.记录id,
      study_id: 研究包.study.study_id,
      outcome: {
        label: 记录.结局.标签,
        descriptive_marker: 记录.结局.描述性标记,
        final_tension: 记录.结局.最终紧张度,
        peak_tension: 记录.结局.峰值紧张度,
        rounds: 记录.回合.length,
      },
      boundary:
        'This is a model-internal trajectory under researcher-specified assumptions, not an empirical finding, prediction, or causal effect.',
      environment: 环境,
    };

    const 文件 = {
      'experiment.json': JSON.stringify(实验记录, null, 2),
      'run.json': JSON.stringify(记录, null, 2),
      'bundle.json': JSON.stringify(研究包, null, 2),
    };
    for (const [名称, 内容] of Object.entries(文件)) 写文件(path.join(临时, 名称), 内容);

    const 校验和 = Object.entries(文件)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([名称, 内容]) => `${摘要(内容)}  ${名称}`)
      .join('\n');
    写文件(path.join(临时, 'SHA256SUMS'), `${校验和}\n`);
    写文件(
      path.join(临时, 'README.md'),
      [
        `# Experiment ${实验id}`,
        '',
        `- Scenario: ${场景.id} (${来源})`,
        `- Seed: ${记录.种子}`,
        `- Run ID: ${记录.记录id}`,
        `- Study ID: ${研究包.study.study_id}`,
        `- Model: crisistrace-model/v1`,
        `- Outcome label: ${记录.结局.标签} (descriptive threshold partition)`,
        `- Rounds: ${记录.回合.length}`,
        '',
        'Files: `experiment.json`, `run.json`, `bundle.json`, `SHA256SUMS`.',
        '',
        'This directory is the primary experimental record. Browser autosave is not used as the source of truth.',
        'The outcome label is a descriptive partition, not a prediction or empirical validation.',
        '',
      ].join('\n'),
    );

    fs.renameSync(临时, 输出);
    process.stdout.write(`${JSON.stringify({
      ok: true,
      experiment_id: 实验id,
      output: 输出,
      run_id: 记录.记录id,
      study_id: 研究包.study.study_id,
      outcome: 记录.结局.标签,
      rounds: 记录.回合.length,
      warnings: 校验.warnings,
    }, null, 2)}\n`);
  } catch (错误) {
    try {
      fs.rmSync(临时, { recursive: true, force: true });
    } catch {
      // Keep the original error.
    }
    throw 错误;
  }
}

try {
  主流程();
} catch (错误) {
  process.stderr.write(`Experiment failed: ${错误?.message || 错误}\n`);
  process.exitCode = 1;
}

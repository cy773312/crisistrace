#!/usr/bin/env node
/**
 * Freeze the Phase 4.3 benchmark files and write their SHA-256 manifest.
 *
 * Run this only after the pilot has been reviewed. The manifest covers the
 * scenario wrappers, expected-property files, manual traces, labels, controls,
 * and the builder used to produce them. Documentation is not hashed here.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const 根 = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const 目录列表 = [
  'benchmarks/scenarios',
  'benchmarks/expected_properties',
  'benchmarks/event_traces',
  'benchmarks/controls',
];
const 额外文件 = [
  'experiments/pilot/build-benchmarks.mjs',
  'experiments/pilot/run-pilot.mjs',
];
const 输出 = path.join(根, 'benchmarks', 'BENCHMARK_MANIFEST.json');
const 版本 = '1.0.0-phase4.3';

function 摘要(路径) {
  return crypto.createHash('sha256').update(fs.readFileSync(路径)).digest('hex');
}

function 主流程() {
  const 文件 = [];
  for (const 目录 of 目录列表) {
    const 绝对目录 = path.join(根, 目录);
    if (!fs.existsSync(绝对目录)) throw new Error(`Missing benchmark directory: ${目录}`);
    for (const 名称 of fs.readdirSync(绝对目录).filter((n) => n.endsWith('.json')).sort()) {
      const 绝对 = path.join(绝对目录, 名称);
      文件.push({
        path: `${目录}/${名称}`,
        sha256: 摘要(绝对),
        bytes: fs.statSync(绝对).size,
      });
    }
  }
  for (const 相对 of 额外文件) {
    const 绝对 = path.join(根, 相对);
    文件.push({ path: 相对, sha256: 摘要(绝对), bytes: fs.statSync(绝对).size });
  }
  const pilot摘要 = path.join(根, 'results', 'pilot', 'phase4.3-pilot', 'summary.json');
  const 清单 = {
    schema: 'crisistrace-benchmark-manifest/v1',
    benchmark_version: 版本,
    status: 'frozen',
    freeze_date: '2026-12-03',
    model_version: 'crisistrace-model/v1',
    frozen_by: 'developer-authorized Phase 4.3 execution; pilot reviewed before freeze',
    scope: {
      scenario_files: 文件.filter((f) => f.path.startsWith('benchmarks/scenarios/')).length,
      expected_property_files: 文件.filter((f) => f.path.startsWith('benchmarks/expected_properties/')).length,
      manual_trace_files: 文件.filter((f) => f.path.startsWith('benchmarks/event_traces/')).length,
      control_files: 文件.filter((f) => f.path.startsWith('benchmarks/controls/')).length,
    },
    pilot_summary: fs.existsSync(pilot摘要)
      ? { path: 'results/pilot/phase4.3-pilot/summary.json', sha256: 摘要(pilot摘要) }
      : null,
    files: 文件,
    rules: [
      'Any change to a hashed file requires a new benchmark version and a recorded deviation.',
      'Do not change labels after inspecting formal experiment results.',
      'Manual traces are test data, not empirical or historical evidence.',
      'Pilot results are not confirmatory results.',
    ],
    uncompressed_size_bytes: 文件.reduce((n, f) => n + f.bytes, 0),
  };
  fs.writeFileSync(输出, `${JSON.stringify(清单, null, 2)}\n`, 'utf8');
  process.stdout.write(`Frozen ${文件.length} benchmark files; manifest at ${path.relative(根, 输出)}.\n`);
}

try {
  主流程();
} catch (错误) {
  process.stderr.write(`Freeze failed: ${错误?.message || 错误}\n`);
  process.exitCode = 1;
}

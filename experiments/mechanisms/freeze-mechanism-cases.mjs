#!/usr/bin/env node
/**
 * Freeze the Phase 4.4 supplementary mechanism cases.
 *
 * The Phase 4.3 benchmark manifest is not modified. This manifest covers only
 * the supplementary manually constructed cases and their labels.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const 根 = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const 目录 = path.join(根, 'benchmarks', 'mechanism_cases');
const 输出 = path.join(目录, 'MANIFEST.json');

function 摘要(路径) {
  return crypto.createHash('sha256').update(fs.readFileSync(路径)).digest('hex');
}

const 文件 = fs.readdirSync(目录)
  .filter((f) => f.endsWith('.json') && f !== 'MANIFEST.json')
  .sort()
  .map((f) => ({
    path: `benchmarks/mechanism_cases/${f}`,
    sha256: 摘要(path.join(目录, f)),
    bytes: fs.statSync(path.join(目录, f)).size,
  }));
for (const 相对 of [
  'experiments/mechanisms/build-mechanism-cases.mjs',
  'experiments/mechanisms/run-mechanism-evaluation.mjs',
]) {
  文件.push({
    path: 相对,
    sha256: 摘要(path.join(根, 相对)),
    bytes: fs.statSync(path.join(根, 相对)).size,
  });
}

const 清单 = {
  schema: 'crisistrace-mechanism-manifest/v1',
  version: '1.0.0-phase4.4',
  status: 'frozen',
  freeze_date: '2026-12-03',
  model_version: 'crisistrace-model/v1',
  scope: {
    supplementary_cases: 文件.filter((f) => f.path.startsWith('benchmarks/mechanism_cases/T') || f.path.startsWith('benchmarks/mechanism_cases/LEAK')).length,
    labels: 1,
    scripts: 2,
  },
  files: 文件,
  rules: [
    'The Phase 4.3 benchmark manifest is unchanged.',
    'Expected labels are construction-based, not matcher output.',
    'Do not change labels after inspecting formal experiment results.',
    'These are manually constructed test data, not empirical or historical evidence.',
  ],
};

fs.writeFileSync(输出, `${JSON.stringify(清单, null, 2)}\n`, 'utf8');
process.stdout.write(`Frozen ${文件.length} mechanism-case artifacts.\n`);

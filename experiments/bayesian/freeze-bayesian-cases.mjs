#!/usr/bin/env node
/** Freeze the Phase 4.5 Bayesian test cases and reference scripts. */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const 根 = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const 目录 = path.join(根, 'benchmarks', 'bayesian_cases');
const 输出 = path.join(目录, 'MANIFEST.json');

function 摘要(路径) {
  return crypto.createHash('sha256').update(fs.readFileSync(路径)).digest('hex');
}

const 文件 = fs.readdirSync(目录)
  .filter((f) => f.endsWith('.json') && f !== 'MANIFEST.json')
  .sort()
  .map((f) => ({
    path: `benchmarks/bayesian_cases/${f}`,
    sha256: 摘要(path.join(目录, f)),
    bytes: fs.statSync(path.join(目录, f)).size,
  }));
for (const 相对 of [
  'experiments/bayesian/independent_bayes.py',
  'experiments/bayesian/run-bayesian-evaluation.mjs',
]) {
  文件.push({ path: 相对, sha256: 摘要(path.join(根, 相对)), bytes: fs.statSync(path.join(根, 相对)).size });
}

fs.writeFileSync(输出, `${JSON.stringify({
  schema: 'crisistrace-bayesian-manifest/v1',
  version: '1.0.0-phase4.5',
  status: 'frozen',
  freeze_date: '2026-12-03',
  model_version: 'crisistrace-model/v1',
  files: 文件,
  rules: [
    'All probabilities are synthetic test values, not empirical estimates.',
    'Expected arithmetic is generated independently in Python; it is not copied from src/bayesian.',
    'Do not change cases after inspecting formal results.',
    'No MCMC or empirical parameter estimation is part of this benchmark.',
  ],
}, null, 2)}\n`, 'utf8');
process.stdout.write(`Frozen ${文件.length} Bayesian artifacts.\n`);

#!/usr/bin/env node
/**
 * Freeze the Phase 4.6 pre-registration before formal execution.
 *
 * The manifest records SHA-256 hashes of the pre-registration text, the
 * intervention file, and the Phase 4.3 benchmark manifest. The formal runner
 * refuses to start if any hash differs.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const 根 = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const 目录 = path.join(根, 'experiments', 'counterfactual');
const 输出 = path.join(目录, 'MANIFEST.json');

function 哈希(路径) {
  return crypto.createHash('sha256').update(fs.readFileSync(路径)).digest('hex');
}

const 工件 = [
  {
    path: 'experiments/counterfactual/PREREGISTRATION.md',
    role: 'pre-registration text',
  },
  {
    path: 'experiments/counterfactual/interventions.json',
    role: 'frozen intervention definitions',
  },
  {
    path: 'benchmarks/BENCHMARK_MANIFEST.json',
    role: 'Phase 4.3 frozen benchmark manifest',
  },
  {
    path: 'src/counterfactual/constants.js',
    role: 'counterfactual interpretation constants',
  },
  {
    path: 'src/counterfactual/baseline.js',
    role: 'baseline implementation',
  },
  {
    path: 'src/counterfactual/branch.js',
    role: 'branch implementation',
  },
  {
    path: 'src/counterfactual/compare.js',
    role: 'comparison implementation',
  },
  {
    path: 'src/counterfactual/paired.js',
    role: 'paired implementation',
  },
  {
    path: 'src/logic/randomStreams.js',
    role: 'random-stream design',
  },
].map((项) => ({
  ...项,
  sha256: 哈希(path.join(根, 项.path)),
}));

const 清单 = {
  schema: 'crisistrace-counterfactual-preregistration-manifest/v1',
  version: '2.0.0-prng',
  frozen_at: '2026-12-03',
  model_version: 'crisistrace-model/v2.0.0-prng',
  artifacts: 工件,
  manifest_sha256: crypto
    .createHash('sha256')
    .update(JSON.stringify(工件))
    .digest('hex'),
};

fs.writeFileSync(输出, `${JSON.stringify(清单, null, 2)}\n`, 'utf8');
console.log(`Frozen ${工件.length} artifacts -> ${path.relative(根, 输出)}`);
console.log(`manifest_sha256 ${清单.manifest_sha256}`);

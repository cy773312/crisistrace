#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const 根 = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const 导入 = (p) => import(path.join(根, 'src', p));
const { 按id获取场景, 克隆场景 } = await 导入('logic/scenarios.js');
const { 运行基准, 运行分支, 比较运行 } = await 导入('counterfactual/index.js');

const 场景 = 按id获取场景('cuban-1962');
const 基准 = 运行基准(场景, { 种子: 20001, 随机流模式: 'actor_round' });
const 干预 = {
  intervention_type: 'ACTION',
  intervention_round: 3,
  intervention_mode: 'one_shot',
  intervention_duration: 1,
  changes: [{ target: { actor_id: 场景.行为体[0].id, variable: '行动' }, modified_value: 'concede' }],
  theoretical_justification: 'Verification fixture: force one concession to check comparison arithmetic.',
};
const 分支 = 运行分支(场景, 基准, 干预, { 随机流模式: 'actor_round' });
const 比较 = 比较运行(基准, 分支);

// Invalid scenario identity: mutate a clone before branch execution.
const 变更场景 = 克隆场景(场景);
变更场景.行为体[0].能力 = 0.5;
const 无效分支 = 运行分支(变更场景, 基准, 干预, { 随机流模式: 'actor_round' });

const out = process.argv[2];
if (!out) throw new Error('Provide output path');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify({
  generated_at: new Date().toISOString(),
  baseline: { record: 基准.record, run_options: 基准.run_options },
  branch: { record: 分支.record, prefix_check: 分支.prefix_check, application_check: 分支.application_check, comparable: 分支.comparable },
  comparison: 比较,
  invalid_branch: { comparable: 无效分支.comparable, errors: 无效分支.errors, prefix_check: 无效分支.prefix_check },
}, null, 2));
console.log(JSON.stringify({ ok: true, out, comparable: 分支.comparable, comparison_status: 比较.status }, null, 2));

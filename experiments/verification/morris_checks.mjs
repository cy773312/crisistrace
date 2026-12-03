#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const 根 = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const 导入 = (p) => import(path.join(根, 'src', p));
const { 按id获取场景 } = await 导入('logic/scenarios.js');
const { 运行Morris筛选 } = await 导入('sensitivity/morris.js');
const scenario = 按id获取场景('cuban-1962');
const design = {
  parameters: [
    { scope: 'actor', actor_id: 'us', name: '能力', distribution: 'uniform', lower: 0, upper: 1 },
    { scope: 'actor', actor_id: 'ussr', name: '决心', distribution: 'uniform', lower: 0, upper: 1 },
  ],
  independence_assumption: 'assumed_independent',
  independence_rationale: 'Verification fixture; the two actor parameters are declared independent.',
};
const main = 运行Morris筛选(scenario, design, { 轨迹数: 20, 水平数: 4, 指标: 'final_tension', 种子: 50008, 最大回合: 10 });
const correlatedDesign = { ...design, correlation: { matrix: [[1, 0.5], [0.5, 1]] } };
const correlated = 运行Morris筛选(scenario, correlatedDesign, { 轨迹数: 10, 水平数: 4, 指标: 'final_tension', 种子: 50008 });
const fixedDesign = { ...design, parameters: design.parameters.map((p) => ({ ...p, distribution: 'fixed', fixed_value: 0.5 })) };
const fixed = 运行Morris筛选(scenario, fixedDesign, { 轨迹数: 10, 水平数: 4, 指标: 'final_tension', 种子: 50008 });
const out = process.argv[2];
if (!out) throw new Error('Provide output path');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify({
  generated_at: new Date().toISOString(),
  main: { ok: main.ok, k: main.k, trajectories: main.trajectories, cost: main.cost, summary: main.summary, warnings: main.warnings },
  correlated: { ok: correlated.ok, errors: correlated.errors },
  fixed_only: { ok: fixed.ok, errors: fixed.errors },
}, null, 2));
console.log(JSON.stringify({ ok: true, out, main_ok: main.ok, correlated_rejected: !correlated.ok, fixed_rejected: !fixed.ok }, null, 2));

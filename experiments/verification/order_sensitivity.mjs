#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const 根 = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const 导入 = (p) => import(path.join(根, 'src', p));
const { 按id获取场景, 克隆场景 } = await 导入('logic/scenarios.js');
const { 规范化场景 } = await 导入('logic/validation.js');
const { 运行推演 } = await 导入('logic/simulation.js');

const SEEDS = Array.from({ length: 20 }, (_, i) => 20001 + i);
const 场景ids = ['cuban-1962', 'july-1914', 'us-japan-semiconductor-1986'];

function 按行为体动作(记录) {
  return 记录.回合.map((r) => Object.fromEntries(r.动作.map((a) => [a.行为体id, a.行动]).sort(([a], [b]) => a.localeCompare(b))));
}

function 比较(a, b) {
  const actionsEqual = JSON.stringify(按行为体动作(a)) === JSON.stringify(按行为体动作(b));
  const tensionEqual = JSON.stringify(a.回合.map((r) => r.紧张度)) === JSON.stringify(b.回合.map((r) => r.紧张度));
  return { actionsEqual, tensionEqual, outcomeEqual: a.结局.标签 === b.结局.标签 };
}

const 结果 = { generated_at: new Date().toISOString(), seeds: SEEDS, scenarios: {} };
for (const id of 场景ids) {
  const base = 规范化场景(按id获取场景(id));
  const reversed = 克隆场景(base);
  reversed.行为体 = [...reversed.行为体].reverse();
  结果.scenarios[id] = {};
  for (const mode of ['actor_round', 'single_shared']) {
    const rows = SEEDS.map((seed) => {
      const a = 运行推演(base, { 种子: seed, 随机流模式: mode });
      const b = 运行推演(reversed, { 种子: seed, 随机流模式: mode });
      return { seed, ...比较(a, b) };
    });
    const n = rows.length;
    结果.scenarios[id][mode] = {
      n,
      actions_equal: rows.filter((r) => r.actionsEqual).length / n,
      tension_equal: rows.filter((r) => r.tensionEqual).length / n,
      outcome_equal: rows.filter((r) => r.outcomeEqual).length / n,
      divergent_seeds: rows.filter((r) => !r.actionsEqual || !r.tensionEqual).map((r) => r.seed),
    };
  }
}

// Initial-state sensitivity, same seed and order: 30 vs 31 initial tension.
const base = 规范化场景(按id获取场景('cuban-1962'));
const shifted = 克隆场景(base);
shifted.parameters = { ...shifted.parameters, 初始紧张度: 31 };
const initialRows = [20001, 20002, 20003].map((seed) => {
  const a = 运行推演(base, { 种子: seed, 随机流模式: 'actor_round' });
  const b = 运行推演(shifted, { 种子: seed, 随机流模式: 'actor_round' });
  return { seed, ...比较(a, b), finalA: a.结局.最终紧张度, finalB: b.结局.最终紧张度 };
});
结果.initial_state_sensitivity = { note: 'Different initial conditions are expected to change trajectories; this is not an order artifact.', rows: initialRows };

const out = process.argv[2];
if (!out) throw new Error('Provide output path');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify(结果, null, 2));
console.log(JSON.stringify({ ok: true, out, scenarios: 结果.scenarios }, null, 2));

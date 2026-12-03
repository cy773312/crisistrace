#!/usr/bin/env node
/** Model-behavior observations under the frozen model. Descriptive, not a test oracle. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const 根 = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const 导入 = (p) => import(path.join(根, 'src', p));
const { 按id获取场景, 克隆场景 } = await 导入('logic/scenarios.js');
const { 规范化场景 } = await 导入('logic/validation.js');
const { 运行推演 } = await 导入('logic/simulation.js');
const { 是否提前终止 } = await 导入('dynamics/termination.js');

const SEEDS = Array.from({ length: 20 }, (_, i) => 20001 + i);
const 结果 = { generated_at: new Date().toISOString(), model_version: 'crisistrace-model/v1', seeds: SEEDS };

function 摘要(记录) {
  return {
    outcome: 记录.结局.标签,
    final: 记录.结局.最终紧张度,
    peak: 记录.结局.峰值紧张度,
    rounds: 记录.回合.length,
    termination: 记录.回合.length < 记录.参数.最大回合 ? 'early' : 'max_rounds',
  };
}
function 汇总(records) {
  const finals = records.map((r) => r.结局.最终紧张度);
  const peaks = records.map((r) => r.结局.峰值紧张度);
  const rounds = records.map((r) => r.回合.length);
  const counts = {};
  for (const r of records) counts[r.结局.标签] = (counts[r.结局.标签] || 0) + 1;
  const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  return {
    n: records.length,
    outcomes: counts,
    mean_final: Number(mean(finals).toFixed(4)),
    mean_peak: Number(mean(peaks).toFixed(4)),
    mean_rounds: Number(mean(rounds).toFixed(4)),
    min_final: Math.min(...finals),
    max_final: Math.max(...finals),
    min_peak: Math.min(...peaks),
    max_peak: Math.max(...peaks),
    all_bounded: records.every((r) => r.回合.every((t) => t.紧张度 >= 0 && t.紧张度 <= 100)),
  };
}

const scenarios = ['cuban-1962', 'july-1914', 'us-japan-semiconductor-1986'];
结果.baseline = {};
for (const id of scenarios) {
  const 场景 = 规范化场景(按id获取场景(id));
  const records = SEEDS.map((seed) => 运行推演(场景, { 种子: seed, 随机流模式: 'actor_round' }));
  结果.baseline[id] = { summary: 汇总(records), runs: records.map(摘要) };
}

// Extreme parameter sweeps: all actors set to a low or high value.
结果.parameter_sweeps = {};
for (const id of ['cuban-1962', 'july-1914']) {
  const base = 规范化场景(按id获取场景(id));
  结果.parameter_sweeps[id] = {};
  for (const field of ['能力', '决心', '风险容忍', '初始信任']) {
    for (const value of [0.01, 0.99]) {
      const 场景 = 克隆场景(base);
      场景.行为体 = 场景.行为体.map((a) => ({ ...a, [field]: value }));
      const records = SEEDS.slice(0, 10).map((seed) => 运行推演(场景, { 种子: seed, 随机流模式: 'actor_round' }));
      结果.parameter_sweeps[id][`${field}=${value}`] = 汇总(records);
    }
  }
}

// Actor count: trim the July scenario to 2-5 actors.
const july = 规范化场景(按id获取场景('july-1914'));
结果.actor_counts = {};
for (let n = 2; n <= 5; n += 1) {
  const 场景 = 克隆场景(july);
  场景.行为体 = 场景.行为体.slice(0, n);
  场景.行动集 = ['concede', 'negotiate', 'signal', 'limited', 'full', 'coalition'];
  const records = SEEDS.slice(0, 10).map((seed) => 运行推演(场景, { 种子: seed, 随机流模式: 'actor_round' }));
  结果.actor_counts[n] = 汇总(records);
}

// Rounds and termination.
结果.rounds = {};
for (const maxRounds of [3, 10, 30]) {
  const 场景 = 克隆场景(按id获取场景('cuban-1962'));
  场景.parameters = { ...场景.parameters, 最大回合: maxRounds };
  const records = [20001, 20002, 20003].map((seed) => 运行推演(场景, { 种子: seed, 随机流模式: 'actor_round' }));
  结果.rounds[maxRounds] = {
    summary: 汇总(records),
    max_round_respected: records.every((r) => r.回合.length <= maxRounds),
    runs: records.map(摘要),
  };
}
const terminationScenario = 克隆场景(按id获取场景('cuban-1962'));
const termination = 运行推演(terminationScenario, { 种子: 20001, 随机流模式: 'actor_round', 初始紧张度: 100, 最大回合: 10 });
结果.termination_boundaries = [
  { round: 2, tension: 100, expected: false, actual: 是否提前终止(2, 100) },
  { round: 3, tension: 95.99, expected: false, actual: 是否提前终止(3, 95.99) },
  { round: 3, tension: 96, expected: true, actual: 是否提前终止(3, 96) },
  { round: 30, tension: 100, expected: true, actual: 是否提前终止(30, 100) },
];
结果.termination = {
  run: 摘要(termination),
  early_stop_expected: termination.回合.length === 3,
  reason: termination.回合.length === 3 ? '早期终止条件' : '未提前终止',
};

// Two-actor symmetry: identical actors vs asymmetric capability.
const cuban = 规范化场景(按id获取场景('cuban-1962'));
const two = 克隆场景(cuban);
two.行为体 = [two.行为体[0], { ...two.行为体[0], id: 'actor-b', 名称: 'B', 简称: 'B' }];
const symmetric = 克隆场景(two);
const asymmetric = 克隆场景(two);
asymmetric.行为体[1] = { ...asymmetric.行为体[1], 能力: 0.2, 决心: 0.2 };
结果.symmetry = {
  symmetric: 汇总([20001, 20002, 20003].map((seed) => 运行推演(symmetric, { 种子: seed, 随机流模式: 'actor_round' }))),
  asymmetric: 汇总([20001, 20002, 20003].map((seed) => 运行推演(asymmetric, { 种子: seed, 随机流模式: 'actor_round' }))),
  note: 'Descriptive only; the model has no theoretical monotonicity requirement for these contrasts.',
};

const out = process.argv[2];
if (!out) throw new Error('Provide output path');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify(结果, null, 2));
console.log(JSON.stringify({ ok: true, out, scenarios: Object.keys(结果.baseline), sweeps: Object.keys(结果.parameter_sweeps) }, null, 2));

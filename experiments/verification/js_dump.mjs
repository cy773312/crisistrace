#!/usr/bin/env node
/**
 * Deterministic observation dump from the JavaScript implementation.
 * This script does not assert correctness. It records inputs and outputs so
 * an independent Python/numpy checker can compare them.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const 根 = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const 导入 = (p) => import(path.join(根, 'src', p));
const { 行动库 } = await 导入('decision/actionSpace.js');
const { 计算效用分解 } = await 导入('decision/scoring.js');
const { 选择行动 } = await 导入('decision/selection.js');
const { 计算紧张度 } = await 导入('dynamics/tension.js');
const { 判定结局, 默认结局阈值, 结局标签 } = await 导入('dynamics/outcome.js');
const { 更新Beta信念, 信念敌意 } = await 导入('beliefs/betaBelief.js');
const { 更新信任 } = await 导入('beliefs/trust.js');
const { 计算似然比, 计算后验概率, 顺序更新 } = await 导入('logic/evidence.js');
const { 计算多假说后验 } = await 导入('logic/bayes.js');
const { 计算贝叶斯因子, 由贝叶斯因子得后验概率 } = await 导入('bayesian/bayesFactor.js');
const { 威尔逊区间 } = await 导入('logic/statistics.js');
const { 描述统计, 比例统计, 自举区间 } = await 导入('monte_carlo/statistics.js');
const { 运行参数蒙特卡洛 } = await 导入('monte_carlo/run.js');
const { 构建固定设计 } = await 导入('monte_carlo/design.js');
const { 运行Sobol分析 } = await 导入('sensitivity/sobol.js');
const { 按id获取场景, 克隆场景 } = await 导入('logic/scenarios.js');
const { 甘贝尔, 创建随机数, softmax } = await 导入('logic/rng.js');

function lcg(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const 随机 = lcg(20261203);
const 动作表 = 行动库.map((a) => ({ key: a.key, aggression: a.aggression, gain: a.gain, cost: a.cost }));
const 动作映射 = Object.fromEntries(动作表.map((a) => [a.key, a]));

// 1. Utility cases
const 效用案例 = [];
for (let i = 0; i < 250; i += 1) {
  const actor = {
    能力: 随机(),
    决心: 随机(),
    风险容忍: 随机(),
    信任: 随机(),
    立场值: 随机() * 100,
    利益: [
      { 名称: 'a', 权重: 随机() * 0.6 },
      { 名称: 'b', 权重: 随机() * 0.6 },
    ],
  };
  const 上下文 = {
    威胁: 随机(),
    平均对手能力: 随机(),
    上轮合作度: 随机(),
  };
  const action = 行动库[Math.floor(随机() * 行动库.length)];
  const r = 计算效用分解(actor, action, 上下文);
  效用案例.push({ actor, 上下文, action: action.key, terms: r.分解, total: r.效用 });
}

// 2. Softmax cases
const softmax案例 = [];
for (let i = 0; i < 300; i += 1) {
  const n = 2 + Math.floor(随机() * 5);
  const values = Array.from({ length: n }, () => (随机() - 0.5) * 12);
  const temperature = 0.05 + 随机() * 1.45;
  softmax案例.push({ values, temperature, probabilities: softmax(values, temperature) });
}
softmax案例.push({ values: [1000, 1001], temperature: 1, probabilities: softmax([1000, 1001], 1) });
softmax案例.push({ values: [-1000, -1001], temperature: 1, probabilities: softmax([-1000, -1001], 1) });

// 3. Gumbel and selection distribution
const gumbel = [];
const gumbelRand = 创建随机数(50007);
for (let i = 0; i < 50000; i += 1) gumbel.push(甘贝尔(gumbelRand));
const gumbelStats = 描述统计(gumbel);
const selectionUtilities = [
  { action: { key: 'a' }, 效用: 0.4 },
  { action: { key: 'b' }, 效用: 0.1 },
  { action: { key: 'c' }, 效用: -0.2 },
];
const selectionCounts = { a: 0, b: 0, c: 0 };
const selectionRand = 创建随机数(50008);
for (let i = 0; i < 100000; i += 1) {
  const r = 选择行动(selectionUtilities, 0.3, selectionRand);
  const key = selectionUtilities[r.索引].action.key;
  selectionCounts[key] += 1;
}
const selectionSoftmax = softmax(selectionUtilities.map((x) => x.效用), 0.3);

// 4. Beta and trust cases
const beta案例 = [];
for (let i = 0; i < 400; i += 1) {
  const alpha = 0.1 + 随机() * 10;
  const beta = 0.1 + 随机() * 10;
  const h = 随机();
  const lambda = 随机() * 0.5;
  const mode = i % 2 === 0 ? '分数伪计数' : '严格伯努利';
  const belief = { alpha, beta };
  更新Beta信念(belief, h, lambda, mode);
  beta案例.push({ alpha, beta, h, lambda, mode, resultAlpha: belief.alpha, resultBeta: belief.beta, hostility: 信念敌意(belief) });
}
const beta边界 = [];
for (const h of [0, 0.5, 1]) {
  for (const mode of ['分数伪计数', '严格伯努利']) {
    const belief = { alpha: 2, beta: 2 };
    更新Beta信念(belief, h, 0.12, mode);
    beta边界.push({ h, mode, resultAlpha: belief.alpha, resultBeta: belief.beta, hostility: 信念敌意(belief) });
  }
}
const beta顺序 = [];
for (const order of [[0, 0.25, 0.8, 1], [1, 0.8, 0.25, 0]]) {
  for (const mode of ['分数伪计数', '严格伯努利']) {
    const b = { alpha: 2, beta: 2 };
    for (const h of order) 更新Beta信念(b, h, 0.12, mode);
    beta顺序.push({ order, mode, resultAlpha: b.alpha, resultBeta: b.beta });
  }
}
const betaStrictSequence = [];
for (const seq of [[1,1,0,0,1,0,1,0,1,1], [0,0,0,1,1,1,0,0,1,1]]) {
  const b = { alpha: 2, beta: 2 };
  for (const h of seq) 更新Beta信念(b, h, 0.12, '严格伯努利');
  betaStrictSequence.push({ sequence: seq, lambda: 0.12, resultAlpha: b.alpha, resultBeta: b.beta });
}
const trust案例 = [];
for (let i = 0; i < 200; i += 1) {
  const trust = 随机();
  const lambda = 随机() * 0.5;
  const actions = { other: 行动库[Math.floor(随机() * 行动库.length)].key };
  const state = [{ id: 'self', 信任: trust, 信念矩阵: {} }, { id: 'other', 信任: trust, 信念矩阵: {} }];
  更新信任(state, actions, lambda, '标量');
  trust案例.push({ trust, lambda, action: actions.other, result: state[0].信任 });
}

// 5. Tension cases
const tension案例 = [];
for (let i = 0; i < 300; i += 1) {
  const previous = 随机() * 100;
  const mean = 随机();
  const max = mean + 随机() * (1 - mean);
  tension案例.push({ previous, mean, max, result: 计算紧张度(previous, { 平均: mean, 最高: max }) });
}
tension案例.push({ previous: 99, mean: 1, max: 1, result: 计算紧张度(99, { 平均: 1, 最高: 1 }) });
tension案例.push({ previous: 0, mean: 0, max: 0, result: 计算紧张度(0, { 平均: 0, 最高: 0 }) });

// 6. Outcome cases
const outcome随机 = lcg(20261204);
const outcome案例 = [];
function 生成轨迹(nRounds, actionKeys, tensions) {
  return Array.from({ length: nRounds }, (_, i) => {
    const keys = actionKeys[i];
    const aggression = keys.map((k) => 动作映射[k].aggression);
    return {
      回合: i + 1,
      紧张度: tensions[i],
      攻击性: { 平均: aggression.reduce((a, b) => a + b, 0) / aggression.length, 最高: Math.max(...aggression), 最低: Math.min(...aggression) },
      动作: keys.map((k, j) => ({ 行为体id: `a${j}`, 行动: k, 攻击性: 动作映射[k].aggression })),
    };
  });
}
for (let i = 0; i < 2000; i += 1) {
  const nRounds = 1 + Math.floor(outcome随机() * 10);
  const nActors = 2 + Math.floor(outcome随机() * 4);
  const actions = [];
  const tensions = [];
  for (let t = 0; t < nRounds; t += 1) {
    actions.push(Array.from({ length: nActors }, () => 行动库[Math.floor(outcome随机() * 行动库.length)].key));
    tensions.push(outcome随机() * 100);
  }
  const rounds = 生成轨迹(nRounds, actions, tensions);
  const label = 判定结局(rounds, tensions[tensions.length - 1]);
  outcome案例.push({ actions, tensions, label });
}
const outcome边界 = [
  { actions: [['signal'], ['signal']], tensions: [0, 82] },
  { actions: [['signal'], ['signal']], tensions: [0, 81.99] },
  { actions: [['full'], ['full']], tensions: [90, 70] },
  { actions: [['full'], ['full']], tensions: [89.99, 70] },
  { actions: [['negotiate'], ['negotiate']], tensions: [40, 30] },
  { actions: [['signal'], ['signal']], tensions: [50, 32] },
  { actions: [['signal'], ['signal']], tensions: [50, 32.01] },
].map((c) => {
  const rounds = 生成轨迹(c.tensions.length, c.actions, c.tensions);
  return { ...c, label: 判定结局(rounds, c.tensions[c.tensions.length - 1]) };
});

// 7. Bayesian cases
const bayes案例 = [];
for (let i = 0; i < 200; i += 1) {
  const prior = 0.01 + 随机() * 0.98;
  const pEH = 随机();
  const pEnH = 随机();
  const lr = 计算似然比(pEH, pEnH);
  const posterior = lr.lr === null ? null : 计算后验概率(prior, lr.lr);
  bayes案例.push({ prior, pEH, pEnH, lr: lr.lr, lrError: lr.error, posterior: posterior?.后验 ?? null, posteriorError: posterior?.error ?? null });
}
const bayes边界 = [
  { prior: 0.5, pEH: 0, pEnH: 0 },
  { prior: 0.5, pEH: 0.5, pEnH: 0 },
  { prior: 0.5, pEH: 0, pEnH: 0.5 },
  { prior: 0.5, pEH: 1, pEnH: 1 },
].map((c) => {
  const lr = 计算似然比(c.pEH, c.pEnH);
  const posterior = lr.lr === null ? null : 计算后验概率(c.prior, lr.lr);
  return { ...c, lr: lr.lr, lrError: lr.error, posterior: posterior?.后验 ?? null, posteriorError: posterior?.error ?? null };
});
const 多假说 = [];
for (let i = 0; i < 100; i += 1) {
  const n = 2 + Math.floor(随机() * 4);
  const priorRaw = Array.from({ length: n }, () => 0.05 + 随机());
  const sum = priorRaw.reduce((a, b) => a + b, 0);
  const priors = priorRaw.map((x) => x / sum);
  const likelihoods = Array.from({ length: n }, () => 随机());
  const r = 计算多假说后验(priors.map((p, j) => ({ id: `h${j}`, 名称: `H${j}`, 先验: p, pEgivenH: likelihoods[j] })));
  多假说.push({ priors, likelihoods, posterior: r.后验, errors: r.错误 });
}
const bayesFactor案例 = [];
for (let i = 0; i < 100; i += 1) {
  const p1 = 随机();
  const p2 = 随机();
  const bf = 计算贝叶斯因子({ pEgivenH1: p1, pEgivenH2: p2 });
  const post = 由贝叶斯因子得后验概率({ 贝叶斯因子: bf.贝叶斯因子, 先验1: 0.5, 先验2: 0.5 });
  bayesFactor案例.push({ p1, p2, bf: bf.贝叶斯因子, error: bf.错误, posterior1: post.后验1, posterior2: post.后验2 });
}

// 8. Statistics cases
const stats案例 = [];
for (let n = 1; n <= 30; n += 1) {
  for (const k of [0, Math.floor(n / 3), Math.floor(n / 2), n]) {
    const w = 威尔逊区间(k, n);
    stats案例.push({ k, n, low: w.下限, high: w.上限 });
  }
}
const descriptive案例 = [];
for (let i = 0; i < 30; i += 1) {
  const values = Array.from({ length: 5 + Math.floor(随机() * 50) }, () => (随机() - 0.5) * 20);
  descriptive案例.push({ values, stats: 描述统计(values) });
}
const proportion案例 = [];
for (let n = 1; n <= 50; n += 1) {
  for (const k of [0, Math.floor(n / 2), n]) proportion案例.push({ k, n, stats: 比例统计(k, n) });
}
const bootstrap案例 = [];
for (let i = 0; i < 10; i += 1) {
  const values = Array.from({ length: 30 }, () => 随机() * 100);
  bootstrap案例.push({ values, interval: 自举区间(values, 'median', { iterations: 200, seed: 60001 + i }) });
}

// 9. Monte Carlo arithmetic case
const mcScenario = 按id获取场景('cuban-1962');
const mcDesign = 构建固定设计(mcScenario);
const mc = 运行参数蒙特卡洛(mcScenario, mcDesign, { 次数: 200, 种子: 50001, 保留轨迹: false });
const mcDump = mc.ok ? {
  n: mc.n,
  seed: mc.seed,
  simulations: mc.simulations.map((s) => ({ outcome: s.结局, final: s.最终紧张度, peak: s.峰值紧张度, rounds: s.回合数, escalationShare: s.升级回合比例 })),
  statistics: mc.statistics,
  warnings: mc.warnings,
} : { ok: false, errors: mc.errors };

// 10. Sobol synthetic linear model: y = x1 + 2*x2, uniform [0,1]^2
const sobolDesign = {
  parameters: [
    { scope: 'actor', actor_id: 'a', name: 'x1', distribution: 'uniform', lower: 0, upper: 1 },
    { scope: 'actor', actor_id: 'a', name: 'x2', distribution: 'uniform', lower: 0, upper: 1 },
  ],
  independence_assumption: 'assumed_independent',
};
const sobolEval = (values) => {
  const x1 = values.find((v) => v.name === 'x1')?.value ?? 0;
  const x2 = values.find((v) => v.name === 'x2')?.value ?? 0;
  return x1 + 2 * x2;
};
const sobol = 运行Sobol分析(sobolEval, sobolDesign, { 基础样本数N: 16384, 自举次数: 100, 种子: 50007, 输出连续: true });
const sobolDump = sobol.ok ? {
  N: sobol.N, k: sobol.k, variance: sobol.variance,
  first_order: sobol.first_order, total_effect: sobol.total_effect,
  bootstrap: sobol.bootstrap, warnings: sobol.warnings,
} : { ok: false, errors: sobol.errors, warnings: sobol.warnings };
const sobolN1024 = 运行Sobol分析(sobolEval, sobolDesign, { 基础样本数N: 1024, 自举次数: 100, 种子: 50007, 输出连续: true });
const sobolN1024Dump = sobolN1024.ok ? {
  N: sobolN1024.N, variance: sobolN1024.variance,
  first_order: sobolN1024.first_order, total_effect: sobolN1024.total_effect,
} : { ok: false, errors: sobolN1024.errors };

const 输出 = {
  generated_at: new Date().toISOString(),
  model_version: 'crisistrace-model/v1',
  action_table: 动作表,
  utility_cases: 效用案例,
  softmax_cases: softmax案例,
  gumbel: { stats: gumbelStats, selection_counts: selectionCounts, selection_softmax: selectionSoftmax },
  beta_cases: beta案例,
  beta_boundary: beta边界,
  beta_order: beta顺序,
  beta_strict_sequence: betaStrictSequence,
  trust_cases: trust案例,
  tension_cases: tension案例,
  outcome_cases: outcome案例,
  outcome_boundary: outcome边界,
  outcome_labels: 结局标签,
  outcome_thresholds: 默认结局阈值,
  bayes_cases: bayes案例,
  bayes_boundary: bayes边界,
  multi_hypothesis: 多假说,
  bayes_factor: bayesFactor案例,
  wilson_cases: stats案例,
  descriptive_cases: descriptive案例,
  proportion_cases: proportion案例,
  bootstrap_cases: bootstrap案例,
  monte_carlo: mcDump,
  sobol: sobolDump,
  sobol_n1024: sobolN1024Dump,
};
const out = process.argv[2];
if (!out) throw new Error('Provide output path');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify(输出, null, 2));
console.log(JSON.stringify({ ok: true, out, actions: 动作表.length, utility: 效用案例.length, outcome: outcome案例.length, sobol: sobolDump.ok !== false }, null, 2));

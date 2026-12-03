#!/usr/bin/env node
/**
 * Phase 4.7 — assessment of the frozen xorshift variant.
 *
 * Basic empirical checks only. Passing them does not certify the generator,
 * establish a period, or prove independence. The generator is frozen because
 * changing it would change every fixed-seed trajectory.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { 创建随机数 } from '../../src/logic/rng.js';
import { 派生流种子 } from '../../src/logic/randomStreams.js';
import { 参数种子, 模拟种子 } from '../../src/monte_carlo/seeds.js';

const 根 = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const 输出 = path.join(根, 'results', 'raw', 'monte_carlo', 'rng_assessment.json');

const 样本数 = 100000;
const 种子列表 = [20001, 20002, 20003, 20004, 20005, 40001, 60001, 60002];

function 序列(seed, n) {
  const rand = 创建随机数(seed);
  return Array.from({ length: n }, () => rand());
}

function 均值(xs) {
  return xs.reduce((a, b) => a + b, 0) / xs.length;
}

function 方差(xs, mean) {
  return xs.reduce((a, b) => a + (b - mean) ** 2, 0) / (xs.length - 1);
}

function 卡方均匀(xs, bins = 10) {
  const 计数 = new Array(bins).fill(0);
  for (const x of xs) {
    const i = Math.min(bins - 1, Math.floor(x * bins));
    计数[i] += 1;
  }
  const 期望 = xs.length / bins;
  const 统计量 = 计数.reduce((s, c) => s + ((c - 期望) ** 2) / 期望, 0);
  const 临界 = bins === 10 ? 16.919 : bins === 20 ? 30.144 : null;
  return {
    bins,
    counts: 计数,
    expected: 期望,
    chi_square: 统计量,
    df: bins - 1,
    critical_0_05: 临界,
    pass: 临界 === null ? null : 统计量 <= 临界,
  };
}

function KS均匀(xs) {
  const 排序 = [...xs].sort((a, b) => a - b);
  const n = 排序.length;
  let D = 0;
  for (let i = 0; i < n; i += 1) {
    D = Math.max(D, Math.abs((i + 1) / n - 排序[i]), Math.abs(排序[i] - i / n));
  }
  const 临界 = 1.36 / Math.sqrt(n);
  return { D, n, critical_0_05: 临界, pass: D <= 临界 };
}

function 自相关(xs, maxLag = 10) {
  const n = xs.length;
  const m = 均值(xs);
  const 分母 = xs.reduce((s, x) => s + (x - m) ** 2, 0);
  const 界限 = 1.96 / Math.sqrt(n);
  const 结果 = [];
  for (let lag = 1; lag <= maxLag; lag += 1) {
    let 分子 = 0;
    for (let i = 0; i + lag < n; i += 1) 分子 += (xs[i] - m) * (xs[i + lag] - m);
    结果.push({ lag, r: 分子 / 分母, bound_0_05: 界限, within: Math.abs(分子 / 分母) <= 界限 });
  }
  return { n, bound_0_05: 界限, lags: 结果, all_within: 结果.every((x) => x.within) };
}

function 重复探测(xs, states) {
  const 集合 = new Set();
  let 重复 = null;
  for (let i = 0; i < xs.length; i += 1) {
    if (集合.has(xs[i])) { 重复 = { index: i, value: xs[i] }; break; }
    集合.add(xs[i]);
  }
  return { unique_values: 集合.size, sample_size: xs.length, repeated_value: 重复 };
}

function 种子域重叠(n) {
  const 参数 = new Set();
  for (let i = 0; i < n; i += 1) 参数.add(参数种子(20261030, i));
  const 碰撞 = [];
  for (let i = 0; i < n; i += 1) {
    const s = 模拟种子(20261030, i);
    if (参数.has(s)) 碰撞.push({ simulation_index: i, seed: s });
  }
  return { n, parameter_seed_count: 参数.size, collisions: 碰撞.length, first_collision: 碰撞[0] || null };
}

function 派生流碰撞() {
  const 演员 = ['alpha', 'beta', 'gamma'];
  const 种子集合 = new Map();
  const 重复 = [];
  for (let seed = 20001; seed <= 20020; seed += 1) {
    for (let round = 1; round <= 10; round += 1) {
      for (const actor of 演员) {
        const ds = 派生流种子(seed, round, actor);
        const key = `${seed}|${round}|${actor}`;
        if (种子集合.has(ds)) 重复.push({ derived_seed: ds, first: 种子集合.get(ds), second: key });
        else 种子集合.set(ds, key);
      }
    }
  }
  return { requests: 20 * 10 * 3, unique_derived_seeds: 种子集合.size, collisions: 重复.length, examples: 重复.slice(0, 5) };
}

function 主流程() {
  const seeds = [];
  for (const seed of 种子列表) {
    const xs = 序列(seed, 样本数);
    const mean = 均值(xs);
    const variance = 方差(xs, mean);
    seeds.push({
      seed,
      n: 样本数,
      mean,
      variance,
      expected_mean: 0.5,
      expected_variance: 1 / 12,
      min: Math.min(...xs),
      max: Math.max(...xs),
      zero_count: xs.filter((x) => x === 0).length,
      one_count: xs.filter((x) => x === 1).length,
      chi_square: 卡方均匀(xs),
      ks: KS均匀(xs),
      autocorrelation: 自相关(xs),
      repeat_probe: 重复探测(xs),
    });
  }

  const 池化 = 种子列表.flatMap((seed) => 序列(seed, 20000));
  const 种子行为 = [
    { label: 'zero', input: 0, first: 序列(0, 5) },
    { label: 'zero-replacement', input: 0x9e3779b9, first: 序列(0x9e3779b9, 5) },
    { label: 'one', input: 1, first: 序列(1, 5) },
    { label: 'negative', input: -1, first: 序列(-1, 5) },
    { label: 'non-integer', input: 12345.9, first: 序列(12345.9, 5) },
    { label: 'NaN', input: NaN, first: 序列(NaN, 5) },
    { label: 'Infinity', input: Infinity, first: 序列(Infinity, 5) },
  ].map((x) => ({
    ...x,
    finite_in_unit_interval: x.first.every((v) => Number.isFinite(v) && v >= 0 && v < 1),
  }));

  const 重复种子 = [];
  for (let s = 20001; s <= 21000; s += 1) {
    const sig = 序列(s, 10).map((x) => x.toFixed(12)).join(',');
    if (重复种子.some((x) => x.signature === sig)) {
      重复种子.push({ seed: s, signature: sig });
    } else {
      重复种子.push({ seed: s, signature: sig });
    }
  }
  const signatureCounts = 重复种子.reduce((acc, x) => {
    acc[x.signature] = (acc[x.signature] || 0) + 1;
    return acc;
  }, {});
  const duplicateSignatures = Object.values(signatureCounts).filter((c) => c > 1).length;

  const result = {
    schema: 'crisistrace-rng-assessment/v1',
    phase: '4.7',
    created_at: new Date().toISOString(),
    generator: {
      file: 'src/logic/rng.js',
      type: '32-bit xorshift variant with arithmetic right shift (s >> 17)',
      seed_handling: 'Number(seed), truncate, >>> 0; zero state replaced with 0x9e3779b9',
      output: 's / 2^32',
      frozen: true,
      note: 'Not canonical xorshift32. No published period, equidistribution, or cryptographic guarantee.',
    },
    sample_size_per_seed: 样本数,
    seeds,
    pooled: {
      n: 池化.length,
      mean: 均值(池化),
      variance: 方差(池化, 均值(池化)),
      chi_square: 卡方均匀(池化, 20),
      ks: KS均匀(池化),
      autocorrelation: 自相关(池化, 10),
    },
    seed_behavior: 种子行为,
    duplicate_seed_signatures: { checked: 1000, duplicate_signatures: duplicateSignatures },
    seed_domain_overlap: [200, 1000, 5000].map((n) => 种子域重叠(n)),
    derived_stream_collisions: 派生流碰撞(),
    period_probe: {
      method: 'check for repeated output values within each 100k sample; no period estimate',
      note: 'No repetition is not evidence of a full 2^32 period.',
    },
    boundary: 'Basic empirical checks only. They do not certify the generator, establish independence, or license a period claim.',
  };
  fs.mkdirSync(path.dirname(输出), { recursive: true });
  fs.writeFileSync(输出, `${JSON.stringify(result, null, 2)}\n`, 'utf8');
  console.log(JSON.stringify({
    seeds: seeds.length,
    pooled_mean: result.pooled.mean,
    pooled_variance: result.pooled.variance,
    pooled_chi_square_pass: result.pooled.chi_square.pass,
    pooled_ks_pass: result.pooled.ks.pass,
    pooled_autocorrelation_all_within: result.pooled.autocorrelation.all_within,
    seed_overlap: result.seed_domain_overlap,
    derived_collisions: result.derived_stream_collisions.collisions,
    duplicate_signatures: duplicateSignatures,
  }, null, 2));
}

主流程();

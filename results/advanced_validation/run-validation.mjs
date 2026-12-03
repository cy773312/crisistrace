/**
 * Phase 3.9 扩展验证：Beta 逆 CDF、高斯 Copula、Sobol、MCMC、校准。
 *
 * 所有输出都是合成/模型内软件验证：
 * - 不是经验校准；
 * - 不是经验后验；
 * - 不是现实因果效应。
 */

import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { 创建随机数 } from '../../src/logic/rng.js';
import {
  BetaCDF,
  Beta分位数,
  Beta分布矩,
  Beta逆变换抽样,
} from '../../src/monte_carlo/beta.js';
import { 高斯Copula抽样 } from '../../src/monte_carlo/copula.js';
import { 正态分位数, 正态CDF } from '../../src/monte_carlo/distributions.js';
import { 运行Sobol分析 } from '../../src/sensitivity/sobol.js';
import { 运行MCMC } from '../../src/monte_carlo/mcmc.js';
import { 运行校准 } from '../../src/monte_carlo/calibration.js';

const 输出目录 = dirname(fileURLToPath(import.meta.url));

function 相关(xs, ys) {
  const n = xs.length;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let 分子 = 0; let dx = 0; let dy = 0;
  for (let i = 0; i < n; i += 1) {
    分子 += (xs[i] - mx) * (ys[i] - my);
    dx += (xs[i] - mx) ** 2;
    dy += (ys[i] - my) ** 2;
  }
  return 分子 / Math.sqrt(dx * dy);
}

// 1. Beta
const betaCdf = BetaCDF(0.5, 2, 5);
const betaQ = Beta分位数(0.5, 2, 5);
const betaRoundTrip = Math.abs(BetaCDF(Beta分位数(0.37, 2, 5), 2, 5) - 0.37);
const betaRand = 创建随机数(22);
const betaSamples = [];
for (let i = 0; i < 20000; i += 1) betaSamples.push(Beta逆变换抽样(betaRand, 2, 5));
const betaMean = betaSamples.reduce((a, b) => a + b, 0) / betaSamples.length;
const betaVar = betaSamples.reduce((a, b) => a + (b - betaMean) ** 2, 0) / (betaSamples.length - 1);
const betaTheory = Beta分布矩(2, 5);

// 2. Copula
const copulaRand = 创建随机数(22);
const copulaSamples = [];
for (let i = 0; i < 5000; i += 1) {
  const r = 高斯Copula抽样(
    copulaRand,
    [
      { name: 'x', ppf: (u) => 正态分位数(u) },
      { name: 'y', ppf: (u) => 正态分位数(u) },
    ],
    [[1, 0.8], [0.8, 1]],
  );
  if (r.ok) copulaSamples.push(r.values.map((v) => v.value));
}
const copulaCorr = 相关(
  copulaSamples.map((x) => x[0]),
  copulaSamples.map((x) => x[1]),
);

// 3. Sobol: Ishigami
const ishigami = (values) => {
  const [x1, x2, x3] = values.map((v) => v.value);
  return Math.sin(x1) + 7 * Math.sin(x2) ** 2 + 0.1 * x3 ** 4 * Math.sin(x1);
};
const ishigamiDesign = {
  parameters: [
    { name: 'x1', scope: 'scenario', distribution: 'uniform', lower: -Math.PI, upper: Math.PI },
    { name: 'x2', scope: 'scenario', distribution: 'uniform', lower: -Math.PI, upper: Math.PI },
    { name: 'x3', scope: 'scenario', distribution: 'uniform', lower: -Math.PI, upper: Math.PI },
  ],
  independence_assumption: 'assumed_independent',
  independence_rationale: 'Ishigami analytic benchmark.',
};
const ishigamiResult = 运行Sobol分析(ishigami, ishigamiDesign, {
  基础样本数N: 4096,
  种子: 20261030,
  bootstrap: 200,
  输出连续: true,
});
const analytic = {
  first_order: [0.3139, 0.4424, 0],
  total_effect: [0.5576, 0.4424, 0.2437],
};
const ishigamiErrors = ishigamiResult.ok
  ? ishigamiResult.first_order.map((x, i) => Math.abs(x.estimate - analytic.first_order[i]))
  : [];

// 4. Sobol: linear
const linear = (values) => values[0].value + 2 * values[1].value;
const linearDesign = {
  parameters: [
    { name: 'x1', scope: 'scenario', distribution: 'uniform', lower: 0, upper: 1 },
    { name: 'x2', scope: 'scenario', distribution: 'uniform', lower: 0, upper: 1 },
  ],
  independence_assumption: 'assumed_independent',
  independence_rationale: 'Linear analytic benchmark.',
};
const linearResult = 运行Sobol分析(linear, linearDesign, {
  基础样本数N: 8192,
  种子: 20261030,
  bootstrap: 100,
  输出连续: true,
});

// 5. MCMC: synthetic standard normal
const mcmc = 运行MCMC({
  logPosterior: (theta) => -0.5 * (theta[0] ** 2 + theta[1] ** 2),
  initial: [0, 0],
  parameterNames: ['x', 'y'],
  proposalScale: [0.5, 0.5],
  chains: 4,
  iterations: 8000,
  burnIn: 2000,
  seed: 20261030,
});

// 6. Calibration: synthetic linear
const calibration = 运行校准({
  parameters: [
    { key: 'a', lower: 0, upper: 5 },
    { key: 'b', lower: 0, upper: 5 },
  ],
  simulate: (values) => {
    const a = values.find((v) => v.key === 'a').value;
    const b = values.find((v) => v.key === 'b').value;
    return { metrics: { y: 2 * a + b, a_value: a } };
  },
  targets: [
    { name: 'y', value: 5, weight: 1 },
    { name: 'a_value', value: 2, weight: 1 },
  ],
  method: 'both',
  budget: 400,
  seed: 12345,
  targetTolerance: 1e-4,
  parameterTolerance: 0.002,
});

const 报告 = {
  schema: 'crisistrace-advanced-validation/v1',
  generated_at: new Date().toISOString(),
  boundary: [
    'All results are synthetic or model-internal software checks.',
    'No empirical calibration or empirical posterior is claimed.',
    'Sobol indices are variance shares under the declared input distribution.',
  ],
  beta: {
    cdf_at_0_5: betaCdf,
    quantile_at_0_5: betaQ,
    round_trip_abs_error: betaRoundTrip,
    sample_mean: betaMean,
    theoretical_mean: betaTheory.均值,
    sample_variance: betaVar,
    theoretical_variance: betaTheory.方差,
  },
  copula: {
    target_correlation: 0.8,
    empirical_correlation: copulaCorr,
    n: copulaSamples.length,
  },
  sobol_ishigami: ishigamiResult.ok
    ? {
        N: ishigamiResult.N,
        cost: ishigamiResult.cost,
        first_order: ishigamiResult.first_order,
        total_effect: ishigamiResult.total_effect,
        analytic_first_order: analytic.first_order,
        analytic_total_effect: analytic.total_effect,
        max_abs_first_order_error: Math.max(...ishigamiErrors),
        converged: ishigamiResult.convergence?.converged,
      }
    : { ok: false, errors: ishigamiResult.errors },
  sobol_linear: linearResult.ok
    ? {
        N: linearResult.N,
        cost: linearResult.cost,
        first_order: linearResult.first_order,
        total_effect: linearResult.total_effect,
        analytic_first_order: [0.2, 0.8],
      }
    : { ok: false, errors: linearResult.errors },
  mcmc: mcmc.ok
    ? {
        posterior: mcmc.posterior,
        rhat: mcmc.rhat,
        ess: mcmc.ess,
        acceptance: mcmc.acceptance,
        warnings: mcmc.warnings,
      }
    : { ok: false, errors: mcmc.errors },
  calibration: calibration.ok
    ? {
        best: calibration.best,
        usedEvaluations: calibration.usedEvaluations,
        budget: calibration.budget,
        warnings: calibration.warnings,
      }
    : { ok: false, errors: calibration.errors },
};

writeFileSync(join(输出目录, 'advanced_validation.json'), JSON.stringify(报告, null, 2));

const md = [];
md.push('# Advanced Validation Summary');
md.push('');
md.push('> All results are synthetic or model-internal software checks. No empirical calibration, empirical posterior, or real-world causal effect is claimed.');
md.push('');
md.push('## Beta inverse CDF');
md.push('');
md.push(`- CDF(0.5; 2,5) = ${betaCdf.toFixed(6)}`);
md.push(`- Quantile(0.5; 2,5) = ${betaQ.toFixed(6)}`);
md.push(`- Round-trip abs error = ${betaRoundTrip.toExponential(2)}`);
md.push(`- Sample mean = ${betaMean.toFixed(4)} (theory ${betaTheory.均值.toFixed(4)})`);
md.push(`- Sample variance = ${betaVar.toFixed(5)} (theory ${betaTheory.方差.toFixed(5)})`);
md.push('');
md.push('## Gaussian copula');
md.push('');
md.push(`- Target correlation = 0.80; empirical correlation = ${copulaCorr.toFixed(4)} (n=${copulaSamples.length})`);
md.push('');
md.push('## Sobol');
md.push('');
if (ishigamiResult.ok) {
  md.push('### Ishigami (N=4096)');
  md.push('');
  md.push('| Parameter | S1 estimate | S1 analytic | ST estimate | ST analytic |');
  md.push('| --- | ---: | ---: | ---: | ---: |');
  ishigamiResult.first_order.forEach((x, i) => {
    md.push(`| ${x.name} | ${x.estimate.toFixed(4)} | ${analytic.first_order[i]} | ${ishigamiResult.total_effect[i].estimate.toFixed(4)} | ${analytic.total_effect[i]} |`);
  });
  md.push('');
  md.push(`Max |S1 error| = ${Math.max(...ishigamiErrors).toFixed(4)}; convergence heuristic = ${ishigamiResult.convergence?.converged}.`);
}
if (linearResult.ok) {
  md.push('');
  md.push('### Linear f=x1+2x2 (N=8192)');
  md.push('');
  md.push('| Parameter | S1 | ST |');
  md.push('| --- | ---: | ---: |');
  linearResult.first_order.forEach((x, i) => {
    md.push(`| ${x.name} | ${x.estimate.toFixed(4)} | ${linearResult.total_effect[i].estimate.toFixed(4)} |`);
  });
  md.push('');
  md.push('Analytic S1/ST shares: 0.2 / 0.8.');
}
md.push('');
md.push('## MCMC synthetic diagnostic');
md.push('');
if (mcmc.ok) {
  md.push('| Parameter | Mean | SD | R-hat | ESS |');
  md.push('| --- | ---: | ---: | ---: | ---: |');
  mcmc.posterior.forEach((p, i) => {
    md.push(`| ${p.name} | ${p.mean.toFixed(3)} | ${p.sd.toFixed(3)} | ${mcmc.rhat[i]?.toFixed(3) ?? 'n/a'} | ${mcmc.ess[i]?.toFixed(0) ?? 'n/a'} |`);
  });
  md.push('');
  md.push('Target: standard normal; means near 0, SD near 1. Synthetic only.');
}
md.push('');
md.push('## Calibration synthetic recovery');
md.push('');
if (calibration.ok) {
  md.push('| Parameter | Best value |');
  md.push('| --- | ---: |');
  calibration.best.values.forEach((v) => md.push(`| ${v.key} | ${v.value.toFixed(4)} |`));
  md.push('');
  md.push(`Loss ${calibration.best.loss.toFixed(6)}; evaluations ${calibration.usedEvaluations}/${calibration.budget}.`);
  md.push('');
  md.push('Target: synthetic linear model with a=2, b=1. Not empirical calibration.');
}
writeFileSync(join(输出目录, 'ADVANCED_VALIDATION.md'), `${md.join('\n')}\n`);

console.log(JSON.stringify({
  betaRoundTrip,
  copulaCorr,
  ishigami: ishigamiResult.ok ? { N: ishigamiResult.N, maxError: Math.max(...ishigamiErrors), converged: ishigamiResult.convergence?.converged } : null,
  linear: linearResult.ok ? linearResult.first_order.map((x) => x.estimate) : null,
  mcmc: mcmc.ok ? mcmc.posterior.map((p) => ({ mean: p.mean, sd: p.sd })) : null,
  calibration: calibration.ok ? calibration.best.values : null,
}, null, 2));

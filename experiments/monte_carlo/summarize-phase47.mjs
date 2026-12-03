#!/usr/bin/env node
/**
 * Phase 4.7 — collect raw experiment outputs and write the processed summary
 * plus descriptive SVG figures.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const 根 = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const 原始MC = path.join(根, 'results', 'raw', 'monte_carlo');
const 原始Sens = path.join(根, 'results', 'raw', 'sensitivity');
const 处理后 = path.join(根, 'results', 'processed', 'uncertainty');
const 图MC = path.join(根, 'figures', 'monte_carlo');
const 图Sens = path.join(根, 'figures', 'sensitivity');

function 读(p) { return JSON.parse(fs.readFileSync(p, 'utf8')); }
function 写(p, s) { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, s, 'utf8'); }

const 结果 = {
  rng: 读(path.join(原始MC, 'rng_assessment.json')),
  randomness: 读(path.join(原始MC, 'randomness_experiment.json')),
  parameter: 读(path.join(原始MC, 'parameter_uncertainty.json')),
  sample_size: 读(path.join(原始MC, 'sample_size.json')),
  decomposition: 读(path.join(原始MC, 'decomposition.json')),
  structural: 读(path.join(原始MC, 'structural_uncertainty.json')),
  local: 读(path.join(原始Sens, 'local_sensitivity.json')),
  morris: 读(path.join(原始Sens, 'morris.json')),
  sobol: 读(path.join(原始Sens, 'sobol.json')),
};

function 行摘要(r, label) {
  return {
    label,
    n: r.n,
    seed: r.seed,
    escalation: r.statistics?.模拟升级频率 ?? null,
    final_tension: r.statistics?.最终紧张度 ?? null,
    peak_tension: r.statistics?.峰值紧张度 ?? null,
    round_count: r.statistics?.回合数 ?? null,
  };
}

const 参数摘要 = Object.fromEntries(
  Object.entries(结果.parameter.runs).map(([k, v]) => [k, 行摘要(v, k)]),
);

const 随机摘要 = 结果.randomness.experiments.map((e) => ({
  benchmark_id: e.benchmark_id,
  primary: {
    escalation: e.primary.escalation,
    final_tension: e.primary.final_tension,
    peak_tension: e.primary.peak_tension,
    round_count: e.primary.round_count,
    candidate_template_counts: e.primary.candidate_template_counts,
    candidate_any: e.primary.candidate_any,
  },
  stability_seed: {
    escalation: e.stability_seed.escalation,
    final_tension: e.stability_seed.final_tension,
  },
  diagnostic_single_shared: {
    escalation: e.diagnostic_single_shared.escalation,
    final_tension: e.diagnostic_single_shared.final_tension,
  },
  comparison: e.comparison,
}));

const 局部摘要 = 结果.local.runs.map((x) => ({
  magnitude: x.magnitude,
  top5: (x.result.rows || []).slice(0, 5).map((r) => ({
    key: r.key,
    name: r.name,
    rank: r.rank,
    standardized_effect: r.standardized_effect,
    metric_delta: r.metric_delta,
    ci95: r.paired_difference?.ci95 ?? null,
  })),
}));

const 莫里斯摘要 = 结果.morris.runs.map((x) => ({
  seed: x.seed,
  top5: (x.result.summary || []).slice(0, 5).map((r) => ({
    key: r.key,
    name: r.name,
    rank: r.rank,
    mu_star: r.mu_star,
    sigma: r.sigma,
  })),
}));

function sob运行摘要(x) {
  return {
    seed: x.seed,
    ok: x.result.ok,
    status: x.result.status,
    N: x.result.N,
    k: x.result.k,
    replications: x.result.replications,
    variance: x.result.variance,
    first_order: x.result.first_order,
    total_effect: x.result.total_effect,
    convergence: x.result.convergence?.converged,
    max_relative_change: x.result.convergence?.max_relative_change,
    warnings: x.result.warnings,
  };
}

const 索博摘要 = {
  feasibility: 结果.sobol.feasibility,
  runs: 结果.sobol.runs.map(sob运行摘要),
  comparison: 结果.sobol.comparison,
  stability: (() => {
    const a = 结果.sobol.runs[0]?.result;
    const b = 结果.sobol.runs[1]?.result;
    if (!a?.ok || !b?.ok) return { stable: null };
    const diffs = [
      ...a.first_order.map((x, i) => Math.abs((b.first_order[i]?.estimate ?? 0) - x.estimate)),
      ...a.total_effect.map((x, i) => Math.abs((b.total_effect[i]?.estimate ?? 0) - x.estimate)),
    ];
    return {
      max_abs_index_difference: Math.max(...diffs),
      mean_abs_index_difference: diffs.reduce((s, x) => s + x, 0) / diffs.length,
      stable: Math.max(...diffs) < 0.15,
      note: 'Stability is a descriptive comparison between two independent two-seed runs at N=16384; it is not a formal test.',
    };
  })(),
};

const 结构摘要 = 结果.structural.comparison.scenarios.map((s) => ({
  id: s.scenario_id,
  label: s.label,
  ok: s.ok,
  escalation: s.statistics?.模拟升级频率 ?? null,
  final_tension: s.statistics?.最终紧张度 ?? null,
}));

const 汇总 = {
  schema: 'crisistrace-phase47-summary/v1',
  phase: '4.7',
  version: '1.0.0-phase4.7',
  created_at: new Date().toISOString(),
  model_version: 'crisistrace-model/v1',
  rng: {
    generator: 结果.rng.generator,
    pooled: 结果.rng.pooled,
    seed_behavior: 结果.rng.seed_behavior,
    seed_domain_overlap: 结果.rng.seed_domain_overlap,
    derived_stream_collisions: 结果.rng.derived_stream_collisions,
    duplicate_seed_signatures: 结果.rng.duplicate_seed_signatures,
    autocorrelation_failures: 结果.rng.seeds
      .filter((s) => !s.autocorrelation.all_within)
      .map((s) => ({ seed: s.seed, lags: s.autocorrelation.lags.filter((x) => !x.within) })),
    boundary: 结果.rng.boundary,
  },
  randomness: 随机摘要,
  parameter: 参数摘要,
  sample_size: {
    pilot: 结果.sample_size.pilot.points,
    recommendation: 结果.sample_size.pilot.recommendation,
    formal_n: 结果.sample_size.formal_n,
    rule: 结果.sample_size.rule,
  },
  decomposition: {
    outer_parameter_samples: 结果.decomposition.outer_parameter_samples,
    inner_random_replications: 结果.decomposition.inner_random_replications,
    components: 结果.decomposition.原始,
    bootstrap_intervals: 结果.decomposition.bootstrap_intervals,
    estimator_note: 结果.decomposition.estimator_note,
  },
  local: 局部摘要,
  morris: 莫里斯摘要,
  sobol: 索博摘要,
  structural: {
    settings: 结果.structural.settings,
    results: 结构摘要,
  },
  mcmc: {
    use: 'not used',
    reason: 'No empirical data, likelihood, or identified parameter. MCMC remains a synthetic diagnostic, not a formal-experiment default.',
  },
  boundary: 'All results are model-internal, conditional on declared parameter designs, seeds, and stream arrangements. No result is a real-world probability, empirical posterior, or causal effect.',
};

写(path.join(处理后, 'summary.json'), `${JSON.stringify(汇总, null, 2)}\n`);

// CSV summary for quick inspection.
const csv = [
  ['section', 'id', 'metric', 'value'],
  ...Object.entries(参数摘要).map(([k, v]) => ['parameter', k, 'escalation_frequency', v.escalation?.proportion ?? '']),
  ...Object.entries(参数摘要).map(([k, v]) => ['parameter', k, 'final_tension_mean', v.final_tension?.mean ?? '']),
  ['decomposition', 'sigma2_between', 'value', 结果.decomposition.原始.sigma2_between],
  ['decomposition', 'sigma2_within', 'value', 结果.decomposition.原始.sigma2_within],
  ['decomposition', 'between_share_raw', 'value', 结果.decomposition.原始.between_share_raw],
  ['decomposition', 'within_share_raw', 'value', 结果.decomposition.原始.within_share_raw],
  ...索博摘要.runs.flatMap((r) => [
    ['sobol', `${r.seed}:first`, 'max_abs_error_vs_other', ''],
    ...r.first_order.map((x) => ['sobol', `${r.seed}:first:${x.key}`, 'estimate', x.estimate]),
    ...r.total_effect.map((x) => ['sobol', `${r.seed}:total:${x.key}`, 'estimate', x.estimate]),
  ]),
];
写(
  path.join(处理后, 'summary.csv'),
  `${csv.map((row) => row.map((x) => `"${String(x).replaceAll('"', '""')}"`).join(',')).join('\n')}\n`,
);

// ---------------------------------------------------------------------------
// Figures
// ---------------------------------------------------------------------------
function svgHeader(w, h, title, subtitle) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><text x="20" y="24" font-size="16">${title}</text><text x="20" y="42" font-size="11">${subtitle}</text>`;
}
function esc(s) { return String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;'); }
const 标签 = {
  妥协降级: 'Compromise', 僵持: 'Stalemate', 持续对抗: 'Sustained confrontation',
  冲突升级: 'Escalation', 危机降级: 'Crisis de-escalation', 不对称妥协: 'Asymmetric compromise',
};
const 因子 = {
  'actor:alpha:决心': 'Alpha resolve', 'actor:alpha:风险容忍': 'Alpha risk tolerance',
  'actor:beta:决心': 'Beta resolve', 'actor:beta:风险容忍': 'Beta risk tolerance',
  'actor:beta:初始信任': 'Beta initial trust',
};

fs.mkdirSync(图MC, { recursive: true });
fs.mkdirSync(图Sens, { recursive: true });

// Outcome frequencies for the two scenarios.
{
  const w = 820; const h = 360; const left = 180; const top = 65; const rowH = 100;
  const scenarios = 汇总.randomness;
  let y = top;
  let body = '';
  for (const s of scenarios) {
    const labels = Object.keys(s.primary.escalation ? {} : {});
    const counts = 结果.randomness.experiments.find((e) => e.benchmark_id === s.benchmark_id).primary.outcome_counts;
    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    let x = left;
    body += `<text x="18" y="${y + 20}" font-size="13">${s.benchmark_id}</text>`;
    for (const [k, v] of Object.entries(counts)) {
      const width = (v / total) * 560;
      body += `<rect x="${x}" y="${y}" width="${width}" height="28" fill="#5b7fa6" opacity="0.8"/><text x="${x + 4}" y="${y + 19}" font-size="10" fill="#fff">${esc(标签[k] || k)} ${(100 * v / total).toFixed(1)}%</text>`;
      x += width;
    }
    y += rowH;
  }
  const svg = `${svgHeader(w, h, 'Outcome-label frequencies under fixed parameters', 'actor_round, n=5000; descriptive model-internal frequencies.')}${body}<line x1="${left}" y1="${h - 35}" x2="${left + 560}" y2="${h - 35}" stroke="#333"/><text x="18" y="${h - 18}" font-size="11">Frequencies are not real-world crisis probabilities.</text></svg>\n`;
  写(path.join(图MC, 'outcome_frequencies.svg'), svg);
}

// Final-tension mean with 2.5–97.5% quantile range.
{
  const w = 760; const h = 300; const left = 190; const top = 60; const rowH = 40;
  const rows = [];
  for (const s of 汇总.randomness) {
    const e = 结果.randomness.experiments.find((x) => x.benchmark_id === s.benchmark_id);
    rows.push({ label: `${s.benchmark_id} primary`, stat: e.primary.final_tension });
    rows.push({ label: `${s.benchmark_id} stability`, stat: e.stability_seed.final_tension });
  }
  const max = 100;
  const x = (v) => left + (v / max) * 520;
  let body = '';
  rows.forEach((r, i) => {
    const y = top + i * rowH;
    body += `<text x="18" y="${y + 13}" font-size="12">${r.label}</text><line x1="${x(r.stat.q025)}" y1="${y + 8}" x2="${x(r.stat.q975)}" y2="${y + 8}" stroke="#999"/><circle cx="${x(r.stat.mean)}" cy="${y + 8}" r="4" fill="#b4533c"/><text x="${x(r.stat.q975) + 6}" y="${y + 12}" font-size="10">${r.stat.mean.toFixed(1)} [${r.stat.q025.toFixed(1)}, ${r.stat.q975.toFixed(1)}]</text>`;
  });
  写(path.join(图MC, 'final_tension_summary.svg'), `${svgHeader(w, h, 'Final-tension mean and 2.5–97.5% quantiles', 'Red dot: mean; grey line: quantile range.')}${body}<text x="18" y="${h - 15}" font-size="11">Quantiles describe the model-internal seed ensemble, not a real-world distribution.</text></svg>\n`);
}

// Local sensitivity at magnitude 0.1.
{
  const run = 结果.local.runs.find((x) => x.magnitude === 0.1);
  const rows = (run?.result.rows || []).slice(0, 5);
  const w = 760; const h = 300; const left = 190; const top = 60;
  const max = Math.max(1, ...rows.map((r) => Math.abs(r.standardized_effect)));
  let body = '';
  rows.forEach((r, i) => {
    const y = top + i * 38;
    const v = Math.abs(r.standardized_effect);
    const width = (v / max) * 480;
    body += `<text x="18" y="${y + 14}" font-size="12">${esc(因子[r.key] || r.name)}</text><rect x="${left}" y="${y}" width="${width}" height="20" fill="#6f9c8a" opacity="0.85"/><text x="${left + width + 6}" y="${y + 14}" font-size="11">${r.standardized_effect.toFixed(2)}</text>`;
  });
  写(path.join(图Sens, 'local_sensitivity.svg'), `${svgHeader(w, h, 'Local standardized effect at ±10% of range', 'Mean final tension; paired common seeds; not global importance.')}${body}</svg>\n`);
}

// Morris mu* vs sigma.
{
  const run = 结果.morris.runs[0];
  const rows = run.result.summary;
  const w = 620; const h = 420; const left = 70; const top = 60; const bottom = 50; const right = 30;
  const maxX = Math.max(1, ...rows.map((r) => r.mu_star));
  const maxY = Math.max(1, ...rows.map((r) => r.sigma));
  const px = (v) => left + (v / maxX) * (w - left - right);
  const py = (v) => h - bottom - (v / maxY) * (h - top - bottom);
  let body = '';
  for (const r of rows) {
    body += `<circle cx="${px(r.mu_star)}" cy="${py(r.sigma)}" r="5" fill="#5b7fa6"/><text x="${px(r.mu_star) + 8}" y="${py(r.sigma) + 4}" font-size="10">${esc(因子[r.key] || r.name)}</text>`;
  }
  写(path.join(图Sens, 'morris_mu_sigma.svg'), `${svgHeader(w, h, 'Morris screening: mu* versus sigma', 'Seed 50009; 20 trajectories, 4 levels. sigma is not proof of interaction.')}${body}<line x1="${left}" y1="${h - bottom}" x2="${w - right}" y2="${h - bottom}" stroke="#333"/><line x1="${left}" y1="${top}" x2="${left}" y2="${h - bottom}" stroke="#333"/><text x="${w / 2 - 20}" y="${h - 15}" font-size="11">mu*</text><text x="15" y="${top - 10}" font-size="11">sigma</text></svg>\n`);
}

// Sobol total effects for run A with CI, plus run B markers.
{
  const a = 结果.sobol.runs[0].result;
  const b = 结果.sobol.runs[1].result;
  const rows = a.total_effect;
  const w = 760; const h = 340; const left = 190; const top = 60; const rowH = 45;
  const max = 1.2;
  const px = (v) => left + (v / max) * 480;
  let body = '';
  rows.forEach((r, i) => {
    const y = top + i * rowH;
    const bItem = b.total_effect.find((x) => x.key === r.key);
    const ci = r.ci95;
    body += `<text x="18" y="${y + 14}" font-size="12">${esc(因子[r.key] || r.name)}</text>`;
    if (ci) body += `<line x1="${px(ci.lower)}" y1="${y + 10}" x2="${px(ci.upper)}" y2="${y + 10}" stroke="#999"/><line x1="${px(ci.lower)}" y1="${y + 5}" x2="${px(ci.lower)}" y2="${y + 15}" stroke="#999"/><line x1="${px(ci.upper)}" y1="${y + 5}" x2="${px(ci.upper)}" y2="${y + 15}" stroke="#999"/>`;
    body += `<circle cx="${px(r.estimate)}" cy="${y + 10}" r="5" fill="#b4533c"/><circle cx="${px(bItem?.estimate ?? 0)}" cy="${y + 10}" r="4" fill="#5b7fa6" opacity="0.7"/><text x="${px(Math.max(r.estimate, bItem?.estimate ?? 0)) + 8}" y="${y + 14}" font-size="10">A ${r.estimate.toFixed(2)} / B ${(bItem?.estimate ?? 0).toFixed(2)}</text>`;
  });
  写(path.join(图Sens, 'sobol_total_effect.svg'), `${svgHeader(w, h, 'Sobol total-effect indices: two independent seed pairs', 'N=16384, two inner seeds; red A, blue B; whiskers A bootstrap 95%.')}${body}<text x="18" y="${h - 15}" font-size="11">Unstable across seed pairs; not a robust importance ranking or causal contribution.</text></svg>\n`);
}

console.log('processed summary and figures written');

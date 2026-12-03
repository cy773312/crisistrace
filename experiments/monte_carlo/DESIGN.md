# Phase 4.7 design

Machine-readable design: `design.json`.

- Primary scenario: `SYN-05` (`benchmarks/scenarios/SYN-05.json`).
- Secondary scenario: `SYN-07`.
- Randomness: fixed parameters; `actor_round`, base 50001, n=5000; stability
  base 60001; `single_shared` diagnostic at 50001.
- Parameter designs: fixed, independent uniform (5 ranges), subjective Beta
  (5 shapes), and discrete joint profiles (3 weights). n=5000, base 50004.
- Sample-size pilot: n = 200, 500, 1000, 2000; formal n=5000.
- Nested decomposition: m=300 outer parameter rows, r=10 inner seeds, common
  inner seeds, base 50004.
- Local sensitivity: ±5%, ±10%, ±20% of range; n=1000; base 50004.
- Morris: 20 trajectories, 4 levels, delta=0.6667, seeds 50009/50008/50007.
- Sobol: N=16384, 2 inner seeds, two independent base seeds 50007/50008,
  bootstrap 200.
- Structural: base, capability-incomplete information, strict Bernoulli,
  dyad trust; n=5000, base 50004.
- MCMC: not used; no empirical likelihood or identified parameter.

All distributions are researcher assumptions. No empirical posterior, real
crisis probability, or causal effect is claimed.

## Script order

```bash
cd pro
node experiments/monte_carlo/assess-rng.mjs
node experiments/monte_carlo/run-randomness-experiment.mjs
node experiments/monte_carlo/run-parameter-uncertainty.mjs
node experiments/sensitivity/run-sensitivity-experiments.mjs
node experiments/monte_carlo/summarize-phase47.mjs
```

Raw outputs go to `results/raw/monte_carlo/` and `results/raw/sensitivity/`;
processed summary to `results/processed/uncertainty/`; figures to
`figures/monte_carlo/` and `figures/sensitivity/`.

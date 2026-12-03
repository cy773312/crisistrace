# Phase 4.4 mechanism experiments

Build supplementary manual cases after the Phase 4.3 benchmark is frozen:

```bash
cd pro
node experiments/mechanisms/build-mechanism-cases.mjs
node experiments/mechanisms/freeze-mechanism-cases.mjs
```

Run the benchmark, leakage checks, pathway exploration, and traceability audit:

```bash
cd pro
node experiments/mechanisms/run-mechanism-evaluation.mjs
```

Outputs:

- `benchmarks/mechanism_cases/` — supplementary manually constructed cases
- `benchmarks/mechanism_cases/labels.json` — construction-based labels
- `benchmarks/mechanism_cases/MANIFEST.json` — SHA-256 freeze record
- `results/raw/mechanisms/mechanism_benchmark.json`
- `results/raw/mechanisms/outcome_leakage.json`
- `results/raw/mechanisms/generative_pathways.json`
- `results/raw/mechanisms/traceability.json`
- `results/processed/mechanisms/summary.json`
- `figures/mechanism_evaluation/full_match_metrics.svg`

Boundary: labels are benchmark-author labels, not independent human inter-coder
labels. Metrics are specific to this constructed benchmark and must not be
presented as real-world causal-identification accuracy. Manual cases are not
simulation runs or historical evidence.

# Counterfactual experiments — Phase 4.6

All scripts report model-internal contrasts only. They do not estimate a
real-world ATE, a historical counterfactual, or a policy effect.

## Frozen inputs

- `PREREGISTRATION.md` — design, interventions, analysis rules, deviations.
- `interventions.json` — machine-readable intervention definitions.
- `MANIFEST.json` — SHA-256 hashes of the pre-registration and implementation
  files. The formal runner refuses to start if a hash differs.
- `ADDENDUM.md` — post-freeze disclosures (pre-freeze smoke test, analysis
  reruns, mechanism diagnostic).

## Scripts

| Script | Purpose | Output |
| --- | --- | --- |
| `freeze-preregistration.mjs` | Write the frozen manifest | `MANIFEST.json` |
| `run-protocol-checks.mjs` | Five-type wiring, windows, snapshots, prefixes, blocking, null control, t table | `results/raw/counterfactual/protocol_checks.json` |
| `run-randomness-checks.mjs` | Paired vs independent seeds, two stream modes, draw-slot alignment, variance description | `results/raw/counterfactual/randomness_checks.json` |
| `run-counterfactual-experiments.mjs` | Five formal paired experiments over seeds 20001–20050 | `results/raw/counterfactual/formal/`, `formal_index.json`, processed summary and figures |
| `analyze-mechanism-pathways.mjs` | Measure the `Intervention`-event artifact in candidate matching | `results/raw/counterfactual/mechanism_pathway_check.json` |
| `independent_summary_check.py` | Recompute the formal statistics from raw pairs with the Python standard library | `results/raw/counterfactual/independent_analysis_check.json` |

## Run order

```bash
cd pro
node experiments/counterfactual/freeze-preregistration.mjs
node experiments/counterfactual/run-protocol-checks.mjs
node experiments/counterfactual/run-randomness-checks.mjs
node experiments/counterfactual/run-counterfactual-experiments.mjs
node experiments/counterfactual/analyze-mechanism-pathways.mjs
python3 experiments/counterfactual/independent_summary_check.py
npx vitest run tests/phase4_6.protest.js
```

The formal runner refuses to overwrite an existing `results/raw/counterfactual/formal/`
directory. If a rerun is required, preserve the old directory and record the
deviation; do not silently overwrite results.

## Important limits

- The formal experiments use synthetic scenarios, not historical cases.
- Mechanism templates intentionally exclude intervention traces with the
  `no_intervention` rule. A zero candidate count in a branch is a design
  guard, not evidence that no mechanism operated. The filtered diagnostic is
  not the production trace and is not a validated matcher.
- CF-04 is mostly a null information contrast; CF-02 has a zero median; CF-03
  includes six no-op action pairs.
- The event trace records `utility + temperature × Gumbel`, not raw draws;
  stream alignment is inferred from stream id, seed, and position.

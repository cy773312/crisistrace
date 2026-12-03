# Raw Phase 4.2 verification outputs

| File | Producer | Purpose |
| --- | --- | --- |
| `js_observations.json` | `js_dump.mjs` | JS-side inputs/outputs for differential checks |
| `independent_checks.json` | `independent_checks.py` | Pass/fail and error magnitudes |
| `independent_checks.log` | `independent_checks.py` | Console summary |
| `model_behavior.json` | `model_behavior.mjs` | Scenario/extreme/actor-count/round behavior |
| `order_sensitivity.json` | `order_sensitivity.mjs` | Actor-order and stream comparisons |
| `outcome_thresholds.json` | `outcome_thresholds.mjs` | Partition and threshold sensitivity |
| `counterfactual_checks.json` | `counterfactual_checks.mjs` | Baseline/branch/comparison raw records |
| `counterfactual_independent.json` | `counterfactual_independent.py` | Independent comparison arithmetic |
| `morris_checks.json` | `morris_checks.mjs` | Morris structural/feasibility checks |

These are observations, not a claim of empirical validity.

# Phase 4.2 verification harness

Run from `pro/`:

```bash
node experiments/verification/js_dump.mjs results/raw/verification/js_observations.json
python3 -I experiments/verification/independent_checks.py
node experiments/verification/model_behavior.mjs results/raw/verification/model_behavior.json
node experiments/verification/order_sensitivity.mjs results/raw/verification/order_sensitivity.json
node experiments/verification/outcome_thresholds.mjs results/raw/verification/outcome_thresholds.json
node experiments/verification/counterfactual_checks.mjs results/raw/verification/counterfactual_checks.json
python3 -I experiments/verification/counterfactual_independent.py
node experiments/verification/morris_checks.mjs results/raw/verification/morris_checks.json
```

The JS dump records observations; the Python checker computes independent
formulas and numpy summaries. `reference_model/` is a re-expression of the
equations, not a formally independent implementation; the new checks add
analytic formulas and direct numerical comparisons.

The verification is finite and conditional on the registered cases. It does
not prove the model, and it does not establish empirical validity.

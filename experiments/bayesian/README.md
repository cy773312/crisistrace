# Phase 4.5 Bayesian experiments

Run the independent Python reference:

```bash
cd pro
python3 -I experiments/bayesian/independent_bayes.py
```

Run the JavaScript cross-check, diagnosticity, dependence, sensitivity, and
epistemic-boundary tests:

```bash
cd pro
node experiments/bayesian/run-bayesian-evaluation.mjs
```

Outputs:

- `benchmarks/bayesian_cases/cases.json`
- `results/raw/bayesian/independent_reference.json`
- `results/raw/bayesian/bayesian_crosscheck.json`
- `results/raw/bayesian/diagnosticity.json`
- `results/raw/bayesian/epistemic_boundary.json`
- `results/processed/bayesian/summary.json`
- `figures/bayesian_sensitivity/H1_posterior_ranges.svg`

Boundary: all probabilities in the case file are synthetic researcher-set test
values. They are not empirical priors, likelihoods, posteriors, or fixed
probabilities for Van Evera test types. No MCMC or empirical parameter
estimation is performed.

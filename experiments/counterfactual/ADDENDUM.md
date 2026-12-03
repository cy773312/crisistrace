# Phase 4.6 Pre-Registration Addendum

- Date: 2026-12-03
- Status: post-freeze disclosure, not a change to any registered intervention
- Frozen manifest: `experiments/counterfactual/MANIFEST.json`
- Manifest SHA-256: `4f1f8eb34ec1f58296944e28287c6358ee0f09e99463bfc72c91ee916ad247c8`

This addendum records three facts that the frozen pre-registration text does
not state precisely. It does not change any intervention, seed, scenario,
stream mode, primary outcome, or analysis rule.

## 1. Pre-freeze wiring smoke test

Before the pre-registration file was finalized, a wiring smoke test was run at
seed `20001` for all five interventions. It was used only to confirm that the
five types produced an application record and a comparable branch. No
intervention magnitude, round, or duration was changed after that test. Seed
`20001` remains in the registered formal block, and its result is included in
the formal files.

The sentence in `PREREGISTRATION.md` that says no formal result was inspected
when the file was written should be read with this disclosure. The smoke test
was not a formal contrast and was not used to select a favorable result, but it
did expose one seed's outcomes before the file was finalized.

## 2. Analysis-script corrections after freeze

The formal runner was executed three times after the freeze because of defects
in the analysis code:

1. the first summary used `first_divergence.round` instead of the actual
   `first_divergence.回合`, producing a wrong first-divergence distribution;
2. the second summary did not record no-op applications;
3. the third run added the no-op fields and is the reported run.

The underlying simulation outputs were identical across the three runs. The
mean final-tension differences for all five experiments were unchanged to the
reported precision:

| ID | Run 1 | Run 2 | Run 3 |
| --- | ---: | ---: | ---: |
| CF-01 | −5.9498 | −5.9498 | −5.9498 |
| CF-02 | −2.9668 | −2.9668 | −2.9668 |
| CF-03 | +5.1354 | +5.1354 | +5.1354 |
| CF-04 | +1.2886 | +1.2886 | +1.2886 |
| CF-05 | −16.0104 | −16.0104 | −16.0104 |

The earlier runs are preserved under
`experiments/counterfactual/_audit_invalid_first_run_*` and
`experiments/counterfactual/_audit_run2_before_noop_field/` for audit. They are
not reported as results.

## 3. Additional diagnostic after the formal run

After the formal run, a candidate-mechanism diagnostic was added to measure how
much of the raw baseline/branch candidate difference is caused by the
templates' `no_intervention` exclusion. It does not change any formal contrast.
A later code inspection confirmed that the zero-candidate branches are the
intended effect of that exclusion, not a matcher defect. The diagnostic is
reported in `INTERVENTION_PATHWAY_REPORT.md` and
`results/raw/counterfactual/mechanism_pathway_check.json`; it is not a
production candidate view.

## 4. Production fix

A comparison-status defect was found before the freeze and fixed before the
manifest was generated: a branch envelope with `record: null` now returns
`blocked_missing_record` instead of being compared as an envelope. A regression
test was added. The model equations, parameters, action values, and RNG were not
changed.

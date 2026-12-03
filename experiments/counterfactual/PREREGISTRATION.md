# Phase 4.6 — Counterfactual Pre-Registration

- Version: `1.0.0-phase4.6`
- Freeze date: 2026-12-03
- Model: `crisistrace-model/v1`
- Formal seed block: `20001–20050` (FORMAL block, registered for EXP-CF-02)
- Formal stream mode: `actor_round`
- Scenarios: frozen Phase 4.3 synthetic benchmarks (`benchmarks/BENCHMARK_MANIFEST.json`)
- Status: frozen before formal runs; no formal result was inspected when this file was written

## 1. Scope and wording

This phase estimates **model-conditional intervention contrasts**. A contrast is
`Y_i(intervention) - Y_i(baseline)` inside the same model, scenario family,
seed, and random-stream design. It is not a real-world ATE, a historical
counterfactual, a policy effect, or a causal identification result.

The pre-registered interventions are small and theory-motivated. They were not
chosen or resized after inspecting formal outcomes. If a contrast is zero or
imprecise, it is reported as such.

## 2. Registered experiments

| ID | Scenario | Type | Target | Round / duration / mode | Magnitude | Primary outcome | Theoretical scope |
| --- | --- | --- | --- | --- | --- | --- | --- |
| CF-01 | `SYN-04-low` | `INITIAL_PARAMETER` | `alpha.初始信任` | before run / n.a. / one-shot | 0.15 → 0.80 | final tension | Trust is a model prior; this is not trust-building or a relationship history |
| CF-02 | `SYN-05` | `DYNAMIC_STATE` | `alpha.信任` | round 3 / one-shot / duration 1 | baseline value → 0.70 | final tension | A transient trust-state shock, not a diplomatic gesture |
| CF-03 | `SYN-11` | `ACTION` | `alpha.行动` | round 3 / one-shot / duration 1 | baseline action → `full` | final tension | A forced model action, not a real decision-maker's choice |
| CF-04 | `SYN-02` | `INFORMATION` | `信息模式` | round 2 / sustained to end | `完全信息` → `能力不完全信息` | final tension | A stylized information structure, not an intelligence change |
| CF-05 | `SYN-09-fast` | `RULE` | `温度` | round 2 / sustained to end | 0.50 → 1.20 | final tension | Decision noise in softmax, not a leadership trait |

### Held conditions

For every experiment: scenario content (except the declared initial-parameter
target), actor set, action set, model version, decision rule, belief/trust
update modes, seed, random-stream mode, and all non-target parameters are held
fixed. Runtime interventions inherit the baseline run options.

### Allowed downstream changes

Only the declared target is written by the intervention. After application the
model evolves freely: trust/Beta beliefs, perceived threat, action probabilities,
actions, tension, candidate mechanisms, termination, and outcome labels may all
change. These are model-internal downstream values, not measured consequences.

## 3. Formal analysis rules

1. Pair each seed `s` with one baseline and one branch at the same `s` and
   `actor_round` stream mode.
2. Report `D_i = Y_i(branch) - Y_i(baseline)` for final tension, peak tension,
   mean aggression, escalation-round share, and round count.
3. Report mean, median, standard deviation, standard error, min/max, quartiles,
   sign counts, and a t-approximation interval for the mean difference. The
   interval is descriptive and assumes exchangeable paired seeds; it is not a
   real-world confidence interval.
4. Report a deterministic percentile bootstrap interval for the median
   difference (1,000 resamples, seed `20261203`).
5. For binary outcome change, report counts and a Wilson 95% interval; do not
   apply a paired t interval.
6. For categorical outcomes, report a transition table; do not collapse it into
   a t interval.
7. Report action-difference share and candidate-mechanism changes descriptively.
8. Report blocked pairs and their reasons. Do not drop blocked pairs silently.
9. Do not pool experiments. Do not select seeds or magnitudes after seeing
   outcomes. Do not report a significance test as if the seeds were a random
   sample from a real population.
10. If run lengths differ, also report a common-horizon final-tension difference
    computed at the last round present in both runs.
11. No multiple-comparison adjustment is claimed because no confirmatory
    hypothesis test is performed.

## 4. Protocol and randomness checks (separate from formal contrasts)

- `EXP-CF-01` protocol checks: all five intervention types; one-shot and
  sustained modes; missing duration; scenario-snapshot equality; prefix
  equality; original-value mismatch; branch-not-run; incomparable branch.
- Null control: a no-intervention branch must reproduce the baseline exactly
  under both stream modes.
- Randomness comparison: `single_shared` versus `actor_round`, paired versus
  independent seeds, and draw-level alignment. Same seed is not treated as
  sufficient evidence of valid common random numbers.
- These checks are not pooled into the formal contrasts.

## 5. Registered deviations

- `DEV-4.6-01`: Phase 4.1 `EXP-CF-02` registered `cuban-1962` and `july-1914`.
  Phase 4.6 explicitly requires frozen synthetic scenarios, so the formal
  experiments use the Phase 4.3 synthetic benchmark library. The seed block and
  stream mode remain those registered for `EXP-CF-02`.
- `DEV-4.6-02`: Phase 4.1 registered two interventions for `EXP-CF-02`; this
  phase registers five, one per implemented intervention type, to satisfy the
  Phase 4.6 coverage requirement. Each is analyzed separately.

## 6. Stop rule

The formal runner executes each registered experiment once over the full seed
block. No intervention magnitude, round, seed, or analysis rule is changed
after formal execution begins. Any later change requires a new version and a
new seed block, and the original result remains recorded.

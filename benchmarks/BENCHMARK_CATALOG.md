# BENCHMARK CATALOG — Phase 4.3

- Benchmark version: `1.0.0-phase4.3`
- Model version: `crisistrace-model/v1`
- Pilot seeds: `1001`, `1002` (PILOT block)
- Status: freeze-candidate until the manifest is generated
- Boundary: synthetic software and model-behavior benchmarks; not historical cases or empirical validation

The catalog contains 12 benchmark IDs represented by 14 scenario
files. `SYN-04` has separate high-trust and low-trust files; `SYN-09` has
separate fast and delayed files. The extra files make the conditions loadable
without hidden overrides.

---

## 1. Scenario benchmarks

| ID | File(s) | Research purpose | Main expected property | Pilot outcome at seeds 1001 / 1002 | Known limitation |
| --- | --- | --- | --- | --- | --- |
| SYN-01 | `SYN-01.json` | Symmetric null reference | Exact parameter symmetry at initialization; no guaranteed trajectory symmetry | 僵持 / 妥协降级 | Symmetric inputs do not imply symmetric stochastic paths |
| SYN-02 | `SYN-02.json` | Capability asymmetry | Capability enters only through security-benefit and cost terms | 僵持 / 妥协降级 | No coercion-success, alliance, or bargaining-leverage mechanism |
| SYN-03 | `SYN-03.json` | Resolve asymmetry | Resolve enters only through the credibility term | 僵持 / 妥协降级 | Fixed parameter, not a measured or learned resolve |
| SYN-04 high | `SYN-04-high.json` | High-trust contrast | Trust initializes trust state and Beta priors | 妥协降级 / 妥协降级 | Not an empirical trust measure; no dyadic relationship history |
| SYN-04 low | `SYN-04-low.json` | Low-trust contrast | Same structural condition with low initial trust | 僵持 / 妥协降级 | Outcome may not differ from the high-trust condition |
| SYN-05 | `SYN-05.json` | Threat-perception feedback | Action–hostility–observation loop is possible | 僵持 / 持续对抗 | No intention or misperception variable; no proof of real threat perception |
| SYN-06 | `SYN-06.json` | Mutual restraint and negotiation | Low-aggression action set and likely tension decline | 妥协降级 / 妥协降级 | No agreement, implementation, or audience-cost mechanism |
| SYN-07 | `SYN-07.json` | Repeated escalation feedback | High-aggression actions and possible early termination | 僵持 / 僵持 | Escalation-favoring parameters do not guarantee escalation across seeds |
| SYN-08 | `SYN-08.json` | Competing mechanisms | Multiple candidates may coexist | 僵持 / 妥协降级 | Coexistence does not adjudicate theories |
| SYN-09 fast | `SYN-09-fast.json` | Same-label/different-path exploration | Fast path can enter a high-tension region | 冲突升级 / 冲突升级 | Same label does not prove equifinality in the world |
| SYN-09 delayed | `SYN-09-delayed.json` | Same-label/different-path exploration | Delayed path may reach a different region | 僵持 / 妥协降级 | The A/B pair did not share a label in the pilot |
| SYN-10 | `SYN-10.json` | Similar trajectory, multiple explanations | Alternatives stay attached; multiple templates may match | 僵持 / 妥协降级 | No causal adjudication between explanations |
| SYN-11 | `SYN-11.json` | Baseline and paired action intervention | Prefix identity at the same seed; post-intervention difference only | Base 僵持; intervention 持续对抗 at seed 1001 | One forced action is not a treatment or causal effect |
| SYN-12 | `SYN-12.json` | Parameter uncertainty and outcome boundary | Outcome label is threshold-dependent | Base 僵持; threshold 40 gives 危机降级 at seed 1001 | Threshold sensitivity is not empirical uncertainty |

The pilot outcomes above are feasibility observations, not confirmatory
results. They are reported with the exact seeds and are not pooled into a
frequency estimate.

---

## 2. Benchmark definitions

### SYN-01 — symmetric actor interaction

- Actors: two structurally identical actors.
- Action set: concession, negotiation, signal, coalition, limited escalation, full escalation.
- Parameters: capability 0.60, resolve 0.60, risk tolerance 0.40, trust 0.50, stance 60.
- Initial tension: 30; initial cooperation: 0.50.
- Expected properties: exact parameter symmetry; no guaranteed trajectory symmetry; no outcome tendency.

### SYN-02 — capability asymmetry

- Actors: high capability 0.90 versus low capability 0.30.
- Everything else held equal.
- Expected properties: capability appears only in the specified score terms; the outcome label is not computed from capability.

### SYN-03 — resolve asymmetry

- Actors: high resolve 0.90 versus low resolve 0.25.
- Expected properties: resolve affects the credibility term; no guaranteed asymmetric outcome.

### SYN-04 — high-trust and low-trust contrast

- High condition: initial trust 0.80, initial tension 22.
- Low condition: initial trust 0.15, initial tension 48.
- Expected properties: trust initializes both the trust state and Beta priors; trust is not an empirical relationship measure.

### SYN-05 — threat-perception feedback

- Actors: low initial trust 0.10 and elevated initial tension 65.
- Expected properties: observed threat is the maximum Beta hostility belief over opponents; a feedback loop is possible but not guaranteed; no misperception is claimed.

### SYN-06 — mutual restraint and negotiation

- Action set: concession, negotiation, delay, legal action, coalition; no signal or escalation actions.
- Expected properties: only low-aggression actions are available; tension decline is likely but not guaranteed; negotiation is an action, not successful bargaining.

### SYN-07 — repeated escalation feedback

- Three actors with high resolve, low trust, and permissive risk tolerance.
- Expected properties: high-aggression actions are available; early termination is a rule, not a finding; repeated escalation is not guaranteed across seeds.

### SYN-08 — competing mechanisms

- One escalation-prone actor plus two restrained actors.
- Expected properties: multiple candidate mechanisms may coexist; coexistence is not evidence for either mechanism.

### SYN-09 — same outcome, different paths

- Fast condition: high resolve, low trust, high temperature, initial tension 72, maximum 6 rounds.
- Delayed condition: moderate resolve and trust, initial tension 48, maximum 12 rounds.
- Expected properties: labels are computed from the full trajectory; same label does not imply same path; the pair is not guaranteed to share a label. In the pilot, the fast condition produced 冲突升级 at both seeds while the delayed condition produced 僵持 and 妥协降级, so the A/B pair did not share a label. The fast condition did produce the same label at different round counts (4 and 6), which is a within-condition path difference, not evidence of real-world equifinality.

### SYN-10 — similar trajectory, multiple explanations

- One escalation-prone actor, one mediator, one restrained actor.
- Expected properties: alternatives remain attached to candidates; the same trace may support more than one template; no causal adjudication.

### SYN-11 — baseline and paired action intervention

- Conditions: `BASE`, `ACTION-R3-FULL` (force alpha to full escalation at round 3), and `NULL-INITIAL-PARAMETER` (record an identical initial-parameter intervention).
- Expected properties: pre-intervention prefix identical at the same seed; post-intervention differences are model-internal; the null condition should leave the trajectory unchanged.

### SYN-12 — parameter uncertainty and outcome boundary

- Conditions: base initial tension 32; initial tension 31 and 33; crisis-de-escalation final-tension thresholds 31, 33, 38, and 40.
- Expected properties: labels are threshold-dependent; small initial differences can change paths; threshold sensitivity is not empirical uncertainty.
- Pilot observation: at seed 1001 the base path ended at final tension 38.68 and was labeled 僵持 under threshold 32; the same path was labeled 危机降级 when the threshold was 40. This is a direct demonstration of threshold dependence.

---

## 3. Manual event traces

All files in `event_traces/` are manually constructed test data. They are not
simulation runs and must not be described as historical or empirical evidence.

| Trace | Defect / purpose | Integrity check | Pilot matcher result | Label status |
| --- | --- | --- | --- | --- |
| `complete.json` | Complete two-round escalation path | Pass | `MECH-THREAT-ESCALATION: matched` | Construction label |
| `missing-decision.json` | One Decision event removed | Fail (missing expected Decision) | `MECH-THREAT-ESCALATION: matched` | Construction label; matcher does not detect the missing event |
| `wrong-order.json` | Decision and Action sequence exchanged | Pass (sequences remain increasing) | `MECH-THREAT-ESCALATION: partial` | Construction label |
| `duplicate-event.json` | Duplicate `event_id` | Fail | `MECH-THREAT-ESCALATION: matched` | Construction label |
| `invalid-reference.json` | Parent event does not exist | Fail | `MECH-THREAT-ESCALATION: matched` | Construction label |
| `state-inconsistent.json` | `state_delta` does not equal post minus pre | Fail | `MECH-THREAT-ESCALATION: matched` | Construction label |
| `overlapping-mechanisms.json` | Escalation episode followed by restraint episode | Pass | Threat escalation matched; mutual concession matched; trust-negotiation partial | Construction label |
| `outcome-only.json` | Termination only, no intermediate mechanism events | Pass | No candidates | Negative control |

The labels in `event_traces/labels.json` were written from the construction
requirements, not from matcher output. They are benchmark-author labels, not
independent human inter-coder labels. The missing-Decision case shows the
limits of template matching: the integrity checker detects the missing event,
but the threat-escalation template's order rule filters missing events out of
the sequence and still returns a full match.

---

## 4. Controls

| Control | Type | Reference | Purpose |
| --- | --- | --- | --- |
| `CTRL-POSITIVE-01` | Positive | `event_traces/complete.json` | Complete trace should pass integrity and support threat escalation |
| `CTRL-NEGATIVE-01` | Negative | `event_traces/outcome-only.json` | No intermediate events should yield no mechanism candidate |
| `CTRL-NULL-01` | Null intervention | `SYN-11` `NULL-INITIAL-PARAMETER` | No-op intervention should not change the trajectory |
| `CTRL-BOUNDARY-01` | Boundary | `SYN-12` threshold variants | Demonstrate threshold dependence |
| `CTRL-ADVERSARIAL-01` | Adversarial | Missing, wrong-order, duplicate, invalid-reference, state-inconsistent traces | Integrity checks should detect constructed defects |

The controls do not establish general tamper resistance. Detection of these
constructed defects is not a claim that all malformed inputs will be caught.

---

## 5. What the catalog does not establish

- No scenario is a historical case.
- No parameter is a measurement of a real decision maker.
- No pilot outcome is a formal result.
- No mechanism candidate is an empirical causal mechanism.
- No label is a prediction, equilibrium, or real-world probability.
- No threshold sensitivity result is an empirical uncertainty interval.
- No claim is made about signaling, audience costs, alliance commitments, or
  targeted interaction because those mechanisms are not implemented.

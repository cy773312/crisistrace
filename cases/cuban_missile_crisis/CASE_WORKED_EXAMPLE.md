# CASE WORKED EXAMPLE — Cuban Missile Crisis, 16–28 October 1962

- Phase: 4.8B
- Date: 2026-12-03
- Status: **complete minimal worked example; not validation, prediction, or independent historical research**
- Model: `crisistrace-model/v1` (frozen; no model change)
- Protocol: `CASE_PROTOCOL.md`
- Evidence draft: `EVIDENCE_DRAFT.md`
- Source register: `SOURCE_REGISTER.csv`
- Research package: `case_demo.json`, `case_record.json`
- Reproduction: `run-case-demo.mjs`, `capture-screenshots.mjs`
- Screenshots: `figures/case_cuban/01_scenario.png` … `05_bayesian_case.png`

---

## 1. What this example does

This example runs the full CrisisTrace workflow on the Cuban Missile Crisis:

Research Design → Hypotheses → Simulation → Trace Review → Candidate Mechanisms → Historical Evidence → Bayesian Evaluation → Counterfactual Comparison → Export.

It shows how the workbench helps a researcher organize competing explanations, inspect a model-generated trajectory, review candidate mechanisms, code historical evidence, evaluate one bounded Bayesian proposition, and perform a model-internal paired comparison. It does not show that the model explains the crisis, predicts its outcome, or identifies a real-world causal effect.

The case is a **bounded historical worked example**. The historical outcome is known to the researcher, so the exercise is not a blind test.

---

## 2. Simulation design and result

### 2.1 Pre-specified design

- Scenario: the built-in `cuban-1962` scenario (United States, Soviet Union, Cuba; 10-round limit; six enabled actions).
- Seed block: **31001–31020** (20 seeds), fixed before viewing results.
- Stream mode: `single_shared`, the browser interface's default. This is order-dependent; it is disclosed rather than treated as the formal experimental stream.
- Representative-run rule: **the run whose final tension is closest to the lower median of the 20-run block; ties by lowest seed.**
- No run was deleted. The full distribution is reported.

### 2.2 Outcome distribution

| Outcome label | Count |
| --- | ---: |
| Stalemate | 10 |
| Asymmetric compromise | 4 |
| Conflict escalation | 4 |
| Sustained confrontation | 2 |
| Compromise de-escalation | 0 |

The model does not reproduce the historical label (`compromise de-escalation`) in this block. That is a model-internal observation, not a historical finding and not a validation failure: the model is not a reconstruction of the case.

### 2.3 Selected run

- Seed: **31004**
- Outcome: **Stalemate**
- Final tension: **65.88**
- Peak tension: **90.98**
- Rounds: 10
- Events: 150
- Historical label in the scenario: compromise de-escalation
- Match with historical label: **no**

The selected run is the lower-median run of the block. Its selection is mechanical and disclosed; it was not chosen because it supports a preferred explanation.

---

## 3. Candidate mechanisms

The deterministic matcher returned **10 candidates** for the selected run: 3 `matched` and 7 `partial`. No candidate was excluded. No candidate was confirmed by the researcher; all remain `automatically_suggested`.

| Template | Candidates |
| --- | ---: |
| Threat perception–action escalation feedback | 3 |
| Deterrence signal–restraint | 3 |
| Mutual concession–crisis de-escalation | 2 |
| Trust change–negotiation | 2 |
| Incomplete-information escalation | 0 |

The candidates are model-internal consistency objects. A `matched` candidate means that the event sequence satisfies the template's conditions; it does not mean that the mechanism operated in 1962. The interface displays the boundary text and the missing empirical evidence for each candidate.

This is the central demonstration: the simulation can generate candidate pathways, but the historical mechanism claims require independent evidence. The model cannot represent private assurances, alliance politics, domestic politics, or organizational routines.

---

## 4. Historical evidence

Ten documents are available (S01–S07, S10, S11, S13); S08 and S09 remain unread; S12 failed access. The full coding table is in `EVIDENCE_DRAFT.md`.

The qualitative reading is a **combined H1 + H2 account with an H3 escalation-risk component**:

- H1 (coercive pressure and compellence): the public quarantine, military preparations, and invasion planning are consistent with pressure on Soviet leaders, but the documents do not show that pressure alone caused the withdrawal.
- H2 (reciprocal restraint and negotiated reassurance): Kennedy's October 27 reply offered UN-observed removal, quarantine relief, and a no-invasion assurance; Khrushchev's October 28 message connected the dismantling order to the U.S. assurance; Dobrynin's cable reports a private assurance on Turkey with a four-to-five-month horizon.
- H3 (domestic, organizational, and alliance constraints): Castro's letter and the U-2 shootdown point to client pressure and uncontrolled escalation risk. The model cannot represent these mechanisms; they must be assessed from historical evidence.

The private-assurance evidence is a single backchannel group (S05, S07, S13) and is not multiplied as independent observations. S05 is a retrospective memoir reproduction; S13 is a contemporaneous Soviet cable in English translation. Neither is a neutral transcript.

No hypothesis is declared true. The documents are compatible with a combined account, but they do not identify the weights or prove necessity.

---

## 5. Bayesian demonstration

### 5.1 Proposition

> **H:** Negotiated assurances made a material causal contribution to Soviet acceptance of the crisis settlement.
>
> **¬H:** Negotiated assurances made no material causal contribution to Soviet acceptance.

This is a bounded binary proposition. It does not deny that coercive pressure also operated, and it does not force H1/H2/H3 into a normalized posterior.

### 5.2 Illustrative values

All values are **proposed illustrative judgments**, not researcher-final estimates.

- Prior P(H) = 0.5.
- P(E | H) = 0.80.
- P(E | ¬H) = 0.35.
- LR = 0.80 / 0.35 = **2.286**.
- Posterior P(H | E) = **0.696** (69.6%).
- Posterior P(¬H | E) = **0.304** (30.4%).

The evidence item is the settlement record: the public offer, the Soviet acceptance statement, and the private cable. It is a dependent package, not three independent observations.

### 5.3 Sensitivity

One-factor ranges: P(E|H) from 0.65 to 0.90; P(E|¬H) from 0.25 to 0.50. The posterior ranges from **0.565 to 0.783**. The direction does not reverse within this range, but the magnitude is sensitive to the judgments. This is a display of judgment dependence, not a confidence interval.

### 5.4 Epistemic isolation

The isolation audit was run on a mixed list containing the empirical settlement item and a simulated event. It returned two errors:

- the simulated item's epistemic source is `SIMULATED_EVENT`, which cannot enter an empirical update;
- the simulated item is derived from a simulation and cannot serve as independent empirical evidence.

The conversion function `从模拟事件创建经验证据` returned `ok: false` for a simulated event. This is the software-level demonstration that the workflow does not turn model output into historical evidence.

---

## 6. Model-internal counterfactual

### 6.1 Intervention

- Type: `DYNAMIC_STATE`.
- Round: 2.
- Target: U.S. trust state.
- Change: baseline value → 0.70, one-shot.
- Same seed as baseline: 31004.
- Stream: `single_shared`.

The intervention is a crude proxy for a reassurance-like reduction in perceived hostility. It is **not** a private assurance, a diplomatic signal, or a measured historical trust change. The model has no assurance mechanism.

### 6.2 Result

| Metric | Baseline | Branch | Difference |
| --- | ---: | ---: | ---: |
| Final tension | 65.88 | 63.95 | **−1.93** |
| Outcome | Stalemate | Stalemate | unchanged |
| Action difference share | — | — | 6.67% |
| Comparable | — | — | yes |
| Blocked pairs | — | — | 0 |

The branch produced a small reduction in final tension and a 6.67% action difference, without changing the outcome label. The pre-intervention path is consistent by construction; the comparison passed the comparability checks.

This is a **model-internal paired contrast**, not a historical counterfactual or a policy effect. It does not show that reassurance would have changed the historical outcome. It shows only that, in this model and seed, a trust-state change propagated weakly. The comparison was executed through the same `运行基准` / `运行分支` engine functions used by the interface; it is not a separate implementation.

---

## 7. What the example demonstrates

1. A researcher can state a question, competing explanations, and scope conditions in one record.
2. A simulation run can be inspected at the level of decisions, probabilities, and event traces.
3. Candidate mechanisms can be generated and reviewed without being mistaken for evidence.
4. Historical evidence can be coded with source classes and dependence groups.
5. A bounded Bayesian update can be computed, with sensitivity and explicit judgment labels.
6. Simulated events are blocked from empirical updating.
7. A paired counterfactual can be executed and reported with the correct boundary language.
8. The full record can be exported and re-imported.

What it does not demonstrate:

- that the model explains the Cuban Missile Crisis;
- that any hypothesis is true;
- that the Bayesian posterior is an empirical probability;
- that the counterfactual is a historical causal effect;
- that the source set is complete or balanced;
- that the candidate mechanisms are real mechanisms.

---

## 8. Reproduction

```bash
cd <repo-root>/pro
node cases/cuban_missile_crisis/run-case-demo.mjs
# optional screenshots (requires a running dev server)
npm run dev -- --port 5173
node cases/cuban_missile_crisis/capture-screenshots.mjs
```

Outputs:

- `case_demo.json` — full worked-example record, including the 20-run block, selected run, candidates, counterfactual, Bayesian demo, isolation audit, and hashes.
- `case_record.json` — canonical CrisisTrace research record suitable for import into the interface.
- `figures/case_cuban/01_scenario.png` — scenario and research question.
- `figures/case_cuban/02_simulation.png` — selected run (seed 31004).
- `figures/case_cuban/03_mechanism.png` — candidate mechanisms.
- `figures/case_cuban/04_evidence.png` — imported evidence item and hypothesis priors.
- `figures/case_cuban/05_bayesian_case.png` — binary Bayesian comparison (69.6% / 30.4%).

The screenshots are from the actual running application after importing the case record. They are not mockups.

---

## 9. Limitations

- The source set is U.S.-heavy; Soviet and Cuban materials are translated and limited.
- S08 and S09 (early ExComm discussions) remain unread; S12 failed access.
- The private-assurance evidence is contested and depends on a retrospective memoir and a translated cable.
- The Bayesian values are illustrative, not researcher-final.
- The model cannot represent private assurances, alliance politics, domestic politics, or organizational routines.
- The selected run does not match the historical outcome label; the model is not a reconstruction.
- `single_shared` is order-dependent; the result is not the formal experimental stream.
- The counterfactual is a crude trust proxy, not a historical intervention.
- No external peer review has been conducted.

These limitations are part of the example, not defects to be hidden.

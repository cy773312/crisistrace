# SCIENTIFIC ACCEPTANCE REPORT — Phase 3.11

> **Historical v1 document (2026-12-02).** The current `v2.0.0-prng` candidate
> status, limitations, and verification results are in `README.md`,
> `phase8/PACKAGE_MANIFEST.md`, and the JCSS manuscript. This file is retained
> as the Phase 3.11 v1 audit record.

- Date: 2026-12-02
- Scope: CrisisTrace `pro/`, Phase 3.0–3.10 outputs
- Baseline: tag `baseline-2026-12-02`
- Reviewed source: `b389556`, plus Phase 3.11 remediation in the working tree
- Decision: **PASS WITH CONDITIONS for a Research Core release candidate**
- Developer decision (2026-12-02): **conditional acceptance formally accepted**;
  Research Core v1.0 accepted as a **research-experiment candidate**, not as an
  empirically validated, externally peer-reviewed, or academically certified
  model. Phase 4.0 hardening authorized; Phase 4.1+ not yet authorized.
- Not approved: empirical validation claim, external peer-review claim, AAMAS
  technical paper, or a claim of academic certification

---

## 1. What was reviewed

Seven independent reviews were commissioned:

| Review | Lens | Report |
| --- | --- | --- |
| A | International Relations theory | `review/phase311/A_IR_THEORY.md` |
| B | Mathematical models | `review/phase311/B_MATHEMATICS.md` |
| C | Multi-agent systems / ABM | `review/phase311/C_MULTI_AGENT_SYSTEMS.md` |
| D | Bayesian statistics and causal inference | `review/phase311/D_BAYES_CAUSAL.md` |
| E | Research software engineering | `review/phase311/E_SOFTWARE_ENGINEERING.md` |
| F | Reproducibility | `review/phase311/F_REPRODUCIBILITY.md` |
| G | Academic innovation and contribution | `review/phase311/G_INNOVATION.md` |

The reviews were performed by AI subagents inside this project. They are
**internal technical reviews**, not external peer review, not independent
human methodological review, and not evidence of publication acceptance.

The reviewers inspected real source, documents, and tests. Where they ran
probes, the findings are reproducible from the cited files.

---

## 2. Initial review verdicts

| Review | Initial verdict |
| --- | --- |
| A IR theory | PASS WITH CONDITIONS |
| B Mathematics | REQUEST CHANGES |
| C MAS | CONDITIONAL PASS as tool / NOT READY as MAS theory contribution |
| D Bayesian/causal | REQUEST CHANGES |
| E Software engineering | REQUEST CHANGES |
| F Reproducibility | REQUEST CHANGES |
| G Innovation | Not paper-ready; strongest contribution is engineering/workflow integration |

The common conclusion was that the core equations and the honest-boundary
design are sound, but the counterfactual, Bayesian-normalization, replay, and
bundle-validation paths had defects that could produce false scientific
claims.

---

## 3. P0 findings and remediation

| # | P0 finding | Source | Status | Evidence |
| ---: | --- | --- | --- | --- |
| 1 | `one_shot` ACTION/RULE/INFORMATION was applied for the rest of the run when duration was omitted | B C-1 | **Fixed** | One-shot duration forced to 1; branch test asserts `t*+1` is unforced |
| 2 | “Same scenario” comparison checked only `scenario_id`, not scenario content | B C-2 | **Fixed** | Non-initial comparisons hash baseline and branch scenario snapshots; regression test |
| 3 | Invalid hypothesis relation/priors/likelihood strings were coerced to MEE/0, producing a normalized posterior | D C1 | **Fixed** | Invalid inputs preserved as `null`/`unspecified`; audit blocks; regression test |
| 4 | Conflicting joint likelihoods in one dependency group were silently resolved by array order | D C2 | **Fixed** | Conflicting values block the joint likelihood; order regression test |
| 5 | Counterfactual replay returned `exact` when the branch did not run or was not comparable | D C4 / F | **Fixed** | Missing record/comparability now returns `not_reproducible` or `divergent`; invalid-action test |
| 6 | Replay `exact` ignored actions and the event trace | E P0-2 / F | **Fixed** | Replay hashes action fields and event trace; tests for deleted events, changed probability, fabricated type |
| 7 | Opening the Counterfactual tab with no baseline published an invalid artifact and blocked bundle export | E P0-1 | **Fixed** | Empty panel artifact normalizes to `null`; regression test |
| 8 | Import accepted bundles missing required metadata; tampered artifacts passed | F P0-3/4 | **Fixed** | Required sections, study/scenario fingerprints, run match, and artifact hashes are verified; tests |
| 9 | A realistic 4.1 MB bundle exceeded the 4 MB import limit | E/F | **Fixed** | Import limit raised to 20 MB; 4.5 MB import regression test |
| 10 | Uniform-parameter decomposition anchored at scenario value, not design center | D I4 | **Fixed** | Uniform fixed baseline uses `(lower+upper)/2`; test updated |
| 11 | Calibration zero target used a 1e-9 relative-error denominator, making tolerance unreachable | B/D | **Fixed** | Denominator includes target tolerance; regression path |
| 12 | Sobol/Morris accepted correlated designs | B I-2 | **Fixed** | Correlation rejected in feasibility, run, and Morris paths |
| 13 | Paired intervals used 1.96 for n=2 | B I-4 | **Fixed** | Uses t critical values; interval explanation updated |
| 14 | Restricted evidence redacted only the excerpt, leaving summary/notes | F | **Fixed** | Summary, interpretation, and notes redacted in export |
| 15 | Python reference outcome classifier used action labels instead of aggression thresholds | B I-1 | **Fixed** | Reference classifier uses the action-aggression map; 21 tests pass |
| 16 | CI ran from repository root and failed the schema-relative tests | E P1 | **Fixed in workflow** | `pro/` working directory and Python tests added; GitHub Actions not executed here |

All fixes are covered by the current test suite or by the cited validation
scripts. The fixes have **not** been re-reviewed by the same independent
reviewers; they are internal remediations.

---

## 4. Important findings left as accepted limitations

These are not silently treated as fixed:

| Finding | Status |
| --- | --- |
| No package manifest inside `pro/`; build/test uses root `node_modules` | Open P1; release folder records environment |
| Engine does not validate actor parameters; direct API can record unclamped values | Open P1; UI/import normalize |
| Session autosave near 3 MB for large integrated states | Open P1; bundle download works |
| ODD-style model description incomplete | Open P1 |
| No browser E2E, cross-browser, coverage, or AJV validator | Open P1/P2 |
| UI-created evidence defaults to `EMPIRICAL_EVIDENCE`; source class is a researcher assertion | Open limitation |
| Simulation outcome can fill the Bayesian observation as a demo with a warning | Open limitation |
| Legacy `顺序更新` can multiply declared-dependent evidence; strict layer blocks | Open legacy limitation |
| Legacy Monte Carlo shares base seed domains and uses normal-then-clamp | Open legacy limitation |
| Default `single_shared` stream makes the fixed-seed path actor-order dependent | Open, documented; `actor_round` option |
| RNG is a 32-bit xorshift variant, not canonical xorshift32 | Open, documented; changing it would break frozen trajectories |
| `target_id` null, static stance, interest-sum only, two active roles, unwired signal helper | Open modeling limitations |
| No empirical calibration, posterior, measurement model, or external review | Open, out of current data scope |
| MCMC/calibration are synthetic/target-based, not empirical | Open |
| Bundle replay cannot replay legacy MC, paired details, decomposition, stability, local, Morris, Sobol, MCMC, calibration | Marked `not_reproducible` with `unverified_artifacts`; not falsely exact |
| No external statistical/methodological review | Open |

---

## 5. Review-specific conclusions

### A — IR theory

PASS WITH CONDITIONS. The model is honestly stylized, not a test of any IR
theory. Critical issues were the Beta-Bernoulli misstatement, outcome-to-
mechanism label leakage, and outcome-label semantics. The first two were fixed;
the third is handled by a machine-readable descriptive marker, explicit export
warning, and revised documentation. The model must not claim to test
deterrence, bargaining, prospect theory, alliance politics, or crisis
prediction.

### B — Mathematics

REQUEST CHANGES initially. Core equations matched the specification; one-shot
intervention and scenario-identity defects were critical and are fixed.
Remaining mathematical caveats: legacy MC seed overlap, shared-stream order
dependence, non-canonical RNG, and incomplete equation mapping for the newer
uncertainty estimators. These are documented, not hidden.

### C — Multi-agent systems

CONDITIONAL PASS as a reproducible multi-actor ABM tool; NOT READY as a
strategic-interaction MAS contribution. Each actor is a myopic utility-based
logit chooser with adaptive beliefs; actions are broadcast; there is no
equilibrium, learning, directed targeting, or demonstrated emergence. Dyad
trust is tracking-only. Several fields are static or display-only. The final
model specification states these limits.

### D — Bayesian and causal inference

REQUEST CHANGES initially. Bayes arithmetic is sound on valid inputs. Invalid
normalization, conflicting joint likelihoods, initial-parameter baseline
override, and false counterfactual replay were fixed. The layer remains a
researcher-coded Bayesian evidence-evaluation workflow, not empirical
identification or a causal engine. Monte Carlo outputs are model-internal.

### E — Software engineering

REQUEST CHANGES initially. The empty-counterfactual export blocker and false
replay were P0 and are fixed. The project remains a local static app with no
backend, no automatic LLM, and only React at runtime. Open engineering limits:
no `pro/package.json`, no lint/typecheck, no AJV, large-bundle performance,
session size, and CI not executed here.

### F — Reproducibility

REQUEST CHANGES initially. The replay classifier could falsely return `exact`;
the import validator was too permissive; artifacts could be omitted from the
report. These are fixed or explicitly marked. Same-engine local replay is
supported; cross-platform bit-for-bit reproduction is not promised. External
reproduction has not been performed.

### G — Innovation

The strongest defensible contribution is **engineering integration plus a
methodological workflow**, with unusually explicit epistemic hygiene. The
project does not establish a new theory, algorithm, measurement model, or
empirical finding. Novelty relative to prior tools is unconfirmed because the
literature scan is a positioning sample, not a systematic review.

---

## 6. Test evidence

| Item | Result |
| --- | --- |
| Current test files | 78 |
| Current tests | 762 |
| Passed | 762 |
| Failed | 0 |
| Skipped/todo | 0 |
| Baseline CrisisTrace tests | 15 files / 166 tests, all pass |
| Python reference tests | 21/21 pass |
| Production build | succeeds |
| Baseline/current trajectories | 2 scenarios × 3 seeds identical |
| Baseline/current Monte Carlo n=200 | identical |

Full detail: `TEST_EXECUTION_REPORT.md`, `results/phase311/`.

No coverage percentage is claimed. No browser E2E, cross-browser test, AJV
validation, external review, or empirical validation was executed.

---

## 7. Acceptance decision

**The Research Core release candidate is accepted for freeze as a research
software version. The developer formally accepted this conditional acceptance
on 2026-12-02 and authorized Phase 4.0 hardening. The release is an experiment
candidate, not an empirically validated or externally reviewed model.**

The condition is not “the science is proven.” The condition is:

1. the release is internally consistent and testable;
2. its limitations are stated where they matter;
3. no module is presented as more than it is;
4. Phase 4 experiments use the frozen version;
5. external review and empirical work remain outstanding.

**Not accepted as:**

- a validated empirical model;
- a causal-identification method;
- a new theory or algorithm;
- a peer-reviewed contribution;
- an AAMAS-ready technical paper.

---

## 8. Required developer decisions

1. ~~Accept or reject this conditional acceptance.~~ **Accepted 2026-12-02.**
2. ~~Accept the listed P1 limitations, especially the missing `pro/package.json`.~~
   **Accepted for Phase 4.0; packaging hardened.**
3. ~~Authorize Phase 4 or keep Phase 3 frozen.~~ **Phase 4 authorized; Phase
   4.0 executed; Phase 4.1+ awaits separate authorization.**
4. Decide whether to invest further in cross-platform/CI hardening before
   external review. **Partly addressed in Phase 4.0; remote CI and Firefox
   remain open.**
5. Decide the first external reviewer(s) and whether any payment is involved.
   **Still open.**

---

## 9. Final statement

CrisisTrace Phase 3.0–3.10 has produced a substantial, honest research-software
prototype with a coherent workflow and unusually explicit boundaries. The
Phase 3.11 reviews found real defects; the concrete P0s have been fixed and
regression-tested. The remaining issues are documented limitations, not
grounds for claiming success. The release should be frozen and externally
reviewed before any paper or empirical claim is made.

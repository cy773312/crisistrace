# REMAINING LIMITATIONS — Research Core v1.0

> **Historical v1 document (2026-12-02).** The current `v2.0.0-prng` limitations
> are in `README.md` and `phase8/PACKAGE_MANIFEST.md`. This file is retained as
> the v1 audit record; it does not describe the v2 PRNG migration.

- Date: 2026-12-02
- Baseline for comparison: `baseline-2026-12-02`
- Reviewed source: `b389556` plus Phase 3.11 remediation
- Rule: a limitation is not a plan; if it is listed here, it is still true

---

## P0 — release-blocking, unresolved

None of the P0 findings from the seven Phase 3.11 reviews remain unresolved in
the tested paths. The fixed items are recorded in
`SCIENTIFIC_ACCEPTANCE_REPORT.md` §3 and covered by regression tests.

This does **not** mean the release has external approval. It means no known P0
defect reproduces in the current test suite.

---

## Phase 4.0 status note (2026-12-02)

The developer accepted the Phase 3.11 conditional acceptance and authorized
Phase 4.0 hardening. The table below records the Phase 3.11 state. Current
status, evidence, and experiment impact are in
`phase4/P1_TRIAGE_MATRIX.csv`.

Closed or mitigated in Phase 4.0:

- L-P1-01 (package manifest) — closed;
- L-P1-02 (engine input validation) — closed;
- L-P1-06 (JSON Schema validator) — closed for Research Bundle;
- L-P1-22 (isolated source install) — closed;
- L-P1-03 (localStorage limit) — mitigated by filesystem experiment archives;
- L-P1-05 (browser E2E) — partial: Chromium + WebKit; Firefox not completed;
- L-P1-13 (single_shared order dependence) — mitigated by `actor_round` design
  choice, not by changing the RNG;
- L-P1-20 (partial bundle replay) — explicit `not_reproducible` retained;
- L-P1-21 (CI) — local equivalent passed; remote CI not run.

Still open: no empirical calibration/measurement model, no external peer
review, no cross-platform bit-for-bit reproduction, no Firefox pass, ODD
incomplete, and the frozen model-scope limits.

---

## P1 — high importance, accepted or requiring developer decision

| ID | Limitation | Impact | Mitigation / decision |
| --- | --- | --- | --- |
| L-P1-01 | `pro/` has no own `package.json`; build/test resolve through repository-root `node_modules` | A source-only `pro/` snapshot is not independently installable | Record root environment; add manifest in a future release-hardening pass |
| L-P1-02 | Engine does not validate actor parameters at `运行推演` entry | Direct API can record unclamped values the score did not use | UI/import normalize; direct API is not the public workflow |
| L-P1-03 | Integrated state can approach the 3 MB localStorage autosave limit | A large run/experiment may not autosave | Bundle download remains available; session limit is explicit |
| L-P1-04 | ODD-style model description is not a complete appendix | External ABM readers lack a single standard description | Use `FINAL_MODEL_SPECIFICATION.md`; complete ODD later |
| L-P1-05 | No browser E2E, cross-browser, visual regression, or coverage tool | UI and platform regressions can escape | Node/jsdom tests only; not a browser validation |
| L-P1-06 | No full JSON Schema validator (AJV) | Runtime validation is hand-written | Schema is documentary; import validator is tested |
| L-P1-07 | No external methodological/statistical review | Claims lack independent scrutiny | Required before paper submission |
| L-P1-08 | No empirical data, measurement model, calibration, or posterior | Cannot support empirical validity | Out of current data scope |
| L-P1-09 | UI-created evidence defaults to `EMPIRICAL_EVIDENCE`; source class is researcher assertion | A user can mislabel evidence | Explicit UI note; audit checks flags, not truth |
| L-P1-10 | Simulation outcome can fill the Bayesian observation as a demo | Residual circularity risk | Adapter warning; observation source recorded |
| L-P1-11 | Legacy `顺序更新` can multiply declared-dependent evidence | Legacy display/export can overstate evidence | Strict layer blocks; legacy warning remains |
| L-P1-12 | Legacy Monte Carlo uses normal-then-clamp, independent jitter, and overlapping base seed domains | Not the statistically preferred estimator | New `src/monte_carlo/` is preferred; legacy labelled |
| L-P1-13 | Default `single_shared` stream makes fixed-seed paths actor-order dependent | Reordering actors changes a trajectory | `actor_round` option; order recorded |
| L-P1-14 | RNG is a non-canonical xorshift variant | No claim of standard period/quality | Documented; changing it would break frozen trajectories |
| L-P1-15 | Counterfactual outcome metrics are not truncated to a common horizon | Round-count differences can affect comparisons | Use common-horizon checks in Phase 4; documented |
| L-P1-16 | Paired intervals assume exchangeability of the seed lattice | Not a real-world confidence interval | Model-internal interpretation; t interval now used |
| L-P1-17 | Decomposition is descriptive, not an additive variance decomposition | Components are not shares | Labelled in output and docs |
| L-P1-18 | Calibration targets are researcher-supplied; provenance not enforced | Circular targets remain possible | Module refuses to invent targets; Phase 4 pre-registration |
| L-P1-19 | MCMC is a generic engine with synthetic diagnosis only | No empirical posterior | `MCMC_NOT_REQUIRED` default; no empirical claim |
| L-P1-20 | Bundles cannot replay every artifact (legacy MC, paired details, decomposition, stability, local, Morris, Sobol, MCMC, calibration) | Overall report is `not_reproducible` when these are present | Explicit `unverified_artifacts`; never silently exact |
| L-P1-21 | CI workflow corrected but not executed on GitHub in this session | CI pass is unverified | Local test/build pass; CI run pending |
| L-P1-22 | No dedicated `pro/` source tarball/install test | Source release depends on repository context | Release folder records commit and environment |

---

## P2 — useful but non-blocking

| ID | Limitation | Impact |
| --- | --- | --- |
| L-P2-01 | Export panel rebuilds/hashes the full bundle on render | Large states can make typing in notes slow |
| L-P2-02 | Event trace stores decision context multiple times | Record size grows |
| L-P2-03 | Interaction matrix is pre-update and descriptive | Not a behavioural mechanism |
| L-P2-04 | Legacy sensitivity and new sensitivity stacks coexist | User may confuse which was run |
| L-P2-05 | `累计效用` is accumulated but unused | Dead state |
| L-P2-06 | `解释信号` is tested but not wired into the live loop | No misperception in simulation |
| L-P2-07 | Action `目标对象` is metadata; actions are broadcast | No directed interaction |
| L-P2-08 | Stance is static; interest composition is not used | Heterogeneity thinner than labels suggest |
| L-P2-09 | Only mediator/ally roles affect weights | Most roles are labels |
| L-P2-10 | Outcome labels are threshold partitions | Names can overstate semantics |
| L-P2-11 | No ODD appendix | External model description incomplete |
| L-P2-12 | No lint/typecheck | Code quality relies on tests/review |
| L-P2-13 | Third-party license file lists inherited unused packages | Cleanup needed before public release |

---

## P3 — future research opportunities

- Directed/targeted actions and per-opponent utility.
- Dyadic trust that actually enters decisions (would change the model).
- Conditional strategies, learning, equilibrium, or quantal response.
- Alliance/commitment/audience-cost mechanisms.
- Empirical measurement model for `P(E|H)`.
- Calibration with external targets and out-of-sample validation.
- ODD appendix and external ABM benchmark.
- Richer event schema and streaming export.
- Cross-platform reproducibility study.
- User study of researcher interpretation.

---

## Unverified claims

These must not be written as established:

1. “The workflow improves research transparency/efficiency.” No user study.
2. “Software gates reduce epistemic misuse.” No behavioral study.
3. “Templates outperform conformance checking.” No benchmark.
4. “The strict Bayesian layer adds beyond published BPT guidance.” No head-to-head.
5. “The integration fills a literature gap.” No systematic review.
6. “The model is calibrated/validated against history.” No empirical calibration.
7. “Counterfactual differences are causal effects.” No identification.
8. “Candidate mechanisms are real mechanisms.” No empirical validation.
9. “The tool outperforms NetLogo/Mesa/GAMA.” No benchmark.
10. “Cross-platform exact reproduction.” Not tested.

---

## Developer decisions required

1. Accept or reject the conditional Research Core acceptance.
2. Accept the P1 table, especially L-P1-01 and L-P1-07.
3. Authorize or postpone Phase 4.
4. Decide whether to fund external review and for which reviewer profile.
5. Decide whether to harden packaging/CI before external review.

Until these decisions are recorded, the release remains a **candidate**, not an
approved final product.

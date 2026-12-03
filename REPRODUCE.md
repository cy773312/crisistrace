# Reproducing CrisisTrace

> **Reproduction guide for the open research core.** The code is licensed under
> Apache-2.0 and original documentation/data under CC BY 4.0. The public repository
> URL and Zenodo DOI are pending. The v1 model and results are archived separately
> and are not mixed with v2.

This document explains how to rebuild, test, and reproduce the `pro/` research software. It does not claim that simulation results are empirical findings.

## 1. Requirements

- Node.js 20.19 or newer
- npm 10 or newer
- Git
- A modern browser (Chromium recommended)

`pro/` has its own `package.json` and `package-lock.json`. The repository root contains an older, unrelated project and is not used by the CrisisTrace application.

## 2. Clean install

From `pro/`:

```bash
npm ci
```

## 3. Tests

```bash
npm test                    # JavaScript unit, integration, and schema tests
npm run test:python         # independent Python reference calculations
npm run test:e2e:chromium   # browser workflow in Chromium
```

The browser tests cover simulation → mechanism → evidence → Bayesian evaluation → counterfactual → Monte Carlo → research-bundle export and import, plus a v2 model-version check that runs Cuban seed 31016 and observes the paper's selected run. The suite must be run from `pro/` because the schema tests resolve `./schemas/...` relative to the working directory.

The verified candidate baseline is **89 JavaScript test files, 850 tests, 0 failures**, **21 Python tests**, and passing Chromium workflow and v2 UI checks. Test counts can change only when tests are added or removed deliberately; record the change in `CHANGELOG.md` and the test-baseline document (`TEST_BASELINE.md`; package: `docs/history/TEST_BASELINE.md`).

## 4. Build

```bash
npm run build               # static site in dist-standalone/
npm run build:standalone    # single offline file: CrisisTrace.html
```

The standalone build uses `dist-standalone/assets/`, so `npm run build` must run first. `CrisisTrace.html` can be opened directly without a server.

## 5. Run locally

```bash
npm run dev
```

Open <http://127.0.0.1:5174>. No backend, account, cloud database, analytics, or automatic LLM call is used.

## 6. Representative run

Run under v2:

```bash
CRISISTRACE_MODEL_VERSION=v2.0.0-prng node scripts/run-experiment.mjs \
  --scenario cuban-1962 --seed 22 --experiment-id repro-cuban-22 \
  --out experiments/runs/repro-cuban-22
```

- Scenario: Cuban Missile Crisis (1962)
- Seed: `22`
- Expected outcome label: `妥协降级` (Negotiated de-escalation)
- Final tension: `25.61`
- Peak tension: `82.63`
- Rounds: `10`

The same scenario, parameters, and seed must produce the same numeric trajectory. This is a reproducibility check, not a historical validation.

## 7. Cuban worked example

```bash
CRISISTRACE_MODEL_VERSION=v2.0.0-prng node cases/cuban_missile_crisis/run-case-demo.mjs
```

Expected selected run:

- seed `31016`
- outcome label `不对称妥协` (Asymmetric compromise)
- final tension `57.92`
- peak tension `83.70`
- 10 rounds
- 12 candidate mechanisms: 5 matched, 7 partial

The 20-run block is `31001`–`31020` with `single_shared`. The representative rule is the run whose final tension is closest to the lower median, with ties by lowest seed. The selected run does **not** match the historical outcome label; that mismatch is retained.

The script writes `case_demo.json` and `case_record.json` at the case root and, when run through `./run.sh case`, copies them to `cases/cuban_missile_crisis/v2/`. Both files are v2. The v1 case record is archived separately and is not shipped in this package. This is a reproduction, not a new experiment.

## 8. Reproducibility metadata in exports

`src/logic/exportRecord.js` writes the following into `元数据`:

- `版本`: application version (`2.0.0-prng`)
- `commit`: short Git commit at build time
- `构建时间`: build timestamp
- `内容哈希算法`: `SHA-256`
- `内容哈希`: SHA-256 of the simulation record

The simulation record also carries `模型版本` (`crisistrace-model/v2.0.0-prng` for this release) and per-event `model_version` fields.

The hash identifies the exported record content. It is not a signature, a security mechanism, or evidence that the model is correct.

## 9. English UI audit

With the development server running:

```bash
npm run audit:english
```

This scans rendered tab text, labels, titles, placeholders, and option text for Chinese characters. Internal schema keys and option values remain Chinese by design and are not user-visible labels.

## 10. What this package does not reproduce

- Historical outcomes or real-world causal mechanisms
- Human expert coding of evidence
- Cross-browser or cross-version bit-for-bit identity
- Any claim of empirical validation

See `docs/MECHANISM_EPISTEMIC_BOUNDARIES.md` for the boundaries of the candidate mechanism module.

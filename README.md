# CrisisTrace Research Core — Open-Source Research Software

**Status: public research-software release `v2.0.0-prng`. Code is Apache-2.0; original documentation and data are CC BY 4.0. Repository: https://github.com/cy773312/crisistrace. A Zenodo DOI will be minted from the `v2.0.0-prng` release; until it exists, cite the repository URL.**

Start with `START_HERE.md` for the one-page map and expected values.

CrisisTrace is an offline, browser-based, human-in-the-loop research workbench for international relations and computational social science. It integrates a multi-actor crisis simulation, a structured event trace, deterministic candidate-mechanism templates, Bayesian process tracing with source isolation, epistemic boundary enforcement, and model-internal counterfactuals.

The system makes no automatic academic judgments. Hypotheses, priors, likelihoods, evidence classifications, mechanism confirmations, and interpretations are entered by the researcher. The software structures, records, recomputes, and exposes those judgments.

## What this package is

- A reproducible research-software release accompanying the JCSS manuscript.
- The v2 model version (`crisistrace-model/v2.0.0-prng`): xoshiro128** output, SplitMix64-derived domain-separated streams, and rerun experiments. The v1 model and results are archived separately; do not mix results across versions.
- Source, tests, experiment scripts, raw and processed results, v2 case materials, model documentation, figures, and reproducibility records.

## What this package is not

- Not a forecasting model.
- Not an empirically validated model or a general theory of crisis.
- Not a claim that simulation outputs are historical evidence.
- Not a claim that counterfactual differences are causal effects.
- Not a peer-reviewed publication; the JCSS manuscript is a separate document.

## Requirements

- Node.js 20.19 or newer
- npm 10 or newer
- A modern browser (Chromium recommended for the UI)

## Quick start

```bash
npm ci
npm test
npm run test:python
npm run build
```

Unified entry:

```bash
./run.sh verify
```

Individual commands:

```bash
./run.sh install      # npm ci
./run.sh test         # 850 JavaScript tests
./run.sh python       # 21 Python reference tests
./run.sh build        # static build
./run.sh case         # Cuban worked example
./run.sh experiment   # representative Cuban seed-22 run
```

## Expected reproduction values

Cuban worked example (`CRISISTRACE_MODEL_VERSION=v2.0.0-prng node cases/cuban_missile_crisis/run-case-demo.mjs`):

- selected seed `31016`
- outcome asymmetric compromise
- final tension `57.92`
- peak tension `83.70`
- 10 rounds
- 12 candidate mechanisms: 5 matched, 7 partial
- representative run does **not** match the historical outcome label; the mismatch is retained

Representative run (`CRISISTRACE_MODEL_VERSION=v2.0.0-prng node scripts/run-experiment.mjs --scenario cuban-1962 --seed 22 ...`):

- outcome negotiated de-escalation
- final tension `25.61`
- peak tension `82.63`
- 10 rounds

These are same-engine, same-model, same-seed reproduction checks, not historical validation.

## Known limitations of the v2 version

- v2 changes both the output PRNG and the stream-allocation/seed-derivation scheme; v1→v2 differences combine both effects. No PRNG-only ablation is claimed.
- Zero observed seed collisions at n = 5,000 and n = 10,000 is finite-sample verification, not a proof of collision impossibility.
- The v1 Sobol analysis is archived as a negative result and is not a main-text ranking.
- The nested variance decomposition uses common random numbers; components are not additive variance shares.
- The mechanism benchmark uses constructed cases and construction-based labels.
- The Cuban case is an illustrative, bounded demonstration; it is not an empirical validation.
- No external researcher has reproduced the full package.

See `docs/history/REMAINING_LIMITATIONS.md`, `docs/history/TEST_BASELINE.md`, and `docs/current_model_specification.md`.

## AI use

CrisisTrace was developed through a human-conceived, AI-driven, and human-accountable process. Generative AI contributed extensively to theoretical elaboration, mathematical formalization, software architecture, code implementation, experimental design, computational analysis, testing, documentation, literature organization, historical-source analysis assistance, and manuscript drafting. The author conceived the project, set its objectives, directed development, and is responsible for the manuscript and its scholarly claims. AI is not an author. See `AI_USAGE.md` and `AUTHORSHIP.md`.

For Phase 8.4 archival research, the author commissioned and directed the investigation, with extensive AI assistance in source identification, archival-text analysis, evidence organization, and interpretation. It is not presented as completed personal archival verification, and the local integration agent did not independently retrieve or verify the archives.

## License

**Activated 2026-12-03: Apache-2.0 for code; CC BY 4.0 for original documentation and data.** The full texts are `LICENSE`, `LICENSE-DATA`, and `NOTICE` at the package root. The author confirmed that the historical MIT text was not privately distributed, that no patent is being pursued, and that copyright is personally held.

Third-party dependencies and third-party archival documents are not relicensed; see `THIRD_PARTY_LICENSES.md` and the case source register. The research core is publicly available at https://github.com/cy773312/crisistrace. A Zenodo DOI will be minted from the `v2.0.0-prng` release; until it exists, cite the repository URL.

## Citation

See `CITATION.cff`. Do not invent a DOI, venue, or peer-review status.

## Package provenance

- Public repository: https://github.com/cy773312/crisistrace
- Development repository: private; this package is the public research core
- Source branch: `research/jcss-phase8.2`
- Source commit: recorded in `VERSION.json`
- Model version: `crisistrace-model/v2.0.0-prng`
- Browser UI model version: `crisistrace-model/v2.0.0-prng` (the library default remains v1 for frozen tests and archived results)
- Packaged at: recorded in `VERSION.json`
- Checksums: `SHA256SUMS`

This package is a public research-software release. It is not a peer-reviewed artifact, not an independent reproduction, and not an empirical validation of the model.

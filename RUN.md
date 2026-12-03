# Unified Run Entry

This package provides a single entry point for installation, tests, build, and the two reproduction checks.

## Commands

```bash
./run.sh install      # npm ci
./run.sh test         # JavaScript test suite (expected: 89 files, 850 tests)
./run.sh python       # Python reference tests (expected: 21 tests)
./run.sh build        # production build in dist-standalone/
./run.sh case         # Cuban worked example (v2; rewrites case JSON in this package copy)
./run.sh experiment   # representative Cuban seed-22 run (v2)
./run.sh verify       # test + python + build + v2 case + v2 experiment + numerical audit
./run.sh paper        # full paper-level regeneration via scripts/reproduce-paper.sh
```

## Notes

- Run from the package root.
- `npm ci` requires network access to the npm registry.
- The case script rewrites `cases/cuban_missile_crisis/case_demo.json` and `case_record.json`, including a new timestamp. In a disposable package copy this is expected. Do not run it against a frozen research tree without backing up the files.
- The experiment runner refuses to overwrite an existing output directory; `run.sh experiment` removes `experiments/runs/repro-cuban-22` first.
- The package is a candidate for author review. Apache-2.0 and CC BY 4.0 are activated; the public repository and DOI are pending. See `LICENSE`, `LICENSE-DATA`, and `NOTICE`.
- Same-engine, same-model, same-seed reproduction is not historical validation, cross-platform bit-for-bit identity, or independent reproduction.

## Expected values

| Check | Expected |
| --- | --- |
| JS tests | 89 files, 850 tests, 0 failures |
| Python tests | 21 tests, OK |
| Build | successful; ~966.11 kB JS, ~289.7 kB gzip |
| Case | seed 31016; asymmetric compromise; final tension 57.92; peak 83.70; 10 rounds; 12 candidates, 5 matched |
| Case record | v2 model version, seed 31016, final tension 57.92 |
| Representative run | seed 22; negotiated de-escalation; final tension 25.61; peak 82.63; 10 rounds |

## Clean-environment reproduction

The package is designed to be copied to a fresh directory and run with `npm ci`. Record:

- OS and architecture
- Node and npm versions
- package commit/version
- command outputs
- any differences from the expected values

A clean-environment run is not an independent researcher reproduction. The three levels must be distinguished in the manuscript.

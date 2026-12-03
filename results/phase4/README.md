# Phase 4.0 evidence index

- `current-tests-phase4.txt` / `.json` — full Vitest run, 82 files / 792 tests.
- `python-tests-phase4.txt` — Python reference tests, 21/21.
- `build-phase4.txt` / `build-js.sha256` — production build and JS hash.
- `e2e-phase4.txt` — Chromium and WebKit workflow results; Firefox not completed.
- `release-v1-tests.txt` — release-tag worktree, 78 files / 762 tests.
- `release-v1-trajectories.json` — release trajectories + legacy MC n=200.
- `current-phase4-trajectories.json` — current trajectories + legacy MC n=200.
- The two trajectory files are byte-identical (`f58c81a1…afeb`).

These files record executed checks. They do not establish scientific validity,
external peer review, or cross-platform bit-for-bit identity.

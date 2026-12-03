# CrisisTrace Model v1 — Frozen Archive

- Model version: `crisistrace-model/v1`
- Source commit: `70f6feb` (the last commit before the v2 PRNG integration)
- Archive date: 2026-12-03
- Purpose: preserve the v1 RNG, simulation, random-stream, counterfactual-baseline source, and counterfactual pre-registration manifest before the `v2.0.0-prng` migration.
- Rule: **do not mix v1 and v2 numbers, tables, figures, or case JSON.** v1 is a historical record; v2 is a new model version.

## Contents

| File | Purpose |
| --- | --- |
| `rng.js` | v1 non-standard xorshift variant |
| `simulation.js` | v1 simulation engine (pre-v2 RNG factory) |
| `randomStreams.js` | v1 `single_shared` / `actor_round` stream design |
| `baseline.js` | v1 counterfactual baseline implementation |
| `MANIFEST.json` | v1 counterfactual pre-registration manifest |
| `RESULTS_TREE.txt` | `git ls-tree -r` record of v1 results, figures, and Cuban case files |

## Restoring v1 results

The full v1 results are preserved in Git history at `70f6feb`. Do not overwrite the working tree with destructive commands. Use a read-only archive or a separate worktree:

```bash
git archive --format=zip --output=crisistrace-model-v1.zip 70f6feb
# or
git worktree add ../crisistrace-model-v1 70f6feb
```

`RESULTS_TREE.txt` lists 133 Git blobs under `pro/results/`, `pro/figures/`, and `pro/cases/cuban_missile_crisis/` at that commit. It is a preservation record, not a new result set.

## What changed in v2

See `phase8/PHASE8_3_PRNG_MIGRATION_PLAN.md`. v2 replaces the output PRNG with `xoshiro128**` and uses `SplitMix64`-derived, domain-separated streams. It is a new model version; v1 results remain valid only for v1.

## Negative results

The v1 Sobol instability, RNG seed collision at n = 5,000, and the Cuban 0/20 outcome distribution are preserved as v1 negative results. They are not deleted or reinterpreted as v2 results.

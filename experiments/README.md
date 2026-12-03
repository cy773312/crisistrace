# Experiment records

Phase 4 experiments are archived as filesystem directories, not only as
browser localStorage sessions.

Run one pre-specified experiment:

```bash
cd pro
node scripts/run-experiment.mjs --manifest phase4/experiments/example.json
# or
node scripts/run-experiment.mjs --scenario cuban-1962 --seed 22 \
  --experiment-id pilot-cuban-22 --out experiments/runs/pilot-cuban-22
```

Each directory contains:

| File | Purpose |
| --- | --- |
| `experiment.json` | Resolved manifest, environment, seed, run/study IDs, warnings |
| `run.json` | Original simulation record (events included) |
| `bundle.json` | Validated Research Bundle |
| `SHA256SUMS` | Checksums for the three JSON files |
| `README.md` | Human-readable provenance summary |

Rules:

- The runner refuses to overwrite an existing experiment directory.
- It does not code evidence, interpret outcomes, or generate empirical claims.
- The outcome label is a descriptive threshold partition.
- Archive the directory; do not treat browser autosave as the primary record.
- `runs/` is ignored by git by default. Commit selected bundles explicitly
  only after checking size, permissions, and redistribution status.

# Phase 4.4 tracing experiments

Run:

```bash
cd pro
node experiments/tracing/run-trace-evaluation.mjs
```

The script checks independent event-generation rules, trace integrity, decision
inputs and probabilities, independent state recomputation, action-explanation
queries, trace non-interference, and recording cost.

Outputs:

- `results/raw/tracing/trace_evaluation.json`
- `results/processed/tracing/summary.json`
- `figures/trace_integrity/event_counts.svg`

Boundary: the checks are model-internal software checks. They do not validate
the model against historical crises, and timing is local wall-clock
measurement, not a cross-platform efficiency claim.

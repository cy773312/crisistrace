# CrisisTrace Synthetic Benchmarks

- Version: `1.0.0-phase4.3`
- Model: `crisistrace-model/v1`
- Status: freeze-candidate until `BENCHMARK_MANIFEST.json` is generated and committed
- Boundary: synthetic test data only; not historical cases, empirical evidence, predictions, or causal identification

This directory contains the Phase 4.3 benchmark package:

| Directory | Purpose |
| --- | --- |
| `scenarios/` | Loadable synthetic scenario wrappers with research purpose, assumptions, expected properties, and limitations |
| `expected_properties/` | Testable model properties and outcome hypotheses kept separate from observed results |
| `event_traces/` | Manually constructed event sequences for integrity and mechanism-matching tests |
| `controls/` | Positive, negative, null, boundary, and adversarial control references |
| `BENCHMARK_CATALOG.md` | Human-readable catalog |
| `BENCHMARK_MANIFEST.json` | SHA-256 freeze record |

## Loading a scenario

A scenario wrapper is not itself the engine input. The engine input is the
`scenario` object inside the wrapper:

```js
const wrapper = JSON.parse(fs.readFileSync('benchmarks/scenarios/SYN-01.json', 'utf8'));
const scenario = wrapper.scenario;
```

The wrapper's `conditions` may add `parameter_overrides`, `option_overrides`, or
an `intervention`. Conditions are pilot/test conditions, not formal seeds.

## Manual event traces

`event_traces/*.json` are **manually constructed test data**. They are not
simulation runs and must not be described as simulated or historical evidence.
Each file contains:

- a `record` object with events;
- an `independent_labels` object;
- `manual_test_data: true`;
- a warning that the data are constructed.

`labels.json` records the benchmark-author labels and the labeling basis. The
labels were derived from explicit construction requirements, not from the
mechanism matcher. They are **not independent human inter-coder labels** and not
a gold standard for real-world mechanism detection.

## Running the pilot

```bash
cd pro
node experiments/pilot/run-pilot.mjs
```

The runner refuses to overwrite `results/pilot/phase4.3-pilot/`. Pilot results
are feasibility and software checks; they are not confirmatory experiments.

## Freezing

After the pilot is reviewed:

```bash
node experiments/pilot/freeze-benchmarks.mjs
```

Any change to a hashed file after freezing requires a new benchmark version and
a deviation note. Do not change labels after inspecting formal experiment
results.

## Claim boundary

- Synthetic scenarios do not represent real international crises.
- Expected properties are testable design expectations, not empirical findings.
- An outcome label is a descriptive threshold partition, not a prediction or an
  equilibrium.
- Mechanism candidates are deterministic rule matches, not empirical causal
  mechanisms.
- Pilot frequencies are not real-world probabilities and must not be pooled with
  formal experiments.

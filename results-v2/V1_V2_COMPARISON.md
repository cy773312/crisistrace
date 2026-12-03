# v1 vs v2 — Key Numerical Differences

- v1: `crisistrace-model/v1` (frozen xorshift variant)
- v2: `crisistrace-model/v2.0.0-prng` (xoshiro128** + SplitMix64 domain-separated streams)
- v2 outputs are in `results-v2/` and `cases/cuban_missile_crisis/v2/`; v1 outputs remain in `results/` and `cases/cuban_missile_crisis/`. Do not mix.

## Cuban case

| Field | v1 | v2 |
| --- | --- | --- |
| seed | 31004 | 31016 |
| outcome | 僵持 | 不对称妥协 |
| final | 65.88 | 57.92 |
| peak | 90.98 | 83.7 |
| cands | 10 | 12 |
| matched | 3 | 5 |

## Counterfactual final-tension mean difference (n=50 per experiment)

| Experiment | v1 mean D | v2 mean D | v1 outcome changed | v2 outcome changed |
| --- | ---: | ---: | ---: | ---: |
| CF-01 | -5.9498 | -5.0680 | 10 | 12 |
| CF-02 | -2.9668 | -5.4176 | 5 | 6 |
| CF-03 | 5.1354 | 2.7154 | 6 | 4 |
| CF-04 | 1.2886 | 0.7628 | 2 | 1 |
| CF-05 | -16.0104 | -16.5086 | 21 | 20 |

## Randomness experiment

| Scenario | v1 escalation | v2 escalation | v1 mean tension | v2 mean tension |
| --- | ---: | ---: | ---: | ---: |
| syn-05-threat-feedback | 0.4204 | 0.4264 | 68.0579 | 68.1820 |
| syn-07-repeated-escalation | 0.4976 | 0.4894 | 74.6242 | 74.4819 |

## Parameter uncertainty (n=5,000)

| Design | v1 escalation | v2 escalation | v1 mean tension | v2 mean tension |
| --- | ---: | ---: | ---: | ---: |
| fixed | 0.4366 | 0.4360 | 68.5112 | 68.6909 |
| uniform | 0.4272 | 0.4368 | 67.5802 | 68.1619 |
| beta | 0.4032 | 0.4070 | 66.6801 | 67.0683 |
| discrete | 0.4566 | 0.4606 | 68.5327 | 68.6420 |

## Local sensitivity top-3 (magnitude 0.05)

- v1: [('actor:beta:风险容忍', 26.916), ('actor:alpha:风险容忍', 25.862), ('actor:alpha:风险容忍', 24.575)]
- v2: [('actor:alpha:风险容忍', 29.087), ('actor:beta:风险容忍', 28.963), ('actor:alpha:风险容忍', 26.421)]

## Morris top-3

- v1: [('actor:alpha:风险容忍', 21.245), ('actor:beta:风险容忍', 13.584), ('actor:alpha:决心', 8.829)]
- v2: [('actor:alpha:风险容忍', 30.349), ('actor:beta:风险容忍', 14.893), ('actor:beta:决心', 5.084)]

## Note

v2 changes both the PRNG and the stream-allocation/seed-derivation scheme. Differences therefore combine both effects; this table does not isolate a PRNG-only ablation. The paper must state this, not attribute all differences to the PRNG alone.

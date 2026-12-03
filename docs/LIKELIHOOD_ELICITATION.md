# Likelihood Elicitation

**Status:** Phase 3.7 implementation note.
**Scope:** `src/bayesian/likelihood.js`, evidence-panel likelihood fields, Bayesian panel.
**Last updated:** 2026-12-02.

## 1. What a likelihood is

`P(E|H)` is the probability of observing the coded evidence `E` if the
hypothesis `H` were true. It is not:

- `P(H|E)`, the posterior probability that the hypothesis is true;
- the researcher's confidence in the hypothesis;
- the frequency of the event in a reference class, unless a defensible
  reference class and measurement model are supplied.

The two conditionals are related by Bayes' rule:

```
P(H|E) = P(H) P(E|H) / P(E)
```

Supplying `P(H|E)` where `P(E|H)` is required is a transposed-conditional
error. The module detects the field-name confusion and returns an error. It
cannot detect a researcher who enters the wrong quantity under the right
label.

## 2. Elicitation record

Each likelihood judgment should record:

| Field | Purpose |
| --- | --- |
| `p_e_given_h` | The point value used in the update |
| `basis` | Why this value was chosen |
| `theoretical_explanation` | What the hypothesis implies about the evidence |
| `source_support` | Which sources or historiography support the judgment |
| `subjectivity_level` | Low / medium / high |
| `uncertainty_range` | A plausible interval around the point value |
| `alternative_values` | Other defensible values |
| `elicitation_note` | Anything else the reader needs to audit the judgment |

A missing basis, theory, source support, subjectivity level, range, or
alternative value produces a warning. The point value is never filled in by
the software.

## 3. Elicitation protocol

1. State the observation `E` in concrete, source-anchored terms. Avoid
   abstract labels such as “the crisis escalated.”
2. State what `H` predicts about `E`, and what the main rival predicts.
3. Ask whether the observation would be likely under `H`, under `¬H`, or
   both. The contrast is the likelihood ratio, not either conditional alone.
4. Record a range, not only a point. If the range is wide, the posterior
   range will be wide.
5. Record at least one alternative value and the reason it is defensible.
6. Do not describe the value as an objective estimate unless a validated
   measurement model supports that description.

## 4. Van Evera tests

The four test types constrain the direction of the likelihood ratio:

- **Hoop test**: `H` predicts `E`, but rivals may also predict `E`.
  Observing `¬E` is strong evidence against `H`; observing `E` is weak
  support.
- **Smoking gun**: `E` is a sufficient indicator of `H`. Observing `E` is
  strong support; observing `¬E` does not eliminate `H`.
- **Doubly decisive**: `E` is both necessary and sufficient in the idealized
  case. It is rare in social science.
- **Straw-in-the-wind**: neither certainty nor uniqueness is high. The update
  is weak in both directions.

The module returns these qualitative constraints with
`numeric_probability_assigned: false`. It does not map test labels to fixed
numbers such as “hoop = 0.1.” Such a mapping would be an arbitrary invention
unless the researcher supplies and defends it.

## 5. Common elicitation errors

| Error | Example | Consequence |
| --- | --- | --- |
| Transposed conditional | Entering `P(H|E)` as `P(E|H)` | Wrong direction of update |
| Base-rate neglect | Treating a high `P(E|H)` as a high `P(H|E)` | Overconfidence |
| Certainty inflation | Setting `P(E|H)=1` and `P(E|¬H)=0` without a logical entailment | Absorbing posterior |
| Uniqueness confusion | Treating a hoop test as a smoking gun | Overstated confirmation |
| Point-value overprecision | Reporting 0.73 with no range | False precision |
| Source conflation | Treating one source as several independent observations | Overstated evidence weight |

## 6. Software behavior

`验证似然判断` returns errors for invalid probabilities and warnings for
missing elicitation fields. `记录似然判断` stores the record with
`elicitation_type: 'researcher_judgment'` and the validation messages. The
update module refuses to substitute a default value when `P(E|H)` is missing.
Workspace normalization preserves a missing likelihood as `null`; it does not
replace it with `0.5`. The evidence form starts with empty likelihood fields
rather than prefilled point values. The workspace audit runs the elicitation
checks and reports missing basis, range, source support, subjectivity, or
alternative values.

## 7. Boundaries

- The module cannot calibrate a researcher's subjective probabilities.
- A recorded basis does not make a likelihood correct.
- A narrow uncertainty range is not evidence of accuracy.
- The posterior is conditional on the elicited values; sensitivity ranges
  show how much the conclusion depends on them, not whether they are right.

## 8. References

- Bennett, Andrew. 2015. "Disciplining our Conjectures: Systematizing
  Process Tracing with Bayesian Analysis." In *Process Tracing: From
  Metaphor to Analytic Tool*, 276–298. Cambridge: Cambridge University Press.
- Fairfield, Tasha, and Andrew E. Charman. 2017. "Explicit Bayesian Analysis
  for Process Tracing: Guidelines, Opportunities, and Caveats." *Political
  Analysis* 25(3): 363–380.
- Fairfield, Tasha, and Andrew E. Charman. 2022. *Social Inquiry and Bayesian
  Inference: Rethinking Qualitative Research*. Cambridge: Cambridge
  University Press.
- Mahoney, James. 2012. "The Logic of Process Tracing Tests in the Social
  Sciences." *Sociological Methods & Research* 41(4): 570–597.
- Van Evera, Stephen. 1997. *Guide to Methods for Students of Political
  Science*. Ithaca: Cornell University Press.

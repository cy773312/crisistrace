# Bayesian Process Tracing

**Status:** Phase 3.7 implementation note.
**Scope:** `src/bayesian/`, the Bayesian panel, the evidence panel, and the two Phase 3.7 JSON schemas.
**Last updated:** 2026-12-02.

## 1. What this module is for

The module helps a researcher evaluate competing theoretical hypotheses with
independently coded empirical evidence. It performs arithmetic, structural
checks, and provenance audits. It does not interpret sources, choose a
hypothesis, or claim that a hypothesis is true.

The module separates two Bayesian objects that are often conflated:

| Object | Question | Inputs | Output |
| --- | --- | --- | --- |
| Joint multi-hypothesis comparison | Among the listed explanations, how does one observation shift relative support? | Priors over a hypothesis set; `P(E|H_i)` for each hypothesis | Normalized posterior over the set, or a block |
| Evidence-layer process tracing | How does one item update a focal hypothesis against its negation? | `P(H)`, `P(E|H)`, `P(E|¬H)` | Pairwise posterior, likelihood ratio, posterior odds |

They answer different questions. A difference between them is not
automatically an error. The interface reports both and leaves reconciliation
to the researcher.

## 2. Hypothesis structure

A hypothesis record contains:

- `hypothesis_id`
- `hypothesis_statement`
- `theoretical_source`
- `scope_conditions`
- `expected_observations`
- `competing_hypotheses`
- `prior_probability`
- `prior_justification`
- `hypothesis_relationships`

The relationship object states whether the listed hypotheses are:

- `mutually_exclusive`: at most one can be true;
- `compatible`: more than one can be true;
- `conditional`: a hypothesis holds only under a stated condition;
- `unspecified`: the researcher has not stated a relationship.

It also records whether the set is asserted `exhaustive`, the condition for a
conditional hypothesis, a note, and whether the researcher explicitly
acknowledged the exhaustiveness assumption.

## 3. When a normalized joint posterior is valid

For a finite set of mutually exclusive and exhaustive hypotheses
`H_1, ..., H_n` with priors `P(H_i)` summing to 1:

```
P(H_i | E) = P(H_i) P(E | H_i) / Σ_j P(H_j) P(E | H_j)
```

The denominator is the marginal likelihood `P(E)`. The implementation
computes the weights in log space:

```
log w_i = log P(H_i) + log P(E | H_i)
P(H_i | E) = exp(log w_i - log Σ_j exp(log w_j))
```

This avoids underflow when likelihoods are very small. A zero likelihood is
represented as `-Infinity` and produces a zero posterior for that hypothesis.
If every hypothesis assigns zero likelihood to the observation, the marginal
likelihood is zero and the update is blocked.

### 3.1 Mutually exclusive but not exhaustive

If the set is mutually exclusive but exhaustiveness is not asserted
(`exhaustive: null`), the system does not silently normalize as if the set
were complete. It either:

- blocks the update until the researcher acknowledges the exhaustiveness
  assumption, or
- reports relative weights explicitly labeled as conditional on the listed
  set.

If the researcher explicitly declares the set non-exhaustive
(`exhaustive: false`), normalization is blocked even after acknowledgement.
The omitted alternatives would not have zero prior mass. The researcher must
add them or use pairwise `H` versus `¬H` updates.

The distinction matters because omitted alternatives may carry non-zero
prior mass. The software cannot know what was omitted.

### 3.2 Compatible hypotheses

If two hypotheses can both be true, no joint posterior over the set exists
without a model of their joint distribution. The module computes only
pairwise `H` versus `¬H` updates:

```
P(H | E) = P(H) P(E | H) / [P(H) P(E | H) + P(¬H) P(E | ¬H)]
```

It returns `joint_posterior: null` and a warning. The pairwise results are
conditional on each hypothesis's own negation and are not a partition.

### 3.3 Conditional hypotheses

A conditional hypothesis requires a conditioning model (for example, a
probability distribution over the conditions). The module blocks the update
until such a model is supplied. It does not invent one.

## 4. Bayes factors

For two simple hypotheses:

```
BF_10 = P(E | H_1) / P(E | H_2)
```

For composite hypotheses, the Bayes factor is a ratio of marginal
likelihoods and requires a prior distribution over each hypothesis's
parameters:

```
BF_10 = P(E | H_1) / P(E | H_2)
      = ∫ P(E | θ_1, H_1) π(θ_1 | H_1) dθ_1
        / ∫ P(E | θ_2, H_2) π(θ_2 | H_2) dθ_2
```

The implementation accepts either simple likelihoods or researcher-supplied
marginal likelihoods. It reports a conventional descriptive band
(weak/moderate/strong/very strong/extreme). That band describes relative
predictive adequacy; it is not a posterior probability.

Posterior odds follow:

```
O(H_1 | E) / O(H_2 | E) = [P(H_1) / P(H_2)] × BF_10
```

## 5. Multiple evidence items

For a sequence `E_1, ..., E_m`:

```
P(E_1, ..., E_m | H) = Π_i P(E_i | H)
```

only if the items are conditionally independent given `H` (and given the
hypothesis set). The software does not test this assumption. It records the
researcher's declaration and refuses a joint posterior when dependence is
declared but not modeled. See `EVIDENCE_DEPENDENCE.md`.

## 6. Van Evera tests

The four test labels constrain the direction of a likelihood ratio:

| Test | Observation present | Observation absent |
| --- | --- | --- |
| Straw-in-the-wind | weak support | weak against |
| Hoop | weak support (H predicts E; rivals may too) | strong against (H is eliminated) |
| Smoking gun | strong support (E is a sufficient indicator) | weak against (H is not eliminated) |
| Doubly decisive | decisive support | decisive against |

The module returns qualitative constraints only. It does not assign fixed
probabilities to test types. Any numeric illustration in teaching materials
must be labeled as a researcher-set example.

## 7. Software mapping

| Concern | Module |
| --- | --- |
| Constants and enums | `src/bayesian/constants.js` |
| Log-space numeric primitives | `src/bayesian/numeric.js` |
| Hypothesis normalization and set classification | `src/bayesian/hypothesis.js` |
| Evidence provenance and epistemic isolation | `src/bayesian/evidence.js` |
| Likelihood elicitation records | `src/bayesian/likelihood.js` |
| Joint and pairwise updates | `src/bayesian/update.js` |
| Bayes factors | `src/bayesian/bayesFactor.js` |
| Multiple evidence and dependence | `src/bayesian/multievidence.js` |
| Sensitivity ranges | `src/bayesian/sensitivity.js` |
| Van Evera qualitative mapping | `src/bayesian/vanEveraBayes.js` |
| Workspace adapters | `src/bayesian/adapters.js` |
| Schema serializers | `src/bayesian/serialization.js` (`序列化假说`, `序列化证据`) |

The Bayesian panel shows the legacy display calculation and the rigorous
audit side by side. The evidence panel records provenance and independence
declarations. Neither panel changes a hypothesis automatically.

Internal normalized objects carry audit metadata such as
`legacy_source_class_assumed`. They are not themselves interchange documents
under the shipped schemas. Use `序列化假说` and `序列化证据` to produce
schema-shaped objects before external exchange.

## 8. Boundaries

- Priors and likelihoods are researcher judgments, not measured quantities.
- A normalized posterior is conditional on the hypothesis set, the priors,
  the likelihoods, and the independence assumption.
- The software does not establish causal identification.
- The software does not treat simulation output as independent empirical
  evidence.
- The software does not select a winning hypothesis.
- A high posterior is not proof; a low posterior is not refutation outside
  the stated model.

## 9. References

- Bennett, Andrew. 2015. "Disciplining our Conjectures: Systematizing
  Process Tracing with Bayesian Analysis." In *Process Tracing: From
  Metaphor to Analytic Tool*, edited by Andrew Bennett and Jeffrey T.
  Checkel, 276–298. Cambridge: Cambridge University Press.
- Bennett, Andrew, Andrew E. Charman, and Tasha Fairfield. 2022.
  "Understanding Bayesianism: Fundamentals for Process Tracers." *Political
  Analysis* 30(2): 298–305.
- Beach, Derek, and Rasmus Brun Pedersen. 2019. *Process-Tracing Methods:
  Foundations and Guidelines*. 2nd ed. Ann Arbor: University of Michigan
  Press.
- Collier, David. 2011. "Understanding Process Tracing." *PS: Political
  Science & Politics* 44(4): 823–830.
- Fairfield, Tasha, and Andrew E. Charman. 2017. "Explicit Bayesian Analysis
  for Process Tracing: Guidelines, Opportunities, and Caveats." *Political
  Analysis* 25(3): 363–380.
- Fairfield, Tasha, and Andrew Charman. 2019. "A Dialogue with the Data: The
  Bayesian Foundations of Iterative Research in Qualitative Social Science."
  *Perspectives on Politics* 17(1): 154–167.
- Fairfield, Tasha, and Andrew E. Charman. 2022. *Social Inquiry and Bayesian
  Inference: Rethinking Qualitative Research*. Cambridge: Cambridge
  University Press.
- Humphreys, Macartan, and Alan M. Jacobs. 2015. "Mixing Methods: A Bayesian
  Approach." *American Political Science Review* 109(4): 653–673.
- Mahoney, James. 2012. "The Logic of Process Tracing Tests in the Social
  Sciences." *Sociological Methods & Research* 41(4): 570–597.
- Van Evera, Stephen. 1997. *Guide to Methods for Students of Political
  Science*. Ithaca: Cornell University Press.
- Zaks, Sherry. 2017. "Relationships Among Rivals (RAR): A Framework for
  Analyzing Contending Hypotheses in Process Tracing." *Political Analysis*
  25(3): 344–362.

Key bibliographic details were checked against publisher and library records
during Phase 3.7. Unpublished work is not presented as peer-reviewed
literature. The previously assumed "Fairfield & Charman 2019, *The Bayesian
Foundations of Process-Tracing Research*, Political Analysis" does not exist;
the actual 2019 article is in *Perspectives on Politics*.

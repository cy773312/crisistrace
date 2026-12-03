# Bayesian Limitations

**Status:** Phase 3.7 implementation note.
**Scope:** the Bayesian process-tracing module and its interface.
**Last updated:** 2026-12-02.

## 1. What the module establishes

The module establishes that, given the researcher's hypothesis set, priors,
likelihoods, and independence declarations, the arithmetic is correct and
the output is reproducible. It does not establish that those inputs are
correct or that the resulting posterior describes the real world.

## 2. Priors are judgments

A prior is a researcher's starting assessment. The module records a
justification but cannot validate it. A prior of 0 or 1 is absorbing: no
finite evidence can move it. The module warns about such priors but does not
forbid them.

## 3. The exhaustiveness problem

A normalized joint posterior requires a mutually exclusive and exhaustive
hypothesis set. In qualitative social science, exhaustiveness is usually an
assumption, not a demonstrated fact.

- If the set is mutually exclusive but not exhaustive, the module reports
  relative weights conditional on the listed set.
- If the set is compatible, the module reports pairwise updates only.
- If the set is conditional, the module blocks the update.

The software cannot know which alternative the researcher omitted. A
posterior over an incomplete set can be misleading even when the arithmetic
is correct.

## 4. The independence problem

Multiplying likelihoods across evidence items requires conditional
independence given the hypothesis. The software records the researcher's
assumption but does not test it. When dependence is declared but not
modeled, the joint posterior is blocked. When a joint likelihood is supplied,
its value is still a researcher judgment.

## 5. Likelihood elicitation is subjective

`P(E|H)` in qualitative process tracing is not a frequency measured from a
random sample. It is a judgment about what the hypothesis predicts. The
module records the basis, range, and alternative values, but it cannot
calibrate the judgment. See `LIKELIHOOD_ELICITATION.md`.

## 6. Sensitivity is not confidence

The sensitivity ranges vary one input at a time and record how the posterior
moves. They are not:

- a posterior distribution;
- a credible interval;
- a confidence interval;
- a causal robustness check;
- a guarantee that the conclusion survives other assumptions.

A narrow range means the posterior is locally stable with respect to that
input. It does not mean the input is correct.

## 7. Van Evera tests are not probabilities

The four test labels constrain the direction of a likelihood ratio. The
module does not assign fixed numeric values to test types. A table that says
“hoop test = 0.1” is a researcher-supplied convention, not a result of this
software or of the method.

## 8. No automatic interpretation

The software does not read sources, classify evidence, infer a mechanism, or
decide which hypothesis is true. All evidence coding and all formal academic
judgments are manual. This is a deliberate constraint, not a missing feature.

## 9. No circular validation

Simulation output is not independent empirical evidence. A candidate
mechanism is not empirical evidence. The module rejects both at the
empirical-update boundary. Using model output to confirm the model's own
theory would be circular.

## 10. No causal identification

A Bayesian posterior is a conditional probability statement. It is not a
causal effect estimate, an identification strategy, or a substitute for
research design. The module does not implement matching, instrumental
variables, difference-in-differences, or a structural causal model.

## 11. No general probabilistic graphical model

The module handles:

- a finite set of hypotheses with a stated relationship;
- one observation at a time, or multiple observations under a declared
  independence assumption;
- pairwise H-versus-¬H updates.

It does not handle:

- arbitrary conditional independence graphs;
- latent variables;
- hierarchical priors;
- MCMC or variational inference;
- time-series dependence;
- measurement-error models.

These are legitimate extensions, but they are not implemented and should not
be claimed.

## 12. Small-N and case-study limits

The module can organize a small number of hypotheses and evidence items. It
does not solve the degrees-of-freedom problem, case-selection bias, or
equifinality. Those remain research-design issues.

## 13. What would strengthen the claims

- A pre-registered coding protocol.
- Independent double-coding of evidence and likelihoods.
- A human-labeled benchmark for candidate mechanisms.
- External expert review of the hypothesis set and priors.
- A formal measurement model for key variables.
- A dependence model grounded in the source-production process.

None of these is implemented in Phase 3.7. The validation report records what
was actually tested.

## 14. References

- Bennett, Andrew, Andrew E. Charman, and Tasha Fairfield. 2022.
  "Understanding Bayesianism: Fundamentals for Process Tracers." *Political
  Analysis* 30(2): 298–305.
- Fairfield, Tasha, and Andrew E. Charman. 2017. "Explicit Bayesian Analysis
  for Process Tracing: Guidelines, Opportunities, and Caveats." *Political
  Analysis* 25(3): 363–380.
- Fairfield, Tasha, and Andrew E. Charman. 2022. *Social Inquiry and Bayesian
  Inference: Rethinking Qualitative Research*. Cambridge: Cambridge
  University Press.
- Zaks, Sherry. 2017. "Relationships Among Rivals (RAR): A Framework for
  Analyzing Contending Hypotheses in Process Tracing." *Political Analysis*
  25(3): 344–362.

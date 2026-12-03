# Evidence Dependence

**Status:** Phase 3.7 implementation note.
**Scope:** `src/bayesian/multievidence.js`, evidence-panel independence fields, export metadata.
**Last updated:** 2026-12-02.

## 1. The problem

Two evidence items are conditionally independent given a hypothesis when
learning the first does not change the probability of the second beyond what
the hypothesis already implies:

```
P(E_1, E_2 | H) = P(E_1 | H) P(E_2 | H)
```

If both items come from the same cable, the same interview, or the same
archive folder, this equality is usually false. Multiplying their likelihoods
then overstates the evidence.

The software cannot detect dependence from text similarity. It records the
researcher's declaration and blocks a joint posterior when dependence is
declared but not modeled.

## 2. Declared statuses

Each evidence item carries an `independence` object:

| Status | Meaning | Effect |
| --- | --- | --- |
| `assumed_conditionally_independent` | Researcher asserts conditional independence | Multiplication allowed only if `assumption_recorded` is true and the researcher acknowledges the assumption for the update |
| `dependent_unmodeled` | Dependence identified but no joint likelihood supplied | Joint posterior blocked |
| `joint_likelihood_supplied` | Researcher supplies `P(E_group|H)` for the dependency group | Group likelihood used once; member likelihoods not multiplied |
| `unknown` | Status not stated | Joint posterior blocked when more than one item is used |

A `dependency_group` is a researcher-declared label. Items sharing a label
are treated as potentially dependent. The system does not infer group
membership.

## 3. Joint likelihood for a group

If a group contains `E_1, ..., E_k`, the researcher may supply

```
P(E_1, ..., E_k | H_i)
```

for each hypothesis `H_i`. The module uses that value once for the group and
does not multiply the member likelihoods. The group joint likelihood should
be justified in `independence.note` or in the evidence coding notes.

If no joint likelihood is supplied, the module reports the group as unresolved
and does not compute a joint posterior.

## 4. Sequential updating

Sequential updating is mathematically equivalent to multiplying likelihoods
when the items are conditionally independent:

```
P(H | E_1, E_2) ∝ P(H) P(E_1 | H) P(E_2 | H)
```

If dependence is unresolved, the module may still show each item's
likelihood ratio, because a single-item ratio does not require cross-item
independence. It does not report a final joint posterior. If the researcher
explicitly acknowledges the independence assumption, the sequential update
proceeds and the assumption is recorded on each step.

## 5. The legacy `LR^w` heuristic

The workspace also retains a heuristic discount:

```
LR_weighted = LR^w,  0 ≤ w ≤ 1
```

This is a transparent way to reduce the weight of duplicated items. It is
not a formal model of correlated evidence. It is not used to justify a joint
posterior in the Phase 3.7 layer. The rigorous layer either uses a declared
independence assumption or a researcher-supplied joint likelihood.

## 5.1 User-facing acknowledgement

The evidence and Bayesian panels expose a checkbox for acknowledging the
recorded conditional-independence assumption. The checkbox does not supply a
joint likelihood and does not turn dependent items into independent ones. A
joint likelihood must be supplied through imported data or the module API;
the current form does not have a group-level joint-likelihood editor.

## 6. Audit outputs

`评估联合似然可行性` returns:

- `阻断`: reasons a joint likelihood cannot be formed;
- `假定`: assumptions that were explicitly acknowledged;
- `警告`: structural notes.

`计算联合似然` returns `ok: false` and `联合似然: null` when the audit
fails. It never returns a product with a hidden independence assumption.

## 7. Examples

### 7.1 Same cable, two quotations

Two quotations from the same cable are one source. If the researcher treats
them as two items:

- set both `dependency_group` values to the same label;
- either supply a joint likelihood for the group, or mark the dependence as
  unmodeled;
- do not multiply the two item likelihoods.

### 7.2 Independent archives

A U.S. memorandum and a Soviet Politburo record may be treated as
conditionally independent if the researcher can defend that assumption. Both
items should carry `assumed_conditionally_independent`, a recorded rationale,
and the update must explicitly acknowledge the assumption.

### 7.3 One interview repeated in two secondary sources

The two secondary sources are not independent of the interview. The
dependency group should include both; a joint likelihood or an unmodeled
dependence flag is required.

## 8. Boundaries

- Conditional independence is a substantive assumption about the
  data-generating process, not a statistical test performed here.
- The software does not estimate a correlation between qualitative items.
- A supplied joint likelihood is itself a researcher judgment.
- Blocking a joint posterior is a methodological safeguard, not a claim that
  the evidence is worthless.

## 9. References

- Beach, Derek, and Rasmus Brun Pedersen. 2019. *Process-Tracing Methods:
  Foundations and Guidelines*. 2nd ed. Ann Arbor: University of Michigan
  Press.
- Fairfield, Tasha, and Andrew E. Charman. 2017. "Explicit Bayesian Analysis
  for Process Tracing: Guidelines, Opportunities, and Caveats." *Political
  Analysis* 25(3): 363–380.
- Fairfield, Tasha, and Andrew E. Charman. 2022. *Social Inquiry and Bayesian
  Inference: Rethinking Qualitative Research*. Cambridge: Cambridge
  University Press.
- Humphreys, Macartan, and Alan M. Jacobs. 2015. "Mixing Methods: A Bayesian
  Approach." *American Political Science Review* 109(4): 653–673.

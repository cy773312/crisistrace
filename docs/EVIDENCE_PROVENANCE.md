# Evidence Provenance and Epistemic Isolation

**Status:** Phase 3.7 implementation note.
**Scope:** `src/bayesian/evidence.js`, `schemas/evidence.schema.json`, evidence panel, export records.
**Last updated:** 2026-12-02.

## 1. Why provenance is part of the model

A Bayesian update is only as inspectable as the evidence coding behind it.
The module therefore stores the source and the researcher's interpretation
separately. A reader should be able to move from a posterior to the evidence
item, from the item to the source, and from the source to the exact passage
that was coded.

## 2. Evidence record

The Phase 3.7 evidence schema records:

- `evidence_id`
- `source_type`
- `source_title`
- `author_or_institution`
- `publication_date`
- `archive_reference`
- `page_number`
- `source_url`
- `original_excerpt`
- `researcher_interpretation`
- `evidence_reliability`
- `relevance`
- `dependency_group`
- `associated_hypotheses`
- `coding_notes`
- `redistribution_status`
- `epistemic_source`
- `independence`

The schema separates the **original excerpt** from the **researcher
interpretation**. The first is what the source says; the second is what the
researcher thinks it means for a hypothesis. A source-complete item does not
prove that the interpretation is correct.

## 3. Source types

| Type | Typical use |
| --- | --- |
| `primary_document` | Contemporary memoranda, speeches, diplomatic notes |
| `archival_record` | Archived correspondence, cables, institutional files |
| `interview` | Researcher-conducted or published interview |
| `secondary_source` | Scholarly book or article |
| `news_report` | Contemporary or retrospective news reporting |
| `dataset` | Structured data used as an observation |
| `other` | Anything not covered above, with an explanation in the notes |

The type is a description, not a reliability rank. Reliability and relevance
are separate researcher judgments with values `high`, `medium`, `low`, or
`unassessed`.

## 4. Copyright and permission

`redistribution_status` records whether an excerpt may be exported:

- `public`: the source is public and the excerpt may be redistributed;
- `quoted_fair_use`: the researcher believes quotation is permitted;
- `restricted_not_exported`: the source is restricted; the excerpt should
  not be included in a public export;
- `unknown`: permission has not been checked.

The audit warns when a restricted item still contains an excerpt. The
software cannot determine copyright status; the researcher must.

## 5. Epistemic source classes

| Class | May enter an empirical update? | Use |
| --- | --- | --- |
| `EMPIRICAL_EVIDENCE` | Yes | Independently coded observation about the world |
| `SIMULATED_EVENT` | No | Output of the model |
| `MODEL_ASSUMPTION` | No | A modeling premise |
| `RESEARCHER_JUDGMENT` | No | An interpretation or prior, not an observation |
| `CANDIDATE_MECHANISM` | No | A model-internal mechanism candidate |

Only `EMPIRICAL_EVIDENCE` is accepted by the empirical update layer. An item
derived from a simulation or a candidate mechanism is rejected even if it is
labeled as empirical. An item with no explicit source class is treated as
unknown and blocked until the researcher confirms it; the software does not
silently assume that legacy items are empirical.

The evidence-layer sequential update and the workspace audit both enforce
this gate. When the gate fails, the posterior is not displayed.

`从模拟事件创建经验证据` always returns `ok: false`. A simulated event may
motivate a hypothesis, an observable implication, or a research design, but
it is not independent evidence about the real world.

`从候选机制生成可观察含义` may produce an observable implication for later
empirical checking. The result is explicitly
`usable_as_empirical_evidence: false`.

## 6. Why this matters

If the model generates an event, a candidate mechanism, and then an evidence
item, the resulting “evidence” is not independent of the model. Using it to
update the model's own hypotheses would be circular. The isolation rule
prevents that loop. It does not prevent a researcher from using simulation
output to design a new empirical test.

## 7. Audit behavior

`审计证据来源` checks that:

- a title, author or institution, and archive reference or URL are present;
- an original excerpt and a researcher interpretation are present;
- reliability and relevance are coded;
- at least one hypothesis is linked;
- permission status is recorded.

`审计认识论隔离` checks the source class and the simulation/candidate
derivation flags. Errors block the update; warnings do not.

`审计证据依赖` reads only declared dependency groups and independence
statuses. It does not infer dependence from text similarity.

## 8. Export implications

The canonical record export includes the evidence item as stored, so the new
provenance fields travel with the record. If `redistribution_status` is
`restricted_not_exported`, the researcher should confirm that exporting the
excerpt is permitted before sharing the file. The software does not redact
automatically.

## 9. Boundaries

- Source completeness is not source truth.
- A cited archive does not guarantee that the excerpt supports the
  interpretation.
- The audit does not verify a URL, a page number, or a citation.
- The audit does not detect plagiarism or fabrication.
- The researcher remains responsible for source criticism and permission.

## 10. References

- Beach, Derek, and Rasmus Brun Pedersen. 2019. *Process-Tracing Methods:
  Foundations and Guidelines*. 2nd ed. Ann Arbor: University of Michigan
  Press.
- Collier, David. 2011. "Understanding Process Tracing." *PS: Political
  Science & Politics* 44(4): 823–830.
- Fairfield, Tasha, and Andrew E. Charman. 2022. *Social Inquiry and Bayesian
  Inference: Rethinking Qualitative Research*. Cambridge: Cambridge
  University Press.

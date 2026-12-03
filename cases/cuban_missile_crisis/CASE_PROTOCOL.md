# CASE PROTOCOL — Cuban Missile Crisis, 16–28 October 1962

- Phase: 4.8A — Historical Case Design and Source Collection
- Date: 2026-12-03
- Status: **Protocol complete; source collection partial; no evidence coded as final; no posterior computed; no case simulation run**
- Case type: bounded historical worked example, not empirical validation, prediction, or an independent historical study
- Model: `crisistrace-model/v1` (frozen; no model change authorized)

---

## 1. Purpose and status

This protocol specifies how CrisisTrace will be used to organize a bounded study of the Cuban Missile Crisis and to demonstrate a research workflow that keeps model-generated processes separate from historical evidence. The case is a **worked example**: it shows how a researcher can move from a question and competing explanations to source collection, evidence coding, Bayesian evaluation, simulation-based candidate exploration, and a model-internal counterfactual, while recording where each claim comes from.

The case is not a test of the model, a reconstruction of Soviet or American decision-making, or a historical counterfactual. The outcome is known to the researcher. The study is therefore not a blind test and must not be described as one.

Source collection is now sufficient for a bounded worked example after external assisted verification. Ten documents are available: S01–S07 from the Phase 3.7 workflow (four local direct, three partial) and S10, S11, and S13 from the researcher's external verification. Two documents (S08, S09) remain metadata-only, and one (S12) failed access; they are retained in the register but not coded. No quotation, archive number, or historical fact has been invented. Section 6 and `SOURCE_REGISTER.csv` record the exact verification level of each item.

---

## 2. Research question and case boundaries

### 2.1 Methodological question

> How can a trace-oriented computational workflow help researchers explore candidate mechanisms of crisis de-escalation while maintaining a clear distinction between simulated processes and historical evidence?

### 2.2 Substantive question

> How did coercive signaling, reciprocal restraint, and negotiated reassurance contribute to the termination of the Cuban Missile Crisis?

The substantive question is deliberately narrow. It asks about the termination process, not about the origins of the crisis, the causes of Soviet missile deployment, or the long-run consequences. It does not ask which explanation is uniquely true.

### 2.3 Temporal and actor boundaries

- **Period:** 16–28 October 1962.
- **Actors:** United States, Soviet Union, and Cuba. Other actors appear only when their actions bear directly on the termination process.
- **Outcome to explain:** Soviet withdrawal of offensive missiles from Cuba; a U.S. public pledge not to invade Cuba; a private assurance concerning the eventual removal of U.S. Jupiter missiles from Turkey; and the de-escalation of the crisis.
- **Unit of analysis:** U.S.–Soviet crisis decision-making, with Cuban leadership as a constrained participant.

The outcome statement is a description of the settlement, not a claim about which mechanism produced it. Each element of the settlement must be supported by a source in the register before it is used in the case narrative.

---

## 3. Hypotheses and their relationships

The case uses three broad explanation families. They are not mutually exclusive. H1 and H2 may both operate; H3 is cross-cutting and may condition either. The case will therefore use pairwise or compatible-hypothesis evaluation, not a forced joint posterior over an exclusive partition.

### H1 — Coercive pressure and compellence

**Statement.** U.S. public threats, the naval quarantine, military mobilization, and a credible prospect of invasion may have increased the expected costs of maintaining the Soviet deployment and contributed to the Soviet decision to withdraw.

**Theoretical expectation.** Coercive pressure raises the expected cost of continued deployment. Because the aim is to force a change in an already-deployed position, the mechanism is closer to compellence than to narrow deterrence; the two can coexist, but the case does not conflate them. A visible willingness to use force should be followed by Soviet concession, with U.S. concessions limited or kept private.

**Observable implications.**
- A public coercive demand precedes the withdrawal.
- Military preparations are visible and are understood as pressure.
- Soviet communications identify U.S. pressure, the quarantine, or the invasion threat as reasons for withdrawal.
- U.S. concessions are limited, conditional, or private.

**Potential supportive evidence.** Kennedy's October 22 address; ExComm records on quarantine and invasion preparation; Khrushchev's references to pressure or invasion risk.

**Potential undermining evidence.** Soviet records that emphasize mutual fear or a negotiated exchange rather than coercion; evidence that the private Turkey assurance was necessary for settlement; evidence that U.S. military pressure was uncontrollable rather than deliberately calibrated.

### H2 — Reciprocal restraint and negotiated reassurance

**Statement.** Mutual fear of nuclear war, reciprocal restraint, a public no-invasion pledge, a private assurance on the Turkish Jupiters, and face-saving arrangements produced the settlement.

**Theoretical expectation.** Both sides prefer avoiding nuclear war to winning the immediate bargaining round. A settlement requires a package that addresses each side's minimum conditions: Soviet withdrawal, U.S. non-invasion, and some assurance on Turkey.

**Observable implications.**
- Soviet communications propose a reciprocal exchange or a no-invasion deal.
- U.S. communications offer assurances while avoiding a public quid pro quo.
- A private channel conveys reassurance that cannot be stated publicly.
- Both sides claim success or avoid humiliation.

**Potential supportive evidence.** Khrushchev's October 26 and 27 letters; the RFK–Dobrynin account; the RFK memorandum; Castro's opposition to concession.

**Potential undermining evidence.** Evidence that the United States refused a Turkey trade and that the Soviets withdrew under pressure alone; evidence that the private assurance was not authoritative or was added after the decision; evidence that domestic politics prevented reciprocal restraint.

### H3 — Domestic, organizational, and alliance constraints

**Statement.** U.S. domestic political pressures, bureaucratic and organizational routines, military autonomy, alliance politics, and Soviet/Cuban leadership constraints may have shaped the available bargaining options, the timing of decisions, and the risk of uncontrolled escalation.

**Status.** H3 is a conditional and cross-cutting explanation. It is not a rival that must be true or false as a whole.

**Theoretical expectation.** Leaders do not choose freely. Domestic audiences, organizational routines, military procedures, and allied/client pressures constrain the menu of acceptable options and can produce actions that outrun central control.

**Observable implications.**
- Domestic political considerations are invoked in decision meetings.
- Military and bureaucratic actors pursue their own procedures or preferences.
- Local military actions, such as the U-2 shootdown, create escalation pressure not ordered by central leaders.
- Cuban leadership pressures Soviet leaders against concession.

**Potential supportive evidence.** ExComm records on military preparations and domestic politics; Castro's October 26 letter; the U-2 passage in the RFK memorandum.

**Potential undermining evidence.** Evidence that central leaders tightly controlled military action; evidence that domestic politics did not constrain the chosen settlement; evidence that organizational behavior was irrelevant to the timing.

### 3.1 Relationship rules

- H1 and H2 may be complementary. The case will not assume that one is the exclusive alternative to the other.
- H3 is cross-cutting. It may explain the path, the timing, or the risk of escalation without explaining the settlement's content.
- A joint posterior will be computed only if the hypothesis set is explicitly treated as mutually exclusive and exhaustive for a bounded question. The default is pairwise evaluation or compatible-hypothesis comparison.
- No hypothesis will be declared true. The case reports which evidence is diagnostic for which claim and which claims remain underdetermined.

---

## 4. Theory–model expressiveness mapping

The simulation model is deliberately narrow. The case must distinguish three levels of expressiveness. This mapping is itself a result of the case design: it shows where simulation can generate observable implications and where historical evidence must carry the argument.

| Mechanism | Model variables / processes that can represent it | What the model can express | What the model cannot express | Consequence for the case |
| --- | --- | --- | --- | --- |
| H1 Coercive signaling and deterrence | resolve, capability, action aggression, perceived hostility, tension, escalation actions, termination threshold | sequences of escalating actions, reciprocal hostility, tension rise, coercive pressure, threshold outcomes | signaling reception, credibility, audience costs, targeted threats, coercive success, private information | model can generate coercive pathways and candidate escalation mechanisms; credibility and success must be assessed from sources |
| H2 Reciprocal restraint and negotiated reassurance | trust, Beta hostility, cooperation, negotiation/concession actions, trust updating, tension de-escalation | reciprocal restraint, trust change, negotiation sequences, tension decline | linked issues (Turkey), private assurances, verification, face-saving, bargaining leverage, third-party guarantees | model can generate restraint/negotiation pathways; the Turkey linkage and private assurance are outside the model |
| H3 Domestic and organizational constraints | none at the actor level; only stochastic action, random draws, and resonance | unintended escalation as a stochastic path; path dependence | domestic politics, bureaucratic politics, organizational routines, civil-military conflict, allied/client pressure | model cannot represent H3; H3 must be evaluated entirely from historical evidence |

The mismatch is not a defect to be fixed by adding modules. It is the analytical point: the workbench should help the researcher see which parts of an explanation are model-expressible and which require independent historical research. No model change is authorized for this case.

---

## 5. Source strategy

### 5.1 Target and actual collection

- **Target:** 8–12 core documents with clear analytical value.
- **Actual available:** 10 distinct documents. Four were locally verified in Phase 3.7 (S01–S04); three were partially verified locally (S05–S07); three were externally verified by the researcher (S10, S11, S13).
- **Metadata-only candidates:** 2 documents (S08, S09), listed in `SOURCE_REGISTER.csv`, not read and not coded.
- **Access failure:** 1 Wilson Center document (S12), recorded as failed.

The case does not claim to be exhaustive archival research. It is a bounded source set designed to support a worked example, not a full historical reconstruction.

### 5.2 Source hierarchy

1. Declassified primary documents and official documentary editions (FRUS, presidential libraries, national archives).
2. Official transcripts and contemporaneous memoranda.
3. Published documentary collections and scholarly editions.
4. Contemporaneous memoirs and participant accounts, used with source criticism.
5. Peer-reviewed secondary scholarship, used for context and triangulation, not as a substitute for primary evidence.
6. Model-generated events and candidate mechanisms, which are **not** empirical evidence and cannot enter an empirical Bayesian update.

### 5.3 Inclusion rules

A source is included only if:
- its title, date, author or institution, and repository can be identified;
- a stable URL or archive reference is recorded;
- the relevant passage can be located in the document, not merely in a search snippet;
- its relationship to the research question is explicit;
- its limitations and dependence on other sources are recorded.

### 5.4 Exclusion rules

Excluded:
- quotations that appear only in search-result summaries or AI-generated summaries;
- documents whose title, date, or provenance cannot be established;
- duplicate copies treated as independent evidence;
- public rhetoric treated as a private belief statement;
- memoirs treated as neutral transcripts;
- model output treated as historical evidence;
- any source that cannot be opened and read.

### 5.5 Source balance

The read set is U.S.-heavy. The Soviet side is represented mainly by Khrushchev's translated letters; Russian-language originals and Soviet Presidium records were not read. The Cuban side is represented by one translated letter from Castro. This imbalance must be disclosed in the case narrative. It limits any claim about Soviet or Cuban motives.

---

## 6. Source register status

`SOURCE_REGISTER.csv` contains twelve entries.

| Status | Count | Meaning |
| --- | ---: | --- |
| `verified_direct` | 4 | Excerpt checked against a directly retrieved transcript in Phase 3.7. |
| `partially_verified` | 3 | Excerpt checked against a reproduction, mirror, or search-index quotation; original page or language not fully checked. |
| `external_assisted_verified` | 3 | Researcher verified the official text through an external browser; local agent did not download it. |
| `metadata_only_not_read` | 2 | Title, date, repository, and URL identified, but the document was not opened and no excerpt was coded. |
| `access_failed` | 1 | Retrieval failed; the document is not used. |

The ten available documents are S01–S07, S10, S11, and S13. The two unread candidates are S08 and S09; S12 failed. The register is a working document, not a claim of completeness.

---

## 7. Evidence coding rules

These rules govern Phase 4.8B. No coding is finalized in Phase 4.8A.

1. **One item per passage.** A document may yield more than one evidence item only if the passages support different observable implications; the items remain in the same dependence group.
2. **Separate text, fact, and interpretation.** Each item records the original excerpt, the historical fact it is taken to establish, and the researcher's interpretation. The interpretation is not part of the excerpt.
3. **Source class.** Only documents in the source hierarchy are classified as `EMPIRICAL_EVIDENCE`. Model events, candidate mechanisms, and researcher inferences are classified as `SIMULATED_EVENT`, `CANDIDATE_MECHANISM`, or `RESEARCHER_JUDGMENT` and are blocked from empirical updates.
4. **No automatic coding.** The researcher assigns the hypothesis link, observable implication, diagnosticity, and confirmation status.
5. **No invented text.** If a passage cannot be located, the item is marked `not_coded` and the gap is reported.
6. **Translation caution.** Translated Soviet and Cuban documents are coded as translations, not as the original language. Translation effects are recorded.
7. **Public rhetoric caution.** Public speeches are coded as strategic public statements, not as private beliefs.
8. **Memoir caution.** Memoirs and later recollections are coded as retrospective accounts, with their contested status recorded.

---

## 8. Dependence rules

The case will not treat multiple references to the same event as independent evidence.

| Dependence group | Items | Rule |
| --- | --- | --- |
| `khrushchev-letters-oct26-27` | S02, S06 | Same author and bargaining sequence; do not multiply as independent observations of Soviet motives. |
| `us-public-executive` | S01, S04 | Public speech and ExComm record are different genres but part of one U.S. executive process; treat as dependent for cumulative updating. |
| `rfk-backchannel` | S05, S07 | The RFK–Dobrynin account and RFK's memorandum concern the same backchannel; the memoir reproduction is not independent of the memorandum. |
| `cuban-leadership` | S03 | Castro's letter is a Cuban leadership statement, not an independent observation of Soviet motives. |
| `translation-lineage` | S02, S03, S06 | English translations may share translation lineage; do not treat them as independent language versions. |

If a joint likelihood is used, it must be supplied explicitly for the group. The default is pairwise evaluation with dependence disclosed.

---

## 9. Bayesian judgment principles

Phase 4.8A does not assign priors or likelihoods. Phase 4.8B will follow these rules:

1. Priors and likelihoods are researcher judgments, not statistical estimates.
2. No joint posterior unless the hypothesis set is explicitly mutually exclusive and exhaustive for the bounded question.
3. Compatible hypotheses receive pairwise updates or a qualitative comparison.
4. Every numeric judgment is accompanied by a justification and a plausible range.
5. Sensitivity analysis varies priors and likelihoods one factor at a time; if the ranking reverses, the reversal is retained.
6. No MCMC, no empirical calibration, and no claim that the posterior is a measured quantity.
7. The posterior, if computed, describes relative plausibility under the researcher's judgments, not the probability that a hypothesis is true.

---

## 10. Simulation and counterfactual plan for Phase 4.8B

No simulation was run in Phase 4.8A. Phase 4.8B executed this plan with `single_shared`, the browser default; the results are in `CASE_WORKED_EXAMPLE.md` and `case_demo.json`. The plan below is retained as the pre-specified design.

### 10.1 Simulation

- Use the existing Cuban crisis scenario in CrisisTrace.
- Mark every parameter as an **illustrative assumption**, not a historical measurement.
- Pre-specify a seed block of no more than 20 seeds before viewing formal output.
- Select one run for detailed trace display using a disclosed rule (for example, the median final-tension run or a pre-specified seed).
- Do not delete runs that fail to match the historical outcome.
- Report decision inputs, action probabilities, tension path, candidate mechanisms, and the mechanisms the model cannot express.

### 10.2 Counterfactual

- Execute one existing intervention with a clear interpretive value.
- Use the same seed for baseline and branch.
- State the mapping between the intervention variable and the historical concept, and the limits of that mapping.
- Report the result as a model-conditional contrast, not a historical counterfactual or policy effect.
- Do not run additional sensitivity experiments in Phase 4.8B.

### 10.3 End-to-end workflow

The case must pass through: Research Design → Hypotheses → Simulation → Trace Review → Candidate Mechanisms → Historical Evidence → Bayesian Evaluation → Counterfactual Comparison → Export. The run must verify that model-generated events cannot enter the empirical Bayesian update.

---

## 11. Stop conditions

Stop the subphase and report if:

- fewer than eight documents can be read;
- a key source cannot be accessed and no public substitute is available;
- a quotation or archive identifier cannot be verified;
- the hypothesis set would require a model change to be expressible;
- the case would require a claim of empirical validation or historical prediction;
- the researcher has not confirmed the protocol and hypotheses.

The document-count condition is now satisfied by ten available documents. The case may proceed to Phase 4.8B. Evidence remains provisional until the researcher confirms the codings and numeric judgments.

---

## 12. Developer decisions recorded before Phase 4.8B

1. **Source access.** The mechanical 8–12 requirement is waived. Ten available documents are accepted: S01–S07, S10, S11, and S13. S08 and S09 remain unread; S12 failed. No further source search is required for the worked example.
2. **Hypotheses.** H1 is renamed **Coercive Pressure and Compellence**; H2 remains **Reciprocal Restraint and Negotiated Reassurance**; H3 is expanded to **Domestic, Organizational, and Alliance Constraints** and treated as conditional/cross-cutting.
3. **Outcome statement.** The four-part settlement description in Section 2.3 is confirmed, with a clear distinction between the 28 October announcement and later implementation.
4. **RFK–Dobrynin material.** S05 remains background and source-criticism material. S13, Dobrynin's contemporaneous cable as reprinted in the same article, is the preferred private-assurance source. S05, S07, and S13 are one backchannel group and must not be multiplied as independent observations.
5. **Source imbalance.** The U.S.-heavy source set is accepted with explicit disclosure. No additional Soviet or Cuban archival research is required for this worked example.
6. **Case framing.** Confirmed: a bounded historical worked example, not validation, prediction, or an independent historical study.

Phase 4.8B may proceed. All numeric priors and likelihoods remain **proposed illustrative judgments** until the researcher confirms them.

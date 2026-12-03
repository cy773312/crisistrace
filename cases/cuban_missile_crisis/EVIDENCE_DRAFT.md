# EVIDENCE DRAFT — Cuban Missile Crisis, 16–28 October 1962

- Phase: 4.8A — draft only
- Date: 2026-12-03
- Status: **DRAFT; no evidence item is confirmed; no priors or likelihoods assigned; no posterior computed**
- Source register: `cases/cuban_missile_crisis/SOURCE_REGISTER.csv`
- Protocol: `cases/cuban_missile_crisis/CASE_PROTOCOL.md`

---

## 1. What this file is and is not

This file records candidate evidence passages extracted from the ten available documents: S01–S07 from the Phase 3.7 workflow and S10, S11, and S13 from the researcher's external verification. It separates the document text from the researcher's interpretation and maps each passage to the three hypotheses in the case protocol.

It is **not** a final evidence table. It does not assign $P(E\mid H)$ or $P(E\mid\neg H)$, does not compute a posterior, and does not select a winning explanation. Those tasks belong to Phase 4.8B and require the developer's confirmation of the protocol and hypotheses.

The two metadata-only sources (S08, S09) and the failed source (S12) are not coded here. They are listed at the end so that the gap is visible.

---

## 2. Coding conventions

- **Excerpt:** a short verbatim passage from the source, kept under 50 words. Ellipses mark omitted text.
- **Location:** a section, paragraph, or page locator where available. Web transcripts without pagination are marked `n.p.`.
- **Document fact:** what the passage establishes at the level of the document.
- **Researcher interpretation:** the inference the researcher might draw; explicitly not part of the excerpt.
- **Hypotheses:** the hypotheses for which the passage is potentially diagnostic. "Primary" means the passage speaks directly to that hypothesis; "secondary" means it bears on it indirectly.
- **Diagnosticity:** a qualitative judgment (`strong`, `moderate`, `weak`, `ambiguous`) about how much the passage should discriminate among H1, H2, and H3. It is not a probability.
- **Status:** `DRAFT_PENDING_RESEARCHER_CONFIRMATION` for every item.

---

## 3. Candidate evidence items

### E01 — Public quarantine demand (S01)

- **Source:** S01, Kennedy's radio and television report, 22 October 1962.
- **Excerpt:** "To halt this offensive buildup, a strict quarantine on all offensive military equipment under shipment to Cuba is being initiated. All ships of any kind bound for Cuba from whatever nation or port will, if found to contain cargoes of offensive weapons, be turned back."
- **Location:** public address, enumerated "First" section; n.p.
- **Document fact:** The United States publicly announced a quarantine on offensive military shipments to Cuba.
- **Researcher interpretation:** The speech publicly committed the United States to a coercive instrument and raised the cost of continued Soviet deployment. It is consistent with H1's emphasis on a visible threat, but it does not show that the threat caused the withdrawal.
- **Hypotheses:** H1 primary; H2 secondary (the speech also acknowledges nuclear costs); H3 weak.
- **Observable implication:** H1 predicts a public coercive demand before withdrawal; the passage confirms the demand, not its causal effect.
- **Dependence:** `us-public-executive`; do not treat as independent of S04 for cumulative updating.
- **Source criticism:** Strategic public rhetoric, not a private belief statement. The speech is designed for domestic and allied audiences.
- **Diagnosticity:** moderate for H1; weak for H2 and H3.
- **Status:** `DRAFT_PENDING_RESEARCHER_CONFIRMATION`.

### E02 — Conditional no-invasion offer (S02)

- **Source:** S02, Khrushchev to Kennedy, 26 October 1962.
- **Excerpt:** "I propose: We, for our part, will declare that our ships, bound for Cuba, will not carry any kind of armaments. You would declare that the United States will not invade Cuba with its forces and will not support any sort of forces which might intend to carry out an invasion of Cuba. Then the necessity for the presence of our military specialists in Cuba would disappear."
- **Location:** letter body; Department of State telegram, Moscow, 26 October 1962, 7 p.m.; n.p.
- **Document fact:** Khrushchev proposed a reciprocal declaration: no armaments on Soviet ships and a U.S. no-invasion pledge, after which Soviet military specialists would leave Cuba.
- **Researcher interpretation:** The passage is a bargaining offer that links Soviet withdrawal to a U.S. assurance. It is consistent with H2's reciprocal-reassurance account, but it is also compatible with H1 if the offer is a response to pressure.
- **Hypotheses:** H2 primary; H1 secondary; H3 weak.
- **Observable implication:** H2 predicts a reciprocal package addressing both sides' minimum conditions; the passage confirms the offer, not its acceptance or sincerity.
- **Dependence:** `khrushchev-letters-oct26-27`; same author and sequence as S06. Do not multiply S02 and S06 as independent evidence.
- **Source criticism:** Bargaining document; English translation; the offer may be tactical. The passage does not mention Turkey.
- **Diagnosticity:** moderate for H2; weak-to-moderate for H1.
- **Status:** `DRAFT_PENDING_RESEARCHER_CONFIRMATION`.

### E03 — Castro's warning of nuclear escalation (S03)

- **Source:** S03, Castro to Khrushchev, 26 October 1962.
- **Excerpt:** "If the second variant takes place and the imperialists invade Cuba with the aim of occupying it, the dangers of their aggressive policy are so great that after such an invasion the Soviet Union must never allow circumstances in which the imperialists could carry out a nuclear first strike against it."
- **Location:** letter body; JFK Library English translation; n.p.
- **Document fact:** Castro warned that a U.S. invasion would create a situation in which the Soviet Union must not permit a nuclear first strike.
- **Researcher interpretation:** The passage shows client pressure toward a harder line and a concern that local escalation could escape control. It is relevant to H3's organizational/alliance-constraint theme, not to a purely bilateral H1/H2 account.
- **Hypotheses:** H3 primary (client pressure and escalation risk); H1 and H2 weak.
- **Observable implication:** H3 predicts that allied/client preferences constrain the settlement; the passage confirms Castro's opposition to concession, not its effect on Soviet decisions.
- **Dependence:** `cuban-leadership`; not an observation of Soviet motives.
- **Source criticism:** English translation of a Cuban leadership statement; strategic and ideological framing; the passage does not establish that Castro's preference shaped the outcome.
- **Diagnosticity:** moderate for H3; weak for H1 and H2.
- **Status:** `DRAFT_PENDING_RESEARCHER_CONFIRMATION`.

### E04 — Military pressure and invasion preparation (S04)

- **Source:** S04, summary record of the ninth ExComm meeting, 27 October 1962.
- **Excerpt:** "Secretary McNamara recommended, and the President approved, the call up of twenty-four air reserve squadrons, involving 14,000 personnel and 300 troop carriers. The call up of the air reserve squadrons is necessary to the invasion plan and will also serve to keep the pressure on the Russians."
- **Location:** summary record, 27 October 1962, 9 p.m.; n.p.
- **Document fact:** The President approved a military call-up that was both necessary for invasion planning and intended to maintain pressure on the Soviets.
- **Researcher interpretation:** The passage shows deliberate coercive signaling through military preparation. It supports H1's pressure mechanism and H3's military-organizational theme, but it does not show that pressure caused the withdrawal.
- **Hypotheses:** H1 primary; H3 secondary; H2 weak.
- **Observable implication:** H1 predicts visible military pressure before concession; the passage confirms the pressure, not its effect.
- **Dependence:** `us-public-executive`; same executive process as S01.
- **Source criticism:** Summary record, not a verbatim transcript; military and executive audience; may omit dissent and uncertainty.
- **Diagnosticity:** moderate for H1; moderate for H3; weak for H2.
- **Status:** `DRAFT_PENDING_RESEARCHER_CONFIRMATION`.

### E05 — Private assurance on Turkey (S05)

- **Source:** S05, Hershberg's article reproducing Robert F. Kennedy's account of the 27 October 1962 Dobrynin meeting.
- **Excerpt:** "However, I said, President Kennedy had been anxious to remove those missiles from Italy and Turkey for a long period of time. He had ordered their removal some time ago, and it was our judgment that, within a short time after this crisis was over, those missiles would be gone."
- **Location:** quoted passage in Hershberg's article; original RFK memoir page not retrieved.
- **Document fact:** According to Robert Kennedy's account, he told Dobrynin that the President had wanted to remove the Jupiter missiles from Italy and Turkey and expected them to be gone soon after the crisis.
- **Researcher interpretation:** The passage is the core support for H2's private-assurance mechanism. It is also compatible with H1 if the assurance was a face-saving supplement to coercion. It is a retrospective, self-serving account, and Dobrynin's later accounts and some scholarship dispute elements.
- **Hypotheses:** H2 primary; H1 mixed; H3 weak.
- **Observable implication:** H2 predicts a private assurance that cannot be stated publicly; the passage confirms the account, not the assurance's causal necessity.
- **Dependence:** `rfk-backchannel`; same backchannel as S07. Do not treat as independent.
- **Source criticism:** Secondary reproduction of a memoir; original 1969 page not retrieved; contested; not a neutral transcript.
- **Diagnosticity:** moderate for H2, conditional on accepting the account; weak for H1 and H3.
**Status:** `DRAFT_PENDING_RESEARCHER_CONFIRMATION`.
**Update (2026-12-03):** The same Hershberg article reproduces Dobrynin's contemporaneous cable (S13), which is a stronger source for the private assurance than RFK's retrospective memoir. S05 is retained as background and source criticism, not as an independent numeric update.

### E06 — Turkey linkage (S06)

- **Source:** S06, Khrushchev to Kennedy, 27 October 1962.
- **Excerpt:** "We are willing to remove from Cuba the means which you regard as offensive. ... Your representatives will make a declaration to the effect that the United States, for its part, considering the uneasiness and anxiety of the Soviet State, will remove its analogous means from Turkey."
- **Location:** letter body; FRUS Vol. VI, Doc. 66; n.p.
- **Document fact:** Khrushchev offered to remove the Cuban missiles in exchange for a U.S. declaration that it would remove analogous means from Turkey.
- **Researcher interpretation:** The passage confirms that the Soviet side explicitly linked Cuba and Turkey. It supports H2's negotiated-exchange account and is also consistent with H1's bargaining-under-pressure account.
- **Hypotheses:** H2 primary; H1 mixed; H3 weak.
- **Observable implication:** H2 predicts a linked settlement; the passage confirms the demand, not the final terms.
- **Dependence:** `khrushchev-letters-oct26-27`; same author and sequence as S02.
- **Source criticism:** Bargaining document; translation; the Turkey proposal may be a maximal demand rather than a sincere final offer.
- **Diagnosticity:** moderate for H2; weak-to-moderate for H1.
- **Status:** `DRAFT_PENDING_RESEARCHER_CONFIRMATION`.

### E07 — Formal refusal of a public quid pro quo (S07)

- **Source:** S07, Robert F. Kennedy memorandum to Secretary Rusk, 30 October 1962.
- **Excerpt:** "He then asked me about Khrushchev's other proposal dealing with the removal of the missiles from Turkey. I replied that there could be no quid pro quo—no deal of this kind could be made. This was a matter that had to be considered by NATO and that it was up to NATO to make the decision."
- **Location:** memorandum body; FRUS Vol. XI, Doc. 96; n.p.
- **Document fact:** According to the memorandum, Kennedy told Dobrynin that there could be no public quid pro quo on Turkey and that NATO would decide.
- **Researcher interpretation:** The passage shows the United States refused a public Turkey trade while keeping a private channel open. It supports H1's formal position and H2's distinction between public refusal and private assurance. It does not establish that a secret assurance was given; that claim depends on S05 and is contested.
- **Hypotheses:** H1 primary (formal no-quid-pro-quo); H2 mixed (private channel); H3 weak.
- **Observable implication:** H1 predicts a public refusal of linkage; H2 predicts a private assurance that preserves the public refusal. The passage is consistent with both.
- **Dependence:** `rfk-backchannel`; same backchannel as S05.
- **Source criticism:** Contemporaneous but self-serving participant account; records the formal position, not necessarily the full conversation.
- **Diagnosticity:** moderate for H1; moderate for H2's public/private distinction; weak for H3.
- **Status:** `DRAFT_PENDING_RESEARCHER_CONFIRMATION`.

### E08 — U-2 shootdown during negotiation (S07, second passage)

- **Source:** S07, same memorandum, separate passage.
- **Excerpt:** "I explained to him that in the last two hours we had found that our planes flying over Cuba had been fired upon and that one of our U-2's had been shot down and the pilot killed. I said these men were flying unarmed planes."
- **Location:** memorandum body; FRUS Vol. XI, Doc. 96; n.p.
- **Document fact:** A U.S. U-2 was shot down and its pilot killed while the settlement was being negotiated.
- **Researcher interpretation:** The passage shows that local military action created escalation pressure during the negotiation. It is relevant to H3's organizational/control theme, but it does not establish that the shootdown was unauthorized or that it shaped the settlement.
- **Hypotheses:** H3 primary; H1 and H2 secondary (escalation risk).
- **Observable implication:** H3 predicts that military action can outrun central control; the passage confirms the incident, not its causal effect.
- **Dependence:** `rfk-backchannel`; same document as E07. Do not multiply E07 and E08.
- **Source criticism:** Same self-serving memorandum; the unauthorized nature of the shootdown is not established by the excerpt alone.
- **Diagnosticity:** moderate for H3; weak for H1 and H2.
- **Status:** `DRAFT_PENDING_RESEARCHER_CONFIRMATION`.

---

### E09 — Kennedy's October 27 reply (S10)

- **Source:** S10, telegram from the Department of State to the Embassy in the Soviet Union, 27 October 1962.
- **Excerpt:** "[External-assisted verification summary, not a verbatim quotation] Kennedy proposed the removal of Soviet offensive weapons under United Nations observation and supervision. In return, subject to adequate arrangements, the United States would remove the quarantine and provide assurances against an invasion of Cuba."
- **Location:** FRUS Vol. XI, Doc. 95, p. 269; externally verified by the researcher.
- **Document fact:** The United States offered a conditional settlement: UN-observed removal, quarantine relief, and a no-invasion assurance.
- **Researcher interpretation:** The passage shows a negotiated package, not a unilateral demand. It supports H2's reciprocal-assurance account and is also compatible with H1 because the offer followed coercive pressure.
- **Hypotheses:** H2 primary; H1 secondary; H3 weak.
- **Observable implication:** H2 predicts a public offer that addresses Soviet minimum conditions; the passage confirms the offer, not its causal sufficiency.
- **Dependence:** `us-public-offer`; part of the settlement package with S11 and S13. Do not multiply as independent.
- **Source criticism:** Diplomatic telegram; public text omits the private Turkey assurance; summary not verbatim.
- **Diagnosticity:** moderate for H2; weak-to-moderate for H1.
- **Status:** `DRAFT_PENDING_RESEARCHER_CONFIRMATION`.

### E10 — Khrushchev's October 28 acceptance (S11)

- **Source:** S11, message from Chairman Khrushchev to President Kennedy, 28 October 1962.
- **Excerpt:** "[External-assisted verification summary, not a verbatim quotation] Khrushchev announced that the Soviet government had ordered the dismantling and return of the weapons. He explicitly connected the American non-invasion assurance with the disappearance of the stated reasons for providing military assistance to Cuba."
- **Location:** FRUS Vol. XI, Doc. 102, p. 280; externally verified by the researcher.
- **Document fact:** The Soviet government announced the dismantling and return of the weapons and publicly linked the decision to the U.S. non-invasion assurance.
- **Researcher interpretation:** The passage is the strongest public Soviet statement consistent with H2. It is a public justification, not proof of all private motives, and it is dependent on the preceding bargaining sequence.
- **Hypotheses:** H2 primary; H1 secondary; H3 weak.
- **Observable implication:** H2 predicts that Soviet acceptance would be publicly tied to an assurance; the passage confirms the tie, not the assurance's necessity.
- **Dependence:** `soviet-public-acceptance`; same bargaining sequence as S02, S06, S10, S13. Do not multiply.
- **Source criticism:** Public leadership statement; translation; may omit private motives and coercive pressure.
- **Diagnosticity:** moderate for H2; weak for H1 and H3.
- **Status:** `DRAFT_PENDING_RESEARCHER_CONFIRMATION`.

### E11 — Dobrynin's contemporaneous cable (S13)

- **Source:** S13, Dobrynin's cable to the Soviet Foreign Ministry, 27 October 1962, English reprint in Hershberg (1995).
- **Excerpt:** "[External-assisted verification summary, not a verbatim quotation] Dobrynin reported that Robert Kennedy conveyed the president's willingness to resolve the Turkish missile issue privately, referred to a period of four to five months, and emphasized the confidentiality of the arrangement and the political difficulties of public discussion within NATO."
- **Location:** Hershberg, CWIHP Bulletin No. 5 (Spring 1995), reproducing the cable; original in the Russian Foreign Ministry archives; English translation from Lebow and Stein (1994), appendix, pp. 523–526.
- **Document fact:** The Soviet ambassador reported a private U.S. assurance on Turkey, a four-to-five-month horizon, and the need for confidentiality.
- **Researcher interpretation:** The cable is stronger evidence for a private assurance than RFK's retrospective memoir because it is contemporaneous and from the Soviet side. It supports H2 and also records U.S. concern about uncontrolled escalation (H3).
- **Hypotheses:** H2 primary; H1 mixed; H3 secondary (escalation-risk concern).
- **Observable implication:** H2 predicts a private channel that cannot be stated publicly; the cable confirms the channel and the assurance, not its causal weight.
- **Dependence:** `rfk-backchannel` with S05 and S07. All three are one backchannel group; do not treat as independent observations.
- **Source criticism:** Participant report, not a neutral transcript; English translation of a Russian cable; original Russian text not checked.
- **Diagnosticity:** moderate for H2; weak for H1; weak-to-moderate for H3.
- **Status:** `DRAFT_PENDING_RESEARCHER_CONFIRMATION`.

## 4. Summary table

| ID | Source | Passage theme | H1 | H2 | H3 | Diagnosticity | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| E01 | S01 | Public quarantine demand | primary | secondary | weak | moderate H1 | DRAFT |
| E02 | S02 | Conditional no-invasion offer | secondary | primary | weak | moderate H2 | DRAFT |
| E03 | S03 | Castro warns of nuclear escalation | weak | weak | primary | moderate H3 | DRAFT |
| E04 | S04 | Military call-up as pressure | primary | weak | secondary | moderate H1/H3 | DRAFT |
| E05 | S05 | Private assurance on Turkey | mixed | primary | weak | moderate H2 (contested) | DRAFT |
| E06 | S06 | Explicit Turkey linkage | mixed | primary | weak | moderate H2 | DRAFT |
| E07 | S07 | Formal refusal of quid pro quo | primary | mixed | weak | moderate H1/H2 | DRAFT |
| E08 | S07 | U-2 shootdown | secondary | secondary | primary | moderate H3 | DRAFT |
| E09 | S10 | Conditional settlement offer | secondary | primary | weak | moderate H2 | DRAFT |
| E10 | S11 | Soviet acceptance linked to assurance | secondary | primary | weak | moderate H2 | DRAFT |
| E11 | S13 | Private assurance on Turkey | mixed | primary | secondary | moderate H2 | DRAFT |

No column in this table is a probability. "Primary" and "secondary" describe the hypothesis to which the passage speaks, not the strength of support.

---

## 5. What the draft suggests qualitatively

The available documents do not support a single-mechanism verdict. The public U.S. record (E01, E04) is consistent with coercive pressure. The Soviet letters (E02, E06), the public settlement exchange (E09, E10), and the backchannel (E05, E07, E11) are consistent with a negotiated package that included a public no-invasion pledge and a private assurance on Turkey. Castro's letter (E03) and the U-2 passage (E08) point to client pressure and escalation risk that a bilateral H1/H2 account omits.

The most defensible qualitative reading is a **combined H1 + H2 account with an H3 escalation-risk component**, but the evidence is not sufficient to assign weights. The private-assurance evidence is contested and depends on retrospective accounts. The Soviet side is represented mainly by translated letters, not archival records. The Cuban side is represented by one translated letter. These gaps must remain visible in the case narrative.

This reading is a researcher interpretation, not a finding of the software.

---

## 6. Model-expressiveness implications

| Evidence theme | Can the model represent it? | Consequence |
| --- | --- | --- |
| Public coercive demand and military pressure (E01, E04) | Partly: resolve, action aggression, perceived hostility, tension; not credibility or signaling reception | Model can generate coercive pathways; the causal effect of credibility must come from sources. |
| Conditional no-invasion offer and Turkey linkage (E02, E06) | Partly: trust, negotiation, concession, reciprocity; not linked issues or private assurances | Model can generate negotiation/restraint pathways; the Turkey linkage is outside the model. |
| Private assurance and public/private distinction (E05, E07, E11) | No: no private channel or audience-cost mechanism | Must be assessed from historical evidence; model cannot adjudicate. |
| Client pressure and escalation risk (E03, E08) | No: no Cuban actor autonomy, no organizational routines, no civil-military friction | H3 is an evidence-only explanation; the model can only show stochastic escalation, not organizational politics. |

This table is the core of the worked example: it shows how the workbench helps the researcher separate what the simulation can explore from what only the sources can establish.

---

## 7. Sources not coded

The following sources are in the register but were not read. They are not evidence.

| ID | Document | Status | Why not coded |
| --- | --- | --- | --- |
| S08 | FRUS Vol. XI, Doc. 18, 16 October 1962 | metadata only | Not opened; no excerpt. |
| S09 | FRUS Vol. XI, Doc. 21, 16 October 1962 | metadata only | Not opened; no excerpt. |
| S12 | Wilson Center document 112633 | access failed | HTTP 000; no content. |

The two missing documents are early ExComm discussions (S08, S09). The settlement documents (S10, S11) and the Dobrynin cable (S13) are now available through external assisted verification. The absence of S08 and S09 limits the account of the decision process before 22 October, not the account of the settlement itself.

---

## 8. Status after Phase 4.8B

1. H1, H2, and H3 have been revised as recorded in the case protocol.
2. Ten documents are available; S08 and S09 remain unread; S12 failed.
3. S05 remains background; S13 is the preferred private-assurance source. S05, S07, and S13 are one backchannel group.
4. The illustrative Bayesian update in `case_demo.json` uses a binary proposition and proposed values. It is not a researcher-final posterior.
5. The simulation, trace, candidate mechanism, counterfactual, and isolation demonstration are in `case_demo.json` and `CASE_WORKED_EXAMPLE.md`.

No item in this draft is confirmed. The historical conclusion remains a researcher interpretation.

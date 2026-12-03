# AI Usage Disclosure — CrisisTrace

- Last updated: 2026-12-03
- Status: Round 1 author response received; the current disclosure is an approval candidate, not approved. Do not use “reviewed all AI-assisted output,” “independently implemented the software,” or “independently formulated all mathematical models.” The current full text is in `PHASE6_CONFIRMATIONS.md` §3 and `paper/manuscript.md`.
- Principle: AI is not an author; the developer retains responsibility for the research, the software, and every published claim.

---

## 1. Tools and scope

The developer used **Claude Code**, an agentic coding interface, as a development and writing assistant. Exact model identifiers, dates, and transcripts are retained in the local session records. The assistant was used for:

| Activity | Extent | Examples |
| --- | --- | --- |
| Code implementation and refactoring | Substantial | simulation, tracing, Bayesian evidence layer, counterfactual engine, tests, export, interface components |
| Testing and debugging | Substantial | unit, integration, schema, Python reference, and browser tests |
| Documentation | Substantial | model notes, provenance notes, reproduction instructions, README, release preparation |
| Manuscript drafting and editing | Substantial | English manuscript structure, prose, tables, citation formatting |
| Literature and source organization | Assistance | organizing references and source-register fields; the developer selected and interpreted the case evidence |
| Internal review | Assistance | AI-generated reviews and audits used as internal checks, not external peer review |
| Research design and theory | Developer-led, AI-assisted | the developer set the research question, hypotheses, model requirements, case protocol, and interpretation; AI assisted with theoretical elaboration and mathematical formalization |
| Empirical evidence and citations | Developer-led | the developer selected sources and approved factual claims; citations were checked against records, not invented by the assistant |
| Images and video | None | no AI-generated images or video are used |

The assistant proposed options and drafted text and code. The developer made the research decisions, reviewed outputs, ran and inspected the software, and accepts responsibility for the final artifact.

## 2. What AI did not do

- AI is not an author or co-author.
- AI did not independently validate a historical claim or create empirical evidence.
- AI did not replace the researcher's coding of evidence, priors, likelihoods, or causal interpretation.
- AI-generated internal reviews are not external peer review.
- AI did not generate the case's archival quotations; quotations come from the recorded sources.

## 3. Prompt and output records

Session transcripts and tool outputs are retained locally by the development environment. They have not been curated into a public prompt appendix. If a venue requires prompt-level disclosure, the developer must decide what to publish and what to redact.

## 4. Suggested public disclosure

**No text is approved.** The current human-conceived, AI-driven, human-accountable statement and the current
author-contribution statement are in `PHASE6_CONFIRMATIONS.md` §3 and PDF pp. 20–21. They
disclose extensive AI use and do not claim that the author reviewed every AI output or
independently implemented the software.

Do not describe the author as having independently implemented the software or
independently formulated all mathematical models unless the author confirms it.

## 5. Channel requirements

| Channel | Requirement | Status |
| --- | --- | --- |
| arXiv | Disclose significant generative-AI assistance; author responsibility | Wording ready; developer approval pending |
| GitHub | Accurate project and AI disclosure | `README.md` and this file; approval pending |
| Zenodo | Metadata consistent with the release | Pending release |
| Conference or journal | Follow the venue's AI policy | Venue not selected |

## 6. Prohibited uses

- Do not list AI as an author.
- Do not present AI-generated internal review as external peer review.
- Do not use AI to invent citations, data, quotations, or case facts.
- Do not publish unreviewed AI output as a research finding.

## 7. Change log

| Date | Change |
| --- | --- |
| 2026-12-02 | Initial record; code assistance confirmed. |
| 2026-12-03 | Expanded to cover testing, documentation, manuscript drafting, literature organization, and release preparation; clarified developer responsibility and prompt retention. |

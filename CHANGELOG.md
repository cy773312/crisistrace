# CHANGELOG — CrisisTrace `pro/`

- 格式：Keep a Changelog 风格；日期为本地日期；只记录已发生的事实。
- 注意：本文件不把“计划”写成“已完成”；计划见 `REVISED_ROADMAP.md`。
- Historical note: entries below record earlier project states, including the Phase 5
  proprietary position. The current `v2.0.0-prng` release is licensed under
  Apache-2.0 (code) and CC BY 4.0 (original documentation/data).

---

## [2026-12-03] v2.0.0-prng — public GitHub release

### Changed

- Published the research core at https://github.com/cy773312/crisistrace (release tag `v2.0.0-prng`). `VERSION.json`, `README.md`, `START_HERE.md`, `PACKAGE_MANIFEST.md`, `CITATION.cff`, `COPYRIGHT.md`, `AUTHORSHIP.md`, and `NOTICE` now record the public repository instead of describing the package as a pending candidate.
- Added a package `.gitignore` for `node_modules/`, build output, browser-test artifacts, and `.DS_Store`.
- The author's contact email remains withheld from the package pending explicit approval of a public address. A Zenodo DOI remains pending the archive of the `v2.0.0-prng` release.

## [2026-12-03] v2.0.0-prng candidate — UI v2 default, license activation, build-size correction

### Fixed

- The browser entry (`src/main.jsx`) now selects `crisistrace-model/v2.0.0-prng` before rendering. The library default remains v1 so frozen v1 tests and archived results are not silently changed. Added a visible model badge and `data-model-version`.
- `cases/cuban_missile_crisis/v2/case_record.json` was stale v1 (seed 31004, 65.88). Regenerated under v2 (seed 31016, 57.92); `run-case-demo.mjs` now writes both `case_demo.json` and `case_record.json`.
- Corrected the v2 production build size from the stale v1 value 963.72 kB to 966.11 kB (289.7 kB gzip) in the manuscript, package docs, and audits.
- Added UI/v2 regression tests: 89 test files / 850 tests; numerical audit 50 checks; manuscript audit 43 checks. A Chromium E2E test enters seed 31016 in the browser and observes Asymmetric compromise and final tension 57.92.

### Changed

- Activated Apache-2.0 (code) and CC BY 4.0 (original documentation/data); added `NOTICE`; renamed `LICENSE_PENDING.md` to `LICENSE_DECISION.md` and removed it from the package; updated package `README.md`, `VERSION.json`, `COPYRIGHT.md`, `CITATION.cff`, and `THIRD_PARTY_LICENSES.md`.
- Rebuilt `paper/manuscript_jcss_submission.pdf` and `paper/manuscript_ssrn_v2_revision.pdf` (33 pages; main text 22).
- Simplified the candidate package root: added `START_HERE.md`; moved v1-era audit docs to `docs/history/`; excluded internal `review/` and v1 `figures/`; retained expanded v1 `results/` because artifact tests read it; dropped the duplicate `README_PROJECT.md`.
- Final editorial pass: removed the duplicated Section 7.5 sentence; added Figure 2 (v2 UI, seed 31016); removed the stray Figure 1 label; forced Table 8 onto one page; restored Lazer 2009/2020 and Dilaver & Gilbert 2023 citations (39/39 cited); removed the "Preprint candidate" title-page label.

## [2026-12-03] v2.0.0-prng — JCSS revision and open-source candidate

### Added

- `src/logic/rng-v2.js`, `src/logic/modelVersion.js`, `src/logic/rngFactory.js`: xoshiro128** output, SplitMix64-derived domain-separated streams, and v1/v2 model-version selection.
- `results-v2/`, `figures-v2/`, `cases/cuban_missile_crisis/v2/`: v2 experiment outputs and case JSON.
- `archive/v1-ssrn-preprint/`: frozen v1 source, manifest, results tree, and `v1-results.tar.gz`.
- `paper/manuscript_jcss_submission.pdf`, `paper/manuscript_ssrn_v2_revision.pdf`, `paper/audit_manuscript_v2.py`, `paper/REPRODUCTION_EXPECTATIONS.json`.
- `scripts/reproduce-paper.sh`, `scripts/check-paper-numbers.mjs`.
- `license-drafts/LICENSE`, `license-drafts/LICENSE-DATA`, `license-drafts/README.md`, `cover_letter_jcss.md`.

### Changed

- `package.json`/`package-lock.json` version `2.0.0-prng`; package builder and `run.sh` updated for v2 case/experiment and paper-level reproduction.
- `paper/manuscript.md`: v2 numbers; conformance verification reframing; workflow architecture comparison; stylized illustrative Bayesian bounds; transparent AI use disclosure; Code Availability describes a prepared, not yet public, open-source release.
- `cases/cuban_missile_crisis/SOURCE_REGISTER.csv`: S08/S09/S12 moved to `SOURCE_REGISTER_ARCHIVE.csv`; active chain retains accessible sources.
- `experiments/counterfactual/MANIFEST.json`, `benchmarks/BENCHMARK_MANIFEST.json`: v2 script hashes; v1 manifests archived.
- Internal folder names sanitized to `<internal-material>` in public-facing docs.

### Verification

- Superseded by the 2026-12-03 candidate fix entry: UI v2 default, 850 tests, 50 numerical checks, 43 manuscript checks, build 966.11 kB.
- Original clean package run: exit 0; 89 JS test files / 848 tests, 21 Python tests, 43 numerical checks.
- `python3 -I paper/audit_manuscript_v2.py`: 40/40 checks (before the candidate fix).
- `scripts/reproduce-paper.sh`: exit 0.
- Manuscript: 33 PDF pages total; main text 22 pages (Conclusion starts p21, References p23).
- No public repository, push, SSRN update, or JCSS submission.

### Notes

- The v1 SSRN working paper remains the prior version; v2 is a substantive revision and the two result sets are not mixed.
- License drafts are prepared but not active; final activation and public release are human gates.
- No independent reproduction, external peer review, or user study is claimed.

---

## [2026-12-03] Phase 8.3 — RNG v2 module (first increment)

### Added

- `src/logic/rngV2.js`: xoshiro128** output generator with SplitMix64 seed derivation and explicit domain separation.
- `tests/randomness/rngV2.protest.js`: 12 tests covering reference vectors, determinism, range, stream identity, domain separation, and a 10,000-slot collision check.

### Changed

- `DECISIONS.md`: added D-030–D-037 for the JCSS open-core, license, patent, streamlined PRNG, author-led Cuban case, no-user-study, and manuscript-reconstruction decisions.
- `phase8/LICENSE_PENDING.md`, `phase8/PACKAGE_README.md`: recorded Apache-2.0 (code) + CC BY 4.0 (docs/data) as the author's selected licenses; release gate remains pending factual confirmations.
- `scripts/build-jcss-candidate.sh`: sanitizer now replaces internal material names in the package copy and handles per-file changes correctly.

### Verification

- `npm test`: 88 files, 845 tests passed.
- `npx vitest run tests/randomness/rngV2.protest.js`: 12/12 passed.
- No engine integration yet; `crisistrace-model/v1` remains the default. v2 is opt-in until the integration commit.

### Notes

- RNG v2 is a separate module; frozen v1 results are unchanged.
- The reference vectors are from a separately implemented Python reference of the same algorithm, not an external statistical certification.
- No public release; license gate pending.

---

## [2026-12-03] Phase 8.2 — original-version reproduction and open candidate

### Added

- `phase8/PHASE8_2_REPRODUCTION_REPORT.md`: original-version reproduction results, clean-environment run, and the `case_demo.json` matcher v1/v2 metadata drift.
- `phase8/PHASE8_2_HANDOFF.md`: the seven Phase 8.2 deliverables and stop point.
- `phase8/PACKAGE_README.md`, `phase8/PACKAGE_MANIFEST.md`, `phase8/LICENSE_PENDING.md`, `phase8/RUN.md`, `phase8/run.sh`: open-source candidate package documentation and unified run entry.
- `phase8/PHASE8_3_PRNG_MIGRATION_PLAN.md`, `PHASE8_3_AFFECTED_EXPERIMENTS.md`, `PHASE8_3_STOCHASTIC_SENSITIVITY.md`: Phase 8.3 plans (not executed).
- `phase8/PHASE8_4_AUTHOR_CHECKLIST.md`: author verification checklist for the Cuban archival analysis.
- `phase8/PHASE8_5_FAIR_COMPARISON_PLAN.md`: Phase 8.5 fair-comparison plan (not executed).
- `scripts/build-jcss-candidate.sh`: reproducible package builder.

### Changed

- `.gitignore`: ignore `dist-jcss-candidate/`.
- `cases/cuban_missile_crisis/PHASE8_4_ARCHIVAL_REVIEW.md`, `PHASE8_4_SOURCE_CROSSWALK.csv`: author-led archival integration; A1–A8 crosswalked to S01–S13; no frozen case/paper change.

### Verification

- `npm ci`: 169 packages.
- `npm test`: 87 files, 833 tests passed.
- `npm run test:python`: 21 tests passed.
- `npm run build`: 963.72 kB JS, 288.61 kB gzip.
- Cuban case: seed 31004; stalemate; final tension 65.88; 10 candidates, 3 matched; 0/20 historical match retained.
- Representative run: seed 22; negotiated de-escalation; 26.8; 88.11.
- Clean package copy + `./run.sh verify`: exit 0; all expected values matched.
- First clean run exposed a missing `benchmarks/` directory (15 test failures); fixed by including it and rerunning.

### Notes

- Research-only work on `research/jcss-phase8.2`; no model, RNG, frozen result, manuscript, or preprint change.
- Candidate package license is pending author approval; no public release.
- No independent researcher reproduction, user study, or external review.

---

## [2026-12-03] Phase 8.1 — JCSS gap analysis

### Added

- `JCSS_GAP_ANALYSIS.md`: verified JCSS criteria and policies, 12 published-paper benchmarks, must/strongly-recommended/deferred gap classification, task/cost/evidence table, minimum-viable and strengthened submission plans, and author decisions D1–D15.

### Notes

- Research-only analysis on branch `research/jcss-phase8.1`; no model, code, license, preprint, or submission change.
- WebFetch to Springer, Crossref, and arXiv was blocked; policies and papers were cross-checked at search-index/abstract level and must be re-verified by the author before submission.

---

## [2026-12-03] v1.0 Final Closure — freeze and integrity audit

### Added

- `paper/FINAL_INTEGRITY_AUDIT.md`: read-only audit of numbers, formulas, claims, sources, citations, AI disclosure, PDF, and arXiv package.
- `paper/final_integrity_audit.py`: 123 additional read-only checks; no experiment or model change.
- `paper/FUTURE_RESEARCH.md`: deferred EBE/EIB, external validation, second-case, and model-v2 agenda; not part of v1.0.

### Changed

- `paper/manuscript.md` and `paper/appendix.md`: renumbered the theory–model–observable table from `A1` to `A2` (A1a/A1b already used); clarified source isolation as “items classified as empirical evidence,” with the Section 5.9 misclassification limit retained.
- `paper/PUBLICATION_GAPS.md`: replaced stale Phase 6 figures (7,969 words / 28 pages / 39 entries) with the current 10,562-word body, 38-page PDF, and 42-entry bibliography; recorded final closure status and deferred items.
- `paper/CLAIM_EVIDENCE.md`: added C36 as an INTERPRETIVE framing claim; recorded the final closure review.
- `PHASE6_CONFIRMATIONS.md`, `PROJECT_STATUS.md`: updated to the final closure candidate, current hashes, and remaining author confirmations.
- `paper/latex/manuscript.pdf`, `paper/latex/manuscript.tex`, `paper/arxiv_submission/manuscript.tex`: rebuilt after the consistency fixes.

### Verification

- `python3 -I paper/audit_manuscript.py`: 44/44 checks passed.
- `python3 -I paper/final_integrity_audit.py`: 123/123 checks passed.
- PDF: 38 pages, 746,524 bytes, SHA-256 `05b1267abf45dc2f3c06d973f204f7b8e783fc76248ac519f5fcbf26c59c32b3`.
- arXiv package: only `manuscript.tex` and two figures; isolated compile 38 pages; tex SHA-256 `94d8cca1fb70bf466a256b36a2e314dbd2a892358b2e737bb2add881ae1664aa`.
- No public repository, push, Pages, release, arXiv submission, Zenodo/DOI, or journal submission.

---

## [2026-12-03] Phase 7R-Final — Pre-submission integrity review

### Changed

- `paper/manuscript.md`: reframed the 10/10 vs 3/10 result as a **Structured Constraint-Enforcement Benchmark**; clarified seven violation/anomaly tasks and three controls, and removed claims of general methodological superiority.
- Mechanism benchmark denominator corrected to **20 distinct cases / 25 template–case units** (16 binary, 9 partial; 11 distinct binary cases). The perfect score is described as rule conformance and regression, not independent generalization.
- Bayesian wording: posterior is a conditional degree of belief under stipulated inputs, not an independently calibrated truth estimate; Cuban values marked **AI-proposed illustrative judgments**; CF-01 called an initial trust state, not a prior.
- Evidence dependence unified as analyst-declared weights or joint likelihood; heuristic discount distinguished from a strict joint model.
- Human/AI wording unified: separately implemented computational reference, not external human verification; AI formalization/implementation distinguished from author direction and approval.
- Literature checks: Fairfield caveat verified at p. 363; Mahoney, Zaks, and Simon wording softened; Bennett supported at abstract level. `paper/CITATION_AUDIT.md` updated.
- COI changed to ownership-transparency wording; author contributions and AI statements revised as approval candidates.
- Scholarly revision: new title “Operationalizing Epistemic Boundaries in Computational International Relations Research”; body **10,552 words**, PDF **38 pages**, SHA-256 `1d5917...`.
- Added Section 2.5: three-level definition of epistemic boundary, source separation, and boundary enforcement; P1–P5 design principles; source-type/admissibility formalization; evidence vs. inferential-input distinction.
- Added Section 6.7: model–evidence discrepancy as a research diagnostic.
- Added Appendix C: full task-level Human–AI contribution matrix; added action-parameter and outcome-threshold tables in Appendix A.
- Added Winsberg (2010), Morgan (2012), and Hevner et al. (2004) to the literature framing; citation audit now covers 42 entries.
- `PHASE6_CONFIRMATIONS.md`: restructured into Gate A (arXiv), Gate B (GitHub), Gate C (journal), Gate D (optional); GitHub items are no longer arXiv preconditions.
- `paper/arxiv_submission/`: whitelist-only package (`manuscript.tex`, two figures); isolated compile 38 pages.

### Verification

- LaTeX build: 38 pages; no missing figure/reference failure.
- `npm test`: 87 files / 833 tests passed; `npm run test:python`: 21 tests passed.
- `python3 -I paper/audit_manuscript.py`: 44/44 checks passed.
- No public repository, push, Pages, release, arXiv submission, Zenodo/DOI, or journal submission.

---

## [2026-12-03] Phase 7R — Computational social science integration revision

### Added

- `paper/REVIEW_RESPONSE.md`: six simulated-review issues with honest status.
- `paper/HUMAN_AI_CONTRIBUTION_MATRIX.md`: task-level human–AI contribution matrix.
- `paper/JOURNAL_POLICY_CHECK.md`: SSCR/CMOT/JITP policy status and SAGE AI-policy note.
- `verification_package/`: private minimal verification package candidate with selected reference cases, source isolation, mechanism labels, workflow tasks, case summary, and checksums.
- `experiments/phase7r/run-workflow-benchmark.mjs` and `results/phase7r/workflow_benchmark.json`: 10-task structured workflow comparison.
- `paper/CITATION_AUDIT.md`: 39-entry limited citation audit (from Round 1).

### Changed

- `paper/manuscript.md`: new title and abstract; computational social science positioning; comparative table; theory–model–observable mapping; structured workflow comparison; Cuban candidate-path analysis; AI-driven development and epistemic accountability section.
- Matcher v2: actor–round required-event completeness; missing-Decision case excluded; benchmark rerun with micro/macro F1 1.000 on constructed cases; v1 results preserved under `results/raw/mechanisms_pre_matcher_v2/`.
- `paper/manuscript.md`: funding and competing-interest statements updated; AI-use and author-contribution wording replaced with fuller human-directed, AI-driven formulations pending author approval.
- `paper/appendix.md`, `paper/CLAIM_EVIDENCE.md`, `paper/PUBLICATION_GAPS.md`, `PROJECT_STATUS.md`, `TEST_BASELINE.md`, `REPRODUCE.md`, `RELEASE_READINESS.md`: updated counts, metrics, and status.
- `~/CrisisTrace-public/`: title, page count, and citations metadata synced; no public action.

### Verification

- `npm test`: 87 files / 833 tests passed.
- `npm run test:python`: 21 tests passed.
- `npm run build`: 963.72 kB (288.61 kB gzip).
- `python3 -I paper/audit_manuscript.py`: 44/44 checks.
- LaTeX build: 33 pages; no Overfull/Missing character/undefined reference in the final check.
- No public repository, push, Pages, release, arXiv, Zenodo, DOI, or journal submission.

---

## [2026-12-03] Phase 7 — Authorization gate opened

### Changed

- `PHASE6_CONFIRMATIONS.md`：更新为 Phase 7 唯一人工确认清单，加入 VERIFIED / AUTHOR CONFIRMATION REQUIRED / RECOMMENDED DEFAULT / SEPARATE AUTHORIZATION REQUIRED 分类、原文声明、公开文件清单、PDF 页码、arXiv 分类/许可建议与回复模板。
- `~/CrisisTrace-public/RESULTS.md`：删除未获批准的“author-approved”表述；改为“public release and wording remain subject to author approval”。
- `PROJECT_STATUS.md`：记录 Phase 7 首次停止关卡。
- Round 1 作者确认：C1/C2/C4；A1/A3 署名词形/A4 邮箱/A5 无 ORCID/A7 无外部资助；A8 无已知 COI 但措辞待定。C3/C5/C6/C7/C8/C9、A2/A6、公开材料与 PDF 仍待确认。
- `paper/CITATION_AUDIT.md`：39/39 条目已引用；3 条有 `SOURCE_REGISTER.csv` 外部文档级核验；5 条需原文页码；31 条为主题级核验，未做本地全文页级核验。
- `AUTHORSHIP.md`、`AI_USAGE.md`：记录已确认邮箱/ORCID 状态，并禁止使用未批准的“reviewed all AI-assisted output”等表述。
- `~/CrisisTrace-public/CITATION.cff`：加入已确认的作者邮箱。

### Verification

- 未重新运行实验或完整测试；仅读取既有报告、PDF 与公开目录。
- arXiv 政策记录为研究者通过外部 AI 助手核查（2026-12-03），不记为本地 Agent 获取。
- 未创建公开仓库、未 push、未发布、未投稿、未创建 DOI。

---

## [2026-12-03] Phase 6 — Manuscript finalization and license audit

### Added

- `paper/appendix.md`：模型方程、事件模式、验证/统计细节与复现清单。
- `paper/latex/`：LaTeX 源、参考文献、图、28 页 PDF 候选、`build.sh` 与编译说明。
- `paper/audit_manuscript.py`：44 项只读数值/史料/主张一致性检查。
- `LICENSE_AUDIT.md`：MIT 许可证历史与远程可见性核查。
- `PHASE6_CONFIRMATIONS.md`：版权、作者、资助、COI 与发布动作人工确认清单。

### Changed

- `paper/manuscript.md`：正文压缩至 **7,969 英文词**（不含参考文献/附录）；摘要去除测试计数；删除嵌套 ANOVA 方差份额与 CRN 偏差方向主张；保留 Sobol/RNG 负结果与限制；S06/S07/S13 核验等级对齐；增加 Code/Data Availability、Reproducibility、AI Use、Author Contributions 声明。
- `paper/CLAIM_EVIDENCE.md`：C18 改为“原始分量仅作诊断”，A1 删除方差份额与方向解释。
- `paper/PUBLICATION_GAPS.md`、`PROJECT_STATUS.md`：记录 Phase 6 状态与剩余人工确认项。
- `COPYRIGHT.md`：链接许可证审计。

### Verification

- `python3 -I paper/audit_manuscript.py`：44/44 通过。
- LaTeX：`paper/latex/build.sh` 成功；28 页 PDF；无 Overfull/Missing character/未定义引用。
- 未 push、未发布、未投稿、未创建 DOI、未修改 Git 历史。

---

## [2026-12-03] Phase 5 — Public academic disclosure, proprietary implementation

### Added

- `~/CrisisTrace-public/`：独立公开展示材料暂存目录（README、SYSTEM_OVERVIEW、RESULTS、PUBLICATION、CITATION、COPYRIGHT、DEMO、静态 `site/`、静态 Pages workflow）。
- `COPYRIGHT.md`：专有版权状态、历史 MIT 文件待确认、公开/私有边界。
- `RELEASE_READINESS.md`：双仓库架构、公开/私有材料、泄露风险、人工确认清单。
- `scripts/audit-english-ui.mjs` 与 `npm run audit:english`：扫描渲染文本、标签、标题、占位符与选项文本中的中文。

### Changed

- `src/i18n/en.js`、`src/mechanisms/explain.js`、`src/components/CounterfactualPanel.jsx`、`UncertaintyPanel.jsx`、`SimulationPanel.jsx`：清理残留中文显示；内部 schema 值保持中文。
- `src/components/JudgeGuide.jsx` → `ResearchGuide.jsx`：移除竞赛评审维度与“评委路径”；欢迎页移除 AAMAS 2027 标识。
- `index.html`、`scripts/inline-build.cjs`：英文元数据；单文件输出改为 `CrisisTrace.html`，旧中文构建保留。
- `README.md`、`README.zh-CN.md`、`REPRODUCE.md`、`THIRD_PARTY_LICENSES.md`、`AI_USAGE.md`、`AUTHORSHIP.md`、`CITATION.cff`、`package.json`：闭源定位、英文开发说明、复现检查与审计脚本。
- `tests/e2e/workflow.spec.js`：补充显式 epistemic source class 选择，修复既有 E2E 缺口。
- `PROJECT_STATUS.md`、`paper/PUBLICATION_GAPS.md`：记录 Phase 5 覆盖项与 Phase 6 论文待办。

### Verification

- `npm ci` 通过；`npm test` 87 文件/832 项通过；Python 21 项通过；`npm run build` 与 `npm run build:standalone` 通过。
- Chromium 全工作流通过；古巴案例复现数值一致，仅时间戳/派生哈希变化，原文件已恢复。
- 英文 UI 审计：0 条可见中文。
- 生产依赖审计：0 漏洞；开发工具链 6 条 advisories，未自动强制升级。
- 未 push、未创建公开仓库、未发布、未投稿、未创建 DOI。

---

## [2026-12-03] Phase 4.7 — Monte Carlo, uncertainty, and global sensitivity

### Added

- `experiments/monte_carlo/design.json`、`DESIGN.md`：场景、参数设计、种子、样本量与停止规则。
- `experiments/monte_carlo/assess-rng.mjs`：xorshift 变体的分布、自相关、种子行为、种子域重叠与派生流检查。
- `experiments/monte_carlo/run-randomness-experiment.mjs`：固定参数、n=5000、两种随机流设计、split-half 与候选机制频率。
- `experiments/monte_carlo/run-parameter-uncertainty.mjs`：fixed/uniform/Beta/discrete 参数 MC、pilot 稳定性、嵌套 ANOVA 分解、结构情景比较。
- `experiments/sensitivity/run-sensitivity-experiments.mjs`：局部敏感性、Morris、N=16384 Sobol（两次独立种子对）。
- `experiments/monte_carlo/summarize-phase47.mjs`：处理后汇总与 SVG 图。
- `results/raw/monte_carlo/`、`results/raw/sensitivity/`、`results/processed/uncertainty/`、`figures/monte_carlo/`、`figures/sensitivity/`。
- `phase4/MONTE_CARLO_EXPERIMENT_REPORT.md`、`RNG_ASSESSMENT.md`、`UNCERTAINTY_DECOMPOSITION_REPORT.md`、`SOBOL_VALIDATION_REPORT.md`、`MORRIS_VALIDATION_REPORT.md`、`STATISTICAL_LIMITATIONS.md`。

### Changed

- `src/components/EvidencePanel.jsx`：新建证据默认空来源；新增五类显式 `Epistemic source class` 选择器；未选择时禁用 Save。
- `src/components/UncertaintyPanel.jsx`：Sobol N 默认/上限提高到 16,384。
- `src/sensitivity/sobol.js`：删除“当前版本不实现 Sobol”的过时建议文本。
- `tests/evidencePanel.protest.jsx`、`tests/uncertaintyPanel.protest.jsx`：覆盖来源选择器与 N=16,384。
- `tests/phase4_7.protest.js`：7 项 Phase 4.7 工件/统计/负结果测试。

### Findings

- RNG 基本检查通过：pooled mean .49908、variance .083426、χ²/KS/自相关通过；2/8 单种子有个别 lag 越界。非标准生成器，未认证。
- n=5000 存在 1 个 simulation/parameter 种子碰撞；模块警告保留。
- 随机性实验：SYN-05 escalation .4204、final mean 68.06；SYN-07 .4976、74.62；不同 base seed 与 `single_shared` 诊断分别报告。
- 参数 MC：fixed/uniform/Beta/discrete escalation .4366/.4272/.4032/.4566。
- 嵌套分解：within share .9506、between .0494；σ²_within 787.90、σ²_between 40.97。
- 局部/Morris：风险容忍参数稳定居前；不是全局重要性或交互证明。
- Sobol：N=16384 两次独立种子对方差 76.16 vs 20.48；最大指数差 .4456；收敛失败；**指数不稳定，不建立稳健参数重要性排序**。
- 结构比较：capability-incomplete 提高 escalation 至 .4730；strict Bernoulli .4294；dyad trust 与 base 相同。
- MCMC 未使用。

### Verification

- `npm test`：87 文件、832 项通过（以最终命令输出为准）；Python 参考 21 项通过。
- 未改变模型方程、默认参数、行动值或 RNG；未做经验实验、论文、预印本或 push。

---

## [2026-12-03] Phase 4.6 — counterfactual interventions and paired simulation experiments

### Added

- `experiments/counterfactual/PREREGISTRATION.md`、`interventions.json`、`MANIFEST.json`：5 类干预、5 个冻结合成场景、正式种子与分析规则。
- `experiments/counterfactual/run-protocol-checks.mjs`：30 项接线/窗口/快照/前缀/阻断/空对照/t 临界值检查。
- `experiments/counterfactual/run-randomness-checks.mjs`：500 配对 + 500 独立种子、两种随机流模式、决策槽对齐与方差描述。
- `experiments/counterfactual/run-counterfactual-experiments.mjs`：5 × 50 正式配对实验、描述性区间、Wilson 区间、路径与 no-op 记录。
- `experiments/counterfactual/analyze-mechanism-pathways.mjs`：候选机制对 `Intervention` 事件的敏感性诊断。
- `experiments/counterfactual/independent_summary_check.py`：独立 Python 统计核对。
- `experiments/counterfactual/ADDENDUM.md`：预注册前烟测、分析脚本重跑、后置诊断的披露。
- `results/raw/counterfactual/`、`results/processed/counterfactual/`、`figures/counterfactual/`。
- `phase4/COUNTERFACTUAL_EXPERIMENT_REPORT.md`、`PAIRED_RANDOMNESS_REPORT.md`、`INTERVENTION_PATHWAY_REPORT.md`、`COUNTERFACTUAL_LIMITATIONS.md`。

### Changed

- `src/counterfactual/compare.js`：分支对象存在但 `record: null` 时按缺失记录处理，返回 `blocked_missing_record`，不再误报 `blocked_condition_mismatch`。
- `tests/counterfactual/compare.protest.js`：新增分支未运行回归测试。
- `tests/phase4_6.protest.js`：8 项 Phase 4.6 工件/协议/正式结果/随机性/机制诊断测试。

### Findings

- 协议 30/30 通过；无干预对照 50/50 精确复现。
- 500 配对 + 500 独立种子；共同槽 3,684（actor_round）/3,862（single_shared）全部对齐；干预前 0 失配。
- 正式最终紧张度均值差：CF-01 −5.95、CF-02 −2.97、CF-03 +5.14、CF-04 +1.29、CF-05 −16.01。
- CF-02 中位数 0；CF-04 30/50 无首次分歧；CF-03 6/50 no-op。
- 原始分支候选在 CF-04 36/50、CF-05 39/50 为 0；复核确认这是模板 `no_intervention` 排除规则的设计行为，匹配器同时返回 `排除` 理由。过滤视图仅作诊断；0 候选不能写成“无机制”。

### Verification

- `npm test`：86 文件、824 项通过；Python 参考 21 项通过；独立统计核对 5/5；配对模块交叉检查 5/5。
- 未改变模型方程、默认参数、行动值或 RNG；未做经验实验、论文、预印本或 push。

---

## [2026-12-03] Phase 4.5 — Bayesian arithmetic, dependence, and epistemic boundaries

### Added

- `benchmarks/bayesian_cases/`：14 个联合更新、9 个成对、7 个多证据/依赖、2 个敏感性合成案例；冻结清单。
- `experiments/bayesian/independent_bayes.py`：不导入 `src/bayesian` 的 Python 标准库参考。
- `experiments/bayesian/run-bayesian-evaluation.mjs`：32 项交叉检查、诊断性、依赖、敏感性、来源隔离与对抗测试。
- `results/raw/bayesian/`、`results/processed/bayesian/`、`figures/bayesian_sensitivity/H1_posterior_ranges.svg`。
- `phase4/BAYESIAN_EXPERIMENT_REPORT.md`、`EVIDENCE_DEPENDENCE_REPORT.md`、`EPISTEMIC_BOUNDARY_EVALUATION.md`、`PRIOR_LIKELIHOOD_SENSITIVITY.md`。

### Changed

- `literature/references.bib`：Bennett–Charman–Fairfield 条目改为 30(2), 2022；新增 Bennett 2015、Fairfield & Charman 2022、Zaks 2017 的已核验条目。

### Findings

- 32/32 独立检查通过；最大后验误差 < `1e-9`。
- 同源未建模阻断；联合似然只使用一次；冲突联合似然阻断；错误独立乘积 `.8235` vs 联合 `.6000`。
- 来源隔离仅允许 `EMPIRICAL_EVIDENCE`；四类来源被阻断。
- UI 新建证据默认 `EMPIRICAL_EVIDENCE` 且无来源类别选择器；记录为 P1 设计风险，本阶段未改 UI。
- 极端似然 `1/0` 合法但不被系统警告；属于研究者判断。

### Verification

- `npm test`：85 文件、813 项通过；Python 参考 21 项通过；生产构建成功。
- 未估计经验先验/似然/后验；未使用 MCMC；未改变模型。

---

## [2026-12-03] Phase 4.4 — trace integrity and mechanism evaluation

### Added

- `experiments/tracing/run-trace-evaluation.mjs`：独立事件规则、状态重算、决策输入/概率、非干扰与开销。
- `experiments/mechanisms/`：补充机制案例、匹配基准、泄漏、路径多样性与可追溯性脚本。
- `benchmarks/mechanism_cases/`：16 个补充人工案例、构造标签和冻结清单。
- `results/raw/{tracing,mechanisms}/`、`results/processed/{tracing,mechanisms}/`、`figures/{trace_integrity,mechanism_evaluation}/`。
- `phase4/TRACE_EVALUATION_REPORT.md`、`MECHANISM_BENCHMARK_REPORT.md`、`OUTCOME_LEAKAGE_REPORT.md`、`GENERATIVE_PATHWAY_REPORT.md`。

### Findings

- 15/15 追踪运行通过六类独立检查；追踪启用/禁用 15/15 一致。
- 机制基准微观 TP 6 / FP 1 / TN 9 / FN 0；precision .8571、recall 1、F1 .9231；宏平均 precision .9333、recall 1、F1 .96。
- 保留 T1 假阳性：缺失 Decision 的人工轨迹仍被匹配为完整；完整性检查能发现缺失。
- 同轨迹不同标签候选不变；同标签不同路径候选不同；Repeated mutual escalation 不依赖最终标签。
- 140 次路径运行：135 次多机制；78 次候选未伴随预期结局。

### Verification

- `npm test`：84 文件、807 项通过（当时）；生产构建成功。
- 未改变模型、测试阈值或基准标签来掩盖错误。

---

## [2026-12-03] Phase 4.3 — synthetic crisis benchmarks

### Added

- `benchmarks/scenarios/`：12 个用途、14 个可加载场景；含研究目的、假设、预期性质与局限。
- `benchmarks/event_traces/`：8 条人工轨迹、构造标签和负/正/边界控制。
- `benchmarks/expected_properties/`、`benchmarks/controls/`、`BENCHMARK_CATALOG.md`、`BENCHMARK_MANIFEST.json`。
- `experiments/pilot/`、`results/pilot/`、`phase4/SYNTHETIC_BENCHMARK_REPORT.md`。

### Findings

- 44 次试运行、22 条件、2 个 PILOT 种子；严格输入/追踪完整性/bundle 均 0 失败；44/44 重跑一致。
- `SYN-11` 配对：干预前回合与事件载荷一致；空初始参数干预轨迹一致。
- `SYN-12`：同一路径在阈值 32 下为僵持、40 下为危机降级。
- `SYN-09` A/B 未共享同一标签；只在快路径不同种子上观察到同标签不同路径。

---

## [2026-12-03] Phase 4.2 — independent mathematical verification and model behavior

### Added

- `experiments/verification/`：JS 观察导出、独立 Python/numpy 检查、模型行为、顺序敏感性、结局阈值、反事实、Morris 检查与 `run_all.sh`。
- `results/raw/verification/`：全部原始输出与复现索引。
- `phase4/MATHEMATICAL_VERIFICATION_REPORT.md`、`MODEL_BEHAVIOR_REPORT.md`、`ORDER_SENSITIVITY_REPORT.md`、`OUTCOME_THRESHOLD_REPORT.md`、`VERIFICATION_FAILURE_REGISTER.md`。

### Fixed

- `exercise` 攻击性在 `FINAL_MODEL_SPECIFICATION.md` 与 `reference_model/model.py` 中为 0.52，与实现/数学文档的 0.62 不一致；已修正文档与参考，模型未改。
- `reference_model` 的 Beta 更新说明改为“分数伪计数/加权二值 Beta”，不再暗示标准单位计数共轭。

### Findings

- 核心评分、softmax、Gumbel、Beta 更新、信任、紧张度、贝叶斯、Wilson、描述统计、MC 算术与反事实比较通过独立检查。
- Sobol N=1,024 在二维线性基准上误差 0.153；N=16,384 为 0.023；EXP-SA-01 暂停，等待 N 变更批准。
- `描述统计` 对 200,000 个值会栈溢出；正式 n≤5,000 不受影响。
- `actor_round` 在 3 场景 × 20 种子上顺序不变；`single_shared` 20/20 种子出现行为体行动分配差异。
- 历史标签跨种子不稳健（Cuban compromise 1/20；July conflict 13/20；US–Japan compromise 11/20）。

### Verification

- 22 项独立检查通过；一份 Sobol 样本量警告记录。
- 未运行正式 Phase 4.2 实验；未改变模型方程或行动值。
- Phase 4.0/4.1 设计状态不受影响；PAP-v1.0 仍冻结。

---

## [2026-12-03] Phase 4.1 — developer confirmation and design freeze

### Added

- `phase4/PHASE4_1_FREEZE.json`：记录开发者 2026-12-03 确认、冻结文件哈希与变更规则。

### Changed

- `phase4/PRE_ANALYSIS_PLAN.md`：状态改为 frozen；确认后规则写入。
- `phase4/SEED_REGISTRY.json`：状态改为 frozen-by-developer-confirmation；正式块保留。
- `phase4/PHASE4_ROADMAP.md`：4.1 标记为 CONFIRMED / FROZEN；4.2 未启动。
- `PROJECT_STATUS.md`、`OPEN_ISSUES.md`、`handover/PHASE_4_1_HANDOVER.md`：同步冻结状态。

### Verification

- 冻结哈希已记录；文件结构已解析。
- 未运行正式实验；未编码历史证据。
- Phase 4.2 未授权。

---

## [2026-12-03] Phase 4.1 — research questions, experimental design, and pre-analysis plan

### Added

- `phase4/RESEARCH_QUESTIONS.md`：最终 RQ1–RQ6，候选问题收敛，主张层级与不可声称范围。
- `phase4/EXPERIMENT_DESIGN.md`：确认性/探索性/软件验证/历史演示设计，共同控制、基线、共同视界、失败条件。
- `phase4/EXPERIMENT_MATRIX.csv`：22 项实验的机器可读登记表。
- `phase4/PRE_ANALYSIS_PLAN.md`：`PAP-v1.0` 内部预先分析计划。
- `phase4/METRIC_DICTIONARY.md`：指标分子、分母、单位与计算规则。
- `phase4/SEED_REGISTRY.json`：种子块与实验分配；无因结果删除种子。
- `phase4/CLAIM_TEST_MATRIX.csv`：16 条主张到实验/证据的映射。
- `phase4/ANALYSIS_DEVIATIONS.md`：偏离模板与 Firefox 环境偏离记录。
- `handover/PHASE_4_1_HANDOVER.md`：设计阶段交接。

### Changed

- `phase4/PHASE4_ROADMAP.md`：4.1 状态改为设计草案待确认。
- `PROJECT_STATUS.md`：当前阶段改为 Phase 4.1 设计草案；正式实验未运行。

### Verification

- 本阶段为设计与文档阶段，未运行正式实验。
- CSV/JSON 已做结构解析检查；未把设计写成结果。
- Phase 4.0 的 82 文件/792 项测试、Python 21 项、Chromium/WebKit E2E 未因本阶段文档变更而改变。

### Not done

- 未冻结 PAP；未授权 Phase 4.2；未运行 Phase 4.1 实验。
- 未编码历史证据；未做外部审查；未写论文；未公开注册。

---

## [2026-12-02] Phase 4.0 — pre-experimental hardening

### Added

- `pro/package.json`、`pro/package-lock.json`：独立依赖边界、Node/npm engines、测试/构建/E2E/实验脚本。
- `src/logic/engineInput.js`：直接 API 输入校验；`EngineInputError`（`ENGINE_INPUT_INVALID`）。
- `schemas/scenario.schema.json`：场景结构 schema。
- `src/validation/jsonSchema.js`：AJV 2020 + formats；Research Bundle 结构校验接入 `验证研究包`。
- `playwright.config.js`、`tests/e2e/workflow.spec.js`：浏览器工作流（场景→推演→事件→候选机制→证据→贝叶斯→反事实→蒙特卡洛→研究包导出/导入）。
- `scripts/run-experiment.mjs`、`experiments/README.md`：文件系统实验目录、`experiment.json`/`run.json`/`bundle.json`/`SHA256SUMS`、拒绝覆盖。
- `tests/engineInput.protest.js`、`tests/validation/jsonSchema.protest.js`、`tests/randomness/protocol.protest.js`、`tests/experimentRunner.protest.js`。
- `phase4/`：治理、就绪报告、P1 分类、环境锁、随机性协议、接口登记、基线验证、路线图。
- `handover/PHASE_4_0_HANDOVER.md`、`results/phase4/`。

### Changed

- `运行推演` 默认严格校验输入；旧回退/钳制路径仅在显式 `输入策略: 'normalize'` 下保留。
- `验证研究包` 先做 JSON Schema 校验，再做引用、指纹、哈希和边界检查。
- CI 改为在 `pro/` 内 `npm ci`，运行 JS/Python/构建，并增加 Chromium E2E job（未远端执行）。
- Monte Carlo 运行结果新增种子域碰撞警告；`seeds.js` 不再声称对所有 n 完全不相交。
- `tests/simulation.protest.js`、`tests/agents/engine.protest.js` 中旧的非法输入/单行为体诊断测试改为显式 `normalize`。
- `.gitignore` 增加 `test-results/`、`playwright-report/`、`blob-report/`。

### Fixed

- 非法引擎输入不再被静默转换成研究数值。
- Research Bundle 导入增加结构层校验。
- 大样本 Monte Carlo 的参数/模拟种子碰撞可被检出并报告。
- 浏览器级工作流、研究包下载/导入和反事实/蒙特卡洛界面路径得到实际覆盖。

### Verification

- JS：82 文件、792 项通过、0 失败、0 跳过。
- Python：21 项通过。
- 干净环境 `npm ci`：169 包；测试与构建通过。
- E2E：Chromium 147.0.7727.15、WebKit 26.4 通过；Firefox 未完成，开发者指示不再追。
- 构建：961.13 kB JS（gzip 287.64 kB）。
- Release/current：2 场景 × 3 种子轨迹与 MC n=200 摘要逐字节一致。
- Release tag `research-core-v1.0` 仍为 `df34f2c`；release HTML SHA-256 未变。

### Not done

- Phase 4.1+ 未启动。
- 无经验校准、测量模型、外部同行评审、跨平台逐位复现。
- 无 Firefox、覆盖率、视觉回归、远端 CI 结果。
- 未写论文、未投预印本、未推送源码分支。

---

## [2026-12-02] Phase 3.11 — integrated scientific acceptance and freeze

### Added

- `review/phase311/`：A–G 七份独立内部审查（IR 理论、数学、MAS、贝叶斯/因果、软件工程、可复现性、创新性）。
- `PHASE3_FINAL_REPORT.md`、`SCIENTIFIC_ACCEPTANCE_REPORT.md`、`FINAL_MODEL_SPECIFICATION.md`、`CONTRIBUTION_EVIDENCE_MATRIX.md`、`ORIGINAL_VS_UPGRADED_COMPARISON.md`、`TEST_EXECUTION_REPORT.md`、`REMAINING_LIMITATIONS.md`、`PHASE4_EXPERIMENT_PLAN.md`、`PUBLICATION_READINESS_PRELIMINARY.md`。
- `handover/PHASE_3_11_HANDOVER.md`。
- `release/research_core/`：版本清单、校验值、独立 HTML、schema 副本。
- `results/phase311/`：当前/基线测试输出、六次基线对照运行、验证脚本输出。

### Fixed (Phase 3.11 review remediation)

- `one_shot` ACTION/RULE/INFORMATION 现在只应用一次；缺失 duration 不再变成持续干预。
- 反事实比较校验基线/分支场景快照，不只比较 `scenario_id`。
- `规范化贝叶斯` 不再把非法关系/先验/似然强制转成互斥完备或 0；缺失/非法值保留为 `null`/`unspecified` 并阻断。
- 同一依赖组的冲突联合似然被阻断，不再按数组顺序静默取第一个。
- `复现运行` 比较行动字段与事件轨迹；删除事件、修改选择概率、伪造事件类型不再返回 `exact`。
- 反事实分支未运行/不可比较时不再返回 `exact`。
- 研究包导入强制检查 `software`、`model`、`bindings`、`access`、`boundaries`、`validation`、study/scenario 指纹、run 匹配与工件哈希。
- 空反事实面板对象不再阻断研究包导出。
- 研究包导入上限从 4 MB 提高到 20 MB；4.5 MB 回归测试。
- 不确定性分解的均匀参数基线改取设计区间中点。
- 校准零目标使用目标容差作为相对误差分母。
- Sobol 适用性/运行与 Morris 拒绝相关结构设计。
- 配对反事实区间使用 t 临界值，而不是固定 1.96。
- 受限证据导出同时脱敏摘要、研究者解释与笔记。
- Python 参考模型结局分类改用攻击性阈值。
- 研究包 `bundle_id` 排除运行耗时等易变字段；新增工件哈希校验。
- 反事实重跑保留基线 `run_options` 与 MC `模型选项`/固定模拟种子。
- 机制链标签不再读取最终结局标签。
- 结局记录增加 `描述性标记`，导出与文档增加标签语义警告。

### Changed

- 测试：**78 文件、762 项通过**；新增/更新审查回归测试。
- 构建：**775.42 kB JS（gzip 232.85 kB）**；单文件 HTML **775,915 bytes（758 KB）**；SHA-256 `67bc1c910d4221c7e4ea8249827abbdac7f29b9995d4cad33b7d33c90f9bd667`。
- `README.md` 测试数更新为 750/943（审查时）→ 当前 762；`REPRODUCE.md` 更新为 762。
- CI 改为在 `pro/` 下运行 Vitest，并加入 Python 参考测试与构建步骤。
- 默认数值模型未改；基线/当前六次运行轨迹与 MC 200 结果一致。

### Known remaining

- 无外部同行评审、无经验校准/后验、无 `pro/package.json`、无浏览器 E2E/覆盖率/AJV。
- 研究包不能重放所有旧/高级工件；这些存在时整体标记 `not_reproducible`。
- 详见 `REMAINING_LIMITATIONS.md`。

---

## [2026-12-02] Phase 3.10 — system integration and reproducible research bundle

### Added

- `src/integration/constants.js`：工作流阶段、来源类型、访问等级、解释边界、复现等级。
- `src/integration/provenance.js`：稳定序列化/哈希、场景指纹、study_id、跨模块溯源图、引用校验。
- `src/integration/boundary.js`：证据来源门、候选机制不可作似然、反事实不可作因果效应、工作区边界审计。
- `src/integration/bundle.js`：Research Bundle 构建/校验/恢复；反事实与不确定性工件规范化；显式 `bindings`。
- `src/integration/replay.js`：推演、反事实、蒙特卡洛重跑；exact/numerical_tolerance/statistical/divergent 分类。
- `schemas/research_bundle.schema.json`：研究包契约。
- `ARCHITECTURE.md`、`DATA_CONTRACTS.md`、`RESEARCH_WORKFLOW.md`、`REPRODUCIBILITY_PROTOCOL.md`。
- `review/INTEGRATION_REPORT.md`。
- `tests/integration/`：provenance 7、boundary 9、bundle 7、replay 8、schema 3、exportPanel 3。
- `tests/end_to_end/workflow.protest.js`：5 项完整工作流与导入回合测试。

### Changed

- `src/App.jsx`：提升 `反事实结果`、`不确定性结果`、`研究备注` 到工作区状态；自动保存、恢复、导入、演示、新会话均包含它们。
- `src/components/CounterfactualPanel.jsx`：接受 `已存结果`，通过 `on结果` 发布完整实验状态。
- `src/components/UncertaintyPanel.jsx`：接受 `已存结果`，通过 `on结果` 发布设计、结果和备注目标。
- `src/components/ExportPanel.jsx`：新增 Integrated research bundle 区块、研究标识、溯源节点/边、引用检查、复现按钮、研究者备注；可下载可导入研究包。
- `src/logic/importRecord.js`：同时接受 `crisistrace-record/v1` 与 `crisistrace-research-bundle/v1`；导入前重跑引用与边界校验。
- `src/logic/sessionStore.js`：持久化反事实、不确定性与备注。
- 面板以场景+运行 ID 作为 key；新的推演会重挂载面板，避免旧结果挂到新运行上。
- 默认模拟数值未改；既有 703 项测试仍通过。

### Fixed

- 反事实/不确定性结果此前只存在于面板内部，导出、自动保存、刷新与导入都会丢失。
- 导出记录此前不包含反事实与不确定性，不能称为统一研究记录。
- 导入此前只接受 legacy 记录，无法恢复完整研究。
- 研究包校验最初只信任包内嵌的 validation 字段；现改为导入时重新计算引用与边界。
- 反事实重跑此前读取不存在的 `branch.比较` 字段；现调用 `比较运行()` 并兼容原始/序列化指标键。
- 不确定性面板的发布 effect 可能在使用 `设计` 之前求值；已移到 `useMemo` 之后。

### Verification

- 78 个测试文件、**749 项通过**。
- 端到端：古巴场景 → 推演 → 事件 → 候选机制 → 经验证据 → 贝叶斯 → 反事实 → 固定设计 MC → 研究包 → JSON 导入 → 重跑；推演与 MC 均为 exact。
- 模拟事件作为证据的研究包被拒绝导入。
- 生产构建：**768.38 kB JS（gzip 230.68 kB）**；单文件 HTML **768,873 bytes（751 KB）**；SHA-256 `80cd0e09c4a02415e574822e87f59f660dd17da4cf55c4828a15c9ddd4110c35`。
- 明确边界：研究包是数据依赖与结构校验，不是因果识别，不是外部同行评审。

---

## [2026-12-02] Phase 3.9 — uncertainty, Monte Carlo and sensitivity

### Added

- `src/monte_carlo/constants.js`：四类不确定性、抽样设计/指标常量、解释边界。
- `src/monte_carlo/distributions.js`：正态 CDF/分位数、截断正态逆 CDF、Marsaglia–Tsang Gamma/Beta、均匀、加权抽样、理论矩。
- `src/monte_carlo/design.js`：固定/均匀/截断正态/缩放 Beta/离散联合/高斯 Copula 设计；独立性显式声明；LHS；legacy 抖动近似映射。
- `src/monte_carlo/beta.js`：正则化不完全 Beta、Beta CDF/分位数/逆变换抽样；LHS Beta 分层。
- `src/monte_carlo/copula.js`：Cholesky、相关矩阵校验、高斯 Copula 抽样。
- `src/monte_carlo/seeds.js`：参数流与模拟流种子安排。
- `src/monte_carlo/statistics.js`：描述统计、分位数、Wilson 比例区间、t/正态均值区间、百分位自举、汇总统计。
- `src/monte_carlo/run.js`：参数 MC、固定参数 MC、不确定性分解、结构情景比较、稳定性/样本量、旧实现审计。
- `src/monte_carlo/mcmc.js`：MCMC 可行性评估（默认 MCMC Not Required）+ 通用随机游走 Metropolis 引擎、R-hat/ESS 诊断。
- `src/sensitivity/local.js`：配对共同种子的单因素局部敏感性、尺度标准化。
- `src/sensitivity/morris.js`：Morris 筛选、基本效应、mu_star/sigma、成本记录。
- `src/sensitivity/sobol.js`：Sobol 适用性评估 + Saltelli/Jansen 一阶/总效应、bootstrap 区间、收敛前缀。
- `src/monte_carlo/calibration.js`：研究者目标校准、随机/坐标搜索、合成恢复测试。
- `src/components/UncertaintyPanel.jsx`：抽样设计、MC 统计、分解、结构情景比较、稳定性、局部敏感性、Morris、Sobol 分析、MCMC 合成诊断、校准、可行性。
- `tests/uncertainty/`：12 个文件、148 项测试；`tests/uncertaintyPanel.protest.jsx` 10 项。
- `docs/UNCERTAINTY_FRAMEWORK.md`、`SAMPLING_DESIGN.md`、`MONTE_CARLO_ESTIMATION.md`、`SENSITIVITY_METHODS.md`、`MCMC_FEASIBILITY.md`、`MCMC_IMPLEMENTATION.md`、`CALIBRATION_FRAMEWORK.md`。
- `review/STATISTICAL_VALIDATION_REPORT.md`。
- `results/monte_carlo_validation/`、`results/advanced_validation/`：脚本、JSON、Markdown 摘要。

### Changed

- `src/App.jsx`：新增 Uncertainty 导航页；Counterfactual → Uncertainty → Export。
- `src/logic/sessionStore.js`：允许 `uncertainty` 标签。
- `src/components/MonteCarloPanel.jsx`：标注 legacy 视图并指向 Uncertainty 页；补充参数独立假设、低频警告和 Wilson 模型内区间措辞。
- `src/components/UncertaintyPanel.jsx`：增加结构情景比较、区间解释和两类设计独立性说明。
- `src/logic/simulation.js`：旧 `运行蒙特卡洛` 返回 `警告` 元数据（独立假设、低频、无均值 MCSE）；默认数值未改。
- 默认模拟数值未改；既有 545 项测试仍通过。

### Fixed

- 显式 `null`/空字符串数值不再被当作 0；固定值、截断正态均值、联合情景数值严格校验。
- 未知参数名、重复参数键、显式空参数列表、负联合权重、单参数 `discrete_joint` 被拒绝。
- `±Infinity` 边界被保留；均匀分布拒绝无限边界。
- 统计量排除 `null`/空字符串/`undefined`；中位数的 `standard_error` 改为自举标准误。
- 不确定性分解的模型内基线改用设计固定/中位值；“参数”组件明确标注为条件于一条固定随机流。
- 设计中的场景参数优先于同名运行选项。
- Morris 应用固定参数、按声明分布的逆 CDF 在概率空间抽样、基础点量化到 p 水平网格、拒绝 Beta、`mu_star` 只使用有限 EE。
- 局部敏感性的中位指标改用中位数之差；增加实际步长与标准化效应区间。
- Sobol 默认不假定连续输出；未提供预算时为条件可行；固定种子/CRN 明确为必要非充分；`ok` 仅在原则上可行时为 true。
- MCMC 缺失原因按实际缺失项生成；返回 schema 与 feasibility 字段。
- 参数流与模拟流使用不相交种子域；t 临界值表扩展到 60 df。

### Verification

- 71 个测试文件、**703 项通过**。
- 生产构建：**731.55 kB JS（gzip 219.19 kB）**；单文件 HTML **732,041 bytes（715 KB）**；SHA-256 `5af1b18f72d5a3c81baab9107d11e6f104212a9e2c010594cad5947d079d4510`。
- 验证运行：固定/均匀/截断正态各 200 次；不确定性分解；稳定性 n=50/100/200/400；局部敏感性 10 变体 ×100；Morris r=10, k=5。
- 结果明确为模型内频率与模型内差值；不是现实概率或因果效应。

### Not done

- 外部统计审查；经验校准；现实概率/因果识别。
- 连续参数相关分布；当前仅离散联合情景。
- Beta 的 LHS 逆变换。
- Sobol 指数与收敛诊断。
- MCMC 实现；当前结论为 MCMC Not Required。
- 跨平台性能基准与用户理解研究。

---

## [2026-12-02] Phase 3.8 — model-internal counterfactual experiments

### Added

- `src/counterfactual/constants.js`：干预类型、模式、比较状态、解释边界。
- `src/counterfactual/stable.js`：稳定序列化与内容指纹。
- `src/counterfactual/intervention.js`：干预规范化、验证、原值推导、初始参数应用、引擎编译、schema 序列化。
- `src/counterfactual/baseline.js`：带完整状态快照与可复现元数据的基线运行。
- `src/counterfactual/branch.js`：分支运行、干预前前缀指纹校验、应用记录核对、无干预分支。
- `src/counterfactual/compare.js`：结局/紧张度/行动/信念/候选机制/终止条件比较、首个分歧、逐回合轨迹。
- `src/counterfactual/paired.js`：多次配对、差值分布、正态近似区间、配对相关性、阻断计数。
- `src/counterfactual/serialization.js`：比较/配对 JSON 与 Markdown 报告。
- `src/counterfactual/index.js`：公共入口。
- `src/logic/randomStreams.js`：单一共享流与行为体×回合派生流。
- `schemas/intervention.schema.json`：干预公开 schema。
- `tests/counterfactual/`：9 个文件、69 项测试。
- `tests/counterfactualPanel.protest.jsx`：3 项面板测试。
- `docs/COUNTERFACTUAL_FRAMEWORK.md`、`PAIRED_SIMULATION.md`、`RANDOM_STREAM_DESIGN.md`、`INTERVENTION_PROTOCOL.md`。
- `review/COUNTERFACTUAL_VALIDATION.md`。
- `src/components/CounterfactualPanel.jsx`：基线、干预、分支、比较、配对与导出界面。

### Changed

- `src/logic/simulation.js`：支持扩展干预（行动、动态状态、信息、规则、初始参数）、有效参数时间线、完整状态快照、干预应用记录、随机流标识与抽样计数；旧版单点行动干预保持兼容。
- `src/logic/sessionStore.js`：允许 `counterfactual` 标签恢复。
- `src/App.jsx`：新增 Counterfactual 导航页与导出/下一步路径。
- 默认数值模型未改；既有 473 项测试仍通过。

### Verification

- 58 个测试文件、**545 项通过**。
- 生产构建：**625.64 kB JS（gzip 184.31 kB）**；单文件 HTML **626,127 bytes（611 KB）**；SHA-256 `a51d527fa271c370a4e97bb707b5cdef9a0db3bd6846aa413bcfed4488491b65`。
- 无干预分支与基线逐位一致；行动/状态/规则/信息/初始参数干预的前缀校验与恢复检查通过。
- 20 次配对示例仅用于模型内演示，不作为现实因果结论。

### Not done

- 外部方法学审查；经验校准；现实因果识别；历史反事实验证。
- 结构性方程改动、行为体集合/行动集/调度改动作为干预类型。
- 复合干预的交互效应分解。
- JSON Schema 全量验证器集成。
- 跨浏览器/跨机器反事实记录哈希对照。
- 反事实运行未写入 localStorage 自动保存；需手动导出。

---

## [2026-12-02] Phase 3.7 — independent coding workflow test

### Added

- `research/coding/cuban-1962/coder-a.json`、`coder-a.md`
- `research/coding/cuban-1962/coder-b.json`、`coder-b.md`
- `research/coding/cuban-1962/adjudicated.json`
- `research/coding/cuban-1962/proofreader.md`
- `research/coding/cuban-1962/README.md`

### Result

- 10 evidence items: 5 verified, 5 partially verified, 0 rejected, 0 not retrieved.
- Coder A's hypothesis set is explicitly non-exhaustive → strict layer `blocked`.
- Coder B's hypothesis set is compatible → strict layer `pairwise_only`; dependence unmodeled.
- No joint posterior is licensed; no winning hypothesis selected.
- A translation variant in the 26 October Khrushchev letter was flagged, not silently corrected.
- This is a workflow test, not empirical validation or an inter-coder reliability study.

---

## [2026-12-02] Phase 3.7 — review remediation

### Fixed

- Workspace adapter preserves `unspecified` relationships and `exhaustive: null`; no silent MEE coercion.
- Explicitly non-exhaustive sets are blocked, even after acknowledgement.
- Evidence-layer sequential update requires explicit `EMPIRICAL_EVIDENCE`; missing source class is blocked.
- Workspace audit suppresses its posterior when evidence provenance or epistemic isolation fails.
- Missing evidence likelihoods remain `null`; null hypothesis likelihoods are rejected; null dependency weights default to 1.
- Legacy Bayesian table/bar chart/sensitivity suppress normalized posteriors for non-MEE sets.
- Evidence panel labels its sequential table as legacy and blocks it when the strict dependence audit fails.
- Export panel adds an importable canonical JSON download; English JSON is labelled presentation-only.
- Blocked evidence-layer Markdown export no longer crashes; strict audit is included in the record.
- Restricted-source excerpts are redacted in exports.
- Dependency groups honor `independence.group_id`; claimed-but-missing joint likelihoods and unknown statuses are blocked.
- Duplicate hypothesis IDs are rejected; reconciliation uses `no_joint_posterior` / `evidence_blocked`.
- Legacy Van Evera summary uses conditional wording, not software verdicts.
- Pairwise updates accept array likelihoods; Bayes factor `Infinity` converts to a decisive posterior.
- English CSV applies formula-injection protection; English Markdown escapes newlines.
- Added `序列化假说` / `序列化证据` schema serializers.

### Verification

- 48 files, **473 tests passed**.
- Review records: `review/REVIEW_METHOD_BAYESIAN.md`, `review/REVIEW_CODE_BAYESIAN.md`, `review/REVIEW_ENGLISH.md`.

---

## [2026-12-02] Phase 3.7 — Bayesian Process Tracing (core implementation)

### Added

- `src/bayesian/`：严格贝叶斯过程追踪层。
  - `constants.js`：知识来源类型、假说关系、假说集合模式、独立状态、证据可靠性/相关性/公开权限。
  - `numeric.js`：对数空间归一化、先验/后验比值、似然比、边缘似然。
  - `hypothesis.js`：假说规范化、验证、互斥/可共存/条件性分类、先验和检查。
  - `evidence.js`：证据来源字段、原文/解释分离、来源审计、认识论隔离、依赖组审计。
  - `likelihood.js`：似然启发记录、主观程度、不确定性范围、P(E|H)/P(H|E) 混淆防护。
  - `update.js`：互斥完备集合的归一化后验；可共存假说的成对更新；条件性假说阻断。
  - `bayesFactor.js`：简单/复合贝叶斯因子、描述性强度带、由 BF 与先验得后验。
  - `multievidence.js`：条件独立审计、联合似然、依赖组、顺序多假说更新。
  - `sensitivity.js`：先验/似然单因素区间、成对敏感性、高敏感性提示。
  - `vanEveraBayes.js`：四类测试的定性似然方向，不赋固定概率。
  - `adapters.js`：工作区中文状态到 Phase 3.7 模型的适配与端到端审计。
- `schemas/hypothesis.schema.json`、`schemas/evidence.schema.json`。
- `docs/BAYESIAN_PROCESS_TRACING.md`、`docs/EVIDENCE_DEPENDENCE.md`、
  `docs/LIKELIHOOD_ELICITATION.md`、`docs/EVIDENCE_PROVENANCE.md`、
  `docs/BAYESIAN_LIMITATIONS.md`。
- `review/BAYESIAN_VALIDATION_REPORT.md`。
- `tests/bayesian/`：9 个文件、81 项测试。

### Changed

- `BayesPanel.jsx`：新增假说集合关系/完备性控制、确认复选框、严格审计后验/阻断原因、来源与独立性摘要。
- `EvidencePanel.jsx`：新增作者/机构、页码、URL、原文摘录、研究者解释、可靠性、相关性、公开权限、似然依据、理论解释、史料支持、主观程度、独立性声明与来源审计。
- `validation.js`：规范化贝叶斯保留 `假说关系`；证据规范化保留 Phase 3.7 来源与独立性字段。
- `App.jsx`：默认贝叶斯预设增加未确认的假说关系，要求研究者显式确认完备性。
- `REPRODUCE.md`：测试命令改为从 `pro/` 运行；更新基线为 48 文件、448 项。

### Not changed

- 多主体模拟数值、事件 schema、机制模板、结局判定与既有 canonical 记录字段。
- 旧 `bayes.js` / `evidence.js` 的显示计算保留；Phase 3.7 严格层独立审计，不自动替换旧显示。

### Verification

- 全量测试：48 文件、**448 项通过**。
- 生产构建：553.21 kB JS（gzip 163.34 kB）；单文件 HTML 553,701 bytes（541 KB）。
- HTML SHA-256：`fb54402d382bf5020cd100cd15f2856f3b7386deac3b376baccf0f3b36f31ad0`。

### Notes

- 归一化联合后验只用于互斥且完备的假说集合；可共存假说只做成对更新；条件性假说阻断。
- 证据依赖未建模时，不输出联合后验；允许研究者在记录假设后做条件性顺序更新。
- 模拟事件与候选机制不能进入经验证据更新入口。
- 敏感性区间不是置信区间、后验分布或因果稳健性。

---

## [2026-12-02] Phase 3.3E — English Product Layer (complete)

### Added

- `src/i18n/en.js`：结局、行动、角色、事件、匹配/审阅状态、互动、目标、权重来源、效用项的英文显示映射；英文决策理由生成。

### Changed

- `src/logic/scenarios.js`：三个预设场景的名称、问题、背景、初始条件、行为体、利益、历史摘要、关键事件与行动别名改为英文；`historical.outcome` 内部值保留中文以兼容结局判定。
- `ScenarioPanel.jsx`、`ActorPanel.jsx`、`SimulationPanel.jsx`：可见标签、按钮、提示、图表标题与决策卡英文化；动态行动/结局/互动/角色/权重来源用映射显示。
- `MechanismPanel.jsx`、`EventMechanismPanel.jsx`、`EvidencePanel.jsx`、`BayesPanel.jsx`、`MonteCarloPanel.jsx`、`ExportPanel.jsx`、`HelpPanel.jsx`、`JudgeGuide.jsx`、`Charts.jsx`、`ConflictPreview.jsx`、`DiagnosticsList.jsx`、`DemoBar.jsx`、`ErrorBoundary.jsx`、`ReadingHint.jsx`：静态 UI 文案、按钮、表头、提示与无障碍标签英文化。
- `App.jsx`：导航/侧栏/恢复卡片/主要 toast 英文化；`WelcomeScreen` 结局显示映射。
- `src/i18n/mechanism.js`：机制模板条件、替代解释、排除条件、不能证明、缺失证据、中间状态、比较原因的英文映射。
- `mechanism.js`：传统机制链新增 `类型英/标题英/描述英/说明英`；诊断描述英文化。
- `mechanisms/explain.js`：事件摘要英文化。
- `src/logic/exportRecordEnglish.js`：英文 JSON/Markdown/CSV 导出；英文候选、场景、回合、贝叶斯、证据、稳健性、诊断与方法边界。
- `ExportPanel.jsx`：使用英文导出函数。
- `README_EN.md`：英文产品说明。
- `tests/simulation.protest.js`、`tests/uiResilience.protest.jsx`：断言改为英文标签。

### Not changed

- 模型数值行为、结局内部标签、事件 schema、JSON 字段名、内部中文变量名与数据键保留，避免破坏 schema 与测试。

### Verification

- 全量测试：39 文件、**366 项通过**。
- 生产构建：504.18 kB JS（gzip 150.16 kB）；单文件 HTML 504,673 bytes（493 KB）。

### Notes

- 内部 canonical 记录仍使用中文键名以兼容导入/会话；UI 与英文导出使用英文映射。
- `historical.outcome` 内部值仍中文以兼容结局判定；UI 与英文导出显示英文。
- CI 配置存在，尚未在 GitHub Actions 实际运行。

---

## [2026-12-02] Phase 3.5E / B-006 — Reproducibility Metadata and Bayesian Sensitivity

### Added

- `src/logic/hash.js`：SHA-256 内容指纹（标准测试向量验证）。
- `src/version.js`：版本、commit、构建时间；Vite `define` 注入，测试回退。
- `src/logic/bayesSensitivity.js`：先验/似然单因素 ±扰动、后验区间。
- `REPRODUCE.md`、`.github/workflows/ci.yml`、`THIRD_PARTY_LICENSES.md`。
- `tests/reproducibility.protest.js`（6）、`tests/bayesSensitivity.protest.js`（7）、`tests/bayesPanel.protest.jsx`（1）。

### Changed

- `vite.config.js`：注入 `__APP_VERSION__`、`__BUILD_COMMIT__`、`__BUILD_TIME__`。
- `exportRecord.js`：元数据新增版本/commit/构建时间/内容哈希；Markdown 显示 commit 与 SHA-256。
- `BayesPanel.jsx`：新增先验/似然敏感性表与“不是置信区间/不是因果稳健性”说明。
- `TEST_BASELINE.md`、`OPEN_ISSUES.md`、`CLAIM_EVIDENCE_MATRIX.md`、`PROJECT_STATUS.md`、`CHANGELOG.md` 更新。

### Verification

- 全量测试：39 文件、**366 项通过**。
- 生产构建：482.09 kB JS（gzip 145.11 kB）；单文件 HTML 482,582 bytes（471 KB）。
- `REPRODUCE.md` 记录当前 38 文件/361 项基线。
- 未投稿、未公开。

---

## [2026-12-02] Phase 3.6 — Candidate Causal Mechanism Extraction and Explanation

### Added

- `src/mechanisms/eventChain.js`：事件链排序、回合/行为体/类型索引、状态读取。
- `src/mechanisms/templates.js`：6 个机制模板（5 个活动、1 个明确未实现）。
- `src/mechanisms/rules.js`：锚点、范围、条件、排除规则；每条规则返回证据事件 ID。
- `src/mechanisms/matcher.js`：确定性匹配、候选构建、规则满足比例、排除记录。
- `src/mechanisms/compare.js`：共存、重叠、嵌套、竞争、替代路径。
- `src/mechanisms/review.js`：五种研究者审阅状态；禁止未审阅直接确认。
- `src/mechanisms/explain.js`：只重排真实事件字段的解释视图。
- `src/components/EventMechanismPanel.jsx`：候选列表、条件表、事件表、替代解释、审阅按钮、比较视图。
- `schemas/mechanism.schema.json`。
- `docs/MECHANISM_FRAMEWORK.md`、`MECHANISM_TEMPLATE_LIBRARY.md`、`MECHANISM_MATCHING_ALGORITHM.md`、`MECHANISM_EPISTEMIC_BOUNDARIES.md`。
- `tests/mechanisms/`：6 文件、44 项测试。
- `review/MECHANISM_VALIDATION_REPORT.md`。

### Changed

- `MechanismPanel.jsx`：在传统候选链之前加入事件级候选机制。
- `App.jsx`：新增 `机制审阅` 状态；候选由真实事件轨迹 `useMemo` 提取；运行/反事实/恢复/导入时同步。
- `exportRecord.js`：JSON 新增 `事件候选机制` 与 `机制审阅`；Markdown 新增“事件级候选机制”章节。
- `sessionStore.js`、`importRecord.js`、`validation.js`：审阅状态持久化、恢复、导入与规范化。
- `ExportPanel.jsx`：传入 `机制审阅`。
- `OPEN_ISSUES.md`、`CLAIM_EVIDENCE_MATRIX.md`、`TEST_BASELINE.md`、`MODULE_MAP.md`、`PHASE3_ROADMAP.md`、`PROJECT_STATUS.md`、`RESEARCH_DECISIONS.md` 更新。

### Not changed

- 模拟数值行为、事件 schema、Phase 3.5 事件记录、默认参数、结局判定、反事实、MC。
- 古巴 seed 22 与基线 0 差异。

### Verification

- 全量测试：35 文件、**347 项通过**（Phase 3.5 的 303 + 机制 44）。
- 生产构建：475.52 kB JS（gzip 142.59 kB）；单文件 HTML 476,010 bytes（465 KB）。
- 真实轨迹候选：古巴 seed 22 为 11 条；七月危机 seed 20261030 为 12 条；均为模型内候选。
- 未报告识别准确率/精确率/召回率（无独立人工标注基准）。
- 未投稿、未公开。

---

## [2026-12-02] Phase 3.5 — Structured Event Tracing and Research Provenance

### Added

- `src/tracing/eventTypes.js`：九类事件、六类 provenance、关系类型、必填字段。
- `src/tracing/eventRecorder.js`：确定性 event_id、追加式记录、统计。
- `src/tracing/query.js`：条件查询、解释行动、祖先链。
- `src/tracing/integrity.js`：唯一性/引用/序号/状态连续/缺失/干预校验；轨迹统计；溯源摘要。
- `src/tracing/runTrace.js`：运行级 trace envelope。
- `schemas/event.schema.json`、`schemas/run.schema.json`。
- `docs/EVENT_SCHEMA.md`、`PROVENANCE_MODEL.md`、`TRACE_QUERY_GUIDE.md`、`TRACING_RELATED_WORK.md`、`RISK_RESOLUTION.md`。
- `tests/tracing/`：5 文件、26 项测试。
- `review/TRACE_INTEGRITY_REPORT.md`：PASS WITH CONDITIONS。

### Changed

- `simulation.js` 默认生成事件；`追踪:false` 关闭；MC 内部关闭；`选择行动` 返回 Gumbel 噪声供溯源。
- `exportRecord.js` Markdown 新增“事件追踪摘要”；JSON 保留完整事件。
- 风险修复：`信念更新模式`（分数伪计数/严格伯努利）、`信任模式`（标量/dyad）、可配置 `结局阈值`、信息模式 UI 显式化。
- `docs/BELIEF_UPDATE_MODEL.md`、`INFORMATION_STRUCTURE.md`、`OUTCOME_CLASSIFICATION.md`、`AGENT_MODEL.md`、`MODEL_PROPERTIES.md` 更新。
- `RESEARCH_DECISIONS.md` 新增 RDR-020；`PHASE3_ROADMAP.md` 将 3.5 重定义为事件追踪，复现包改为 3.5E。

### Not changed

- 默认完全信息/分数伪计数/标量信任/默认阈值下的六项评分、softmax/Gumbel、Beta/信任、紧张度、结局、反事实、MC 数值行为。
- 古巴 seed 22 与基线 0 差异。

### Verification

- 全量测试：29 文件、**303 项通过**（Phase 3.4 的 272 + 风险修复/追踪/导出新增 31）。
- 生产构建：414.90 kB JS（gzip 125.71 kB）；单文件 HTML 406 KB。
- 事件规模：10 回合/3 行为体约 151 事件、131 KB。
- 未投稿、未公开。

---

## [2026-12-02] Phase 3.4 — Information, Belief Updating and Crisis Dynamics

### Added

- `src/information/structure.js`：完全信息/能力不完全信息、能力观察、可见性审计。
- `src/beliefs/betaBelief.js`：Beta 形状分数伪计数；明确非严格共轭。
- `src/beliefs/trust.js`：RW 标量信任、固定点/收敛说明。
- `src/beliefs/signals.js`：行动→观察→解释；意图不可观察；确定性观察偏差。
- `src/dynamics/tension.js`：攻击性统计、紧张度。
- `src/dynamics/termination.js`：96/3 提前终止；无吸收状态。
- `src/dynamics/outcome.js`：互斥结局分类；阈值/持续时间说明。
- `docs/INFORMATION_STRUCTURE.md`、`BELIEF_UPDATE_MODEL.md`、`SIGNALING_MODEL.md`、`CRISIS_DYNAMICS.md`、`OUTCOME_CLASSIFICATION.md`。
- `tests/dynamics/`：4 文件、32 项测试。
- `review/DYNAMICS_VALIDATION.md`：PASS WITH CONDITIONS。

### Changed

- `src/decision/context.js`：信息模式进入上下文；默认完全信息。
- `src/logic/simulation.js`：记录 `参数.信息模式` 与 `信息结构`；使用 beliefs/dynamics 模块；`是否提前终止`。
- `src/logic/validation.js`：保留并规范化 `信息模式`。
- `src/interaction/beliefUpdate.js`、`tension.js`、`outcome.js` 改为兼容门面。
- 3.3 残留：Markdown 导出新增“互动矩阵（转折回合）”；决策卡行动元数据 `title`。
- `docs/EQUATION_CODE_MAPPING.csv`：EQ-15/16/17/18/20 更新；新增 EQ-31/32。
- `RESEARCH_DECISIONS.md` 新增 RDR-019；`PHASE3_ROADMAP.md` 将 3.4 重定义为信息/信念/动态。

### Not changed

- 默认完全信息下的六项评分、softmax/Gumbel、Beta/信任更新、紧张度、结局、反事实、MC 的数值行为。
- 古巴 seed 22 与基线 0 差异（26.8 / 88.11 / 10 回合）。

### Verification

- 全量测试：24 文件、**272 项通过**（Phase 3.3 的 239 + 新增 32 项 dynamics + 1 项导出）。
- 生产构建：404.30 kB JS（gzip 122.53 kB）；单文件 HTML 395 KB。
- 未投稿、未公开。

---

## [2026-12-02] Phase 3.3 — Multi-Agent Decision-Making and Strategic Interaction

### Added

- `src/agents/actorState.js`：固定属性/动态状态、Beta 初始化、信念快照/终态、结构校验。
- `src/agents/scheduler.js`：同步调度元数据、行动顺序、调度信息。
- `src/decision/actionSpace.js`：十类行动 + 战略元数据（类别/理论含义/目标/执行条件/可观察性/影响/理论支持）。
- `src/decision/roleWeights.js`：基础权重、调解者/盟友覆盖、`解析权重`。
- `src/decision/context.js`：威胁、平均对手能力、上轮合作与逐对手明细。
- `src/decision/scoring.js`：六项加权评分与决策理由。
- `src/decision/selection.js`：softmax/Gumbel-max。
- `src/interaction/beliefUpdate.js`：Beta 信念、RW 信任。
- `src/interaction/tension.js`、`events.js`、`outcome.js`、`protocol.js`：紧张度、互动事件、结局、互动矩阵。
- `docs/AGENT_MODEL.md`、`docs/ACTION_SPACE.md`、`docs/INTERACTION_PROTOCOL.md`、`docs/UPDATE_SCHEDULER.md`。
- `tests/agents/`：5 文件、63 项测试。
- `review/AGENT_ENGINE_VALIDATION.md`：独立验证；PASS WITH CONDITIONS。

### Changed

- `src/logic/agentModel.js` 改为兼容门面，重新导出新模块。
- `src/logic/simulation.js` 使用新模块；行动记录增加上下文、决策类型、行动类别/目标/理论含义、权重来源；回合增加互动矩阵；记录增加调度说明。
- `SimulationPanel` 决策卡显示行动类别、目标与角色权重来源。
- `docs/EQUATION_CODE_MAPPING.csv` 更新代码位置；EQ-22 更新为先验和已校验。
- `RESEARCH_DECISIONS.md` 新增 RDR-018；`PHASE3_ROADMAP.md` 将 3.3 重定义为多智能体核心，英文产品层改为 3.3E。

### Not changed

- 六项评分、softmax/Gumbel、Beta/信任更新、紧张度、结局、反事实、MC 的数值行为。
- 古巴 seed 22 与基线逐项 0 差异（26.8 / 88.11 / 10 回合）。

### Verification

- 全量测试：20 文件、**239 项通过**（原 176 + 63）。
- 生产构建：402.67 kB JS（gzip 122.05 kB）；单文件 HTML 394 KB。
- 未投稿、未公开。

---

## [2026-12-02] Phase 3.4 — Bayesian/Evidence Core Fixes (B-003/B-004/B-005)

### Added

- `bayes.js`：多假说先验和校验（`|ΣP(H)−1|≤1e-6`）；不合法时报错。
- `evidence.js`：`应用依赖处理`（discount/keep_first/exclude_group/reset）与 `生成贝叶斯对账`。
- `EvidencePanel`：Dependence handling 面板、策略选择、Apply weights、权重列。
- `BayesPanel`：证据层对账表（多假说 vs 证据层、差异、状态）。
- 导出 JSON/Markdown：证据权重、加权 LR、多假说—证据层对账。
- 测试：B-003/B-004/B-005 新增 10 项。

### Changed

- `顺序更新` 使用 `LR^w` 依赖权重；默认权重 1。
- `validation.js` 规范化 `依赖权重` 到 [0,1]，默认 1。
- `docs/MATHEMATICAL_MODEL.md`、`docs/current_model_specification.md`、`docs/MODEL_PROPERTIES.md`、`review/MATHEMATICAL_AUDIT.md` 更新为修复后状态。
- `DEVELOPMENT_BACKLOG.md`、`OPEN_ISSUES.md`、`CLAIM_EVIDENCE_MATRIX.md` 标记 B-003/B-004/B-005 完成/缓解。

### Not changed

- 六项评分、softmax/Gumbel、Beta/信任更新、紧张度、结局、反事实、MC 核心逻辑未改。
- 未投稿、未公开。

### Verification

- 产品测试：15 文件、**176 项通过**（原 166 + 10）。
- 数学参考测试：21 项通过。
- 生产构建成功：396.76 kB JS（gzip 120.12 kB）；单文件 HTML 已重建并同步 `<internal-material>/`。

---

## [2026-12-02] Phase 3.2 — Mathematical Formalization and Independent Model Review

### Added

- `docs/MATHEMATICAL_MODEL.md`：当前实现的完整数学形式化（状态/参数/行动/评分/选择/更新/紧张度/终止/结局/反事实/Bayes/MC）。
- `docs/MATHEMATICAL_MODEL.tex`：独立 LaTeX 版本；`pdflatex` 编译通过（5 页）。
- `docs/NOTATION_TABLE.md`：符号、定义域、单位、时间索引、随机性、依赖关系。
- `docs/EQUATION_CODE_MAPPING.csv`：EQ-01 至 EQ-30 的公式—代码映射。
- `docs/MODEL_PROPERTIES.md`：有界性、softmax、Beta、信任/紧张度固定点、终止、更新顺序等性质。
- `review/MATHEMATICAL_AUDIT.md`：2 个 Critical、多个 Important、Minor；一致性检查清单。
- `reference_model/`：独立 Python 参考实现（仅标准库）。
- `tests/mathematical/`：21 项解析/边界测试，全部通过。

### Changed

- `RESEARCH_DECISIONS.md`：新增 RDR-016（D-1 至 D-8 建模决定）。
- `PHASE3_ROADMAP.md`：Phase 3.2 状态更新；引擎改动待批准。
- `PROJECT_STATUS.md`：当前阶段更新为 Phase 3.2 完成。

### Not changed

- 核心计算引擎未修改。
- 未投稿、未公开、未申请软著/专利。

### Verification

- `python3 -I -m unittest discover -s tests/mathematical -p 'test_*.py' -v`：21 项通过。
- `pdflatex`：`docs/MATHEMATICAL_MODEL.tex` 编译成功（5 页）。
- `docs/EQUATION_CODE_MAPPING.csv`：31 行（含表头），7 列，无错列。
- `docs/THEORY_COMPUTATION_MATRIX.csv`：26 行（含表头），12 列，无错列。

---

## [2026-12-02] Phase 3.1 — IR Theory and Concept Operationalization

### Added

- `literature/IR_THEORETICAL_FOUNDATIONS.md`：危机、威慑、强制外交、理性主义战争、信号、承诺、安全困境、威胁感知、误判、升级/降级、有限理性、战略互动、谈判、过程追踪。
- `docs/CONCEPT_DICTIONARY.md`：11 个核心概念 + 次要概念 + 尺度解释。
- `docs/THEORY_COMPUTATION_MATRIX.csv`：25 条计算规则，A/B/C/D 支持等级。
- `docs/THEORETICAL_ASSUMPTIONS.md`：25 条假设、理论冲突、R/B/D 模型设定。
- `docs/SCOPE_CONDITIONS.md`：危机定义、行为体、时间、信息、国内政治、第三方、联盟、长期关系。
- `docs/OPERATIONALIZATION_REPORT.md`：概念状态矩阵、关键错位、Phase 3.2 建议。
- `docs/IR_THEORY_REVIEW_CN.md`：中文审查报告，D-1 至 D-8 待确认。
- `literature/references.bib`：新增 44 条 IR 理论经典文献（现 92 条，无重复 key）。

### Changed

- `PHASE3_ROADMAP.md`：Phase 3.1 改为 IR 理论/概念操作化；原英文产品层顺延为 3.3；新增数学形式化 3.2。
- `PROJECT_STATUS.md`：当前阶段改为 Phase 3.1 完成，等待理论确认后进入 3.2。
- `RESEARCH_DECISIONS.md`：研究问题编号与阶段对应更新。

### Not changed

- 核心计算引擎未修改。
- 未投稿、未公开、未申请软著/专利。

### Verification

- `docs/THEORY_COMPUTATION_MATRIX.csv`：26 行（含表头），12 列，无错列。
- `literature/references.bib`：92 条，BibTeX 解析通过，无重复 key。
- 本阶段为文档/文献工作，未重跑产品测试；上次 166 项通过。

---

## [2026-12-02] Phase 3.0 — Research Baseline and Development Governance

### Added

- `BASELINE_REPORT.md`：基线 commit/tag、校验值、环境、测试/构建/代表性运行、恢复方法。
- `MODULE_MAP.md`：16 个模块的实际位置、输入/输出、依赖、数学作用、已知问题。
- `DEVELOPMENT_BACKLOG.md`：B-001 至 B-025，含 Research Question/验收标准/测试结果/限制。
- `RESEARCH_DECISIONS.md`：RDR-001 至 RDR-015，记录模型/方法/许可/作者/AI 决策。
- `PHASE3_ROADMAP.md`：Phase 3.0–3.11 拆分、依赖、Gate。
- `TEST_BASELINE.md`：166 项测试、构建、代表性运行、回归政策。
- `LICENSE`：MIT License，Copyright 2026 Chen Yang。
- `CITATION.cff`：作者陈扬，中山大学国际关系学院。
- `AUTHORSHIP.md`：独作、单位、导师背书缺口。
- `AI_USAGE.md`：AI 代码撰写辅助披露（工具/版本待补）。
- `baseline/`：校验值、测试/构建输出、古巴 seed 22 代表性运行。
- Git tag `baseline-2026-12-02`（`2ff0c87`）。

### Changed

- 移除佩洛西案例：`src/logic/scenarios.js`、`tests/simulation.protest.js`、`README.md`、`<internal-material>/README.md`、`<internal-material>/*`。
- 单文件 HTML 重建：389.43 kB JS（gzip 118.00 kB）；同步 `<internal-material>/`。
- `PROJECT_STATUS.md`、`AGENTS.md`、`DECISIONS.md`、`OPEN_ISSUES.md`、`CLAIM_EVIDENCE_MATRIX.md`、`REVISED_ROADMAP.md` 更新决策/作者/许可/基线。
- 作者确认：陈扬，中山大学国际关系学院硕士研究生，独作；导师待定。
- 博士申请时间线：2027 申请、2028 入学。
- 代码权属：个人所有；专利暂不申请，公开前筛查。

### Not changed

- 六项效用、softmax/Gumbel、Beta-Bernoulli、Rescorla–Wagner、紧张度、结局阈值。
- 反事实重放语义、贝叶斯/证据层计算、蒙特卡洛/敏感性逻辑。
- 未提交会议/预印本/软著；未公开发布。

### Verification

- 基线：15 文件、166 项通过；构建 391.92 kB JS（gzip 118.73 kB）。
- 当前：15 文件、166 项通过；构建 389.43 kB JS（gzip 118.00 kB）。
- `git diff --check` 通过（提交前执行）。

---

## [2026-12-02] Phase 2 战略文档

### Added

- `AGENTS.md`：永久研究指令（科学诚信、人类批准、状态文件、优先级、完成定义）。
- `PROJECT_STRATEGY.md`：五条路径 A–E、统一母稿、成功标准、公开前检查。
- `REVISED_ROADMAP.md`：2026-12 至 2027-12 阶段计划；R&D 优先级对应 Phase 1 审计。
- `DECISIONS.md`：D-001 至 D-026 决策日志。
- `OPEN_ISSUES.md`：开放问题清单。
- `CLAIM_EVIDENCE_MATRIX.md`：声明-证据矩阵。
- `strategy/CONFERENCE_LANDSCAPE.md`：AAMAS/SSC/APSA/ECPR/MABS/IC2S2/WSC/CSSSA/PolMeth/JOSS/arXiv 等会议档案。
- `strategy/CONFERENCE_COMPARISON.csv`：会议对比表。
- `strategy/SUBMISSION_CALENDAR.md`：投稿日历、Gate、备选路径。
- `strategy/ARXIV_READINESS.md`：arXiv 分类/endorsement/moderation/AI/许可/TeX/时间。
- `strategy/PUBLICATION_POLICY_MATRIX.md`：评审/归档/预印本/重复投稿/版权/匿名/AI 矩阵。
- `strategy/RESEARCH_ASSET_PLAN.md`：资产清单、发布层级、软著材料、复现包。
- `strategy/PHD_PORTFOLIO_PLAN.md`：writing sample、research statement、作品集、面试。

### Changed

- `PROJECT_STATUS.md`：从“AAMAS 单一目标”改为“多路径学术成果”；更新当前阶段、决策、文档索引。
- 项目定位：AAMAS 2027 Demo 是质量标杆，不是成功必要条件。

### Not changed

- 产品代码、测试、构建配置未在本阶段修改。
- 未提交任何会议/预印本/软著申请。
- 未公开发布任何材料。

### Verification

- 文档阶段未重跑测试；上次实测为 15 文件、166 项通过；生产构建 391.92 kB JS（gzip 118.73 kB）。
- 新文件提交前执行 `git diff --check`。

---

## [2026-12-02] Phase 1 审计与证据层

### Added

- `review/technical_audit.md`：架构、公式、参数、耦合、边界、性能、复现性。
- `review/methodological_audit.md`：过程追踪、Bayesian PT、ABM 认识论、案例/伦理。
- `review/aamas_fit_assessment.md`：13 篇 AAMAS 2024/2025 Demo 论文逐篇分析。
- `review/innovation_matrix.md`：12 类创新状态矩阵。
- `literature/related_work.md`：平台、危机 ABM、Bayesian PT 工具、CSS、可解释 ABM。
- `literature/references.bib`：48 条已核对文献。
- `docs/current_model_specification.md`：当前实现的形式化规格。
- `UPGRADE_PLAN.md`：P0/P1/P2、25 天排期、论文/视频/复现包。

### Changed

- 机制自动标签改为描述性；理论标签由研究者填写。
- 蒙特卡洛改称“模型内频率”，加 Wilson 95% CI。
- 欢迎页/导航/顶栏英文化；移除竞赛定位。

### Commits

- `454398c` docs(review): add technical and methodological audits
- `b193a0e` docs(literature): add related work and verified bibliography
- `dbab59e` docs(review): add AAMAS fit assessment and innovation matrix
- `e4c3e66` docs(upgrade): add current model specification and prioritized plan

### Verification

- 15 个测试文件、166 项全部通过。
- `vite build` 成功：391.92 kB JS，gzip 118.73 kB。

---

## [2026-12-02] 证据层实现

### Added

- `src/logic/evidence.js`：`P(E|H)`/`P(E|¬H)`、似然比、后验比值/概率、顺序更新、依赖检测、证据诊断。
- `src/logic/vanEvera.js`：四类检验映射与推断。
- `src/logic/statistics.js`：Wilson 区间。
- `src/components/EvidencePanel.jsx`：证据卡片、顺序后验、Van Evera 汇总、依赖警告。
- `tests/evidence.protest.js`（20）、`tests/vanEvera.protest.js`（12）、`tests/evidencePanel.protest.jsx`（2）。

### Changed

- `src/App.jsx`：证据状态、诊断合并、持久化/导出/导入。
- `src/logic/exportRecord.js`：JSON 证据、Markdown 证据章节、方法边界。
- `src/logic/importRecord.js`、`sessionStore.js`：证据导入/恢复。
- `src/components/BayesPanel.jsx`：改称“多假说联合比较”，提示不使用 `P(E|¬H)`。
- `src/components/MonteCarloPanel.jsx`：模型内频率 + Wilson CI。
- `src/components/MechanismPanel.jsx`：描述标签 vs 理论标签。

### Verification

- 测试从 128 项增至 166 项，全部通过。
- 生产构建 391.92 kB JS（gzip 118.73 kB）。

---

## 早期（Phase 0）

- 建立 React/Vite 单页应用：多主体推演、六项效用、softmax/Gumbel、Beta-Bernoulli、Rescorla–Wagner、紧张度、结局阈值。
- 决策溯源、反事实重放、候选机制、蒙特卡洛、敏感性、导出/导入、localStorage。
- 预设历史场景：古巴、七月危机、美日半导体（2026-12-02 移除佩洛西案例）。
- 基础测试与构建。

> 早期细节以 git history 为准；本文件不重复所有 commit。

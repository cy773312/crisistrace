# Phase 8.4 — Archival Research Integration: Cuban Missile Crisis, 26–31 October 1962

- 日期：2026-12-03
- 状态：**候选案例设计文档；作者复核待完成；不属于冻结 v1.0；不修改模型、冻结结果、论文或 SSRN 版本**
- 研究问题：为什么 1962 年 10 月的古巴导弹危机最终走向谈判缓和，而 CrisisTrace 原始模型 20 次模拟中没有产生“妥协降级”结局？
- 方法定位：以 **Model–Evidence Discrepancy** 为诊断起点，而不是为匹配历史结局进行参数调优

> **Provenance（重要更正）**
> 本文件的档案研究由**作者本人**开展；AI 仅协助整理、组织和英文表述作者的分析。此前的“External AI-assisted archival review”标注不准确，已撤回。
> 本地 Agent 没有独立检索、阅读或核验这些档案；它只把作者提供的材料整合为可审计的案例文档与来源交叉表。论文中的 AI 披露应写成“AI assisted with organization and writing of the author's archival analysis”，不得写成“AI conducted the archival research”，也不得写成“author personally verified every archival page”除非作者实际完成。

---

## 1. 研究问题与案例边界

### 1.1 核心问题

> Why did the October 1962 Cuban Missile Crisis end in a negotiated de-escalation, while the original CrisisTrace model produced no compromise-de-escalation outcome in twenty runs?

这不是“模型能否复现历史”的问题，而是：

- 模型的结构性表征能力是否遗漏了历史上实际存在的危机解决机制；
- 生成式模拟与经验性过程追踪如何在不混淆证据地位的前提下相互修正；
- 0/20 的负结果是模型诊断的起点，还是应当被事后调参消除的“失败”。

### 1.2 时间与行动者边界

- 核心窗口：**1962-10-26 至 1962-10-28**（危机解决决定阶段）。
- 补充窗口：**1962-10-31**，用于区分“10 月 28 日宣布接受撤除方案”与“后续实际履行及核验”。
- 主要行动者：肯尼迪政府、赫鲁晓夫/苏联领导层、罗伯特·肯尼迪与多勃雷宁的秘密渠道；古巴领导层作为背景约束。
- 不试图重写整部古巴导弹危机史；只分析与模型—证据偏差直接相关的解决机制。

### 1.3 关键区分

| 区分 | 含义 |
| --- | --- |
| 10 月 28 日接受撤除方案 | 待解释的决策结果 |
| 后续实际撤除、监督与核验 | 不同于“接受”的履行过程；不得混为一个终局标签 |
| 档案直接支持的历史事实 | 文件明确记载的陈述、行动或安排 |
| 研究者的因果解释 | 作者对机制作用的判断，不等于档案字面事实 |
| 模型诊断产生的新假设 | 由 0/20 偏差引出的模型改进假设，不是经验发现 |

---

## 2. 档案清单（A1–A8）

> 阅读状态与核验限制由作者提供。以下“作者已查阅”表示作者报告已阅读文本；不表示本地 Agent 已独立核验，也不表示已逐页比对档案扫描件。

| ID | 文件 | 日期 | 来源/URL | 类型 | 作者阅读状态 | 核验限制 |
| --- | --- | --- | --- | --- | --- | --- |
| A1 | 赫鲁晓夫致肯尼迪信 | 1962-10-26 | FRUS 1961–1963, Vol. XI, Doc. 84；https://history.state.gov/historicaldocuments/frus1961-63v11/d84 | 苏联领导人外交信函；英文译本 | 作者已查阅 | 英文译本；未逐页比对扫描件；与 S02 为同一文件的不同版本 |
| A2 | 赫鲁晓夫致肯尼迪信 | 1962-10-27 | FRUS Vol. XI, Doc. 91；https://history.state.gov/historicaldocuments/frus1961-63v11/d91 | 苏联领导人外交信函；英文译本 | 作者已查阅 | 英文译本；与 S06（FRUS Vol. VI, Doc. 66）为同一文件的不同卷本；本轮重试 FRUS VI d66 未成功 |
| A3 | 肯尼迪致赫鲁晓夫正式回复 | 1962-10-27 | FRUS Vol. XI, Doc. 95；https://history.state.gov/historicaldocuments/frus1961-63v11/d95 | 美国总统外交信函 | 作者已查阅 | 摘要/转录级；未逐页比对扫描件；与 S10 同一文件 |
| A4 | 罗伯特·肯尼迪关于 10 月 27 日会谈的备忘录 | 1962-10-30 撰写，记录 10 月 27 日会谈 | FRUS Vol. XI, Doc. 96；https://history.state.gov/historicaldocuments/frus1961-63v11/d96 | 美方内部绝密备忘录 | 作者已查阅 | 参与者自述；编辑脚注保留被划去的土耳其表述；与 S07 同一文件 |
| A5 | 多勃雷宁致苏联外交部电报 | 1962-10-27 | National Security Archive / CWIHP Bulletin No. 5 (Hershberg 1995)；https://nsarchive2.gwu.edu/nsa/cuba_mis_cri/moment.htm | 苏方内部绝密电报；英文译本/重印 | 作者已查阅 | 英文译本；俄文原件未核查；与 S13 同一文件，S05 为 Hershberg 文章 |
| A6 | 赫鲁晓夫接受解决方案的信 | 1962-10-28 | FRUS Vol. XI, Doc. 102；https://history.state.gov/historicaldocuments/frus1961-63v11/d102 | 苏联领导人正式外交信函；英文译本 | 作者已查阅 | 英文译本；公开表述的理由，不能证明全部私人动机；与 S11 同一文件 |
| A7 | NSC Executive Committee Record of Action, Meeting No. 10 | 1962-10-28 | JFK Library CMC microsite；https://microsites.jfklibrary.org/cmc/oct28/doc2.html | 会议行动记录；网页转录 | 作者已查阅 | 网页转录；未比对档案扫描件；现有 S01–S13 无对应条目 |
| A8 | NSC 会议记录 | 1962-10-31 | FRUS Vol. XI, Doc. 123；https://history.state.gov/historicaldocuments/frus1961-63v11/d123 | 会议记录 | 作者已查阅 | 英文；未逐页比对扫描件；现有 S01–S13 无对应条目；用于区分“接受”与“履行” |

### 2.1 明确未纳入或待处理的材料

- **FRUS Vol. VI, Doc. 66**：本轮重试未能成功读取；不得把本轮未读取写成已核实。S06 既有的 external-assisted 记录保留，但不因本轮重试失败而升级或降级。
- **S08、S09**：既有登记表标为 `metadata_only_not_read`；本轮未补读。若不进入实际证据链，应保留为背景/待核查，不得伪造阅读记录。
- **S12**：既有登记表标为 `access_failed`；不得引用或编码。
- **苏联内部决策档案、古巴方面档案**：尚未全面核查；不得声称已完成。
- **俄文原件**：A5 使用公开英文译本；未核对俄文原件。
- **逐页扫描件**：多数材料为网页转录或英文译本；未逐页比对档案扫描件，页码与逐字引文需作者最终确认。

---

## 3. 与既有 S01–S13 来源登记表的交叉核对

完整机器可读表见 `PHASE8_4_SOURCE_CROSSWALK.csv`。要点：

| Phase 8.4 | 既有来源 | 关系 | 处理 |
| --- | --- | --- | --- |
| A1 | S02 | 同一文件的不同版本（FRUS XI d84 vs JFK Library 译本） | 不重复计数；S02 仍是冻结登记表条目 |
| A2 | S06 | 同一文件的不同 FRUS 卷本（XI d91 vs VI d66） | 不重复计数；不升级 S06 状态 |
| A3 | S10 | 同一文件 | 不重复计数 |
| A4 | S07 | 同一文件 | 不重复计数 |
| A5 | S13；S05 | 同一秘密渠道；S13 为电报，S05 为 Hershberg 文章 | 不重复计数；不得把 S05/S07/S13 当作独立证据相乘 |
| A6 | S11 | 同一文件 | 不重复计数 |
| A7 | 无 | 新增来源 | 暂记 A7；未来案例版本可考虑 S14 |
| A8 | 无 | 新增来源 | 暂记 A8；未来案例版本可考虑 S15 |

**规则：**

1. 不修改冻结的 `SOURCE_REGISTER.csv`；A1–A8 是 Phase 8.4 的候选交叉表。
2. 若作者批准新案例版本，再把 A7/A8 正式登记为 S14/S15，并同步更新 `CASE_PROTOCOL.md`、`EVIDENCE_DRAFT.md`、案例 JSON 与审计。
3. 同一文件的不同版本、同一会谈的不同记录，不得作为独立观察重复进入贝叶斯更新。
4. 未读/不可得材料不得进入实际证据链；可在“背景/待核查”中记录。

---

## 4. 历史机制：Conditional Reassurance under Coercive Pressure

### 4.1 候选机制链

> **强制压力** → 提高继续对抗的预期成本
> **战略保证** → 降低接受妥协的预期成本
> **条件性互惠与跨议题交换** → 不入侵保证 + 秘密撤除安排
> **保密机制** → 降低公开让步的联盟与政治成本
> **苏联接受撤除方案**（1962-10-28）

这是依据档案构建的**候选机制链**，不是已经识别的独立因果效应。

### 4.2 竞争性解释

| 假设 | 理论机制 | 当前档案支持 |
| --- | --- | --- |
| H1 | 强制外交与军事压力 | 较强 |
| H2 | 条件性战略保证 | 较强 |
| H3 | 秘密跨议题交换 | 较强 |
| H4 | 国内政治与联盟约束 | 有直接相关材料，但因果作用仍需深化 |

H1、H2、H3 可以同时成立；H4 可能影响其他机制的实施方式。**不建议**把四种解释强行当作互斥假设，也不建议直接把所有材料输入贝叶斯引擎计算四个后验。

### 4.3 证据矩阵

| 证据 | H1 强制 | H2 保证 | H3 交换 | H4 政治约束 |
| --- | --- | --- | --- | --- |
| A1 10-26 赫鲁晓夫信 | 间接 | 直接 | — | — |
| A2 10-27 赫鲁晓夫信 | — | 直接 | 直接 | 间接 |
| A3 10-27 肯尼迪回复 | 直接 | 直接 | 间接 | — |
| A4 罗伯特·肯尼迪备忘录 | 直接 | 直接 | 间接 | 直接 |
| A5 多勃雷宁电报 | 直接 | 直接 | 直接 | 直接 |
| A6 10-28 赫鲁晓夫回复 | 间接 | 直接 | — | — |
| A7 10-28 ExComm 行动记录 | — | 间接 | — | — |

A8（10-31 会议记录）主要支持“接受”与“履行/核验”的区分，不直接进入上述因果矩阵。

**“直接/间接”的含义：** 文件明确包含与该机制相关的陈述或行动记录；**不是**已经证明该机制具有独立因果效应。

---

## 5. 贝叶斯过程追踪设计

### 5.1 命题

- **H：** 美国提供的谈判性安全保证对苏联 10 月 28 日接受撤除方案具有实质性促进作用。
- **¬H：** 美国提供的谈判性安全保证对该决策没有实质性促进作用。

这一设定允许军事压力与战略保证同时发挥作用；不要求 H1–H4 互斥。

### 5.2 证据分组与依赖

| 证据组 | 包含材料 | 研究功能 |
| --- | --- | --- |
| E1 | A1（10-26 赫鲁晓夫信） | 识别苏方提出的解决条件 |
| E2 | A2、A3（10-27 双方正式信函） | 识别条件性互惠安排 |
| E3 | A4、A5（RFK 备忘录、多勃雷宁电报） | 核验秘密谈判及跨议题交换 |
| E4 | A6（10-28 赫鲁晓夫回复） | 核验接受决定及其公开理由 |
| E5 | A7、A8（10-28、10-31 ExComm 记录） | 核验后续行动及落实状态 |

这些证据组之间存在因果联系和信息依赖。**不得**直接把五组似然比相乘。E2、E3、E4 应优先作为一个联合证据包评价；A4/A5 是同一场会谈的两方记录，也不独立。

### 5.3 候选数值（示意性，作者复核待完成）

| 参数 | 候选值 | 状态 |
| --- | --- | --- |
| P(H) | 0.50 | 示意性；沿用此前论文设置 |
| P(E \| H) | 0.80 | 示意性；作者尚未给出经验依据 |
| P(E \| ¬H) | 0.35 | 示意性；作者尚未给出经验依据 |
| LR | 2.286 | 由候选值计算 |
| 后验 P(H \| E) | 0.696（69.57%） | 条件信念，不是经验校准的历史因果概率 |

**作者提供的定性判断（待作者最终确认）：** 这组档案支持 H，但尚不足以确定一个具有客观经验依据的具体似然比；不能因为阅读了更多档案，就自动把原来的 0.696 提高到 0.9。

**处理规则：**

- 在作者给出并论证具体赋值前，保留“示意性”属性；不得通过措辞包装成经验估计。
- 不得把同一会谈的多份记录当作独立证据机械相乘。
- 可提供敏感性分析：对 P(E|H)、P(E|¬H) 做合理区间扫描；但区间不是后验分布或置信区间。
- 旧稿的敏感性区间（0.565–0.783）只适用于旧候选值；若证据包或赋值改变，须重算。

---

## 6. 对 CrisisTrace 模型的实质性启示

| 历史机制 | 原始模型的局限 | 建议研究方向 |
| --- | --- | --- |
| 条件性安全保证 | 一般化信任变量（generalized trust） | 显式条件性承诺 |
| 强制与保证并行 | 单一行动选择 | 复合战略行动 |
| 秘密外交 | 缺乏私有信息结构 | 定向信息传递 |
| 土耳其导弹交换 | 单一危机空间 | 跨议题谈判 |
| 联盟政治成本 | 行动者内部结构简化 | 公开与秘密让步成本 |
| 协议履行与核验 | 终局分类较粗 | 承诺、执行、核验分离 |

**优先研究第一项：条件性战略保证。** 理由：

1. 有较明确的档案依据；
2. 与原始模型的 generalized trust 机制存在可辨识的理论与计算差异；
3. 可形成范围相对有限的理论模型扩展，而不是重建整个危机模型。

其他五项作为模型诊断结果保留；不必全部实现。**不得**为匹配历史结局进行事后参数调优。

### 6.1 Model–Evidence Discrepancy 的方法论定位

0/20 不是“模型失败”，而是：

- 模型结构无法表达历史上实际存在的条件性保证、秘密跨议题交换与复合战略行动；
- 工作台把这个不匹配暴露出来，而不是用调参掩盖；
- 由此产生的是**模型改进假设**，不是历史因果结论。

---

## 7. 这组材料支持什么、不支持什么

### 支持

- 1962 年 10 月 26–28 日的记录包含条件性安全保证、互惠安排、秘密渠道和跨议题联系；
- 一般化信任（generalized trust）与条件性安全承诺（conditional security assurance）不是同一个概念；
- 0/20 可以作为模型表征能力的诊断起点；
- 生成式模拟与经验性过程追踪可以在不混淆证据地位的前提下相互修正。

### 不支持

- 不支持 H 的独立因果效应或必要性；
- 不支持“模型解释了危机”或“模型复现了历史”；
- 不支持把档案证据转化为模拟证据，或反过来用模拟验证历史解释；
- 不支持把四种竞争性解释强行归一化为互斥概率；
- 不支持无作者复核的具体似然比或后验概率。

---

## 8. 候选英文案例段落（草稿，作者复核待完成）

> 以下为候选文本，用于 Phase 8.6 论文深化；不是投稿稿，不修改冻结 v1.0。作者需核对引文、页码、措辞与 AI 披露后再使用。

### Model–Evidence Discrepancy: Conditional Reassurance in the Cuban Missile Crisis

The Cuban Missile Crisis provides an opportunity to demonstrate how generative simulation and empirical process tracing can inform one another without collapsing their epistemic distinction.

In the original CrisisTrace demonstration, none of the twenty simulation runs produced the outcome classified as compromise de-escalation. Rather than treating this discrepancy as a parameter-calibration problem, we examine it as a starting point for model diagnosis.

Contemporaneous diplomatic records identify a bargaining structure that is more differentiated than the generalized trust and hostility mechanisms represented in the original model. Khrushchev's letter of 26 October 1962 linked Soviet military assistance to concerns about Cuban security and proposed reciprocal measures to reduce the threat of conflict. His subsequent message of 27 October explicitly introduced the removal of American missiles from Turkey as part of a proposed settlement (FRUS, Vol. XI, Documents 84 and 91).

Kennedy's formal response offered conditional assurances against an invasion of Cuba in conjunction with the removal of Soviet offensive weapons and appropriate verification arrangements (Document 95). The private meeting between Robert Kennedy and Anatoly Dobrynin additionally involved confidential discussions concerning the withdrawal of American missiles from Turkey. The American memorandum and the Soviet diplomatic cable provide complementary, although not statistically independent, records of this encounter (Document 96; Hershberg, 1995).

Khrushchev's message of 28 October announced the decision to dismantle and return the relevant weapons and explicitly connected this decision to American security assurances (Document 102). Subsequent American deliberations demonstrate that the announcement of a settlement and its practical implementation remained distinct stages of crisis resolution (Document 123).

Taken together, these records support the consideration of conditional reassurance, issue linkage, and coercive pressure as potentially complementary mechanisms. They do not establish the independent causal effect or necessity of any single mechanism.

The methodological implication is that a generalized increase in interpersonal or interstate trust is not equivalent to a conditional security commitment. The latter involves specific obligations, recipients, implementation conditions, and expectations concerning future conduct. Confidential bargaining further introduces differences in information accessibility and the political costs of public concessions.

CrisisTrace's original simulation therefore provides a generative representation against which historically documented bargaining arrangements can be examined. The discrepancy identifies candidate limitations in the model's representational structure and motivates theoretically informed revisions.

Crucially, these revisions remain hypotheses about model adequacy. Simulated trajectories do not acquire empirical evidentiary status through their correspondence with historical interpretations, and archival evidence does not validate a computational mechanism merely because the mechanism can reproduce an observed outcome.

This distinction illustrates the methodological role of epistemic boundary enforcement within an iterative workflow connecting generative simulation, model diagnosis, empirical process tracing, and model revision.

---

## 9. 作者复核任务清单

### 9.1 史料与引文

- [ ] 逐项确认 A1–A8 的题名、日期、文件编号、URL。
- [ ] 对将进入论文的引文，确认页码/段落，并区分网页转录、英文译本、档案扫描件。
- [ ] 确认 A7 的会议记录日期与 Meeting No. 10 的对应关系。
- [ ] 确认 A8 用于区分“接受”与“履行/核验”的具体段落。
- [ ] 处理 S08、S09、S12：补读、移入背景，或从实际证据链移除；不得伪造阅读记录。
- [ ] 如仍要使用 FRUS VI d66，重新获取并记录；本轮重试失败不得写成已读。
- [ ] 如使用多勃雷宁电报的俄文原件，另行核查；当前仅英文译本。

### 9.2 贝叶斯赋值

- [ ] 明确 H 与 ¬H 的边界，确认二者互补。
- [ ] 决定 E1–E5 的证据分组与依赖结构；确认 E2/E3/E4 作为联合包。
- [ ] 由作者本人给出或确认 P(H)、P(E|H)、P(E|¬H)；若无法给出经验依据，保留示意性标签。
- [ ] 确认不得把同一会谈的多份记录当作独立证据相乘。
- [ ] 复核敏感性区间；确认区间不是后验分布或置信区间。
- [ ] 在论文中明确：后验是条件信念，不是经验校准的历史因果概率。

### 9.3 披露与边界

- [ ] 确认 AI 在档案研究中的实际作用：作者主导研究；AI 协助整理/英文表述；本地 Agent 做结构整合，未独立检索档案。
- [ ] 确认论文 AI 披露措辞，不得写成 AI 完成档案阅读或作者逐页亲自核验。
- [ ] 确认不修改核心模型、冻结结果、论文或 SSRN 版本。
- [ ] 确认新案例版本（如增加 S14/S15）需单独批准并重跑相关审计。

---

## 10. 与 Phase 8.2/8.3/8.6 的关系

- **Phase 8.2**：继续原始版本复现与开源候选包；本文件不阻塞 Phase 8.2。
- **Phase 8.3**：本文件提供“条件性战略保证”作为模型改进的首选候选；任何模型修改须在 Phase 8.3 独立模型版本中进行，并预先确定理论命题与验证标准。
- **Phase 8.5**：本文件的 H/¬H 设计可用于公平对照与跨场景验证中的案例任务，但不得把本案例的候选数值当作效用评价结果。
- **Phase 8.6**：本文件的英文段落是候选文本；作者复核、证据稳定后再整合进 JCSS 稿。

---

## 附录 A：来源 URL

- A1：https://history.state.gov/historicaldocuments/frus1961-63v11/d84
- A2：https://history.state.gov/historicaldocuments/frus1961-63v11/d91
- A3：https://history.state.gov/historicaldocuments/frus1961-63v11/d95
- A4：https://history.state.gov/historicaldocuments/frus1961-63v11/d96
- A5：https://nsarchive2.gwu.edu/nsa/cuba_mis_cri/moment.htm
- A6：https://history.state.gov/historicaldocuments/frus1961-63v11/d102
- A7：https://microsites.jfklibrary.org/cmc/oct28/doc2.html
- A8：https://history.state.gov/historicaldocuments/frus1961-63v11/d123

## 附录 B：来源与核验纪律

1. 本文件是作者主导的档案研究整理；AI 协助组织与英文表述；本地 Agent 未独立检索或核验档案。
2. “作者已查阅”是作者报告，不是本地 Agent 的独立确认。
3. 未读/不可得材料不得进入证据链；不得伪造阅读记录。
4. 候选贝叶斯数值是示意性的；作者最终审查前不得包装成经验估计。
5. 不修改冻结 v1.0、核心模型、历史冻结结果或已公开的 SSRN 版本。

# TRACING RELATED WORK — CrisisTrace

- 版本：1.0（2026-12-02）
- 阶段：Phase 3.5 — Structured Event Tracing and Research Provenance
- 目的：确认 CrisisTrace 的事件追踪在相关工作中的位置；区分软件工程日志、计算实验溯源与社会科学因果解释。
- 结论：CrisisTrace 采用**确定性事件日志 + 运行级溯源封装 + 查询/完整性校验**；它不是新的因果推断方法，也不是过程挖掘或 LLM 解释器。

---

## 1. 相关领域与代表工作

### 1.1 模拟溯源（simulation provenance）

- **W3C PROV-DM**（Moreau & Missier, 2013）提供领域无关的 provenance 概念：Entity、Activity、Agent，以及 used、wasGeneratedBy、wasDerivedFrom 等关系。CrisisTrace 借用其“实体—活动—代理/来源”区分，但不输出 RDF/PROV-O。
- **Ruscheinski & Uhrmacher (2017)** 讨论建模与仿真研究中的 provenance，强调 provenance 应覆盖整个研究过程，而不只是单次实验。CrisisTrace 的运行级 `run.schema.json` 对应这一层。
- **SIMPROV**（Ruscheinski et al., 2025）用 PROV-DM 图记录完整仿真研究的工具/活动/产物。CrisisTrace 不监控建模者的桌面工具，只记录模型内部事件；两者粒度不同。
- **ODD+P**（Reinhardt, Ruscheinski & Uhrmacher, 2018）把 provenance 信息补充到 ODD 模型描述。CrisisTrace 的 `run.schema.json` 与 ODD 的“实体/状态/调度”思路相邻，但不声称兼容 ODD。

### 1.2 事件日志与过程挖掘

- **IEEE XES 1849-2023** 是过程挖掘的事件日志标准，核心是 log → traces → events，并允许属性/分类器/扩展。
- **van der Aalst (2016)** 的 process mining 从事件日志发现流程、做一致性检查与增强。它关注“实际流程如何运行”，不自动给出因果解释。
- CrisisTrace 的事件 schema 与 XES 的“事件有属性、按案例/轨迹组织”相似，但没有采用 XES 的 XML 元模型，也不做流程发现/一致性挖掘。

### 1.3 事件驱动仿真与事件溯源

- **Schruben (1983)** 的事件图（event graph）把离散事件仿真建模为事件及其调度关系。CrisisTrace 的 `parent_event_ids`/`related_event_ids` 是计算/时间/数据依赖，不是事件图的形式化调度语义。
- **Event sourcing**（Fowler, 2005；Stopford, 2018）把状态保存为追加式事件序列，可重放重建状态。CrisisTrace 的 event_id 顺序与追加式记录借鉴了这一工程模式，但模型本身仍是同步回合制，不是通用事件溯源系统。

### 1.4 ABM 可解释性与机制导向建模

- **ODD protocol**（Grimm et al., 2020）是 ABM 文档标准，强调 Overview、Design concepts、Details；它提高透明性，但不提供逐事件溯源。
- **机制导向建模**（Machamer, Darden & Craver, 2000）强调用实体与活动刻画机制。CrisisTrace 的事件类型（观察、决策、行动、信念更新、状态转移）是计算机制描述，不是现实因果机制证明。
- ABM 可解释性文献较分散；CrisisTrace 不声称提出新的 XAI 方法，只提供可审计的计算轨迹。

---

## 2. 三类记录的区分

| 类型 | 回答的问题 | 典型工作 | CrisisTrace |
| --- | --- | --- | --- |
| 软件工程日志 | 系统发生了什么错误/调用？ | 应用日志、event sourcing | 事件日志是结构化研究记录，不只是调试日志 |
| 计算实验溯源 | 这次结果由哪个模型/参数/数据/工具产生？ | PROV-DM、SIMPROV、ODD+P | `run.schema.json` 记录模型版本、种子、参数、信息结构 |
| 社会科学因果解释 | 现实世界为什么发生？ | 过程追踪、机制文献 | **不自动回答**；事件关系只是计算/时间/数据依赖 |

---

## 3. CrisisTrace 的实际定位

可以声称：

- 每个关键模拟事件有唯一 ID、运行来源、回合、行为体与事件类型；
- 事件可追溯到模型版本、种子、参数与信息结构；
- 事件之间记录父/关联关系，并明确标注 provenance_type；
- 研究者可按行为体/回合/行动/规则/干预/实验查询事件；
- 轨迹可通过结构、引用、状态连续性与缺失事件校验；
- 事件记录不改变模型数值行为。

不可声称：

- 事件链是现实世界的因果链；
- 父事件关系是因果识别；
- 这是新的因果推断/过程挖掘/XAI 方法；
- 与 PROV-DM/XES 完全兼容；
- 语言模型生成了解释（解释只汇总真实事件字段）。

---

## 4. 与本文档其他部分的关系

- 字段定义：`docs/EVENT_SCHEMA.md`
- 运行级溯源与关系语义：`docs/PROVENANCE_MODEL.md`
- 查询示例：`docs/TRACE_QUERY_GUIDE.md`
- 完整性与测试：`review/TRACE_INTEGRITY_REPORT.md`

---

## 5. 参考文献（已核实条目）

- Moreau, L., & Missier, P. (Eds.). (2013). *PROV-DM: The PROV Data Model*. W3C Recommendation. https://www.w3.org/TR/prov-dm/
- IEEE. (2023). *IEEE Standard for eXtensible Event Stream (XES) for Achieving Interoperability in Event Logs and Event Streams* (IEEE Std 1849-2023). https://doi.org/10.1109/IEEESTD.2023.10267858
- van der Aalst, W. M. P. (2016). *Process Mining: Data Science in Action* (2nd ed.). Springer.
- Grimm, V., et al. (2020). The ODD protocol for describing agent-based and other simulation models: A second update. *JASSS*, 23(2), 7. https://doi.org/10.18564/jasss.4259
- Ruscheinski, A., & Uhrmacher, A. M. (2017). Provenance in modeling and simulation studies—Bridging gaps. *Proceedings of the 2017 Winter Simulation Conference*.
- Ruscheinski, A., et al. (2025). SIMPROV: Provenance capturing for simulation studies. *PLoS ONE*, 20(7), e0327607. https://doi.org/10.1371/journal.pone.0327607
- Reinhardt, O., Ruscheinski, A., & Uhrmacher, A. M. (2018). ODD+P: Complementing the ODD protocol with provenance information. *Proceedings of the 2018 Winter Simulation Conference*.
- Schruben, L. (1983). Simulation modeling with event graphs. *Communications of the ACM*, 26(11).
- Fowler, M. (2005). Event Sourcing. https://martinfowler.com/eaaDev/EventSourcing.html
- Stopford, B. (2018). *Designing Event-Driven Systems*. O'Reilly Media.
- Machamer, P., Darden, L., & Craver, C. F. (2000). Thinking about mechanisms. *Philosophy of Science*, 67(1), 1–25.

> 说明：以上为写作时检索到的代表工作；具体页码/版本在正式论文中需按目标期刊格式复核。未把预印本或未核实条目写成同行评议结论。

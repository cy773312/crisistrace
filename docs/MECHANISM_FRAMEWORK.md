# MECHANISM FRAMEWORK — CrisisTrace

- 版本：1.0（2026-12-02）
- 阶段：Phase 3.6 — Candidate Causal Mechanism Extraction and Explanation
- 目的：说明 CrisisTrace 如何从 Phase 3.5 的结构化事件记录中提取“模型内候选机制”，以及这些候选能说明什么、不能说明什么。
- 结论：本模块是**候选机制探索工具**，不是因果发现算法，也不是经验验证程序。

---

## 1. 问题定位

研究者面对的原始材料是逐回合事件日志：观察、决策、行动、环境变化、信念更新、互动标签与终止。日志本身是计算记录，不会自动告诉我们“哪个机制在起作用”。

Phase 3.6 增加一层**可审计的候选机制匹配**：

1. 研究者在看到具体轨迹之前，先定义机制模板（mechanism template）；
2. 系统用确定性规则检查模板的事件、顺序、行为体关系与状态条件；
3. 每个候选都带证据事件 ID、未满足条件、替代解释与认识论边界；
4. 研究者逐条审阅、拒绝、要求更多证据，或确认为“模型内一致”；
5. 系统比较候选之间的共存、重叠、嵌套、竞争与替代路径，但不裁决哪条机制更真实。

---

## 2. 关键区分

| 概念 | 在 CrisisTrace 中是什么 | 不是什么 |
| --- | --- | --- |
| 事件序列 | 按 `sequence` 排列的模型事件 | 现实历史的时间线 |
| 时间顺序 | 事件 A 的记录序号早于 B | A 导致 B |
| 相关 | 两个事件/状态在同一轨迹中共同出现 | 因果关系 |
| 计算依赖 | B 的输入包含 A 的输出（如决策读取观察） | 现实世界的因果机制 |
| 生成性解释 | 用微观规则展示宏观结果如何在模型内产生 | 对现实案例的因果识别 |
| 因果机制 | 现实世界中实体/活动组织起来产生结果的过程 | 模型事件序列本身 |
| 经验因果证据 | 档案、访谈、统计、案例过程证据等 | 模拟频率或规则匹配分数 |

这张表是模块的认识论底线。任何导出、UI 文案或论文段落都不得把左列的实现写成右列的结论。

### 2.1 生成性解释与因果解释

Agent-based model 的“生成性解释”指：给定微观行为规则，宏观模式可以在模型内被生成出来（Epstein, 2006）。它回答的是“如果行为体按这些规则行动，是否会出现这种模式”，不是“现实世界是否按这些规则运作”。

因此，CrisisTrace 可以说：

- 在模型假设下，某条事件序列可以生成某种危机轨迹；
- 这条序列与某个理论机制的可观察含义相符；
- 研究者可以据此形成待检验的假说。

不能说：

- 该机制在现实案例中已经被证明；
- 模拟结果验证了该理论；
- 规则匹配分数高，所以机制更可能是真的。

### 2.2 过程追踪的位置

过程追踪关注因果过程的经验痕迹（Beach & Pedersen, 2013; Collier, 2011; Bennett & Checkel, 2015）。CrisisTrace 的事件级候选只能提供“模型内过程痕迹”，不能替代案例中的档案、访谈、决策记录或统计证据。

研究者的正确用法是：

1. 用模型生成候选机制与可观察含义；
2. 回到案例材料，检查这些含义是否出现；
3. 用 Van Evera 检验与贝叶斯过程追踪评估证据；
4. 在论文中明确区分模型内候选与经验结论。

---

## 3. 机制模板

模板是研究者在匹配前设定的结构化假设。字段如下：

| 字段 | 含义 | 约束 |
| --- | --- | --- |
| `mechanism_id` | 稳定模板 ID | `MECH-*` |
| `mechanism_name` | 理论/描述性名称 | 不得写成已验证结论 |
| `theoretical_source` | 理论来源与主张 | 不得伪造；页码/版本待正式复核 |
| `scope_conditions` | 适用范围 | 不满足则不生成候选 |
| `required_event_types` | 期望事件类型 | 用于说明，不单独作为硬门槛 |
| `event_order_constraints` | 期望顺序 | 由具体规则检查 |
| `actor_relationships` | 同一/不同行为体 | 由具体规则检查 |
| `state_conditions` | 状态与变化 | 由具体规则检查 |
| `expected_intermediate_states` | 中间状态 | 解释视图展示实际值 |
| `alternative_explanations` | 替代解释 | 必须显式列出 |
| `exclusion_conditions` | 排除条件 | 如研究者干预 |
| `conditions` | 可执行规则 | 每条带 `rule_id`、描述、权重 |
| `does_not_establish` | 不能证明什么 | 每个模板必填 |
| `missing_empirical_evidence` | 尚缺的经验证据 | 每个模板必填 |
| `model_support` | 模型支持程度 | `direct` / `partial` / `theoretical_only` |
| `active` | 是否参与匹配 | 未实现机制必须为 `false` |

模板库见 `docs/MECHANISM_TEMPLATE_LIBRARY.md`。

### 3.1 不得从结局反向构造

模板在匹配前定义，且**不使用最终结局标签**作为条件。匹配只看回合内事件、行动强度、信念变化、紧张度变化与互动标签。

例如，“相互让步—危机降级”模板使用“紧张度下降 + 双方低强度行动 + 降级互动”，而不是“结局标签 = 危机降级”。这样避免用结果反推机制。

### 3.2 未实现机制不生成候选

“战略承诺—行为约束”在当前模型中没有承诺装置、受众成本、断手策略或联盟承诺，因此模板标记为 `active: false`。系统不会因为文本相似而生成候选，也不会把普通低强度行动解释为承诺约束。

---

## 4. 候选生命周期

| 状态 | 英文 | 谁可以设置 | 含义 |
| --- | --- | --- | --- |
| 自动建议 | `automatically_suggested` | 系统 | 规则匹配产生，尚未审阅 |
| 研究者已审阅 | `researcher_reviewed` | 研究者 | 已检查事件与条件 |
| 研究者确认为模型内一致 | `researcher_confirmed_model_consistent` | 研究者 | 认可该候选在模型内成立；不是经验验证 |
| 研究者拒绝 | `researcher_rejected` | 研究者 | 认为候选不适用/不相关 |
| 需要更多证据 | `requires_further_evidence` | 研究者 | 需要外部证据或更多模拟 |

约束：

- 系统不会自动进入“已审阅”或“已确认”；
- 未先标记“已审阅”时，不能直接确认；
- 确认只表示“模型内一致”，UI 与导出必须显示这一限定；
- 研究者备注与理论标签不会被系统自动填写。

---

## 5. 提取流程

```
事件记录
  → 整理事件链（按 sequence/round/actor/type 索引）
  → 模板范围检查
  → 锚点事件识别（升级/降级/共振/信号/磋商起点）
  → 条件检查（事件存在、顺序、行为体、状态、排除）
  → 候选构建（证据事件 ID、规则满足比例、未满足条件）
  → 结构比较（共存/重叠/嵌套/竞争/替代路径）
  → 解释视图（真实事件摘要 + 模板文本）
  → 研究者审阅
```

详细算法见 `docs/MECHANISM_MATCHING_ALGORITHM.md`。

---

## 6. 机制竞争与重叠

同一轨迹允许出现多条候选，且不假设互斥：

- **共存**：事件集合不相交、模板不同；
- **重叠**：事件集合部分相交、互不包含；
- **嵌套**：一个候选的事件集合真包含另一个；
- **竞争**：同回合范围、不同模板、事件集合重叠；
- **替代路径**：同一模板在同一运行中的多条不相交路径。

系统只报告结构关系，不给出“哪条更可信”的排序。研究者需要结合理论、案例知识与外部证据判断。

---

## 7. 与 Phase 3.5 事件追踪的关系

- Phase 3.5 提供事件类型、`event_id`、`run_id`、`sequence`、父/关联关系与完整性校验；
- Phase 3.6 只读取 `记录.事件`，不修改事件、不改变模拟结果；
- 所有候选的 `matched_event_ids` 必须能在 `记录.事件` 中找到；
- 事件关系仍是计算/时间/数据/规则依赖，不是现实因果。

---

## 8. 相关工作（定位）

- **机制哲学**：Machamer, Darden & Craver (2000) 把机制刻画为实体与活动；Craver & Darden (2013) 进一步讨论机制发现与证据。CrisisTrace 借用“实体/活动/组织”语言，但只记录计算事件。
- **分析社会学**：Hedström & Ylikoski (2010) 强调机制解释中的实体、活动与过程。CrisisTrace 的模板对应“可观察过程”的计算版本。
- **过程追踪**：Beach & Pedersen (2013)、Collier (2011)、Bennett & Checkel (2015) 提供案例内因果过程推断规范。CrisisTrace 不替代这些规范。
- **ABM 生成性解释**：Epstein (2006) 讨论“如何生成”的解释；CrisisTrace 的候选是模型内生成路径。
- **过程挖掘**：van der Aalst (2016) 从事件日志发现流程与一致性；CrisisTrace 只做模板匹配，不做流程发现。
- **事件序列分析**：IEEE XES 1849-2023 提供事件日志标准；CrisisTrace 借用“事件有属性、按运行组织”的思路，不兼容 XES。

> 以上为写作时使用的代表工作；正式论文需按目标期刊格式复核页码、版本与出版信息。

---

## 9. 不能声称的内容

- 不能声称“系统发现了现实因果机制”；
- 不能声称“候选机制已经得到经验验证”；
- 不能声称“规则满足比例是机制为真的概率”；
- 不能声称“研究者确认等于因果识别”；
- 不能声称“未匹配等于机制不存在/被证伪”；
- 不能声称“本模块是新的因果推断/过程挖掘/XAI 方法”。

---

## 10. 参考文献（待正式复核）

- Beach, D., & Pedersen, R. B. (2013). *Process-Tracing Methods: Foundations and Guidelines*. University of Michigan Press.
- Bennett, A., & Checkel, J. T. (Eds.). (2015). *Process Tracing: From Metaphor to Analytic Tool*. Cambridge University Press.
- Collier, D. (2011). Understanding process tracing. *PS: Political Science & Politics*, 44(4).
- Craver, C. F., & Darden, L. (2013). *In Search of Mechanisms: Discoveries across the Life Sciences*. University of Chicago Press.
- Epstein, J. M. (2006). *Generative Social Science: Studies in Agent-Based Computational Modeling*. Princeton University Press.
- Hedström, P., & Ylikoski, P. (2010). Causal mechanisms in the social sciences. *Annual Review of Sociology*, 36.
- IEEE. (2023). *IEEE Standard for eXtensible Event Stream (XES)* (IEEE Std 1849-2023).
- Machamer, P., Darden, L., & Craver, C. F. (2000). Thinking about mechanisms. *Philosophy of Science*, 67(1).
- van der Aalst, W. M. P. (2016). *Process Mining: Data Science in Action* (2nd ed.). Springer.

> 说明：以上条目用于定位，不把预印本或未核实版本写成同行评议结论；页码/版本在正式论文中复核。

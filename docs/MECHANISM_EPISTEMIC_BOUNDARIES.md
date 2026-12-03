# MECHANISM EPISTEMIC BOUNDARIES — CrisisTrace

- 版本：1.0（2026-12-02）
- 阶段：Phase 3.6
- 目的：明确“候选机制”能说什么、不能说什么，防止把模型内事件序列误写成现实因果结论。

---

## 1. 一句话结论

CrisisTrace 的事件级候选机制是**模型内、规则匹配、由研究者审阅的假设序列**。它不是经验验证的因果机制，也不是现实世界的因果证据。

---

## 2. 模型内 vs 现实世界

| 层次 | CrisisTrace 有什么 | 能回答什么 | 不能回答什么 |
| --- | --- | --- | --- |
| 计算事件 | Observation/Decision/Action/… | 模型在第 r 回合做了什么 | 现实决策者做了什么 |
| 模型内机制 | 模板匹配的事件序列 | 模型假设下事件如何连接 | 现实机制是否存在 |
| 生成性解释 | 微观规则生成宏观轨迹 | 如果规则成立，是否会出现该模式 | 现实是否按该规则运作 |
| 经验证据 | 无（需研究者外部输入） | — | 因果识别、历史验证 |

模拟频率、规则满足比例、候选数量都不是现实概率或因果强度。

---

## 3. 不得从结局反向构造机制

模板在匹配前定义，且不使用最终结局标签。匹配条件只读取：

- 事件类型与顺序；
- 行动攻击性；
- 观察到的威胁/能力/信任；
- 信念变化；
- 紧张度变化；
- 互动标签；
- 研究者干预标记。

“相互让步—危机降级”使用的是“紧张度下降 + 双方低强度行动 + 降级互动”，不是“结局 = 危机降级”。这避免了“因为结果降级，所以构造一个降级机制”的循环。

仍需要注意的是：模板设计者知道模型可能产生哪些轨迹，可能存在**设计者期望效应**。因此模板必须公开、可检查、可拒绝，并在论文中报告阈值与替代解释。

---

## 4. 匹配分数不是概率

`rule_satisfaction` 的定义是：

\[
\frac{\text{满足条件权重}}{\text{全部非排除条件权重}}
\]

它不满足概率公理，也没有校准。它不能写成：

- “该机制成立的概率是 0.8”；
- “该机制有 80% 的经验支持”；
- “该候选比另一个候选更可信”。

它只能写成：

- “该候选满足了 5/6 条规则”；
- “该候选有一条必要条件未满足”。

---

## 5. 研究者确认的含义

“研究者确认为模型内一致”只表示：

- 研究者检查了事件 ID、条件、替代解释；
- 研究者认可该候选在**当前模型假设**下成立；
- 研究者可能填写了理论标签与备注。

它不表示：

- 现实世界存在该机制；
- 该机制已经被档案/访谈/统计证据支持；
- 该机制是案例结果的唯一或主要原因；
- 系统完成了因果识别。

---

## 6. 未匹配的含义

“未匹配到模板”只表示：

- 当前事件轨迹没有满足任何活动模板的条件；
- 可能是轨迹太短、事件缺失、阈值不合适、机制未被模型表示。

它不表示：

- 机制不存在；
- 机制被证伪；
- 该案例没有因果过程。

---

## 7. 模型未表示的机制

以下概念在当前模型中没有完整表示，不能从事件日志中自动识别：

- 战略承诺、断手策略、受众成本；
- 联盟承诺与延伸威慑；
- 私下信号、信号成本、欺骗；
- 意图误判（模型只隐藏对手能力）；
- 国内政治约束；
- 领导人个人信念；
- 国际制度的具体规则。

“战略承诺—行为约束”模板因此标记为 `active: false`，不生成候选。

“能力不完全信息下的相互升级”只表示能力观察值为 0.5，不表示行为体误判了意图。文档与 UI 都明确写出“不主张误判”。

---

## 8. 构念效度问题

| 构念 | 模型操作化 | 效度风险 |
| --- | --- | --- |
| 威胁感知 | 对手 Beta 敌意信念最大值 | 不是决策者主观威胁评估 |
| 信任 | Rescorla–Wagner 标量 | 不是贝叶斯后验，不是问卷测量 |
| 能力不完全信息 | 对手能力观察值 0.5 | 不是不完全信息博弈 |
| 行动强度 | 行动的攻击性参数 | 不是现实军事/外交强度测量 |
| 紧张度 | 惯性 + 共振的共享指标 | 不是经验冲突强度 |
| 结局 | 阈值分区 | 描述性标签，不是历史结局 |

因此，候选机制的名称即使是理论术语（如“威慑”“信任”），也只表示模型内的可观察序列，不表示构念已被测量。

---

## 9. 与经验证据的连接

CrisisTrace 不自动读取或解释外部证据。研究者需要：

1. 从候选机制导出“可观察含义”；
2. 在案例材料中寻找对应证据；
3. 手动编码 Van Evera 检验类型；
4. 手动输入 \(P(E|H)\)、\(P(E|\neg H)\)；
5. 在论文中区分模型内候选与经验结论。

候选机制本身不是证据；它只是提出“值得检查的过程痕迹”。

---

## 10. 不能声称的表述

以下表述不应出现在 README、UI、论文、演示或投稿材料中：

- “系统识别/发现了因果机制”；
- “候选机制已经得到验证”；
- “规则满足比例是机制成立的概率”；
- “研究者确认等于因果识别”；
- “未匹配说明机制不存在”；
- “模拟结果证明了理论”；
- “本模块是新的因果推断方法”；
- “本模块使用机器学习/LLM 自动解释机制”。

可以使用的表述：

- “模型内候选机制”；
- “规则匹配的事件序列”；
- “研究者审阅的模型一致性判断”；
- “待经验检验的可观察含义”；
- “生成性解释，不是经验验证”。

---

## 11. 在论文中的建议写法

方法节：

> We extract candidate mechanisms by matching ex ante specified event-sequence templates against the model's structured event trace. Each candidate reports the evidence event IDs, satisfied and failed conditions, alternative explanations, and the conditions it does not establish. The rule-satisfaction ratio is a descriptive measure of template fit, not a probability that the mechanism is true.

限制节：

> The candidates are model-internal. They are not validated against historical evidence, and the model does not implement several mechanisms discussed in the literature (e.g., audience costs, private signals, alliance commitments). Researcher confirmation indicates model consistency only.

结果节：

> We report the number and composition of candidates, the event IDs supporting each candidate, and the co-occurrence/overlap relations. We do not interpret candidate counts as evidence of real-world causal processes.

---

## 12. 参考文献（待正式复核）

- Beach, D., & Pedersen, R. B. (2013). *Process-Tracing Methods*. University of Michigan Press.
- Bennett, A., & Checkel, J. T. (Eds.). (2015). *Process Tracing: From Metaphor to Analytic Tool*. Cambridge University Press.
- Collier, D. (2011). Understanding process tracing. *PS: Political Science & Politics*, 44(4).
- Epstein, J. M. (2006). *Generative Social Science*. Princeton University Press.
- Hedström, P., & Ylikoski, P. (2010). Causal mechanisms in the social sciences. *Annual Review of Sociology*, 36.
- Machamer, P., Darden, L., & Craver, C. F. (2000). Thinking about mechanisms. *Philosophy of Science*, 67(1).

> 以上为定位用代表工作；页码、版本与出版信息在正式论文中复核。

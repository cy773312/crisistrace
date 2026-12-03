# 模型内反事实实验框架

- 阶段：Phase 3.8
- 状态：实现与计算验证完成；外部方法学审查与经验校准未完成
- 适用范围：`src/counterfactual/`、`simulation.js` 的扩展干预、反事实面板
- 核心边界：本框架报告的是**模型条件下的反事实差异**，不是现实世界的因果效应

---

## 1. 目的

本模块让研究者在同一模型、同一场景、同一随机流设计下：

1. 建立一个可复现的 **baseline run**；
2. 在明确时点对一个或多个变量施加 **intervention**；
3. 让模型按自身规则继续演化，得到 **branch run**；
4. 核对干预前轨迹是否一致；
5. 比较结局、紧张度、行动、信念、候选机制和终止条件；
6. 在随机性存在时进行多次 **paired simulation**，报告差值分布。

它服务于“如果模型中的某个行为、参数或状态不同，后续危机会怎样演化”这一**模型内**问题。它不回答“现实中如果某决策者这样做，历史会怎样”。

---

## 2. 三种不能混为一谈的“反事实”

### 2.1 历史反事实

历史反事实问的是：在真实历史中，如果某个条件不同，结果是否会不同。它依赖反事实的合理性、最小改写原则、理论约束和证据。

- Fearon, J. D. (1991). Counterfactuals and Hypothesis Testing in Political Science. *World Politics*, 43(2), 169–195.
- Tetlock, P. E., & Belkin, A. (Eds.). (1996). *Counterfactual Thought Experiments in World Politics: Logical, Methodological, and Psychological Perspectives*. Princeton University Press.
- Lebow, R. N. (2000). What's So Different about a Counterfactual? *World Politics*, 52(4), 550–585.

本模块不声称历史反事实成立。模型中的“如果”不是历史证据。

### 2.2 统计因果推断

潜在结果框架把因果效应定义为同一单位在处置与对照下的结果之差：

\[
\tau_i = Y_i(1) - Y_i(0)
\]

根本问题是只能观察其中一个潜在结果。识别依赖设计、假设和外生变异。

- Rubin, D. B. (1974). Estimating Causal Effects of Treatments in Randomized and Nonrandomized Studies. *Journal of Educational Psychology*, 66(5), 688–701.
- Morgan, S. L., & Winship, C. (2015). *Counterfactuals and Causal Inference: Methods and Principles for Social Research* (2nd ed.). Cambridge University Press.
- Pearl, J. (2009). *Causality: Models, Reasoning, and Inference* (2nd ed.). Cambridge University Press.
- King, G., & Zeng, L. (2006). The Dangers of Extreme Counterfactuals. *Political Analysis*, 14(2), 131–159.

本模块没有随机处置、没有外生变异、没有可估计的潜在结果分布。它不识别现实因果效应。

### 2.3 模型内干预

本模块的“反事实”是：在模型的转移函数中，把一个变量从基线值改为研究者指定值，然后让模型继续运行。

用结构因果模型的记号可以写成 \(do(X=x)\)，但这只是借用“干预”的词汇。模型本身不是从数据估计出来的结构方程模型，干预也不满足识别条件。因此：

> **模型内 \(do(X=x)\) 的结果不是现实世界的 \(do(X=x)\) 效应。**

---

## 3. 形式化

设模型为 \(M\)，场景为 \(S\)，初始状态为 \(s_0\)，参数为 \(\theta\)，随机流设计为 \(\xi\)，种子为 \(\omega\)。一次基线运行是

\[
B = M(S, s_0, \theta, \xi, \omega).
\]

一个在回合 \(r\) 施加的干预是

\[
I = (r, \text{type}, \{(v_j, x_j)\}, d, m),
\]

其中 \(v_j\) 是目标变量，\(x_j\) 是修改值，\(d\) 是持续时间，\(m\) 是一次性/持续模式。分支运行是

\[
B^I = M^{I}(S, s_0, \theta, \xi, \omega).
\]

对某个结果指标 \(Y\)，配对差值是

\[
D = Y(B^I) - Y(B).
\]

这个 \(D\) 是**同一模型、同一随机流设计下的路径差异**。它不是一个估计量，也没有现实抽样分布。

---

## 4. 基线、干预、分支、比较

### 4.1 基线

基线记录：

- 模型版本；
- 场景快照；
- 初始状态与行为体参数；
- 随机种子；
- 随机流模式；
- 决策规则、信念更新规则、信任更新规则；
- 完整事件轨迹；
- 每回合末完整状态快照；
- 终止条件与结局。

基线强制启用状态快照，目的是让干预时点的原值和干预前轨迹可以被核查，而不是只依赖口头声明。

### 4.2 干预

干预必须由研究者手动指定，并包含：

- `intervention_type`：初始参数、动态状态、行动、信息、规则；
- `intervention_round`：应用回合；
- `changes`：目标变量、原值、修改值；
- `intervention_duration`：持续回合数或直到结束；
- `intervention_mode`：一次性或持续；
- `theoretical_justification`：研究者手动填写的理论理由。

系统不自动选择干预变量，不自动生成理由，不判断干预在现实中是否可行。

### 4.3 分支

分支从与基线相同的场景和种子出发。干预时点之前，引擎执行相同的决策、抽样和状态更新。干预时点之后，模型按自身规则继续演化。

**关键点**：分支不会冻结所有后续变量。只有被明确指定的目标变量在干预窗口内被设置；其他变量（包括目标变量的下游结果）继续按模型规则变化。

### 4.4 比较

比较只在以下条件全部满足时报告差值：

- 场景一致；
- 种子一致；
- 模型版本一致；
- 随机流模式一致；
- 分支引用的基线标识一致；
- 干预前状态快照逐位一致；
- 干预应用记录与干预声明一致。

任一条件不满足，比较状态为 `blocked_*`，指标为 `null`，不输出差值。

---

## 5. 干预类型

| 类型 | 应用阶段 | 典型目标 | 不能混淆为 |
| --- | --- | --- | --- |
| `INITIAL_PARAMETER` | 推演开始前 | 决心、风险容忍、初始信任、能力、立场、温度、学习率、初始紧张度、初始合作度、最大回合 | 回合内状态变化 |
| `DYNAMIC_STATE` | 指定回合开始 | 信任、立场值、累计效用、Beta 信念 alpha/beta、紧张度 | 初始参数变化 |
| `ACTION` | 指定回合决策时 | 行动集内的一个行动 | 现实决策者的行为 |
| `INFORMATION` | 指定回合开始 | 完全信息 / 能力不完全信息 | 贝叶斯博弈或不完全信息均衡 |
| `RULE` | 指定回合开始 | 决策温度、信念/信任学习率 | 新的因果机制或结构方程 |

不同类型的结果不能直接合并为一个“干预效应”。多变量复合干预会标记 `composite: true`，并警告不能归因于单一变量。

---

## 6. 轨迹解释

比较输出包括：

- 首个模型内分歧的回合；
- 分歧类型（行动、紧张度、信念、终止）；
- 逐回合紧张度对照；
- 行动差异明细；
- 候选机制数量与模板变化；
- 终止条件变化。

**首个分歧不是现实世界的充分因果机制。** 它只是模型内第一个可观察差异。要解释现实机制，需要外部理论、证据和独立研究设计。

---

## 7. 随机性

模型使用 xorshift32 + Gumbel-max。随机流设计详见 `docs/RANDOM_STREAM_DESIGN.md`。

两种模式：

- `single_shared`：所有决策共享一条流；
- `actor_round`：每个 `(种子, 回合, 行为体id)` 决策槽位派生一条独立流。

共同随机数（common random numbers）只有在同一决策槽位得到同一组随机数时才有意义。模块通过前缀快照和决策事件中的随机流标识检查这一点，但不自动声称配对一定降低方差。

---

## 8. 输出与复现

- `src/counterfactual/`：基线、干预、分支、比较、配对、序列化；
- `schemas/intervention.schema.json`：干预结构；
- `tests/counterfactual/`：验证测试；
- `review/COUNTERFACTUAL_VALIDATION.md`：验证记录；
- 面板导出的 JSON/Markdown 保留基线标识、种子、随机流、干预、前缀校验、指标和解释边界。

---

## 9. 明确不能声称的内容

1. 不能声称模型内差值就是现实因果效应。
2. 不能声称某个干预“导致”了现实中的某个结局。
3. 不能声称首个分歧就是现实机制。
4. 不能声称单次配对证明了理论。
5. 不能声称重复配对的区间是现实因果效应的置信区间。
6. 不能声称模型已经过经验校准或外部验证。
7. 不能声称极端反事实与基线附近的反事实同样可信。
8. 不能把不同干预类型的结果混为一个统一“效应”。

---

## 10. 限制

- 干预只支持已列出的变量；不支持改变模型方程结构。
- 不支持改变行为体数量、行动集大小或调度顺序；这些会改变随机流对齐。
- 状态快照增加记录体积；长会话需要导出而不是依赖 localStorage。
- 候选机制比较只比较规则匹配结果，不判断机制真伪。
- 没有外部专家审查、预注册编码协议或独立案例应用。
- 没有与历史反事实、统计因果推断的正式对照实验。
- 模型参数是研究者假设，不是经验测量。

---

## 11. 参考文献

- Fearon, J. D. (1991). Counterfactuals and Hypothesis Testing in Political Science. *World Politics*, 43(2), 169–195. DOI: 10.2307/2010470.
- King, G., & Zeng, L. (2006). The Dangers of Extreme Counterfactuals. *Political Analysis*, 14(2), 131–159. DOI: 10.1093/pan/mpj004.
- Lebow, R. N. (2000). What's So Different about a Counterfactual? *World Politics*, 52(4), 550–585. DOI: 10.1017/S0043887100020104.
- Morgan, S. L., & Winship, C. (2015). *Counterfactuals and Causal Inference: Methods and Principles for Social Research* (2nd ed.). Cambridge University Press.
- Pearl, J. (2009). *Causality: Models, Reasoning, and Inference* (2nd ed.). Cambridge University Press.
- Rubin, D. B. (1974). Estimating Causal Effects of Treatments in Randomized and Nonrandomized Studies. *Journal of Educational Psychology*, 66(5), 688–701. DOI: 10.1037/h0037350.
- Tetlock, P. E., & Belkin, A. (Eds.). (1996). *Counterfactual Thought Experiments in World Politics: Logical, Methodological, and Psychological Perspectives*. Princeton University Press.

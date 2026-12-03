# OPERATIONALIZATION REPORT — CrisisTrace

- 版本：1.0（2026-12-02）
- 阶段：Phase 3.1
- 目的：总结核心概念的理论定义与实际操作化之间的差距，供 Phase 3.2 数学形式化使用
- 原则：**不把标签当实现；不为任意公式补理论**

---

## 1. 执行摘要

CrisisTrace 当前的核心概念操作化存在三类问题：

1. **概念压缩**：resolve、credibility、reputation 被压缩成一个“信誉收益”项；
2. **概念错位**：threat perception 只建模“感知敌意”，不含能力/地理/进攻—防御；risk tolerance 被当作稳定线性参数，不是 prospect theory 的风险偏好；
3. **层次混淆**：国家作为 unitary actor，却使用个体/决策者心理属性（决心、风险容忍、信任、立场）。

因此，当前模型最准确的定位是：

> **一个风格化的、有限理性风格的、多主体危机互动模拟环境**，用于假设生成、教学、敏感性探索和可复现工作流；不是任何单一 IR 理论的检验，不是预测模型。

---

## 2. 方法

1. 以代码为准，逐变量追踪其定义、范围、数学作用；
2. 对照经典文献，标注 [A]/[B]/[C]/[D]；
3. 对每个概念记录 10 个字段（见 `docs/CONCEPT_DICTIONARY.md`）；
4. 对每条计算规则建立映射（见 `docs/THEORY_COMPUTATION_MATRIX.csv`，含 `faithfulness` 列）；
5. 对理论冲突不做强行统一，提出可选模型设定（见 `docs/THEORETICAL_ASSUMPTIONS.md`）；
6. 明确 Scope Conditions（见 `docs/SCOPE_CONDITIONS.md`）。

---

## 3. 概念状态矩阵

| 概念 | 理论标签 | 当前操作化 | 类型 | 理论契合度 | 建议 |
| --- | --- | --- | --- | --- | --- |
| Resolve | 意愿/承担成本 | 固定 `决心` 0–1；只进 `信誉收益` | 研究者参数 | **弱** | 改称 resolve parameter；不要称测量 |
| Capability | 物质/组织能力 | 单一 `能力` 0–1；自身进安全收益，对手进成本 | 研究者参数 | **弱–中** | 多维化或明确“摘要能力” |
| Risk Tolerance | 风险态度 | 固定 0–1；线性降成本/风险 | 研究者参数 | **弱** | 改称 risk tolerance；不要称 prospect theory |
| Trust | 对意图的正面信念 | 标量 0–1；RW 按平均合作更新 | 参数+生成 | **弱** | dyad 信任或明确“一般化信任” |
| Threat Perception | 能力+意图+地理 | `max Beta hostility` | 生成变量 | **弱** | 改名“感知敌意”；或加能力/地理 |
| Credibility | 对方相信威胁会执行 | **无独立变量**；`信誉收益` 是效用项 | 未实现 | **缺失** | 不要声称建模 credibility |
| Strategic Position | 议题/结构位置 | `立场` 0–100；无方向 | 研究者参数 | **弱** | 加方向/议题维度，或改名“立场强度” |
| Commitment | 绑定未来/放弃退路 | **无独立变量**；无 audience costs | 未实现 | **缺失** | 不要声称建模 commitment |
| Crisis Tension | 危机紧张度 | 0–100 递归指数 | 生成变量 | **中（作为指数）** | 称“模型内紧张度指数” |
| Escalation | 强度/范围/速度上升 | 行动 aggression +  tension 变化 | 可观察+生成 | **弱–中** | 加维度或明确“单维强度” |
| De-escalation | 降级策略 | 低攻击性/紧张度下降 | 可观察+生成 | **弱** | 加保证/互惠/第三方机制 |

---

## 4. 关键发现

### 4.1 Resolve ≠ Credibility ≠ Reputation

- 当前 `决心` 是固定属性；
- `信誉收益 = aggression × resolve × 0.7` 是效用项；
- 没有“对方相信威胁会执行”的 credibility 信念；
- 没有跨情境 reputation；
- **结论**：三者被压缩成一个项；论文必须分开写，不能称“credibility modeled”。

### 4.2 Risk Tolerance ≠ Risk Preference

- 当前 `风险容忍` 是稳定 0–1；
- 线性降低行动成本/升级风险；
- 没有参照点、损失厌恶、框架效应；
- **结论**：不是 prospect theory；不能称“风险偏好”。

### 4.3 Threat Perception 只含“敌意”

- 当前 `威胁 = max Beta hostility`；
- 不含能力、地理、进攻—防御；
- 能力单独进入安全收益/成本；
- **结论**：这是“感知敌意”，不是 Walt 的复合威胁；标签需要改，或变量需要加。

### 4.4 Trust 是标量，不是 dyad

- 当前 trust 对所有对手相同；
- 按对手平均合作度更新；
- 把“合作行为”当“信任”；
- **结论**：不能称 dyadic trust；只能称“一般化信任/合作预期”。

### 4.5 Strategic Position 没有方向

- 当前 `立场` 0–100，越高越“坚持”；
- 不能表示现状/修正、议题方向；
- **结论**：不是“战略位置”；是“立场强度参数”。

### 4.6 Commitment 缺失

- 没有 audience costs、tying hands、sunk costs、未来权力转移；
- `决心` 不是 commitment；
- **结论**：不能解释/检验 commitment problem。

### 4.7 分析层次混淆

- 行为体是国家；
- 属性是决策者心理属性（决心、风险容忍、信任、立场）；
- 没有国内政治；
- **结论**：必须在论文中说明“unitary actor + 摘要属性”；不能称“测量决策者”。

### 4.8 理性 vs 有限理性混合

- 效用最大化 + softmax + Beta/RW；
- 没有 satisficing/参照点/损失厌恶；
- 没有前瞻/均衡；
- **结论**：称“有限理性风格的随机效用模型”；不要称“检验理性主义战争理论”。

---

## 5. 支持等级分布

基于 `docs/THEORY_COMPUTATION_MATRIX.csv` 的 25 条规则：

- **A/B**：3 条（贝叶斯推断/证据层等一般关系）；
- **A/C**：1 条（Van Evera 分类）；
- **B/C**：6 条（softmax、Beta 更新、RW 学习等）；
- **B/D**：1 条（线性加权效用：一般关系 B，具体形式/权重 D）；
- **C**：3 条（干预重放、单因素敏感性、参数夹取）；
- **C/D**：11 条（效用项、威胁聚合、紧张度、机制评分、结局阈值等）；
- **缺失**：credibility、commitment、domestic politics、audience costs、private types、long-term reputation。

> 结论：现有公式不能“追溯”到某个 IR 理论的精确推导；它们大多是建模选择。论文必须诚实标注。

---

## 6. 可以辩护的主张

1. 这是一个**可复现的模拟环境**，不是预测模型；
2. 它把**研究者假设**显式化（参数、行动集、效用项）；
3. 它提供**决策溯源**（六项效用、选择概率、感知威胁）；
4. 它提供**干预一致重放**（同随机数消耗）；
5. 它提供**候选机制 + 研究者确认**；
6. 它提供**证据层贝叶斯计算**（研究者输入先验/似然）；
7. 它把上述流程**导出为可审计记录**。

---

## 7. 不能辩护的主张

- “实现 deterrence theory”
- “检验 rationalist explanations for war”
- “实现 prospect theory”
- “测量 threat perception”
- “测量 resolve/credibility”
- “建模 commitment problem”
- “自动识别因果机制”
- “预测危机结局”
- “优于 NetLogo/Mesa/GAMA”

---

## 8. Phase 3.2 建议

### 8.1 概念改名/文档标注（不改代码）

| 当前 | 建议文档名 | 理由 |
| --- | --- | --- |
| 决心 | resolve parameter | 不是测量 |
| 信誉收益 | reputation/credibility benefit term | 不是 credibility |
| 风险容忍 | risk tolerance parameter | 不是 risk preference |
| 威胁 | perceived hostility (intentions only) | 不是复合威胁 |
| 立场 | position strength parameter | 无方向 |
| 信任 | generalized trust parameter | 非 dyad |
| 紧张度 | model-generated tension index | 不是测量 |

### 8.2 数学形式化优先级

1. **P0**：两套 Bayes 对账；先验和校验；证据依赖；
2. **P0**：反事实多种子分布；
3. **P1**：威胁感知是否加能力/地理；
4. **P1**：trust 是否 dyad；
5. **P1**：position 是否加方向；
6. **P2**：prospect theory/参照点；
7. **P2**：commitment/audience costs；
8. **P3**：国内政治/联盟/第三方。

### 8.3 不建议做的事

- 不要为了“理论完整”把所有人理论塞进一个模型；
- 不要给现有任意系数补“理论依据”；
- 不要在没有类型/信号/均衡的情况下称“信号博弈”；
- 不要在没有校准的情况下称“验证”；
- 不要把模拟机制当经验证据。

---

## 9. 审查清单

- [ ] 每个核心概念有理论定义/文献/层次/操作化/范围/数学作用/测量问题/关系/适用范围。
- [ ] 每条计算规则有 A/B/C/D 标注。
- [ ] 理论冲突有解释，不强行统一。
- [ ] Scope Conditions 明确。
- [ ] 论文不声称未实现的理論。
- [ ] 概念改名/标注计划明确。
- [ ] 下一步（Phase 3.2）优先级明确。

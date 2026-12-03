# CrisisTrace 国际关系理论审查报告（中文）

- 版本：1.0（2026-12-02）
- 阶段：Phase 3.1（历史快照；后续 Phase 3.4/3.9 增加了可选 dyad 信任、严格伯努利模式、能力不完全信息开关与可配置结局阈值）
- 用途：供开发者逐项审查；不是论文，不是产品说明
- 配套英文文件：
  - `literature/IR_THEORETICAL_FOUNDATIONS.md`
  - `docs/CONCEPT_DICTIONARY.md`
  - `docs/THEORY_COMPUTATION_MATRIX.csv`
  - `docs/THEORETICAL_ASSUMPTIONS.md`
  - `docs/SCOPE_CONDITIONS.md`
  - `docs/OPERATIONALIZATION_REPORT.md`

---

## 1. 一句话结论

CrisisTrace 目前是一个**折衷的、风格化的、有限理性风格的危机互动模拟环境**，不是任何单一 IR 理论的检验，也不是预测模型。现有公式大多属于“计算简化/任意设定”，只有少数一般关系有文献支持。论文必须诚实标注，不能为任意系数补写理论依据。

---

## 2. 理论传统一览

| 传统 | 核心问题 | 代表文献 | 与当前模型的关系 |
| --- | --- | --- | --- |
| 国际危机理论 | 危机定义/升级/降级 | Brecher & Wilkenfeld 1997; Snyder & Diesing 1977; Holsti 1972; Lebow 1981 | 只借“危机情境”背景；未测量威胁/时间/军事概率 |
| 威慑理论 | 威胁何时可信 | Schelling 1966; Powell 1990; George & Smoke 1974; Lebow & Stein 1994 | 行动库有威慑风格；无 credibility 变量 |
| 强制外交 | 有限武力迫使对方改变 | George 1991; Schelling 1966 | 行动库有 coercive 风格；无“要求—期限—保证”结构 |
| 理性主义战争 | 为何理性行为体开战 | Fearon 1995; Powell 1999/2006 | 有信念学习；无私人类型/承诺问题/均衡 |
| 信息不对称/信号 | 如何传递私人信息 | Jervis 1970; Fearon 1994/1997; Sartori 2002; 曹德军 | 无 audience costs/tying hands/信号博弈 |
| 承诺问题 | 为何不能可信承诺 | Fearon 1995; Powell 2006; Schelling 1960 | 完全缺失 |
| 安全困境 | 防御为何被视为威胁 | Jervis 1978; Snyder 1984; Tang 2009; Walt 1987 | 可产生螺旋轨迹；无 offense-defense 变量 |
| 威胁感知 | 威胁=能力+意图？ | Jervis 1976; Walt 1987 | 只取“感知敌意”，缺能力/地理 |
| 误判/认知偏差 | 为何误读对方 | Jervis 1976; Lebow 1981; Kahneman & Tversky 1979; Levy 1992/1997 | 有 Beta 学习；无认知偏差/损失厌恶 |
| 有限理性 | 是否最大化期望效用 | Simon 1955; Kahneman & Tversky 1979; Levy | 效用+softmax+学习；不是 satisficing/prospect theory |
| 战略互动 | 相互预期/承诺/讨价还价 | Schelling 1960/1966; Powell 1999 | 同时行动、短视、无均衡 |
| 谈判/讨价还价 | 如何分配/让步 | Schelling 1960; Fearon 1995; Snyder & Diesing 1977 | 有 negotiate/concede 行动；无报价/协议 |
| 因果机制/过程追踪 | 如何识别机制 | Beach & Pedersen 2019; Collier 2011; Van Evera 1997 | 有候选机制+研究者确认；非因果发现 |

---

## 3. 十一个核心概念：现状与问题

| 概念 | 当前实际是什么 | 主要问题 | 建议 |
| --- | --- | --- | --- |
| Resolve | 固定 `决心` 0–1 | 只进“信誉收益”；不是测量；与 credibility 混淆 | 文档改称 resolve parameter |
| Capability | 单一 `能力` 0–1 | 多维能力压成单一指数；无变化 | 称“摘要能力”；或加维度 |
| Risk Tolerance | 固定 0–1，线性降成本/风险 | 与 prospect theory 不一致；无参照点 | 称 risk tolerance；不要称 risk preference |
| Trust | 标量 0–1，RW 更新 | 非 dyad；把合作当信任 | 称 generalized trust；或改 dyad |
| Threat Perception | `max Beta hostility` | 只含敌意，缺能力/地理/进攻—防御 | 改名“感知敌意”；或加变量 |
| Credibility | **无独立变量** | `信誉收益` 不是 credibility | 不要声称建模 credibility |
| Strategic Position | `立场` 0–100，无方向 | 不是“位置”；无现状/修正方向 | 改名“立场强度”；或加方向 |
| Commitment | **无独立变量** | 无 audience costs/tying hands/未来权力转移 | 不要声称建模 commitment |
| Crisis Tension | 0–100 递归指数 | 不是测量；单维；系数任意 | 称“模型内紧张度指数” |
| Escalation | 行动 aggression + tension 变化 | 单维；无范围/速度/阶梯 | 称“单维强度”；或加维度 |
| De-escalation | 低攻击性/紧张度下降 | 不是独立策略；无保证/互惠/第三方 | 称“低强度/下降”；或加机制 |

---

## 4. 理论冲突（不能强行统一）

### 4.1 理性 vs 有限理性

当前是“效用最大化 + softmax + 学习”的混合体：
- 不是纯理性（无前瞻/均衡/私人类型）；
- 不是纯有限理性（无 satisficing/参照点/损失厌恶）；
- 建议称“有限理性风格的随机效用模型”，不要称“检验理性主义战争理论”。

### 4.2 客观能力 vs 主观威胁

- `能力` 是客观/研究者参数；
- `威胁` 是主观敌意；
- 威胁不含能力/地理；
- 这与 Walt 的 balance-of-threat 不一致。
- 建议：要么改名“感知敌意”，要么加能力/地理/进攻—防御。

### 4.3 Resolve vs Credibility vs Reputation

- resolve = 意愿；
- credibility = 对方相信威胁会执行；
- reputation = 跨情境名声；
- 当前三者压缩成 `信誉收益 = aggression × resolve × 0.7`。
- 建议：论文分开写；不要称“credibility modeled”。

### 4.4 Risk Tolerance vs Risk Preference

- 当前是稳定线性参数；
- prospect theory 是参照依赖/损失厌恶/框架效应；
- 建议：称 risk tolerance，不要称 prospect theory。

### 4.5 国家 vs 决策者

- 行为体是国家；
- 属性（决心、风险容忍、信任、立场）是个体/决策者心理属性；
- 这是层次混淆（Waltz 1959; Allison 1971）。
- 建议：明确“unitary actor + 摘要属性”。

---

## 5. 支持等级统计

基于 `docs/THEORY_COMPUTATION_MATRIX.csv`：

- **A（文献直接支持）**：少数一般关系，如贝叶斯推断、学习、威胁/能力的重要性；
- **B（合理形式化）**：softmax、Beta 更新、RW 学习、部分效用关系；
- **C（计算简化）**：威胁聚合、紧张度、机制提取、行动分类；
- **D（任意设定）**：具体效用公式、权重、行动参数、阈值、机制评分；
- **缺失**：credibility、commitment、domestic politics、audience costs、private types、long-term reputation。

> 结论：不能把 C/D 写成 A。论文必须标注“modeling choice”。

---

## 6. 需要开发者逐项审查的决定

### D-1 概念改名

- [ ] 接受在文档/论文中使用“resolve parameter”“perceived hostility”“risk tolerance parameter”“generalized trust”等限定词；
- [ ] 还是保留现有中文标签，但在论文中加注？
- [ ] 是否需要在 UI 中加“model parameter, not measurement”提示？

### D-2 威胁感知

- [ ] 保持“只建模感知敌意”（Scope 更窄，但诚实）；
- [ ] 还是加入能力/地理/进攻—防御，做复合威胁？
- [ ] 如果加，是否作为 Phase 3.2 的 P1？

### D-3 信任

- [ ] 保持标量“一般化信任”；
- [ ] 还是改为 dyad trust matrix？
- [ ] 如果改，是否会影响现有场景/测试/导出？

### D-4 立场

- [ ] 保持 0–100 强度；
- [ ] 还是加入方向（现状/修正）？
- [ ] 如果加，是否需要新 UI/数据字段？

### D-5 风险

- [ ] 保持线性 risk tolerance；
- [ ] 还是引入 prospect theory/参照点？
- [ ] 如果引入，是否需要新的实验设计？

### D-6 理论定位

- [ ] 接受“有限理性风格（B 模式）”作为当前定位；
- [ ] 还是试图做“理性 deterrence/bargaining（R 模式）”？
- [ ] 如果做 R，是否另建模型/论文？

### D-7 Scope

- [ ] 接受“单一危机、短期、国家 unitary actor、无国内政治/联盟/第三方正式机制”的 Scope；
- [ ] 还是扩展国内政治/联盟/第三方？

### D-8 论文声明

- [ ] 接受“不声称实现/检验任何单一 IR 理论”；
- [ ] 还是要在论文中主张某个理论贡献？

---

## 7. 不建议做的事

- 不要为现有任意系数补写“理论依据”；
- 不要把 C/D 写成 A；
- 不要在没有类型/信号/均衡的情况下称“信号博弈”；
- 不要在没有 audience costs/commitment 的情况下称“承诺问题”；
- 不要在没有校准的情况下称“验证”；
- 不要把模拟机制当经验证据；
- 不要把所有理论塞进一个模型。

---

## 8. 建议的下一步（Phase 3.2）

1. 先处理 **D-1（改名/标注）**，这是最低成本、最高收益；
2. 再决定 **D-2/D-3/D-4**（威胁/信任/立场）是否进入数学形式化；
3. **D-5（prospect theory）** 可以延后，不要为“理论完整”增加复杂度；
4. **D-6（R vs B）** 必须先定，否则论文叙事会摇摆；
5. **D-7（Scope）** 写进论文/README；
6. **D-8（声明）** 与导师/审稿人沟通后再定。

---

## 9. 审查清单

- [ ] 十一个概念的定义/文献/层次/操作化/范围/数学作用/测量问题/关系/适用范围已读。
- [ ] 每条计算规则的 A/B/C/D 已读。
- [ ] 理论冲突已理解，不要求强行统一。
- [ ] Scope Conditions 已读。
- [ ] 上述 D-1 至 D-8 已逐项决定。
- [ ] 同意“不声称实现/检验单一理论”。
- [ ] 同意 Phase 3.2 再做数学形式化。

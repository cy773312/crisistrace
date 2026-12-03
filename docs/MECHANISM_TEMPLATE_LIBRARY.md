# MECHANISM TEMPLATE LIBRARY — CrisisTrace

- 版本：1.0（2026-12-02）
- 阶段：Phase 3.6
- 代码：`src/mechanisms/templates.js`
- 说明：模板是**匹配前设定的可观察事件序列假设**；不是经验规律，也不是已验证的因果机制。

---

## 1. 总览

| ID | 名称 | 模型支持 | 活动 | 锚点 |
| --- | --- | --- | --- | --- |
| `MECH-THREAT-ESCALATION` | 威胁感知—行动升级反馈 | direct | 是 | 紧张度上升起点 |
| `MECH-DETERRENCE-RESTRAINT` | 威慑信号—行为克制 | partial | 是 | 信号类行动 |
| `MECH-INCOMPLETE-INFO-ESCALATION` | 能力不完全信息下的相互升级（不主张误判） | partial | 是 | 共振升级起点 |
| `MECH-TRUST-NEGOTIATION` | 信任变化—外交磋商 | partial | 是 | 首次磋商 |
| `MECH-MUTUAL-CONCESSION` | 相互让步—危机降级 | direct | 是 | 紧张度下降起点 |
| `MECH-COMMITMENT-CONSTRAINT` | 战略承诺—行为约束 | theoretical_only | 否 | 无 |

“模型支持”含义：

- `direct`：模板条件直接对应模型的计算变量与事件；
- `partial`：模板条件对应部分模型变量，但理论概念没有被完整表示；
- `theoretical_only`：模型没有表示该机制，不生成候选。

---

## 2. MECH-THREAT-ESCALATION

### 理论来源

- Jervis (1978) 安全困境与升级螺旋；
- Schelling (1960) 行动作为决心/威胁信号；
- Machamer, Darden & Craver (2000) 机制作为实体与活动。

### 范围

- 至少两个行为体；
- 至少两个回合；
- 只在紧张度由不上升转为上升的“起点”生成候选，避免每个上升回合重复。

### 可观察条件

| 规则 | 条件 |
| --- | --- |
| `T1.obs_threat_high` | 至少一个行为体观察到对手敌意信念 ≥ 0.55 |
| `T1.action_high` | 同一行为体选择攻击性 ≥ 0.62 的行动 |
| `T1.tension_rise` | 本轮紧张度上升 |
| `T1.belief_hostility_up` | 该行为体对至少一个对手的敌意信念上升 |
| `T1.next_obs_not_lower` | 下一轮该行为体的威胁感知不低于本轮 |
| `T1.order` | 观察→决策→行动→环境→信念更新的记录顺序成立 |
| `T1.no_intervention` | 出现研究者强制行动时排除 |

### 中间状态

感知威胁 → 行动强度 → 敌意信念变化 → 紧张度变化 → 下一轮威胁感知。

### 替代解释

安全困境、强制外交、抽样噪声、场景参数设定。

### 不能证明

- 行为体真实“感知到威胁”；
- 升级是有意选择；
- 现实世界存在该反馈回路；
- 任何因果效应。

---

## 3. MECH-DETERRENCE-RESTRAINT

### 理论来源

- Schelling (1960) 可见、可逆的威胁展示；
- Jervis (1978) 信号解读；
- Kydd (2005) 信任与信号。

### 范围

- 至少两个行为体；
- 至少两个回合；
- 锚点是可观察、可逆的信号类行动：`signal`、`legal`、`coalition`、`sanction`，攻击性 0.18–0.44。

### 可观察条件

| 规则 | 条件 |
| --- | --- |
| `T2.signal_visible` | 行动属于信号类且元数据可观察性为高/中高 |
| `T2.opponent_restraint` | 另一行为体下一回合攻击性 ≤ 0.20 |
| `T2.tension_not_rising` | 下一回合紧张度未明显上升（Δ ≤ 1） |
| `T2.opponent_observed_signal` | 对手下一回合决策上下文的上轮合作度 ≥ 0.50 |
| `T2.order` | 信号行动早于对手克制行动 |
| `T2.no_intervention` | 出现研究者强制行动时排除 |

### 中间状态

信号行动 → 对手决策输入 → 对手克制 → 紧张度变化。

### 替代解释

对手自身成本、既有克制、第三方斡旋、抽样噪声。

### 不能证明

- 信号可信或威慑成功；
- 对手是因为信号而克制；
- 模型表示信号成本、受众成本、私下信号或欺骗。

> 模型支持是 `partial`：只有“行动—下一轮克制”的可观察序列，没有完整的威慑博弈。

---

## 4. MECH-INCOMPLETE-INFO-ESCALATION

### 理论来源

- Jervis (1976) 知觉与误判；
- Fearon (1995) 私人信息与承诺问题。

### 范围

- 信息模式为“能力不完全信息”；
- 至少两个行为体；
- 锚点是“共振升级”互动事件的起点。

### 可观察条件

| 规则 | 条件 |
| --- | --- |
| `T3.both_high` | 至少两个行为体同时选择攻击性 ≥ 0.62 的行动 |
| `T3.capability_neutral` | 至少一个观察事件把对手能力记为 0.5 |
| `T3.tension_rise` | 本轮紧张度上升 |
| `T3.hostility_up` | 至少一个行为体的敌意信念上升 |
| `T3.resonance` | 本轮出现“共振升级”互动事件 |
| `T3.order` | 观察→行动→环境→信念更新的记录顺序成立 |
| `T3.no_intervention` | 出现研究者强制行动时排除 |

### 中间状态

能力观察（0.5）→ 双方行动强度 → 共振升级 → 敌意信念变化。

### 替代解释

安全困境、有意施压、抽样噪声。

### 不能证明

- 行为体发生“误判”；
- 信息不完全是升级的原因；
- 这是不完全信息博弈或类型推断。

> 名称特意写成“能力不完全信息下的相互升级（不主张误判）”。模型只隐藏对手能力，不表示意图误判。

---

## 5. MECH-TRUST-NEGOTIATION

### 理论来源

- Kydd (2005) 信任与合作；
- Axelrod (1984) 互惠；
- Beach & Pedersen (2013) 过程追踪的可观察含义。

### 范围

- 至少两个行为体；
- 至少两个回合；
- 锚点是“上一回合不是磋商、本轮首次磋商”的行动。

### 可观察条件

| 规则 | 条件 |
| --- | --- |
| `T4.trust_up` | 上一回合该行为体信任上升 |
| `T4.trust_observed` | 本轮决策上下文中的对手信任至少一项 ≥ 0.50 |
| `T4.negotiate` | 本轮选择 `negotiate` |
| `T4.prior_not_negotiate` | 上一回合未选择 `negotiate` |
| `T4.order` | 信任更新→决策→行动的顺序成立 |
| `T4.no_intervention` | 出现研究者强制行动时排除 |

### 中间状态

信任变化 → 决策输入信任 → 外交磋商。

### 替代解释

互惠、压力、成本收益、抽样噪声。

### 不能证明

- 信任导致磋商；
- 信任是贝叶斯后验；
- 现实世界存在该机制。

> 模型支持是 `partial`：信任进入合作收益项，但决策还受利益、安全、信誉、成本与升级风险影响。

---

## 6. MECH-MUTUAL-CONCESSION

### 理论来源

- Zartman & Berman (1982) 谈判与让步；
- Pruitt & Rubin (1986) 冲突降级。

### 范围

- 至少两个行为体；
- 至少两个回合；
- 锚点是紧张度由不下降转为下降的“起点”。

### 可观察条件

| 规则 | 条件 |
| --- | --- |
| `T5.mutual_low` | 至少两个行为体同时选择攻击性 ≤ 0.20 的行动 |
| `T5.tension_fall` | 本轮紧张度下降 |
| `T5.interaction_deescalation` | 出现同步降级、共同克制或第三方斡旋 |
| `T5.prior_higher` | 上一回合紧张度高于本轮 |
| `T5.order` | 行动→环境→互动事件的记录顺序成立 |
| `T5.no_intervention` | 出现研究者强制行动时排除 |

### 中间状态

双方低强度行动 → 降级互动 → 紧张度回落。

### 替代解释

第三方斡旋、相互疲惫、外生冲击、抽样噪声。

### 不能证明

- 双方有让步意图；
- 现实世界存在该机制；
- 结局标签由该机制导致。

> 模板不使用最终结局标签；它只看回合内行动、紧张度变化与互动事件。

---

## 7. MECH-COMMITMENT-CONSTRAINT（未实现）

### 理论来源

- Schelling (1960) 承诺与断手策略；
- Fearon (1995) 承诺问题。

### 状态

- `active: false`；
- `model_support: theoretical_only`；
- 不生成候选。

### 原因

当前模型没有表示：

- 承诺装置（如部署、条约、断手策略）；
- 受众成本；
- 联盟承诺；
- 国内约束；
- 信号成本或可信度。

因此，普通低强度行动不能被解释为“战略承诺约束”。模板保留在库中，是为了说明**未实现**，不是为了生成候选。

---

## 8. 模板阈值与可调整性

所有阈值都是研究者可检查的规则参数，不是经验估计：

- 威胁 ≥ 0.55；
- 高攻击性 ≥ 0.62；
- 低攻击性 ≤ 0.20；
- 信任 ≥ 0.50；
- 紧张度变化容差 1。

这些阈值来自模型参数尺度与理论上的“高强度/低强度”区分，不是从数据估计。改变阈值会改变候选数量与构成；正式研究应报告阈值并进行敏感性检查。

---

## 9. 参考文献（待正式复核）

- Axelrod, R. (1984). *The Evolution of Cooperation*. Basic Books.
- Beach, D., & Pedersen, R. B. (2013). *Process-Tracing Methods*. University of Michigan Press.
- Fearon, J. D. (1995). Rationalist explanations for war. *International Organization*, 49(3).
- Jervis, R. (1976). *Perception and Misperception in International Politics*. Princeton University Press.
- Jervis, R. (1978). Cooperation under the security dilemma. *World Politics*, 30(2).
- Kydd, A. H. (2005). *Trust and Mistrust in International Relations*. Princeton University Press.
- Machamer, P., Darden, L., & Craver, C. F. (2000). Thinking about mechanisms. *Philosophy of Science*, 67(1).
- Pruitt, D. G., & Rubin, J. Z. (1986). *Social Conflict: Escalation, Stalemate, and Settlement*. Random House.
- Schelling, T. C. (1960). *The Strategy of Conflict*. Harvard University Press.
- Zartman, I. W., & Berman, M. R. (1982). *The Practical Negotiator*. Yale University Press.

> 以上为定位用代表工作；页码、版本与出版信息在正式论文中复核。

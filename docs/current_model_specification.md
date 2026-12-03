# CrisisTrace — Current Model Specification

- 版本：1.0-pro + evidence layer（2026-12-02 审计快照）
- 范围：`pro/src/`
- 目的：把当前代码实际实现的模型、状态转移、概率计算与数据流写成可核对规格
- 原则：只描述代码实际做了什么；不把设计意图当作已实现事实

---

## 1. 系统架构

| 层 | 文件 | 职责 |
| --- | --- | --- |
| UI 编排 | `src/App.jsx` | 工作区状态、标签页切换、运行/导出/导入、诊断聚合 |
| 行为体模型 | `src/logic/agentModel.js` | 行动库、效用分解、softmax/Gumbel 选择、Beta 信念、信任更新 |
| 推演引擎 | `src/logic/simulation.js` | 逐回合循环、紧张度、互动事件、结局、反事实、蒙特卡洛、敏感性 |
| 机制提取 | `src/logic/mechanism.js` | 关键回合选择、描述性标签、候选机制链、结构诊断 |
| 多假说 Bayes | `src/logic/bayes.js` | `P(E|H_i)` 归一化后验、相对似然比、证据权重分档 |
| 证据层 | `src/logic/evidence.js` | `P(E|H)/P(E|¬H)`、后验比值、顺序更新、依赖检测、证据诊断 |
| Van Evera | `src/logic/vanEvera.js` | 确定性×独特性映射、定性推断、汇总 |
| 统计 | `src/logic/statistics.js` | Wilson 95% 区间 |
| 随机数 | `src/logic/rng.js` | xorshift32、Gumbel、Box–Muller、softmax、取整 |
| 场景数据 | `src/logic/scenarios.js` | 4 个预设场景、空白场景、克隆 |
| 校验 | `src/logic/validation.js` | 场景/记录/蒙特卡洛/敏感性/证据规范化与校验 |
| 导入导出 | `src/logic/exportRecord.js`、`importRecord.js` | JSON/Markdown/CSV；schema v1 |
| 本地存储 | `src/logic/sessionStore.js` | localStorage 会话保存/恢复 |
| 可选 API | `src/logic/llmClient.js` | 可选文本草稿；不参与推演与学术判断 |

### 1.1 数据流

```text
Scenario (scenarios.js / user edits)
  └─ 运行推演 (simulation.js)
       ├─ 每回合：agentModel 生成效用表 → softmax/Gumbel 选择行动
       ├─ 更新 Beta 信念与信任
       ├─ 计算紧张度与互动事件
       └─ 输出记录 {回合, 动作, 分解, 概率, 信念, 结局}
  ├─ 提取候选机制 (mechanism.js) → 环节 + 锚点 + 描述性标签
  ├─ 证据层 (evidence.js / vanEvera.js) → 证据卡片 + LR + 顺序后验
  ├─ 多假说 Bayes (bayes.js) → 归一化后验 + 相对 LR
  ├─ 蒙特卡洛/敏感性 (simulation.js) → 结局频率 + Wilson CI
  └─ 导出 (exportRecord.js) → JSON / Markdown / CSV
```

**真实耦合**：Scenario → Simulation → Mechanism（日志）；Mechanism → Evidence（环节 id）；Evidence → Evidence Bayes（数值）；所有状态 → Export。
**并列/弱耦合**：Monte Carlo 与 Mechanism/Evidence/Bayes 没有数值耦合；多假说 Bayes 与 Evidence Bayes 是两套独立计算，未互相校验；Counterfactual 与机制/Bayes 没有自动连接。

---

## 2. 状态模型

`App.jsx:100–116` 的顶层状态：

| 状态 | 类型 | 说明 |
| --- | --- | --- |
| `场景` | object | 当前场景（规范化后） |
| `记录` | object/null | 一次推演记录 |
| `反事实基线` | object/null | 反事实前的基线记录 |
| `机制` | object/null | 候选机制链 |
| `贝叶斯` | object | `{观察, 假说[]}`，假说含 `先验`, `pEgivenH` |
| `证据` | array | 证据卡片（新增） |
| `蒙特卡洛` | object/null | 结局分布与频率 |
| `敏感性` | object/null | 单因素敏感性结果 |
| `种子` | string | 当前随机种子 |
| `tab` | string | 当前面板 |

### 2.1 场景对象（`validation.js:68–111`）

关键字段：`id`, `name`, `shortName`, `question`, `outcomeVariable`, `时间段`, `时间起点`, `每回合天数`, `行动集`, `initialConditions`, `行为体[]`, `parameters`, `historical`。

### 2.2 行为体对象（`validation.js:50–66`）

| 字段 | 范围 | 默认 | 作用 |
| --- | --- | --- | --- |
| `能力` | [0,1] | 0.6 | 安全收益、行动成本 |
| `决心` | [0,1] | 0.65 | 信誉收益 |
| `风险容忍` | [0,1] | 0.4 | 行动成本、升级风险 |
| `初始信任` | [0,1] | 0.4 | Beta 先验、利益/合作项 |
| `立场` | [0,100] | 60 | 利益收益缩放 |
| `角色` | 4 类 | 现状维护者 | 仅 `调解者`/`盟友` 改权重 |
| `利益` | 列表 | 3 项 | **只使用权重总和**，不逐项匹配行动 |

### 2.3 行动库（`agentModel.js:19–30`）

十类行动，固定参数：

| key | aggression | gain | cost |
| --- | ---: | ---: | ---: |
| concede | 0.00 | 0.18 | 0.10 |
| negotiate | 0.12 | 0.42 | 0.08 |
| signal | 0.34 | 0.50 | 0.14 |
| limited | 0.64 | 0.66 | 0.32 |
| full | 1.00 | 0.84 | 0.72 |
| coalition | 0.24 | 0.54 | 0.18 |
| delay | 0.04 | 0.26 | 0.04 |
| legal | 0.18 | 0.46 | 0.12 |
| sanction | 0.44 | 0.60 | 0.32 |
| exercise | 0.62 | 0.66 | 0.36 |

行动别名只改显示标签，不改参数（`simulation.js:320–331`）。

---

## 3. 行为体决策模型

### 3.1 上下文（`agentModel.js:77–98`）

对行为体 \(i\)：

\[
\theta_i = \max_{j\ne i} \frac{\beta_{ij}}{\alpha_{ij}+\beta_{ij}}
\]

\[
\bar{cap}_{-i} = \frac{1}{n-1}\sum_{j\ne i} cap_j
\]

\[
coop_{-i} = \frac{1}{n-1}\sum_{j\ne i} (1-a_{k_j})
\]

首回合使用场景 `初始合作度`。

### 3.2 六项效用（`agentModel.js:104–155`）

\[
U_i(k)=w_{int}I_k+w_{sec}S_k+w_{rep}R_k+w_{coop}C_k-w_{cost}K_k-w_{esc}E_k
\]

\[
I_k=g_k(0.35+0.65\frac{pos_i}{100})(1+0.15(1-trust_i))(0.7+0.3\,salience_i)
\]

\[
S_k=a_k\theta_i(0.45+0.55cap_i)
\]

\[
R_k=0.7a_k res_i
\]

\[
C_k=(1-a_k)(0.35+0.65coop_{-i})(0.3+0.7trust_i)
\]

\[
K_k=c_k(1-risk_i)(0.5+0.5\bar{cap}_{-i})(1+0.25\theta_i)
\]

\[
E_k=0.9a_k^2(1-risk_i)
\]

\[
salience_i=\mathrm{clamp}(\sum_m w_{im},0.2,1.5)
\]

基础权重：利益 1.00、安全 0.90、信誉 0.55、合作 0.75、成本 1.05、升级风险 0.90。`调解者` 覆盖安全 0.25、信誉 0.30、合作 1.90、升级 1.70；`盟友` 只改信誉 0.70。

**实现细节**：六项分别四舍五入到 4 位再求和（`agentModel.js:150–154`），保证展示“六项相加 = 总效用”。

### 3.3 行动选择（`agentModel.js:169–182`）

\[
P_i(k)=\frac{\exp(U_i(k)/\tau)}{\sum_{k'}\exp(U_i(k')/\tau)}
\]

\[
k^*=\arg\max_k (U_i(k)+\tau G_k),\quad G_k=-\log(-\log U_k)
\]

温度 \(\tau\in[0.05,1.5]\)。Gumbel-max 与 softmax 等价。

### 3.4 信念与信任

Beta 初始化（`agentModel.js:55–66`）：

\[
\alpha_{ij}^{(0)}=2+4trust_i^{(0)},\quad
\beta_{ij}^{(0)}=2+4(1-trust_i^{(0)})
\]

敌意（`agentModel.js:69–74`）：

\[
hostility_{ij}=\frac{\beta_{ij}}{\alpha_{ij}+\beta_{ij}}
\]

更新（`agentModel.js:185–198`）：

\[
\alpha_{ij}\leftarrow\alpha_{ij}+(1-a_{k_j})4\lambda,\quad
\beta_{ij}\leftarrow\beta_{ij}+a_{k_j}4\lambda
\]

信任（`agentModel.js:201–213`）：

\[
trust_i\leftarrow\mathrm{clamp}(trust_i+\lambda(coop_{-i}-trust_i),0,1)
\]

---

## 4. 推演循环

`simulation.js:196–380`：

```text
for turn = 1..maxTurns:
  for each actor i (simultaneous):
    context = (threat, mean opponent capability, last-round cooperation)
    utility = six-term weighted sum over enabled actions
    sample = softmax/Gumbel over utility
    if researcher intervention at (turn, i):
      choose forced action, but still consume the same random draw
    record action, utility decomposition, selection probability, perceived threat, reason
  update beliefs and trust using the realized actions
  tension = 0.55*previous + 0.45*target + resonance
  identify interaction events
  record turn
  if tension >= 96 and turn >= 3: stop
```

### 4.1 紧张度（`simulation.js:123–130`）

\[
T^{target}=100(0.55\bar{a}+0.45a_{max})
\]

共振：\(a_{max}\ge0.62\) 且 \(\bar{a}\ge0.5\) → +9；\(a_{max}\le0.2\) → -7；\(\bar{a}\le0.25\) → -3。

\[
T_t=\mathrm{clamp}(0.55T_{t-1}+0.45T^{target}+resonance,0,100)
\]

### 4.2 结局（`simulation.js:166–188`）

按顺序判定：

| 顺序 | 条件 | 标签 |
| --- | --- | --- |
| 1 | \(T_{final}\ge82\)，或末端平均攻击性 \(\ge0.62\) 且趋势 \(>0.08\)，或峰值 \(\ge90\) 且 \(T_{final}\ge70\) | `冲突升级` |
| 2 | 末端平均攻击性 \(\le0.22\) 且存在磋商类行动 | `妥协降级` |
| 3 | \(T_{final}\le32\) | `危机降级` |
| 4 | 趋势 \(>0.12\) | `持续对抗` |
| 5 | 最后回合同时有强硬方（\(\ge0.6\)）与让步方（\(\le0.12\)） | `不对称妥协` |
| 6 | 以上都不满足 | `僵持` |

磋商类行动 = `negotiate`, `concede`, `coalition`, `delay`, `legal`。阈值是规则，不是估计。

### 4.3 互动事件（`simulation.js:133–153`）

规则生成：共振升级、共同克制、同步降级、第三方斡旋、不对称施压。这些是描述性事件，不是因果机制。

---

## 5. 反事实重放

`simulation.js:87–96` 规范化干预；`simulation.js:232–244` 每回合先正常抽样，再在指定 `(turn, actor)` 覆盖行动。

- 干预前轨迹与基线逐位一致（相同随机数消耗）。
- 干预后状态（信念、信任、紧张度）分叉。
- 只支持单点干预；不支持多干预、策略干预或随机干预。
- 结果是一条条件轨迹，不是因果效应估计。

---

## 6. 候选机制链

### 6.1 关键回合（`mechanism.js:11–41`）

评分：

\[
score_t=|\Delta T_t|+30a_{max,t}+12|events_t|
\]

必选最大 \(|\Delta T|\) 与最大 \(a_{max}\) 的回合；再按分数补足至最多 3 个。

### 6.2 环节（`mechanism.js:91–166`）

初始条件 → 关键决策 → 互动机制 → 结果。每环节带锚点，默认 `确认: false`。

### 6.3 标签（`mechanism.js:44–85`）

自动标签只描述事件模式：`Repeated mutual escalation`, `Mediator-associated de-escalation`, `Joint restraint`, `De-escalation pattern`, `Increasing hostility belief`, `Researcher intervention`, `Limited interaction`。

理论标签（安全困境、升级螺旋等）由研究者手动输入，存于 `理论标签`（`MechanismPanel.jsx`），不自动赋值。

### 6.4 诊断（`mechanism.js:180–245`）

结构检查：行为体少于 2、缺研究问题/结果变量、未运行、回合过少、结局标签与紧张度不一致、历史对照不同、未提取机制、环节未确认、缺锚点、缺结果/互动环节、Bayes 假说不足/先验无效/缺 P(E|H)。

---

## 7. 证据与贝叶斯层

### 7.1 多假说归一化（`bayes.js:55–80`）

\[
P(H_i|E)=\frac{P(H_i)P(E|H_i)}{\sum_j P(H_j)P(E|H_j)}
\]

- 只使用 `P(E|H_i)`；
- 校验 `|ΣP(H_i)−1|≤10^{-6}`；不合法时报错，不再静默重归一化；
- 不检查假设集合是否互斥/穷尽；
- 与证据层的关系通过“对账”显示，不自动统一。

### 7.2 成对 Bayes（`evidence.js:22–112`）

\[
LR_e=\frac{P(e|H)}{P(e|\neg H)}
\]

\[
O(H|e)=O(H)LR_e,\quad P(H|e)=\frac{O(H|e)}{1+O(H|e)}
\]

顺序更新（每条证据可带依赖权重 `w_r∈[0,1]`）：

\[
O(H|e_1,\dots,e_m)=O(H)\prod_{r=1}^m LR_{e_r}^{w_r}
\]

条件独立假设；同源/重复证据可提示，并由研究者选择 `LR^w` 降权、保留首条或整组排除。`LR^w` 是启发式处理，不是完整相关证据模型。

### 7.3 多假说—证据层对账

`生成贝叶斯对账` 同时输出每个假说的多假说后验与证据层后验、差异与状态（一致/不同/无证据层估计/错误）。两者回答不同问题；差异不自动裁决。导出 JSON/Markdown 与 BayesPanel/EvidencePanel 均显示对账。

证据权重的分档（`bayes.js:32–49`）是产品约定，不是 Jeffreys 标准的严格复现：

| \(|WOE|\) (dB) | 标签 |
| --- | --- |
| < 3 | 中立 |
| 3–5 | 微弱 |
| 5–10 | 中等 |
| 10–20 | 强 |
| 20–30 | 很强 |
| ≥ 30 | 决定性 |

\(WOE=10\log_{10}LR\)；负值加“反向”。

### 7.4 证据诊断（`evidence.js`）

检查：缺 `P(E|H)`、缺 `P(E|¬H)`、未关联假说、未关联环节、缺可观察含义、类型不一致、强检验无竞争假说、假说无证据、先验和异常、同源证据。

### 7.5 Van Evera（`vanEvera.js`）

| 确定性 | 独特性 | 类型 |
| --- | --- | --- |
| weak | weak | Straw-in-the-Wind |
| strong | weak | Hoop |
| weak | strong | Smoking Gun |
| strong | strong | Doubly Decisive |

定性推断是查表汇总，不自动编码证据，不裁决假说。

---

## 8. 蒙特卡洛与敏感性

### 8.1 蒙特卡洛（`simulation.js:387–452`）

对每个行为体：

\[
\theta'=\mathrm{clamp}(\theta+\varepsilon_\theta,\text{range}),\quad
\varepsilon_\theta\sim\mathcal N(0,\sigma^2)
\]

扰动属性：决心、风险容忍、初始信任、能力（\(\sigma/2\)）、立场（\(30\sigma\)）。默认 \(\sigma=0.1\)，次数 200（10–2000）。

输出：结局分布、升级次数/频率、未降级次数/频率、Wilson 95% CI（`statistics.js:14–31`）、均值、前 30 条轨迹。

### 8.2 敏感性（`simulation.js:454–494`）

逐一改变某行为体的决心/风险容忍/初始信任 \(\pm0.1\)，重跑蒙特卡洛，比较升级频率相对基线变化。默认 80 次；UI 传 120 次。

### 8.3 解释边界

- 频率是模型内频率，不是现实概率；
- 扰动分布是研究者假设，不是估计；
- 敏感性是局部单因素，不是全局敏感性/因果效应；
- 无收敛诊断、无样本量规划、无多重比较校正。

---

## 9. 持久化、导出与导入

- 会话：`crisistrace-session-v1`，localStorage，3,000,000 字符上限（`sessionStore.js:20–22`）。
- 导出 JSON：`crisistrace-record/v1`，含 `场景`, `推演`, `机制`, `贝叶斯`, `证据`（可选）, `蒙特卡洛`, `敏感性`, `诊断`, `方法边界`（`exportRecord.js:26–65`）。
- 导入：只接受 v1，校验场景/记录/MC/敏感性，规范化机制/贝叶斯/证据，4,000,000 字符上限（`importRecord.js:20–88`）。
- CSV：决策日志，RFC4180 引号规则，UTF-8 BOM，公式注入防护（`exportRecord.js:86–116`）。
- Markdown：研究设计、行为体、参数、轨迹、关键决策、机制、证据、Bayes、MC、诊断、方法边界。

---

## 10. 可复现性与边界

- 所有随机性经 `rng.js` 的 xorshift32 + 显式种子；同场景/参数/种子 → 同轨迹（同引擎）。
- 交叉引擎浮点一致性未验证。
- 导出记录含种子、参数、日志、机制确认、证据、MC、方法边界；不含代码版本/commit/环境指纹/内容哈希。
- 数值边界：NaN/Infinity 回退；概率越界报错；0 分母返回 Infinity/未定义；空数组安全。
- 性能（Node，2026-12-02）：MC 200 次 68 ms；1000 次 269 ms；2000 次 499 ms；敏感性 120 次 550 ms。

---

## 11. 已知实现偏差与限制

1. `利益` 权重只使用总和；逐项权重不进入效用（`agentModel.js:113–118`）。
2. 十类行动参数跨场景固定；别名只改标签。
3. `立场` 只缩放利益收益，不与行动方向匹配；高立场行为体从让步中也获得更高“利益收益”。
4. `角色` 只有调解者/盟友改变权重；现状维护者/修正主义者没有计算差异。
5. `信任` 是行为体级标量，不是对手级 dyad；`信念矩阵` 才是 dyad。
6. `能力` 不约束行动可行性，只影响安全收益与成本。
7. `决心` 只影响信誉收益。
8. 结局阈值、紧张度权重、关键回合评分权重、WOE 分档均为研究者设定的规则，未校准。
9. 多假说 Bayes 与证据层 Bayes 是两套独立计算；同一组假说可能给出不同后验。
10. 运行新推演会重建机制链，但不会清除证据；证据到旧环节的链接可能失效，诊断会提示。
11. 英文 UI 未完成；导出仍为中文；`JudgeGuide` 仍是竞赛话术。
12. 无 LICENSE、无 CI、无 E2E、无跨浏览器回归、无用户研究。

---

## 12. 参数与规则来源

- 行动库、六项权重、Beta 初始化、紧张度权重、结局阈值、关键回合评分、Monte Carlo 扰动范围均为**研究者设定**，不是经验估计。
- 场景历史叙述有参考书目，但参数（能力/决心/风险容忍/信任/立场）没有标定说明。
- 历史种子是演示性复现，不是样本外验证。

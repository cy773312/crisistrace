# MATHEMATICAL MODEL — CrisisTrace

- 版本：1.0（2026-12-02）
- 阶段：Phase 3.2 — Mathematical Formalization and Independent Model Review
- 目的：把当前代码中的真实计算逻辑写成明确、可检查的数学模型；建立代码—数学—论文之间的一致性
- 状态：**形式化当前实现，不重构引擎**；所有“改进”只作为备选方案，需开发者批准后才能进入正式代码

> 重要：CrisisTrace 的 `U_i(a)` 是**加权评分函数（weighted scoring function）**，不是公理化期望效用函数。代码/UI 中称“效用”，但本文明确它是启发式评分，不是从 IR 理论严格推导出来的 utility。

---

## 1. 建模决定（D-1 至 D-8）

Phase 3.1 的 D-1 至 D-8 已由开发者授权确定（见 `RESEARCH_DECISIONS.md` RDR-016）：

| 编号 | 决定 |
| --- | --- |
| D-1 | 文档使用限定词：resolve parameter、perceived hostility、risk tolerance、generalized trust、position strength、model-generated tension |
| D-2 | 当前版本保持 `threat = max Beta hostility`；不加入能力/地理/进攻—防御 |
| D-3 | 当前版本保持标量 generalized trust；不改 dyad |
| D-4 | 当前版本保持 `position` 0–100 强度；不加方向 |
| D-5 | 当前版本保持线性 risk tolerance；不引入 prospect theory |
| D-6 | 当前模型定位为 **B 模式：有限理性/学习** |
| D-7 | 窄 Scope：单一危机、短期、国家 unitary actor、无国内政治/正式联盟/第三方机制 |
| D-8 | 不声称实现/检验任何单一 IR 理论 |

**本阶段不改代码。** 以下公式是“当前实现的形式化”，不是“应然模型”。

---

## 2. 符号与对象

完整符号表见 `docs/NOTATION_TABLE.md`。核心符号：

| 符号 | 含义 |
| --- | --- |
| `A = {1,...,N}` | 行为体集合；当前 `N∈{2,3,4,5}` |
| `t = 1,...,T` | 离散回合；`T∈{3,...,30}` |
| `i,j ∈ A` | 行为体索引；`i≠j` |
| `a ∈ A_i` | 行动；`A_i` 是场景启用的行动子集（2–10 个） |
| `h_a ∈ [0,1]` | 行动攻击性（aggression） |
| `g_a ∈ [0,1]` | 行动收益（gain） |
| `c_a ∈ [0,1]` | 行动成本（cost） |
| `κ_i ∈ [0,1]` | 能力参数（capability） |
| `ρ_i ∈ [0,1]` | 决心参数（resolve） |
| `r_i ∈ [0,1]` | 风险容忍参数（risk tolerance） |
| `p_i ∈ [0,100]` | 立场强度参数（position strength） |
| `τ ∈ [0.05,1.5]` | softmax 温度 |
| `λ ∈ [0,0.5]` | 学习率 |
| `x_t ∈ [0,100]` | 模型内紧张度指数 |
| `b_{ij}(t) = (α_{ij}(t), β_{ij}(t))` | 行为体 `i` 对 `j` 的 Beta 敌意信念 |
| `θ_i(t) ∈ [0,1]` | 行为体 `i` 的感知敌意（代码称“威胁”） |
| `T_i(t) ∈ [0,1]` | 行为体 `i` 的标量信任 |
| `S(t)` | 全局状态 |
| `G_{ia}(t)` | Gumbel 噪声 |
| `ε` | 其他随机扰动（MC） |

---

## 3. 状态、参数与行动

### 3.1 行为体静态属性

行为体 `i` 的静态属性：

\[
\chi_i = (\kappa_i, \rho_i, r_i, p_i, T_i(0), \{(w_{ik})\}_{k=1}^{K_i})
\]

其中 `w_{ik}` 是利益维度权重；当前代码只使用其总和（见 §5.2）。

### 3.2 动态状态

\[
s_i(t) = \left(T_i(t), \{\alpha_{ij}(t), \beta_{ij}(t)\}_{j\neq i}, U_i^{\text{cum}}(t)\right)
\]

全局状态：

\[
S(t) = \left(\{s_i(t)\}_{i\in A}, x_t, \{a_i(t-1)\}_{i\in A}\right)
\]

观测信息：

\[
o_i(t)=\{a_j(t-1)\}_{j\neq i}
\]

即行为体只观察到对手上一回合的公开行动；没有私人信号、没有类型信息、没有廉价/昂贵信号区分。转移函数可写为：

\[
S(t+1)=F\bigl(S(t),\{a_i(t)\}_{i\in A},\{G_{ia}(t)\}\bigr)
\]

其分量由 §5–§6 的更新方程给出。

### 3.3 参数向量

\[
\vartheta = (T, \tau, \lambda, x_0, c_0)
\]

其中 `x_0` 初始紧张度，`c_0` 默认上轮合作度。代码还使用固定权重 `w`（§5.3）与行动库参数（§4）。Phase 3.4 增加一个**结构性开关** `信息模式 ∈ {完全信息, 能力不完全信息}`，它不是连续参数；详见 `docs/INFORMATION_STRUCTURE.md`。

### 3.4 行动集

当前行动库有 10 类：

| key | 标签 | `h` | `g` | `c` |
| --- | --- | ---: | ---: | ---: |
| concede | 让步 | 0.00 | 0.18 | 0.10 |
| negotiate | 外交磋商 | 0.12 | 0.42 | 0.08 |
| signal | 信号展示 | 0.34 | 0.50 | 0.14 |
| limited | 有限升级 | 0.64 | 0.66 | 0.32 |
| full | 全面升级 | 1.00 | 0.84 | 0.72 |
| coalition | 结盟求援 | 0.24 | 0.54 | 0.18 |
| delay | 拖延观望 | 0.04 | 0.26 | 0.04 |
| legal | 规则与法律行动 | 0.18 | 0.46 | 0.12 |
| sanction | 经济施压 | 0.44 | 0.60 | 0.32 |
| exercise | 实力展示 | 0.62 | 0.66 | 0.36 |

场景 `A_i` 是上述集合的子集；场景别名只改标签，不改 `h,g,c`。

Phase 3.3 起，每项行动还携带战略元数据（类别、理论含义、目标对象、执行条件、可观察性、影响、理论支持）。这些字段**不进入数值计算**，只用于决策追踪、导出与理论说明；详见 `docs/ACTION_SPACE.md`。

---

## 4. 决策模型

### 4.1 上下文

对行为体 `i`：

\[
\theta_i(t) = \max_{j\neq i} \frac{\beta_{ij}(t)}{\alpha_{ij}(t)+\beta_{ij}(t)}
\]

\[
\bar{\kappa}_{-i}(t) = \frac{1}{N-1}\sum_{j\neq i}\kappa_j
\]

\[
\bar{c}_i(t) =
\begin{cases}
c_0, & t=1 \text{ 或没有上轮动作}\\
\frac{1}{N-1}\sum_{j\neq i}(1-h_{a_j(t-1)}), & \text{否则}
\end{cases}
\]

> `θ_i` 只表示“感知到的敌意”，不是 Walt 式“能力+地理+进攻+意图”的复合威胁。代码/UI 的“威胁”是简称，论文必须写 `perceived hostility (intentions only)`。

### 4.2 加权评分函数

对行动 `a`：

\[
I_i(a) = g_a(0.35+0.65 p_i/100)(1+0.15(1-T_i))(0.7+0.3 s_i)
\]

\[
S_i(a) = h_a \theta_i (0.45+0.55\kappa_i)
\]

\[
R_i(a) = h_a \rho_i \cdot 0.7
\]

\[
C_i(a) = (1-h_a)(0.35+0.65\bar{c}_i)(0.3+0.7T_i)
\]

\[
K_i(a) = c_a(1-r_i)(0.5+0.5\bar{\kappa}_{-i})(1+0.25\theta_i)
\]

\[
E_i(a) = h_a^2(1-r_i)\cdot 0.9
\]

\[
U_i(a) = w_{\text{int}}I_i(a)+w_{\text{sec}}S_i(a)+w_{\text{rep}}R_i(a)+w_{\text{coop}}C_i(a)-w_{\text{cost}}K_i(a)-w_{\text{esc}}E_i(a)
\]

其中：

\[
s_i = \operatorname{clamp}\left(\sum_{k=1}^{K_i} w_{ik}, 0.2, 1.5\right)
\]

是“利益显著度”，**不是**各利益维度的分别效用。`T_i` 是信任，`p_i/100` 是立场强度。

### 4.3 固定权重与角色覆盖

基础权重：

\[
(w_{\text{int}},w_{\text{sec}},w_{\text{rep}},w_{\text{coop}},w_{\text{cost}},w_{\text{esc}}) = (1.0,0.9,0.55,0.75,1.05,0.9)
\]

角色覆盖：

- 调解者：`w_sec=0.25, w_rep=0.3, w_coop=1.9, w_esc=1.7`；
- 盟友：`w_rep=0.7`。

其他角色不影响权重。

### 4.4 选择规则

\[
\pi_i(a\mid S(t)) = \frac{\exp(U_i(a)/\tau)}{\sum_{b\in A_i}\exp(U_i(b)/\tau)}
\]

实际抽样使用 Gumbel-max：

\[
a_i(t) = \arg\max_{a\in A_i}\left[U_i(a)+\tau G_{ia}(t)\right], \quad G_{ia}(t)\sim \text{Gumbel}(0,1)
\]

Gumbel 采样：

\[
G = -\log(-\log U), \quad U\sim \text{Uniform}(0,1)
\]

代码把 `U` 夹在 `[1e-9, 1-1e-9]`，避免 `log(0)`。

> 这是随机效用/离散选择的标准形式，不是“有限理性理论”的完整实现。`τ` 控制随机性，不是认知参数。

---

## 5. 信念与信任更新

### 5.1 初始化

\[
\alpha_{ij}(0)=2+4T_i(0), \quad \beta_{ij}(0)=2+4(1-T_i(0))
\]

### 5.2 更新

在所有行为体选择完 `t` 回合行动后：

\[
\alpha_{ij}(t+1)=\alpha_{ij}(t)+(1-h_{a_j(t)})\cdot 4\lambda
\]

\[
\beta_{ij}(t+1)=\beta_{ij}(t)+h_{a_j(t)}\cdot 4\lambda
\]

### 5.3 信任更新

\[
T_i(t+1)=\operatorname{clamp}\left(T_i(t)+\lambda(\bar{c}_i(t)-T_i(t)),0,1\right)
\]

其中 `\bar{c}_i(t)` 是 `t` 回合对手行动的平均合作度。

> `T_i` 是标量，对所有对手相同；不是 dyad trust。`\bar{c}_i` 把“低攻击性”当“合作”。

---

## 6. 状态转移与紧张度

### 6.1 回合内顺序

对 `t=1..T`：

1. 对每个 `i`，用 `S(t)` 计算上下文、评分、抽样；
2. 所有 `i` 的行动确定后，计算攻击性统计；
3. 计算 `x_{t+1}`；
4. 更新所有 `α,β,T`；
5. 记录回合；
6. 若 `x_{t+1}≥96` 且 `t≥3`，终止。

**同步语义**：所有行为体在 `t` 回合使用相同的回合前状态；信念/信任更新在所有行动确定后进行，且对遍历顺序不敏感。但在默认 `single_shared` 随机流下，遍历顺序决定 Gumbel 抽样分配，可能改变固定种子下的轨迹。

### 6.2 攻击性统计

\[
\bar{h}_t = \frac{1}{N}\sum_i h_{a_i(t)}, \quad h_t^{\max}=\max_i h_{a_i(t)}, \quad h_t^{\min}=\min_i h_{a_i(t)}
\]

代码把三者四舍五入到 4 位小数。

### 6.3 紧张度

\[
x_{t+1}=\operatorname{clamp}\left(0.55x_t+0.45\cdot 100(0.55\bar{h}_t+0.45h_t^{\max})+r_t,0,100\right)
\]

\[
r_t=
\begin{cases}
+9, & h_t^{\max}\ge 0.62 \text{ 且 } \bar{h}_t\ge 0.5\\
-7, & h_t^{\max}\le 0.2\\
-3, & \bar{h}_t\le 0.25\\
0, & \text{否则}
\end{cases}
\]

代码把 `x` 四舍五入到 2 位小数。

> 紧张度不进入 `U_i`；它只用于终止、结局和图表。因此“紧张度→行动”的反馈不存在；只有“行动→紧张度”。

---

## 7. 终止与结局

### 7.1 终止

- 达到 `T`；或
- `x_t≥96` 且 `t≥3`。

### 7.2 结局分类

设：

\[
A_{\text{end}}=\frac{1}{2}(h_{t-1}+h_t), \quad A_{\text{start}}=\frac{1}{2}(h_1+h_2), \quad \Delta A=A_{\text{end}}-A_{\text{start}}
\]

\[
x_T=x_t,\quad x^{\max}=\max_{1..t}x_s
\]

`hasNegotiation`：任一回合作出 `{negotiate,concede,coalition,delay,legal}` 之一。
`hasHard`：最后一回合存在 `h≥0.6`。
`hasConcession`：最后一回合存在 `h≤0.12`。

按顺序：

1. 若 `x_T≥82` 或 (`A_end≥0.62` 且 `ΔA>0.08`) 或 (`x_max≥90` 且 `x_T≥70`) → **冲突升级**；
2. 否则若 `A_end≤0.22` 且 `hasNegotiation` → **妥协降级**；
3. 否则若 `x_T≤32` → **危机降级**；
4. 否则若 `ΔA>0.12` → **持续对抗**；
5. 否则若 `hasHard` 且 `hasConcession` → **不对称妥协**；
6. 否则 → **僵持**。

> 这是描述性阈值分类，不是预测模型；阈值是研究者设定。

---

## 8. 反事实重放

设基线种子 `s`，干预 `(t^*, i^*, a^*)`。

对每个 `t`、每个 `i`、每个 `a`，仍正常抽取 `G_{ia}(t)` 并计算基线选择；若 `t=t^*` 且 `i=i^*`，把选择覆盖为 `a^*`。

因此：

- `t<t^*` 的状态、行动、随机数消耗与基线逐位一致；
- `t=t^*` 的干预前状态一致，但行动被覆盖；
- `t>t^*` 可能因信念/信任/紧张度变化而分叉。

这是**条件重放/受控比较**，不是因果识别（不是 do-operator，不是随机实验）。

---

## 9. 贝叶斯证据层

### 9.1 成对似然比

\[
LR=\frac{P(E\mid H)}{P(E\mid \neg H)}
\]

边界：

- `0/0` → 未定义；
- `x/0`（`x>0`）→ `+∞`；
- `0/x`（`x>0`）→ `0`。

### 9.2 后验

\[
O(H\mid E)=O(H)\cdot LR,\quad O(H)=\frac{P(H)}{1-P(H)}
\]

\[
P(H\mid E)=\frac{O(H\mid E)}{1+O(H\mid E)}
\]

### 9.3 顺序更新与依赖权重

每条证据可带研究者设定的依赖权重 `w_k∈[0,1]`。更新使用打折似然比：

\[
LR_k^{\text{eff}}=(LR_k)^{w_k}
\]

\[
P(H\mid E_1,\ldots,E_n)=f(\cdots f(f(P(H),LR_1^{\text{eff}}),LR_2^{\text{eff}})\cdots,LR_n^{\text{eff}})
\]

`w_k=1` 是不打折；`w_k=0` 使该证据不更新（`LR^0=1`）；`0<w_k<1` 是启发式降权。它不是完整的相关证据模型；证据依赖仍由研究者判断。

### 9.4 多假说 Bayes

\[
P(H_k\mid E)=\frac{P(H_k)P(E\mid H_k)}{\sum_j P(H_j)P(E\mid H_j)}
\]

自 Phase 3.4 起，代码校验 `|ΣP(H_j)−1|≤10^{-6}`；不合法时返回错误，不再静默归一化（B-003）。

### 9.5 多假说—证据层对账

多假说后验与证据层后验回答不同问题：

- 多假说：同一观察 `E` 下多个 `H_k` 的相对后验；
- 证据层：`H` vs `¬H` 的成对/顺序后验。

对账函数输出每个假说的 `多假说后验`、`证据层后验`、`差异` 和 `状态`（一致/不同/无证据层估计/错误）。差异不自动裁决，由研究者解释（B-004）。

### 9.6 Van Evera

二维查表：

- weak/weak → straw-in-the-wind；
- strong/weak → hoop test；
- weak/strong → smoking gun；
- strong/strong → doubly decisive。

这是 2×2 简化；研究者仍需解释。

---

## 10. 蒙特卡洛与敏感性

> 版本说明：本节形式化的是 `src/logic/simulation.js` 中的 legacy MC/敏感性实现。
> Phase 3.9 的 `src/monte_carlo/` 与 `src/sensitivity/` 是统计上首选的实现，
> 包含显式抽样设计、MCSE/区间、分解、Morris、Sobol、MCMC 与校准；其公式与
> 代码映射见 `docs/MONTE_CARLO_ESTIMATION.md`、`docs/SENSITIVITY_METHODS.md`。
> `docs/EQUATION_CODE_MAPPING.csv` 尚未覆盖这些新估计器，属于已知文档缺口。

### 10.1 参数扰动

对第 `m` 次运行：

\[
\rho_i^{(m)}=\operatorname{clamp}(\rho_i+\sigma Z_{i\rho}^{(m)},0,1)
\]

\[
r_i^{(m)}=\operatorname{clamp}(r_i+\sigma Z_{ir}^{(m)},0,1)
\]

\[
T_i^{(m)}(0)=\operatorname{clamp}(T_i(0)+\sigma Z_{iT}^{(m)},0,1)
\]

\[
\kappa_i^{(m)}=\operatorname{clamp}(\kappa_i+0.5\sigma Z_{i\kappa}^{(m)},0,1)
\]

\[
p_i^{(m)}=\operatorname{clamp}(p_i+30\sigma Z_{ip}^{(m)},0,100)
\]

`Z~N(0,1)`；`σ` 默认 0.1，范围 [0,0.4]；`m=1..M`，`M∈[10,2000]`。

种子：

- 参数扰动：`s_0+7919m`；
- 推演：`s_0+104729m`。

### 10.2 频率与区间

\[
\hat{p}=\frac{k}{M}
\]

Wilson 95% CI：

\[
\frac{\hat{p}+\frac{z^2}{2M}\pm z\sqrt{\frac{\hat{p}(1-\hat{p})}{M}+\frac{z^2}{4M^2}}}{1+\frac{z^2}{M}}
\]

`z=1.96`。

`升级概率` 只统计“冲突升级”；`未降级概率` 统计“冲突升级 + 持续对抗”；“僵持/危机降级/妥协降级/不对称妥协”不计入未降级。

### 10.3 敏感性

对每个行为体、`{决心, 风险容忍, 初始信任}`、`±0.1`，用 `σ=0`、同种子跑 `M` 次，计算：

\[
\Delta p=p(\theta+\delta)-p(\theta)
\]

取 `|Δp|` 最大的 8 项。单因素，不是全局敏感性。

---

## 11. 一致性条件

### 11.1 概率

- `π_i(a)∈(0,1]`，`Σ_a π_i(a)=1`（softmax 在有限输入下成立；代码有均匀回退）。
- `θ_i∈[0,1]`；`T_i∈[0,1]`；`x_t∈[0,100]`。
- `P(H|E)∈[0,1]`；有限正 LR 且先验在 (0,1) 时落在 (0,1)，`LR=0` 时 `P=0`，`LR=∞` 时 `P=1`。

### 11.2 尺度

- 效用/评分是无量纲相对值；不能解释为货币/福利。
- `x_t` 是模型内指数；不是现实危机强度。
- `p_i` 是立场强度；不是位置测量。
- `θ_i` 是感知敌意；不是复合威胁。

### 11.3 除法/溢出

- `β/(α+β)` 有 `α+β>0` 保护；初始 `α,β≥2`，更新非负。
- `LR` 对 `P(E|¬H)=0` 有分支；`0/0` 返回错误。
- softmax 用 `max` 稳定；`τ≥1e-6`。
- `x,T,κ,ρ,r` 都有 clamp；`α,β` 线性增长，2000 次以内不会溢出。
- `exp` 参数被 `(v-max)/τ` 限制在 `≤0`，不会溢出。

### 11.4 重复/符号/截断

- 每个行动重复计算 `利益权重和`；可缓存，但无正确性问题。
- 成本/风险项为负；检查符号一致。
- `取整` 4 位/2 位造成量化；对轨迹有微小影响，但同种子仍可复现。
- `干预` 仍消耗随机数；保证干预前一致。

### 11.5 反馈与更新顺序

- 威胁反馈：`θ↑ → S↑ → h↑ → β↑ → θ↑`（正反馈）。
- 信任反馈：`T↑ → C↑ → h↓ → cooperation↑ → T↑`（正反馈）。
- 紧张度：`h↑ → x↑`；`x` 不回到 `U`；无“紧张度→行动”反馈。
- 行动选择同步；信念/信任更新在行动后；遍历顺序不影响同步状态；默认共享随机流下会影响固定种子的抽样实现路径。
- `采集信念` 在更新后；图表显示的是回合末信念。

---

## 12. 形式化状态（A/B/C/D）

详见 `docs/THEORY_COMPUTATION_MATRIX.csv`。摘要：

- **A/B**：贝叶斯后验、似然比、顺序更新的数学形式；
- **B/C**：softmax、Beta 学习、Rescorla–Wagner、部分效用方向；
- **C/D**：具体评分项、权重、威胁聚合、紧张度、机制评分、结局阈值；
- **缺失**：credibility、commitment、domestic politics、audience costs、private types、dyad trust、long-term reputation。

> 本模型是“可执行的形式化”，不是“理论推导的模型”。论文必须这样写。

---

## 13. 代码—数学对应

逐条映射见 `docs/EQUATION_CODE_MAPPING.csv`。关键文件：

- `src/agents/actorState.js`：固定属性、动态状态、Beta 信念初始化；
- `src/decision/actionSpace.js`：行动库与战略元数据；
- `src/decision/roleWeights.js`：基础/角色权重；
- `src/decision/context.js`：威胁、能力、上轮合作；
- `src/decision/scoring.js`：六项加权评分；
- `src/decision/selection.js`：softmax/Gumbel-max；
- `src/information/structure.js`：完全信息/能力不完全信息、能力观察；
- `src/beliefs/betaBelief.js`：Beta 形状启发式敌意信念；
- `src/beliefs/trust.js`：RW 标量信任；
- `src/beliefs/signals.js`：行动→观察→解释；
- `src/dynamics/tension.js`：攻击性统计、紧张度；
- `src/dynamics/termination.js`：终止规则；
- `src/dynamics/outcome.js`：结局分类；
- `src/interaction/events.js`：互动事件；
- `src/interaction/protocol.js`：互动矩阵；
- `src/tracing/`：事件记录、运行溯源、查询、完整性校验（不进入数值模型）；
- `src/logic/agentModel.js`：兼容门面，重新导出上述函数；
- `src/logic/simulation.js`：回合、终止、反事实、MC、敏感性；
- `src/logic/rng.js`：xorshift32、Gumbel、softmax、clamp、round；
- `src/logic/bayes.js`：多假说 Bayes；
- `src/logic/evidence.js`：成对/顺序 Bayes、依赖检测；
- `src/logic/statistics.js`：Wilson CI；
- `src/logic/mechanism.js`：候选机制评分。

独立参考实现：`reference_model/model.py`；解析/边界测试：`tests/mathematical/test_reference_model.py`（21 项）。参考实现不导入 JS，用于交叉检查核心公式；当前已对六项评分做同输入对比，结果一致。

---

## 14. 限制

1. 评分函数不是公理化效用；权重无经验标定。
2. 威胁只含敌意；不含能力/地理/进攻—防御。
3. 信任是标量；不是 dyad。
4. 立场无方向；不是 status-quo/revisionist 位置。
5. 风险容忍线性；不是 prospect theory。
6. 无 commitment/audience costs/private types/formal signaling。
7. 紧张度不反馈到决策；只是诊断指数。
8. 结局阈值任意；不是预测。
9. 两套 Bayes 已提供对账，但未统一为单一模型；先验和已校验；证据依赖可降权/排除，但 LR^w 是启发式。
10. 无反事实分布；单轨迹。
11. 机制评分权重任意；非因果发现。
12. 无校准/验证；历史种子 illustrative。
13. Beta 敌意信念是分数伪计数/启发式更新；不是严格共轭贝叶斯。
14. 默认完全信息：行为体可读对手能力；不完全信息模式只是 0.5 中性估计，不是博弈。
15. 没有独立信号通道：行动即信号，意图不可观察；无信号成本/欺骗/可信度类型。
16. 终止与结局无持续时间门槛/吸收状态；阈值固定、描述性。

这些限制不是“实现 bug”，而是当前模型的 Scope；论文必须写。

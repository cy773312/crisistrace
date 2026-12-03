# 蒙特卡洛估计与统计量

- 阶段：Phase 3.9
- 模块：`src/monte_carlo/run.js`、`src/monte_carlo/statistics.js`
- 状态：实现与计算验证完成
- 核心边界：统计对象是模型内重复集合，不是现实危机总体

---

## 1. 估计对象

对每次重复 \(i=1,\ldots,n\)：

1. 按抽样设计抽取参数 \(\theta_i\)；
2. 用种子 \(\omega_i\) 运行模型，得到结局 \(Y_i\)、最终紧张度 \(T_i\)、峰值紧张度 \(P_i\)、回合数 \(R_i\)。

估计对象是这些模型内重复的分布：

- 模拟升级频率 \(p = \Pr(Y=\text{冲突升级} \mid \text{model, design, seeds})\)；
- 最终紧张度均值 \(\mathbb{E}[T]\)；
- 中位数、分位数；
- 其他指标。

这里的“概率”是模型内频率，不是现实事件概率。

---

## 2. 描述统计

`描述统计` 报告：

- `n`
- 均值
- 中位数
- 样本标准差（n−1）
- 最小值/最大值
- 2.5%、5%、25%、75%、95%、97.5% 分位数
- 标准误 `sd / sqrt(n)`
- 均值区间（n≤30 用 t 临界值，n>30 用正态近似）

分位数使用线性插值。

---

## 3. 二项比例

`比例统计(count, n)` 报告：

- `count`
- `n`
- `proportion = count/n`
- `monte_carlo_standard_error = sqrt(p(1-p)/n)`
- Wilson 95% 区间
- 低频警告（成功数 < 10）

Wilson 区间比正态近似更适合小样本和接近 0/1 的比例。

模拟升级频率必须写成：

> 在给定模型、参数抽样设计、种子安排和 n 次重复下的模拟升级频率。

不能写成：

> 真实国际危机发生战争的客观概率。

---

## 4. 均值区间

均值区间为：

\[
\bar T \pm t_{0.975,n-1}\frac{s}{\sqrt{n}}.
\]

当 n>30 时用 1.96 近似。

假设：

- 重复之间可交换；
- 模型内重复的均值近似正态，或 n 足够大；
- 参数分布和种子安排固定。

它不描述现实总体的均值，也不描述因果效应。

---

## 5. 中位数与分位数区间

中位数和分位数没有简单的解析区间。`自举区间` 使用百分位自举：

1. 从 n 个观测中有放回重采样 n 个；
2. 计算统计量；
3. 重复 B 次；
4. 取 2.5% 和 97.5% 分位数。

报告：

- 下限/上限；
- 自举标准误；
- 迭代次数；
- 自举种子。

自举种子显式记录，结果可复现。

限制：

- n 很小时自举不稳定；
- 自举只描述模型内重复的抽样误差；
- 不修正模型结构错误。

---

## 6. 蒙特卡洛标准误

| 统计量 | MCSE |
| --- | --- |
| 比例 | \(\sqrt{p(1-p)/n}\) |
| 均值 | \(s/\sqrt{n}\) |
| 中位数 | 自举标准误 |
| 分位数 | 自举标准误 |

`汇总模拟().中位最终紧张度.standard_error` 是自举标准误，不是均值标准误；均值标准误在 `最终紧张度.standard_error`。

MCSE 随 n 增加而下降，但下降速度是 \(1/\sqrt{n}\)：把 MCSE 减半需要约 4 倍重复。

---

## 7. 样本量与稳定性

`运行稳定性分析` 在多个 n 下运行同一设计，报告：

- 每个 n 的模拟升级频率、均值、MCSE、相对 MCSE；
- 建议样本量。

建议样本量：

- 比例：\(n \approx p(1-p)/\text{MCSE}_{target}^2\)；
- 均值：\(n \approx (s/\text{MCSE}_{target})^2\)。

其中 \(p\) 和 \(s\) 来自初始点估计。

注意：

- 固定 1000 或 10000 次不自动充分；
- 低频结局需要更多重复，且区间仍然很宽；
- 建议样本量基于初始估计，不是保证；
- 如果 \(p=0\)，比例所需 n 无有限估计；应报告“未观察到”而不是“概率为零”。

---

## 8. 低频结局

如果模拟升级次数 < 10：

- 报告计数和频率；
- 报告 Wilson 区间；
- 明确警告区间很宽；
- 不把 0 次观察解释为“概率为零”；
- 考虑增加重复或报告计数上限。

低频不是模型错误，而是估计精度限制。

---

## 9. 结果报告模板

```text
Model: CrisisTrace model/v1
Scenario: cuban-1962
Parameter design: fixed at scenario values
Seed schedule: base + i × 104729 (simulation); base + 1,000,003 + i × 7919 (parameters)
Replications: n = 200

Simulated escalation frequency: 0.175
  Wilson 95%: [0.129, 0.234]
  MCSE: 0.027

Mean final tension: 59.85
  SD: 19.63
  MCSE: 1.39
  95% normal-approximation interval: [57.13, 62.57]

Interpretation: model-internal frequencies under the specified design and seeds.
Not a real-world probability or causal effect.
```

These numbers come from `results/monte_carlo_validation/` for the Cuban
scenario with the fixed design and base seed 20261030. They are illustrative
model-internal outputs, not empirical findings.

---

## 10. 明确不能声称的内容

1. 模拟频率不是现实概率。
2. 蒙特卡洛区间不是现实置信区间。
3. 自举区间不修正模型错误。
4. 固定 n 不自动充分。
5. 低频 0 次不是概率为零。
6. 参数分布不是经验后验。
7. 统计显著性不能替代因果识别。

---

## 11. 代码映射

| 功能 | 文件 |
| --- | --- |
| 描述统计/分位数 | `src/monte_carlo/statistics.js` |
| Wilson 区间 | `src/logic/statistics.js` |
| 自举 | `src/monte_carlo/statistics.js` |
| 汇总重复运行 | `src/monte_carlo/statistics.js` |
| 稳定性分析 | `src/monte_carlo/run.js` |
| 种子安排 | `src/monte_carlo/seeds.js` |

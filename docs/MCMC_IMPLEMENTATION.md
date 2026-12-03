# MCMC 实现与诊断

- 阶段：Phase 3.9 扩展
- 模块：`src/monte_carlo/mcmc.js`
- 状态：通用随机游走 Metropolis 引擎 + 合成验证；没有经验后验
- 核心边界：后验由研究者提供的对数后验定义；模拟频率不是后验

---

## 1. 实现内容

`运行MCMC` 是一个通用随机游走 Metropolis 引擎：

- 研究者提供 `logPosterior(theta, names)`，可以是不归一化的对数后验；
- 每个参数独立高斯提议；
- 多条链、burn-in、thinning；
- 确定性随机流；
- 诊断：接受率、Gelman–Rubin R-hat、有效样本量、后验均值/标准差/中位数/分位数、逐链轨迹摘要。

它不内置任何经验数据、似然或先验。没有 `logPosterior` 就不运行。

---

## 2. 输入

```js
运行MCMC({
  logPosterior: (theta, names) => number,
  initial: [0, 0],
  parameterNames: ['a', 'b'],
  proposalScale: [0.5, 0.5],
  chains: 4,
  iterations: 8000,
  burnIn: 2000,
  thin: 1,
  seed: 20261030,
});
```

要求：

- `logPosterior` 必须返回有限数；
- `initial` 的每个值必须是有限数；
- `proposalScale` 必须为正；
- `chains >= 1`；R-hat 需要 `chains >= 2`；
- 迭代次数、burn-in、thin 必须为正整数。

---

## 3. 提议与接受

对每个参数 \(j\)：

\[
\theta_j' = \theta_j + s_j \cdot \epsilon_j, \quad \epsilon_j \sim N(0,1).
\]

接受概率：

\[
\alpha = \min\left(1, \exp(\log p(\theta') - \log p(\theta))\right).
\]

这是对称随机游走 Metropolis；不是 Hamiltonian Monte Carlo，也不是自适应 MCMC。

---

## 4. 诊断

### 4.1 接受率

逐链报告。常见目标区间约 0.2–0.5，但这取决于维度与提议尺度；模块只在 `<0.05` 或 `>0.8` 时警告。

### 4.2 Gelman–Rubin R-hat

对每条链的保留样本计算 between-chain 与 within-chain 方差：

\[
\hat R = \sqrt{\frac{\hat V}{W}}.
\]

`R-hat > 1.1` 警告。少于 2 条链时返回 `null` 并警告。

### 4.3 有效样本量

使用自相关和初始正序列估计 ESS。ESS 小于 400 时警告。ESS 是近似诊断，不是严格证明。

### 4.4 后验摘要

- 均值；
- 标准差；
- 中位数；
- 2.5%/97.5% 分位数。

这些是**对研究者指定后验**的 MCMC 近似，不是现实因果效应。

---

## 5. 合成验证

测试使用明确标注的合成目标：

1. 一维标准正态 `log p(x) = -0.5x²`：后验均值≈0，标准差≈1；
2. 二维相关正态：均值 `[1,-2]`，协方差 `[[1,0.6],[0.6,2]]`；
3. 不同种子下摘要接近；
4. 缺失 `logPosterior`、非法初始值被拒绝；
5. 极端提议尺度产生警告但不崩溃。

这些测试证明采样器在已知合成目标上工作，**不是经验后验，也不是经验验证**。

参考结果（`results/advanced_validation/`，标准正态目标）：

- 后验均值约 `0.004`、`0.003`；标准差约 `1.04`、`0.96`；
- R-hat 约 `1.005`、`1.001`；ESS 约 `882`、`1027`；
- 接受率约 `0.76`，高于常见目标区间，模块会给出警告；
- 目标完全合成，不涉及经验数据。

---

## 6. 与可行性评估的关系

`评估MCMC可行性` 仍保留：

- 默认 `MCMC_NOT_REQUIRED`；
- 缺失条件按实际项生成原因；
- 返回 `feasibility: NOT_FEASIBLE` 或 `FEASIBLE_IN_PRINCIPLE`。

`运行MCMC` 是通用引擎；只有当研究者明确提供了数据、似然/对数后验、先验和识别论证时，才应把它用于研究。软件不会自动把模拟频率变成后验。

---

## 7. 明确不能声称的内容

1. 不能声称当前有真实案例的经验后验。
2. 不能声称 MCMC 输出是现实因果效应。
3. 不能声称模拟频率是后验概率。
4. 不能声称 R-hat/ESS 通过就等于模型正确。
5. 不能在没有似然/识别论证时使用 MCMC 结果做学术结论。
6. 不能把合成恢复测试写成经验验证。

---

## 8. 限制

- 只有随机游走 Metropolis；
- 没有自适应提议、HMC/NUTS、变分推断；
- 没有内置收敛的严格证明；
- 没有模型比较/边际似然；
- 没有经验数据、似然和先验；
- 没有外部方法学审查。

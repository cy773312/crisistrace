# MCMC 可行性评估

- 阶段：Phase 3.9
- 模块：`src/monte_carlo/mcmc.js`
- 结论：**MCMC Not Required**
- 状态：可行性评估 + 通用 Metropolis 引擎；没有经验后验

---

## 1. 结论

当前 CrisisTrace 不应引入 MCMC。

不是因为 MCMC 本身不重要，而是因为当前不具备 MCMC 所需的估计对象和统计条件：

1. 没有用于估计模型参数的真实经验数据集；
2. 没有定义从参数到观测数据的似然函数；
3. 行为体参数与模型结构不是从数据中识别的；
4. 没有可执行的后验预测检查或收敛诊断目标；
5. 引入 MCMC 会增加技术复杂度，但不产生可解释的估计对象。

因此，当前参数是**研究者设定的建模假设**，不是后验估计。

---

## 2. 判断条件

`评估MCMC可行性` 检查：

| 条件 | 当前状态 | 含义 |
| --- | --- | --- |
| `empirical_data` | false | 没有独立、可编码的经验观测数据 |
| `likelihood` | false | 没有从参数到数据的似然函数 |
| `identified_parameters` | false | 没有论证哪些参数可识别 |
| `priors` | false | 没有有理论依据的先验 |
| `posterior_validation` | false | 没有后验预测检查/收敛诊断计划 |

默认返回：

```json
{
  "schema": "crisistrace-mcmc-feasibility/v1",
  "status": "MCMC_NOT_REQUIRED",
  "feasibility": "NOT_FEASIBLE",
  "feasible_in_principle": false,
  "missing_conditions": ["empirical_data", "likelihood", "identified_parameters", "priors", "posterior_validation"]
}
```

`status` 是项目层面的研发决定；`feasibility` 表示当前统计条件是否满足。缺失条件的原因按实际缺失项生成，不会把“没有似然”误写成“没有数据”。

即使所有条件都为 true，也只返回 `FEASIBLE_IN_PRINCIPLE`，不自动实施 MCMC。

---

## 3. 为什么不能把模拟频率当后验

- 模拟频率是给定参数下的模型内重复比例；
- 后验是给定数据后参数的概率分布；
- 两者方向相反：\(P(\text{outcome}\mid\theta)\) vs \(P(\theta\mid\text{data})\)；
- 没有数据与似然，就没有后验。

因此：

> 不能把 `运行参数蒙特卡洛` 的输出称为“后验分布”或“贝叶斯估计”。

---

## 4. 未来进入 MCMC 的条件

只有在以下条件全部满足时，才考虑单独批准 MCMC 研发：

1. 有独立的、可编码的经验观测数据；
2. 明确哪些参数未知、哪些固定；
3. 写出与数据生成过程一致的似然函数；
4. 论证参数可识别性，或有理论依据的先验；
5. 预先指定后验验证、收敛诊断和敏感性分析；
6. 有明确的计算预算和复现计划；
7. 有外部方法学审查。

即使满足，也需要单独的研究设计与批准，不应为了提高论文技术复杂度而引入。

---

## 4.1 通用 MCMC 引擎

Phase 3.9 扩展实现了 `运行MCMC`：一个通用随机游走 Metropolis 引擎，要求研究者提供 `logPosterior`、初始值和提议尺度。它提供接受率、R-hat、ESS 和后验摘要，但**不内置经验数据、似然或先验**。

合成验证仅用于检查采样器在已知正态目标上的行为，不是经验后验。详见 `docs/MCMC_IMPLEMENTATION.md`。

---

## 5. 当前替代方案

如果研究目标是“参数不确定性下的模型内稳健性”，使用：

- `运行参数蒙特卡洛`；
- `运行不确定性分解`；
- `运行局部敏感性`；
- `运行Morris筛选`；
- `评估Sobol适用性`（仅评估）。

这些方法回答的是模型内条件问题，不是后验估计。

---

## 6. 明确不能声称的内容

1. 不能声称当前有贝叶斯参数估计。
2. 不能声称模拟频率是后验概率。
3. 不能声称参数分布是经验后验。
4. 不能声称 MCMC 已实现。
5. 不能为了技术复杂度引入没有估计对象的 MCMC。

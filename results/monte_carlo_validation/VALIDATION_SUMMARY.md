# Monte Carlo Validation Summary

- Scenario: cuban-1962
- Base seed: 20261030
- Generated: 2026-12-02T14:49:19.738Z

> All values are model-internal under the specified parameter design and seed schedule. They are not real-world probabilities or causal effects.

## Runs

| Design | n | Simulated escalation | Mean final tension | MCSE | Wall time (ms) |
| --- | ---: | ---: | ---: | ---: | ---: |
| fixed | 200 | 0.175 | 59.85 | 1.39 | 94.94 |
| uniform | 200 | 0.145 | 52.81 | 1.55 | 84.78 |
| truncated_normal | 200 | 0.195 | 60.49 | 1.41 | 81.1 |

## Uncertainty decomposition

| Component | Mean final tension | SD | MCSE |
| --- | ---: | ---: | ---: |
| 模型内 | 59.85 | 19.63 | 1.39 |
| 参数 | 33.45 | 11.07 | 0.78 |
| 总 | 60.49 | 19.92 | 1.41 |

Descriptive comparison only; not an additive variance decomposition.

## Stability

| n | Simulated escalation | MCSE | Mean final tension | MCSE |
| ---: | ---: | ---: | ---: | ---: |
| 50 | 0.140 | 0.049 | 57.64 | 2.78 |
| 100 | 0.170 | 0.038 | 58.10 | 1.90 |
| 200 | 0.195 | 0.028 | 60.49 | 1.41 |
| 400 | 0.190 | 0.020 | 60.66 | 0.98 |

Recommendation: {"目标相对MCSE":0.1,"比例所需n":615,"均值所需n":12,"说明":"建议样本量基于初始点的比例/标准差估计，并假设目标 MCSE 是绝对或相对精度。它不保证低频结局的区间足够窄。"}

## Local sensitivity (top 8)

| Rank | Parameter | Direction | Metric delta | Paired MCSE | Standardized effect |
| ---: | --- | ---: | ---: | ---: | ---: |
| 1 | ussr:风险容忍 | 1 | 4.227 | 1.027 | 42.27 |
| 2 | us:风险容忍 | -1 | -2.689 | 0.717 | 26.89 |
| 3 | ussr:风险容忍 | -1 | -2.470 | 0.651 | 24.70 |
| 4 | us:风险容忍 | 1 | 2.122 | 0.583 | 21.22 |
| 5 | ussr:决心 | 1 | 1.365 | 0.588 | 13.65 |
| 6 | us:初始信任 | 1 | -1.333 | 0.595 | -13.33 |
| 7 | us:决心 | -1 | -1.209 | 0.589 | 12.09 |
| 8 | ussr:决心 | -1 | -0.973 | 0.383 | 9.73 |

## Morris screening

| Rank | Parameter | mu_star | sigma |
| ---: | --- | ---: | ---: |
| 1 | actor:ussr:风险容忍 | 30.733 | 26.920 |
| 2 | actor:ussr:决心 | 14.439 | 17.420 |
| 3 | actor:us:风险容忍 | 12.381 | 17.836 |
| 4 | actor:cuba:决心 | 7.227 | 12.566 |
| 5 | actor:us:决心 | 2.451 | 3.798 |

## Method feasibility

- Sobol: **FEASIBLE_IN_PRINCIPLE**; required runs 6144; reasons: 固定模拟种子/CRN 只是必要条件，不是充分条件；Sobol 指数条件于该随机流，随机模型的期望输出通常需要重复平均或随机敏感性设计。
- MCMC: **MCMC_NOT_REQUIRED**; 当前不具备 MCMC 的估计对象与统计条件；不实施 MCMC。模拟频率仍只是模型内频率。

## Old implementation audit

- Perturbation: 每个参数独立抽取标准正态，乘以抖动后硬截断到边界。严格说不是截断正态密度：钳制会在边界产生点质量。
- Independence: 参数之间独立抽取；没有相关结构或联合分布。
- Repetitions: 默认 200，限制 10–2000。
- Limits: 正态抽样后硬截断不是严格的截断正态。 参数独立假设未显式声明。 没有参数之间的理论相关结构。 没有蒙特卡洛标准误（均值）或自举区间（中位数/分位数）。 没有区分模型内随机性、参数不确定性、结构不确定性和 MC 误差。 局部敏感性没有尺度标准化，不能解释为全局变量重要性。 模拟频率只应表述为模型内频率。

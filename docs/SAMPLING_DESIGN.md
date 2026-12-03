# 参数抽样设计

- 阶段：Phase 3.9
- 模块：`src/monte_carlo/design.js`、`src/monte_carlo/distributions.js`
- 状态：实现与测试完成
- 核心边界：参数分布是研究者设定，不是经验后验

---

## 1. 设计对象

```js
{
  schema: 'crisistrace-sampling-design/v1',
  design_id: 'design-...',
  description: '...',
  sampling_strategy: 'random' | 'lhs',
  independence_assumption: 'assumed_independent' | 'joint_distribution' | null,
  independence_rationale: '...',
  parameters: [
    {
      actor_id: 'us',
      scope: 'actor',
      name: '决心',
      distribution: 'fixed' | 'uniform' | 'truncated_normal' | 'beta',
      fixed_value: 0.82,
      lower: 0,
      upper: 1,
      mean: 0.82,
      sd: 0.1,
      alpha: 2,
      beta: 5,
    },
  ],
  joint_distribution: null | {
    type: 'discrete',
    scenarios: [
      {
        scenario_id: 'low',
        label: 'Low resolve',
        weight: 0.5,
        values: [
          { actor_id: 'us', scope: 'actor', name: '决心', value: 0.4 },
        ],
      },
    ],
  },
}
```

---

## 2. 分布

### 2.1 固定 `fixed`

参数取场景当前值，不引入参数不确定性。

用途：

- 只研究模型内部随机性；
- 局部敏感性的基准；
- 结构情景比较的默认参数。

### 2.2 均匀 `uniform`

在 `[lower, upper]` 上独立均匀抽样。

要求：

- 有限边界；
- `upper > lower`。

均匀分布不表示“无知”或“客观先验”；它是研究者的建模选择。

### 2.3 截断正态 `truncated_normal`

在 `[lower, upper]` 上按正态密度截断抽样，使用逆 CDF：

\[
X = \mu + \sigma \Phi^{-1}\left(\Phi(a) + U(\Phi(b)-\Phi(a))\right),
\quad a=\frac{lower-\mu}{\sigma},\ b=\frac{upper-\mu}{\sigma}.
\]

特点：

- 不在边界产生点质量；
- 需要 `sd > 0`；
- `mean` 必须在边界内；
- `lower/upper` 可为 ±Infinity。

旧实现的“正态后硬截断”不是这个分布；它在边界产生点质量。

### 2.4 缩放 Beta `beta`

先抽取 `B ~ Beta(alpha, beta)`，再线性映射到 `[lower, upper]`：

\[
X = lower + (upper-lower)B.
\]

要求：

- `alpha > 0`，`beta > 0`；
- 若 `[lower, upper] ≠ [0,1]`，这是缩放 Beta，不是截断 Beta；模块会警告。

Beta 抽样使用 Marsaglia–Tsang Gamma 抽样；结果可复现。

### 2.5 离散联合 `joint_distribution.type = 'discrete'`

联合分布用若干离散情景表示，每个情景给出完整的参数向量和权重。它不是单参数分布；`distribution: 'discrete_joint'` 会被验证拒绝，必须使用 `joint_distribution`。

```js
joint_distribution: {
  type: 'discrete',
  scenarios: [
    { weight: 0.4, values: [{ actor_id: 'us', name: '决心', value: 0.4 }, ...] },
    { weight: 0.6, values: [{ actor_id: 'us', name: '决心', value: 0.8 }, ...] },
  ],
}
```

规则：

- 权重之和必须为 1；
- 每个情景必须覆盖设计中的所有参数；
- 所有值必须在参数边界内；
- 采样时按权重抽取一个情景，而不是逐参数独立抽样。

这是当前版本表达参数相关性的主要方式。连续相关分布（如高斯 copula）未实现。

---

## 3. 独立性与相关性

多个非固定参数时，必须显式选择：

1. `independence_assumption: 'assumed_independent'`，并提供 `independence_rationale`；
2. `joint_distribution`（离散联合情景）；
3. `correlation`（高斯 Copula），并声明 `independence_assumption: 'gaussian_copula'`。

未声明时验证失败，不会默认所有参数独立。

理由：

- 行为体参数在理论上可能相关（例如决心与风险容忍）；
- 独立抽样会把相关结构错误地压成独立边际；
- 如果研究者没有依据声明独立，应使用联合情景、Copula 或固定参数。

### 3.2 高斯 Copula

```js
correlation: {
  matrix: [[1, 0.6], [0.6, 1]],
  labels: ['actor:us:决心', 'actor:us:风险容忍'], // 可选
  rationale: '研究者说明相关结构的理论/经验依据',
}
```

- 相关矩阵必须对称、对角为 1、元素在 [-1,1]、正定；
- 只支持连续边缘：uniform、truncated_normal、beta；
- 固定参数不参与相关结构，按其 `fixed_value` 应用；
- 当前不支持 LHS + Copula；
- 边缘相关通过高斯 Copula 的秩相关实现，不是线性相关保证；
- 相关矩阵是研究者设定，不是经验估计。

---

## 3.1 严格校验

- 显式 `null`/空字符串/布尔值不会被当作 0；固定分布缺少 `fixed_value`、截断正态缺少 `mean` 会被拒绝。
- 未知参数名会被拒绝；当前只支持行为体的五个参数和场景的四个参数。
- 重复参数键会被拒绝。
- 显式 `parameters: []` 会被拒绝，不会回退到默认参数清单。
- 联合情景的负权重、缺失权重、`null` 数值会被拒绝。
- 单参数 `distribution: 'discrete_joint'` 会被拒绝；联合分布必须使用 `joint_distribution`。

---

## 4. 边界与截断

- 均匀/截断正态/Beta 都使用显式边界；
- 截断正态通过逆 CDF 处理边界，不产生点质量；
- 缩放 Beta 的边界是线性映射范围；
- 固定值必须在边界内；
- 应用参数值时保留 6 位小数，保证记录可读且可复现。

边界不是“自然范围”的自动发现；它由研究者设定。

---

## 5. 抽样策略

### 5.1 独立随机 `random`

每个重复独立抽取参数。随机流按 `基础种子 + 1,000,003 + i × 7919` 派生；参数流与模拟流使用不相交种子域。

### 5.2 拉丁超立方 `lhs`

对每个参数把 `[0,1]` 分成 n 层，每层抽一个点，再独立打乱各参数的层顺序。

优点：

- 每个参数的边际覆盖更均匀；
- 适合独立参数。

限制：

- 支持均匀、截断正态、Beta 的逆变换；
- 不支持离散联合分布或高斯 Copula；
- LHS 本身不是敏感性分析方法，只是抽样策略。

---

## 6. 种子

| 流 | 公式 |
| --- | --- |
| 参数随机流 | `基础种子 + 1,000,003 + i × 7919` |
| 模拟随机流 | `基础种子 + i × 104729` |
| LHS 矩阵 | 从 `基础种子 + 1,000,003` 派生一条参数流 |
| 自举 | 默认 20261030，可显式设置 |

重复之间是确定性种子序列，不是从现实总体随机抽样。

---

## 7. 构造器

```js
构建固定设计(场景)
构建均匀设计(场景, 参数列表?, { 独立性声明/理由 })
构建截断正态设计(场景, 参数列表, { 独立性声明/理由 })
构建Legacy抖动设计(场景, 抖动) // 旧实现近似，不是逐位等价
```

`构建Legacy抖动设计` 的映射：

- 决心/风险容忍/初始信任：`sd = jitter`；
- 能力：`sd = 0.5 × jitter`；
- 立场：`sd = 30 × jitter`；
- 边界：`[0,1]` 或 `[0,100]`。

它使用截断正态，因此与旧实现的“正态后硬截断”不逐位相同。

---

## 8. 示例

### 8.1 均匀参数不确定性

```js
const 设计 = 构建均匀设计(场景, [
  { actor_id: 'us', scope: 'actor', name: '决心', lower: 0, upper: 1 },
  { actor_id: 'ussr', scope: 'actor', name: '决心', lower: 0, upper: 1 },
], {
  independence_rationale: '两个行为体的决心被视为独立建模假设，仅用于教学示例。',
});
```

### 8.2 截断正态

```js
const 设计 = 构建截断正态设计(场景, [
  { actor_id: 'us', name: '决心', sd: 0.1 },
  { actor_id: 'us', name: '风险容忍', sd: 0.1 },
], {
  independence_rationale: '教学示例：两个参数被视为独立。',
});
```

### 8.3 联合情景

```js
const 设计 = {
  parameters: [
    { actor_id: 'us', name: '决心', lower: 0, upper: 1 },
    { actor_id: 'us', name: '风险容忍', lower: 0, upper: 1 },
  ],
  joint_distribution: {
    type: 'discrete',
    scenarios: [
      { weight: 0.5, values: [
        { actor_id: 'us', name: '决心', value: 0.4 },
        { actor_id: 'us', name: '风险容忍', value: 0.3 },
      ] },
      { weight: 0.5, values: [
        { actor_id: 'us', name: '决心', value: 0.8 },
        { actor_id: 'us', name: '风险容忍', value: 0.6 },
      ] },
    ],
  },
};
```

---

## 9. 限制

- 参数分布是研究者设定，未经验校准；
- 连续相关结构未实现；
- Beta 的 LHS 逆变换未实现；
- 没有参数分布的先验预测检查；
- 没有外部统计审查。

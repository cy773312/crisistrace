# 干预协议

- 阶段：Phase 3.8
- 模块：`src/counterfactual/intervention.js`、`src/counterfactual/branch.js`
- Schema：`schemas/intervention.schema.json`
- 状态：实现与计算验证完成；外部方法学审查未完成

---

## 1. 原则

1. 干预由研究者手动指定；系统不自动选择变量、不自动生成理论理由。
2. 干预必须引用一个具体的基线运行。
3. 干预必须声明类型、时点、目标、原值、修改值、持续方式和理论理由。
4. 原值必须与基线可审计状态一致；不一致时阻断。
5. 干预前轨迹必须与基线逐位一致；不一致时阻断比较。
6. 干预后只允许目标变量被设置；其他变量按模型规则演化。
7. 不同类型的干预结果不能合并为一个“效应”。
8. 模型内差值不是现实因果效应。

---

## 2. 结构

```json
{
  "schema": "crisistrace-intervention/v1",
  "intervention_id": "cf-...",
  "baseline_run_id": "baseline-cuban-1962-22-...",
  "intervention_type": "ACTION",
  "application_stage": "ROUND_START",
  "intervention_round": 4,
  "intervention_duration": 1,
  "intervention_mode": "one_shot",
  "changes": [
    {
      "target": {
        "actor_id": "ussr",
        "variable": "行动",
        "opponent_id": null,
        "path": "行动"
      },
      "original_value": "full",
      "modified_value": "concede",
      "original_value_source": "baseline.round.action"
    }
  ],
  "affected_variables": [
    {
      "actor_id": "ussr",
      "variable": "行动",
      "opponent_id": null,
      "path": "行动"
    }
  ],
  "preserved_conditions": [
    "未列出的行为体参数、行动集和模型方程保持不变。",
    "干预后信念、信任、紧张度和行动按模型规则继续演化。"
  ],
  "theoretical_justification": "研究者手动填写的理论理由。",
  "researcher_note": "",
  "composite": false,
  "source": "RESEARCHER"
}
```

---

## 3. 字段

| 字段 | 必填 | 说明 |
| --- | --- | --- |
| `schema` | 是 | 固定为 `crisistrace-intervention/v1` |
| `intervention_id` | 是 | 稳定标识；缺失时由内容哈希生成 |
| `baseline_run_id` | 是 | 必须与当前基线一致 |
| `intervention_type` | 是 | 五种类型之一 |
| `application_stage` | 是 | `BEFORE_RUN` 或 `ROUND_START` |
| `intervention_round` | 是 | 初始参数固定为 1；其他类型为 1–运行长度 |
| `intervention_duration` | 是（可为 null） | 持续回合数；null 表示直到结束 |
| `intervention_mode` | 是 | `one_shot` 或 `sustained` |
| `changes` | 是 | 至少一项；每项含 target、original_value、modified_value |
| `affected_variables` | 是 | 由 changes 派生，便于审计 |
| `preserved_conditions` | 是（可为空数组） | 研究者声明的保持条件 |
| `theoretical_justification` | 是 | 非空字符串；不得由系统生成 |
| `composite` | 是 | changes 多于一项时为 true |
| `source` | 是 | 固定为 `RESEARCHER` |

---

## 4. 类型规则

### 4.1 初始参数干预 `INITIAL_PARAMETER`

应用阶段：推演开始前。

支持变量：

- 行为体：`决心`、`风险容忍`、`初始信任`、`能力`、`立场`；
- 场景：`温度`、`学习率`、`初始紧张度`、`初始合作度`、`最大回合`。

规则：

- `intervention_round` 必须为 1；
- `intervention_duration` 为 null；
- 修改写入场景副本，不污染原场景；
- 修改 `最大回合` 会改变运行长度，比较时必须截断到共同回合。

### 4.2 动态状态干预 `DYNAMIC_STATE`

应用阶段：指定回合开始时。

支持变量：

- 行为体：`信任`、`立场值`、`累计效用`、`信念矩阵.alpha`、`信念矩阵.beta`；
- 全局：`紧张度`。

规则：

- 信念变量必须提供 `opponent_id`；
- 需要基线第 \(r-1\) 回合末的完整状态快照；
- 默认 `one_shot`；`sustained` 会在窗口内每回合重新设置目标值；
- 只设置目标变量；非目标变量不被写入。

### 4.3 行动干预 `ACTION`

应用阶段：指定回合决策时。

规则：

- 目标行为体必须存在；
- 修改值必须是场景行动集内的行动键；
- 引擎先完成一次正常抽样，再覆盖行动；随机数消耗数量不变；
- 默认 `one_shot`；`sustained` 在窗口内每回合强制该行动；
- 若强制行动与基线行动相同，会产生“未改变行动路径”的警告。

### 4.4 信息干预 `INFORMATION`

应用阶段：指定回合开始时。

支持值：

- `完全信息`
- `能力不完全信息`

规则：

- 不指定 `actor_id`；
- 只改变 `计算上下文` 的信息模式；
- 不是贝叶斯博弈或不完全信息均衡。

### 4.5 规则干预 `RULE`

应用阶段：指定回合开始时。

支持变量：

- `温度`（0.05–1.5）
- `学习率`（0–0.5）

规则：

- 只改变有效参数时间线，不改变方程结构；
- 不指定 `actor_id`；
- 不能声称“发现新的因果机制”。

---

## 5. 原值

原值来源：

| 类型 | 来源 |
| --- | --- |
| `INITIAL_PARAMETER` | 基线场景快照中的行为体参数或场景参数 |
| `DYNAMIC_STATE` | 基线第 \(r-1\) 回合末的完整状态快照 |
| `ACTION` | 基线第 \(r\) 回合该行为体的行动 |
| `INFORMATION` | 基线参数中的信息模式 |
| `RULE` | 基线参数中的温度或学习率 |

规则：

- 若研究者未填原值，系统从基线补全，并给出警告；
- 若研究者填写的原值与基线不一致，阻断；
- 原值来源写入 `original_value_source`，便于审计。

---

## 6. 持续时间与模式

| 类型 | 默认模式 | 默认持续 |
| --- | --- | --- |
| `INITIAL_PARAMETER` | `one_shot` | 整个运行（null） |
| `DYNAMIC_STATE` | `one_shot` | 1 回合 |
| `ACTION` | `one_shot` | 1 回合 |
| `INFORMATION` | `sustained` | 直到结束 |
| `RULE` | `sustained` | 直到结束 |

`one_shot`：只在干预回合应用一次，之后目标变量按模型规则演化。

`sustained`：在窗口内每回合开始时重新设置目标值。只有目标变量被固定；其他变量继续演化。

**不能把 sustained 理解为“冻结所有后续状态”。**

---

## 7. 复合干预

当 `changes` 多于一项时：

- `composite: true`；
- 警告“不能把结果归因于其中某一个变量”；
- 不能把复合干预的差值与单变量干预的差值直接合并；
- 不能声称各变量的效应可加。

当前不实现交互效应分解、Shapley 分解或结构方程分解。

---

## 8. 验证流程

1. 规范化输入；
2. 检查类型、目标、范围、回合、持续时间；
3. 检查理论理由非空；
4. 从基线补全原值；
5. 比对研究者提供的原值；
6. 检查基线标识一致；
7. 编译为引擎扩展干预；
8. 运行分支；
9. 比较干预前快照指纹；
10. 核对干预应用记录；
11. 只有全部通过才报告比较指标。

---

## 9. 验证清单

- [ ] 干预类型与目标变量匹配；
- [ ] 行为体存在；
- [ ] 行动在行动集内；
- [ ] 数值在允许范围内；
- [ ] 原值与基线一致；
- [ ] `theoretical_justification` 非空；
- [ ] `baseline_run_id` 一致；
- [ ] 干预回合在基线长度内；
- [ ] 干预前快照逐位一致；
- [ ] 应用记录原值/新值一致；
- [ ] 复合干预已标记；
- [ ] 结果解释为模型内差异。

---

## 10. 示例（教学用途）

### 10.1 行动干预

```js
{
  intervention_type: 'ACTION',
  intervention_round: 4,
  intervention_mode: 'one_shot',
  changes: [
    { target: { actor_id: 'ussr', variable: '行动' }, modified_value: 'concede' },
  ],
  theoretical_justification: '教学示例：研究者设定的反事实条件。',
}
```

### 10.2 动态状态干预

```js
{
  intervention_type: 'DYNAMIC_STATE',
  intervention_round: 3,
  intervention_mode: 'one_shot',
  changes: [
    { target: { actor_id: 'us', variable: '信任' }, modified_value: 0.8 },
  ],
  theoretical_justification: '教学示例：提高行为体对对手的信任。',
}
```

### 10.3 初始参数干预

```js
{
  intervention_type: 'INITIAL_PARAMETER',
  intervention_round: 1,
  changes: [
    { target: { actor_id: 'us', variable: '决心' }, modified_value: 0.5 },
  ],
  theoretical_justification: '教学示例：降低行为体决心。',
}
```

---

## 11. 限制

- 不支持改变模型结构；
- 不支持改变行为体数量、行动集或调度；
- 不支持未列出的变量；
- 不支持交互效应分解；
- 不评估干预的现实可行性；
- 不验证理论理由的质量；
- 不把模型内差异解释为现实因果效应。

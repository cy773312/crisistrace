# EVENT SCHEMA — CrisisTrace

- 版本：1.0（2026-12-02）
- 阶段：Phase 3.5
- 范围：`src/tracing/`、`schemas/event.schema.json`、`schemas/run.schema.json`
- 结论：每次推演可生成一组**确定性、可查询、可校验**的事件；事件记录不改变模型数值行为。

---

## 1. 设计原则

1. **事件是计算记录，不是因果声明**：事件关系只表示时间先后、计算依赖、规则触发、数据依赖或研究者标注。
2. **确定性 ID**：`event_id = run_id + 递增序号`，不使用墙钟时间。
3. **紧凑**：不保存整段场景快照；`pre_state`/`post_state` 只保存必要的信任/敌意/紧张度摘要。
4. **可关闭**：`运行推演(..., { 追踪: false })` 关闭事件；蒙特卡洛内部强制关闭。
5. **默认开启**：普通单次推演默认记录事件；记录体积与性能见 §8。

---

## 2. 事件字段

| 字段 | 类型 | 必填 | 含义 |
| --- | --- | --- | --- |
| `event_id` | string | 是 | 运行内唯一，`run_id:000001` |
| `run_id` | string | 是 | 实验/运行标识，等于 `记录id` |
| `scenario_id` | string | 是 | 场景 ID |
| `model_version` | string | 是 | 模型版本，当前 `crisistrace-model/v1` |
| `sequence` | integer | 是 | 单调递增序号 |
| `round` | integer/null | 是 | 回合；终止事件使用最后一回合 |
| `event_type` | enum | 是 | 九类事件之一 |
| `provenance_type` | enum | 是 | 六类溯源类型之一 |
| `actor_id` | string/null | 否 | 相关行为体 |
| `target_id` | string/null | 否 | 目标；当前广播行动为 null |
| `action` | string/null | 否 | 行动 key |
| `pre_state` | object/null | 否 | 事件前状态摘要 |
| `post_state` | object/null | 否 | 事件后状态摘要 |
| `observations` | object/null | 否 | 观察/输入/互动摘要 |
| `decision_rule_id` | string/null | 否 | 决策规则标识 |
| `decision_inputs` | object/null | 否 | 决策输入（上下文、参数、行为体属性） |
| `decision_scores` | array/null | 否 | 候选行动、效用、概率 |
| `random_draws` | object/null | 否 | 种子、Gumbel 噪声、选中索引 |
| `triggering_conditions` | object/null | 否 | 规则触发条件 |
| `parent_event_ids` | string[] | 否 | 直接父事件（计算/数据依赖） |
| `related_event_ids` | string[] | 否 | 相关事件（时间/规则/数据） |
| `state_delta` | object/null | 否 | 数值状态变化 |
| `provenance_type` | enum | 是 | 见 §4 |

JSON Schema：`schemas/event.schema.json`；运行级封装：`schemas/run.schema.json`。

---

## 3. 事件类型

| 类型 | 触发时机 | 记录内容 |
| --- | --- | --- |
| `Observation` | 每行为体每回合计算上下文后 | 威胁、能力观察、上轮合作、对手信任、信息模式 |
| `Decision` | 计算候选效用与 softmax 后 | 规则 ID、输入、候选分数/概率、Gumbel 抽样、选中索引 |
| `Action` | 选定行动后 | 行动、广播标记、选择概率、干预标记 |
| `Intervention` | 研究者强制行动时 | 来源、原抽样索引/概率 |
| `BeliefUpdate` | 回合末更新 Beta/信任后 | 更新前/后信任与敌意、学习率、模式 |
| `Environmental` | 紧张度计算后 | 攻击性统计、紧张度 pre/post/delta、共振阈值 |
| `Interaction` | 识别到互动事件时 | 互动类型（共振升级/共同克制等） |
| `StateTransition` | 回合末汇总 | 紧张度、行为体信念/信任快照、父/关联事件 |
| `Termination` | 推演结束 | 原因、回合数、结局、最终紧张度 |

---

## 4. 溯源类型

| 值 | 含义 | 不能解释为 |
| --- | --- | --- |
| `observed` | 行为体观察到的信息 | 客观真实状态 |
| `computed` | 计算得到的值 | 经验测量 |
| `rule_triggered` | 规则触发 | 因果机制 |
| `data_dependency` | 数据依赖（如行动→信念） | 因果识别 |
| `time_order` | 时间先后 | 因果先后 |
| `researcher_annotation` | 研究者干预/标注 | 模型自动决策 |

---

## 5. 示例：Decision 事件（节选）

```json
{
  "event_id": "sim-cuban-1962-22:000002",
  "run_id": "sim-cuban-1962-22",
  "scenario_id": "cuban-1962",
  "model_version": "crisistrace-model/v1",
  "sequence": 2,
  "round": 1,
  "event_type": "Decision",
  "provenance_type": "computed",
  "actor_id": "us",
  "decision_rule_id": "rule:weighted-score-softmax/v1",
  "decision_inputs": {
    "上下文": { "威胁": 0.56, "平均对手能力": 0.55, "信息模式": "完全信息" },
    "温度": 0.3,
    "信念更新模式": "分数伪计数",
    "信任模式": "标量"
  },
  "decision_scores": [
    { "action": "signal", "utility": 0.7334, "probability": 0.2189 }
  ],
  "random_draws": { "种子": 22, "selected_index": 2 }
}
```

---

## 6. 运行级封装

`src/tracing/runTrace.js` 的 `构建运行追踪(记录)` 输出：

```json
{
  "schema": "crisistrace-trace/v1",
  "run_id": "sim-cuban-1962-22",
  "scenario_id": "cuban-1962",
  "model_version": "crisistrace-model/v1",
  "seed": 22,
  "parameters": {},
  "information_structure": {},
  "scheduler": {},
  "outcome": {},
  "event_count": 151,
  "events": []
}
```

---

## 7. 记录规模

古巴导弹危机（3 行为体、10 回合、seed 22）：

| 项 | 值 |
| --- | ---: |
| 事件数 | 151 |
| Observation / Decision / Action | 30 / 30 / 30 |
| BeliefUpdate / Environmental / StateTransition | 30 / 10 / 10 |
| Interaction / Termination | 10 / 1 |
| JSON 字节数 | 约 131 KB |

这是**实测**，不是所有场景的保证；行为体/回合增加时线性增长。

---

## 8. 性能与权衡

微基准（同一台机器、20 次运行、Node）：

| 模式 | 平均时间 | 事件数 | 事件字节 |
| --- | ---: | ---: | ---: |
| `追踪:false` | 0.69 ms/run | 0 | 2 |
| `追踪:true` | 0.56 ms/run | 151 | 131,714 |

时间差在测量噪声内；**不能**据此声称追踪提升性能。可确认的是：追踪没有造成明显数量级减速；记录体积是主要代价。

关闭追踪：

```js
运行推演(场景, { 种子: 22, 追踪: false })
```

蒙特卡洛内部自动关闭。

---

## 9. 与外部标准的关系

- 借鉴 W3C PROV-DM 的实体/活动/来源区分；
- 借鉴 XES 的“事件有属性、按运行组织”思路；
- 不兼容 PROV-O/XES 序列化；
- 不是过程挖掘、不是因果推断、不是 LLM 解释。

详见 `docs/TRACING_RELATED_WORK.md`。

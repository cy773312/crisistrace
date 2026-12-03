# PROVENANCE MODEL — CrisisTrace

- 版本：1.0（2026-12-02）
- 阶段：Phase 3.5
- 范围：`src/tracing/eventTypes.js`、`src/tracing/runTrace.js`、`src/tracing/integrity.js`
- 结论：CrisisTrace 记录**运行级计算溯源**：模型版本、种子、参数、信息结构、调度与事件顺序；事件关系是计算/时间/数据/规则关系，不是现实因果。

---

## 1. 溯源层级

```text
研究问题 / 场景
  └─ run_id（记录id：场景 + 种子 [+ 干预]）
       ├─ model_version
       ├─ seed
       ├─ parameters（温度、学习率、信息模式、信念/信任模式、结局阈值）
       ├─ information_structure
       ├─ scheduler
       └─ events[]（按 sequence 排序）
            ├─ event_id
            ├─ round / actor_id / action
            ├─ pre_state / post_state / state_delta
            ├─ decision_rule_id / decision_inputs / decision_scores
            ├─ random_draws
            └─ parent_event_ids / related_event_ids
```

`run_id` 等于推演记录的 `记录id`：

- 无干预：`sim-<scenario>-<seed>`；
- 有干预：`sim-<scenario>-<seed>-cf-<round>-<actor>-<action>`。

同场景、同参数、同种子 → 同 `run_id`、同事件顺序、同事件内容（同版本/同引擎）。跨浏览器/跨版本未证明。

---

## 2. 运行级字段

| 字段 | 来源 | 作用 |
| --- | --- | --- |
| `model_version` | 常量 `crisistrace-model/v1` | 区分模型规则版本 |
| `seed` | 运行选项/默认 | 随机流起点 |
| `parameters` | 规范化后的参数 | 温度、学习率、初始值、模式、阈值 |
| `information_structure` | 信息模式 | 完全/能力不完全信息 |
| `scheduler` | `构建调度信息` | 同步决策、回合末更新、顺序 |
| `outcome` | `判定结局` | 标签、最终/峰值紧张度 |
| `events` | 追踪器 | 有序事件列表 |

---

## 3. 关系类型

### 3.1 `parent_event_ids`

表示**直接计算/数据依赖**，例如：

- Decision 的父事件是同一行为体的 Observation；
- Action 的父事件是 Decision（以及 Intervention，如果有）；
- BeliefUpdate 的父事件是本轮 Action 事件；
- StateTransition 的父事件是 Environmental + BeliefUpdate 事件；
- Termination 的父事件是最后一个 StateTransition。

父关系**不**表示现实因果，只表示“该事件的计算输入来自哪些事件”。

### 3.2 `related_event_ids`

表示**相关但非直接父级**的事件，例如：

- Action 与 Intervention 互相关联；
- Interaction 与 Actions 关联；
- StateTransition 与 Interaction/Actions 关联。

### 3.3 `provenance_type`

| 值 | 用于 | 边界 |
| --- | --- | --- |
| `observed` | Observation | 行为体主观可见信息，不是客观全知 |
| `computed` | Decision、StateTransition | 计算值，不是经验测量 |
| `rule_triggered` | Action、Environmental、Interaction、Termination | 规则触发，不是因果机制 |
| `data_dependency` | BeliefUpdate | 数据依赖，不是因果识别 |
| `time_order` | 预留 | 时间先后，不是因果先后 |
| `researcher_annotation` | Intervention | 研究者行为，不是模型自动决策 |

### 3.4 关系语义表

| 关系 | 语义 | 不能声称 |
| --- | --- | --- |
| 父事件 | 计算/数据依赖 | 现实因果 |
| 关联事件 | 同回合相关 | 因果链 |
| 时间顺序 | 事件先后 | 因果先后 |
| 规则触发 | 模型规则执行 | 理论机制被验证 |
| 研究者标注 | 人的干预/标注 | 模型自动判断 |

---

## 4. 一条可追溯链（示例）

```text
Observation (us, round 1)
  └─ Decision (us, round 1)
       └─ Action (us, signal)
            ├─ BeliefUpdate (ussr about us)
            ├─ BeliefUpdate (cuba about us)
            └─ Environmental (tension)
                 └─ StateTransition (round 1)
                      └─ ... → Termination
```

解释一个行动时，`解释行动` 返回：

- Observation（行为体看到什么）；
- Decision（规则、输入、候选分数、随机抽样）；
- Action（实际执行）；
- 相关 BeliefUpdate（谁更新了对谁的信念）；
- 相关 StateTransition（回合末状态）；
- Intervention（如果有）。

这些字段全部来自事件本身；不调用语言模型。

---

## 5. 复现与污染

### 5.1 复现

- 同场景/参数/种子 → 同 `run_id` 与事件；
- 事件 ID 不含墙钟时间；
- `sequence` 单调递增；
- 运行级 schema 记录参数与模式。

### 5.2 污染检测

`校验轨迹` 检查：

- 所有事件同一 `run_id`；
- `event_id` 唯一；
- 父/关联事件存在；
- `sequence` 递增；
- `state_delta` 与 pre/post 数值一致；
- 紧张度序列连续；
- 预期行为体的关键事件齐全；
- 干预标记与预期一致。

---

## 6. 不能声称

- 事件链是现实世界的因果链；
- 父事件是因果识别；
- 运行级溯源等于完整研究溯源（未记录建模者的桌面工具/数据版本）；
- 与 PROV-DM/XES 完全兼容；
- 事件记录自动提高解释质量或性能；
- 语言模型参与了事件解释。

---

## 7. 相关文档

- 字段与示例：`docs/EVENT_SCHEMA.md`
- 相关工作：`docs/TRACING_RELATED_WORK.md`
- 查询：`docs/TRACE_QUERY_GUIDE.md`
- 完整性报告：`review/TRACE_INTEGRITY_REPORT.md`

# MECHANISM MATCHING ALGORITHM — CrisisTrace

- 版本：1.0（2026-12-02）
- 阶段：Phase 3.6
- 代码：`src/mechanisms/eventChain.js`、`rules.js`、`matcher.js`、`compare.js`
- 性质：确定性、可解释、可测试的规则匹配；不是机器学习，不是因果推断。

---

## 1. 输入与输出

### 输入

- `记录.事件`：Phase 3.5 生成的事件数组；
- `记录.参数`：信息模式、学习率、温度等；
- `记录.初始状态`：行为体列表；
- 机制模板库：`src/mechanisms/templates.js`。

### 输出

```text
{
  schema: 'crisistrace-mechanism/v1',
  run_id,
  template_version,
  matcher_version,
  候选: [候选对象],
  排除: [排除记录],
  比较: { 共存, 重叠, 嵌套, 竞争, 替代路径, 摘要 },
  边界声明: [字符串]
}
```

候选对象的关键字段：

- `candidate_id`：`run_id::mechanism_id::anchor_event_id`；
- `match_status`：`matched` / `partial`；
- `rule_satisfaction`：规则满足比例；
- `matched_event_ids`：证据事件 ID；
- `conditions`：逐条规则结果；
- `failed_conditions`：未满足条件；
- `intermediate_states`：中间状态与真实值；
- `alternative_explanations`：替代解释；
- `does_not_establish`：不能证明什么；
- `missing_empirical_evidence`：尚缺的经验证据；
- `researcher`：审阅状态、备注、理论标签；
- `provenance`：模板/匹配器/运行来源。

---

## 2. 事件链整理

1. 过滤缺少 `event_id` 的项；
2. 按 `sequence` 升序排序；相同则按 `round`、`event_id`；
3. 建立 `event_id → event` 索引；
4. 建立 `round → events` 索引；
5. 提取 `run_id`、`scenario_id`、`model_version`、`信息模式`、`有干预`。

不补造事件，不修改事件字段。

---

## 3. 模板范围

每个活动模板先检查 `scope_conditions`：

- `scope.two_actors`：初始状态 + 事件中的行为体 ≥ 2；
- `scope.min_rounds`：回合数 ≥ 参数；
- `scope.incomplete_info`：信息模式包含“能力不完全信息”。

任一条不满足，模板不生成候选。范围条件不计入 `rule_satisfaction`。

---

## 4. 锚点事件

锚点把“连续过程”切成可审阅的 episode，避免每个回合重复生成候选。

| 锚点规则 | 含义 |
| --- | --- |
| `anchor.tension_rise_onset` | 本轮紧张度变化 > 0，且上一轮变化 ≤ 0（或没有上一轮） |
| `anchor.tension_fall_onset` | 本轮紧张度变化 < 0，且上一轮变化 ≥ 0（或没有上一轮） |
| `anchor.resonance_onset` | 本轮出现“共振升级”，上一轮没有 |
| `anchor.signal_action` | 信号类行动且攻击性在 0.18–0.44 |
| `anchor.negotiate_action` | 本轮 `negotiate`，上一轮同一行为体不是 `negotiate` |

每个锚点对应一个 candidate；同一模板最多保留 `max_candidates`（默认 5）条。

---

## 5. Episode 窗口

```text
round_start = max(第一回合, anchor.round - window.before)
round_end   = min(最后回合, anchor.round + window.after)
```

| 模板 | before | after |
| --- | ---: | ---: |
| 威胁升级 | 0 | 1 |
| 威慑克制 | 0 | 1 |
| 不完全信息升级 | 0 | 0 |
| 信任磋商 | 1 | 0 |
| 相互让步 | 1 | 0 |

窗口只用于查找事件，不改变事件本身的回合。

---

## 6. 条件类型

### 6.1 事件存在

例：`T1.tension_rise` 检查 anchor 回合是否存在 `Environmental` 且 `state_delta.紧张度 > 0`。

### 6.2 顺序

例：`T1.order` 检查同一行为体的 `Observation → Decision → Action → Environmental → BeliefUpdate` 的 `sequence` 严格递增。

顺序检查是记录顺序，不是因果顺序。缺失事件时，规则返回未满足并给出原因。

### 6.3 行为体关系

例：`T2.opponent_restraint` 要求下一回合存在一个与信号发出者不同的行为体，其行动攻击性 ≤ 0.20。

### 6.4 状态条件

例：

- `T1.obs_threat_high` 读取 `Observation.observations.威胁`；
- `T1.belief_hostility_up` 读取 `BeliefUpdate.state_delta.敌意`；
- `T5.prior_higher` 读取相邻 `Environmental.post_state.紧张度`；
- `T4.trust_observed` 读取 `Decision.decision_inputs.上下文.对手信任`。

### 6.5 排除条件

例：`T1.no_intervention` 检查 episode 内是否有 `Intervention`。若有，候选被排除，并写入 `排除` 列表，而不是静默丢弃。

排除条件不计入评分。

---

## 7. 规则满足比例

设非排除条件集合为 \(C\)，条件 \(c\) 的权重为 \(w_c\)，满足指示为 \(s_c \in \{0,1\}\)：

\[
\text{rule\_satisfaction} = \frac{\sum_{c \in C} w_c s_c}{\sum_{c \in C} w_c}
\]

当前所有条件权重为 1，因此比例等于“满足条件数 / 条件总数”。

**解释边界**：

- 它不是机制为真的概率；
- 它不是经验置信度；
- 它不是模型拟合优度；
- 它只是规则满足程度。

UI、Markdown、JSON 都带 `rule_satisfaction_meaning` 说明。

---

## 8. 匹配状态

设必要条件集合为 \(R \subseteq C\)：

- 若所有 \(r \in R\) 满足 → `matched`（完整匹配）；
- 否则若 `rule_satisfaction >= partial_threshold`（默认 0.5）→ `partial`（部分匹配）；
- 否则不生成候选；
- 若任一排除条件满足 → `excluded`，只写入排除记录。

部分匹配的作用是让研究者看到“接近但缺一环”的轨迹；它不应被当作弱证据。

---

## 9. 候选 ID 与确定性

```text
candidate_id = `${run_id}::${mechanism_id}::${anchor_event_id}`
```

- `run_id` 包含场景、种子与干预信息；
- `anchor_event_id` 由 Phase 3.5 的确定性事件 ID 提供；
- 同一输入两次提取结果完全一致（测试覆盖）；
- 候选 ID 不依赖墙钟时间。

---

## 10. 中间状态

模板的 `expected_intermediate_states` 指定事件类型与字段路径。匹配器：

1. 在 episode 内找该类型事件；
2. 优先选已进入证据集合的事件；
3. 对 `next` 状态取最后一个匹配事件；
4. 读取字段路径（如 `state_delta.敌意`）；
5. 输出 `event_id` 与 `观察值`。

若没有事件，`观察值` 为 `undefined`，UI 显示“未记录”。

---

## 11. 结构比较

`比较候选机制` 对候选两两计算事件集合关系：

- 交集为空：
  - 不同模板 → 共存；
  - 同一模板 → 替代路径（仅当同模板所有候选两两不相交）；
- 交集非空：
  - 真子集 → 嵌套；
  - 否则 → 重叠；
  - 若同回合范围且不同模板 → 竞争。

比较不排序、不打分、不判断真实性。

---

## 12. 复杂度与规模

- 事件排序：\(O(E \log E)\)；
- 索引：\(O(E)\)；
- 每个模板：锚点扫描 \(O(E)\)，每个 episode 条件检查最多 \(O(E)\)；
- 候选上限 `max_candidates` 限制输出；
- 10 回合/3 行为体约 151 事件，匹配在毫秒级完成。

当前实现没有使用机器学习、嵌入、LLM 或外部服务。

---

## 13. 失败模式

| 情况 | 行为 |
| --- | --- |
| 没有事件 | 返回空候选与边界声明，不抛错 |
| 缺少某类事件 | 对应条件未满足，给出原因；可能成为部分匹配 |
| 研究者干预 | 排除条件触发，候选进入排除列表 |
| 轨迹在反馈观察前结束 | `T1.next_obs_not_lower` 未满足，可能部分匹配 |
| 同一模板多个锚点 | 最多保留 `max_candidates` 条 |
| 阈值不合适 | 候选过多/过少；研究者应报告并做敏感性检查 |

---

## 14. 测试策略

- 合成轨迹：满足、不满足、部分满足、重叠、易误判；
- 真实轨迹：古巴 seed 22、七月危机 seed 20261030；
- 确定性：两次提取完全一致；
- 可追溯：所有 `matched_event_ids` 存在于原事件；
- 排除：干预轨迹；
- 比较：共存/重叠/嵌套/竞争/替代路径；
- 审阅：状态转换与禁止自动确认；
- UI：候选显示、确认按钮禁用、拒绝回调。

详见 `review/MECHANISM_VALIDATION_REPORT.md`。

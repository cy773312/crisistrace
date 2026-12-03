# TRACE QUERY GUIDE — CrisisTrace

- 版本：1.0（2026-12-02）
- 阶段：Phase 3.5
- 范围：`src/tracing/query.js`、`src/tracing/integrity.js`、`src/tracing/runTrace.js`
- 原则：查询与解释只使用真实事件字段；不调用语言模型，不生成事件中不存在的因果断言。

---

## 1. 取得事件

```js
import { 运行推演 } from '../src/logic/simulation.js';
import { 按id获取场景 } from '../src/logic/scenarios.js';

const 记录 = 运行推演(按id获取场景('cuban-1962'), { 种子: 22 });
const 事件 = 记录.事件;          // 默认开启
const 关闭 = 运行推演(按id获取场景('cuban-1962'), { 种子: 22, 追踪: false });
```

---

## 2. 按条件查询

```js
import { 查询事件, 按行为体, 按回合, 按行动, 按实验 } from '../src/tracing/query.js';

// 行为体
按行为体(事件, 'us');

// 回合
按回合(事件, 3);

// 行动类型
按行动(事件, 'full');

// 实验
按实验(事件, 记录.记录id);

// 组合条件
查询事件(事件, {
  event_type: 'Decision',
  actor_id: 'ussr',
  round: [1, 2, 3],
});

// 决策规则
查询事件(事件, { decision_rule_id: 'rule:weighted-score-softmax/v1' });

// 干预
查询事件(事件, { 干预: true });

// 状态变化（例如紧张度）
查询事件(事件, { state_key: '紧张度' });
```

### 条件字段

| 条件 | 类型 | 说明 |
| --- | --- | --- |
| `run_id` / `sim_id` | string/array | 运行标识 |
| `actor_id` | string/array | 行为体 |
| `target_id` | string/array | 目标（当前广播为 null） |
| `round` | number/array | 回合 |
| `event_type` | string/array | 九类事件 |
| `action` | string/array | 行动 key |
| `decision_rule_id` | string/array | 决策规则 |
| `provenance_type` | string/array | 溯源类型 |
| `干预` | boolean | 是否干预事件 |
| `state_key` | string | `state_delta` 中存在的键 |
| `parent_event_id` | string | 以某事件为父 |

---

## 3. 解释一个行动

```js
import { 查询事件, 解释行动, 祖先事件 } from '../src/tracing/query.js';

const 行动 = 查询事件(事件, {
  event_type: 'Action',
  round: 1,
  actor_id: 'us',
})[0];

const 解释 = 解释行动(事件, 行动.event_id);
console.log(解释.摘要);
// 第 1 回合，us；选择「signal」；规则 rule:weighted-score-softmax/v1；
// 实际选择概率 0.2189；观察威胁 0.56

console.log(解释.观察);      // 行为体看到什么
console.log(解释.决策);      // 规则、输入、候选分数、随机抽样
console.log(解释.行动);      // 实际执行
console.log(解释.信念更新);  // 相关信念/信任变化
console.log(解释.状态转移);  // 回合末状态
console.log(解释.干预);      // 干预事件或 null

const 祖先 = 祖先事件(事件, 行动.event_id);
```

**边界**：摘要由事件字段拼接，不生成“因为/所以”的现实因果解释。

---

## 4. 完整性校验

```js
import { 校验轨迹, 轨迹统计, 溯源摘要 } from '../src/tracing/integrity.js';

const 结果 = 校验轨迹(记录.事件, {
  run_id: 记录.记录id,
  预期行为体: 记录.初始状态.map((a) => a.id),
  预期干预: false,
});

console.log(结果.通过, 结果.错误, 结果.警告);
console.log(轨迹统计(记录.事件));
console.log(溯源摘要(记录, 记录.事件));
```

校验内容：

- 必填字段/唯一 ID/序号递增；
- 同一 run_id；
- 父/关联事件存在；
- pre/post/state_delta 数值一致；
- 紧张度连续；
- 预期行为体关键事件齐全；
- 干预标记一致；
- 终止事件数量（警告）。

---

## 5. 运行级溯源封装

```js
import { 构建运行追踪 } from '../src/tracing/runTrace.js';

const 追踪 = 构建运行追踪(记录);
// { schema: 'crisistrace-trace/v1', run_id, model_version, seed,
//   parameters, information_structure, scheduler, outcome,
//   event_count, events }
```

---

## 6. 常见问题

### 6.1 为什么事件 ID 不含时间？

为了同种子/同版本可复现；`sequence` 提供顺序，`round` 提供回合。

### 6.2 为什么 `target_id` 是 null？

当前行动是广播的，不能定向某个对手；见 `docs/INTERACTION_PROTOCOL.md`。

### 6.3 为什么父事件不是因果？

父事件只表示计算/数据依赖；现实因果需要研究者另行论证。见 `docs/PROVENANCE_MODEL.md`。

### 6.4 为什么事件体积较大？

每个 Decision 记录全部候选分数与 Gumbel 噪声。10 回合/3 行为体约 151 事件、131 KB。需要小记录时使用 `追踪:false`；蒙特卡洛内部默认关闭。

### 6.5 能否用语言模型解释事件？

本工具不自动调用语言模型；`解释行动` 只汇总真实字段。若研究者自行使用外部工具，必须标注为研究者解释，不是模型输出。

# CLAIM–EVIDENCE MATRIX — CrisisTrace

> **Version note (2026-12-03):** Rows that cite v1/Phase 4.x numbers are
> historical. The current `v2.0.0-prng` claim–evidence records are in
> `paper/CLAIM_EVIDENCE.md`, the JCSS manuscript, and
> `phase8/PACKAGE_MANIFEST.md`.

- 最后更新：2026-12-03
- 目的：让论文、UI、README、演示中的每个重要声明都能追溯到代码、测试、文献或明确标注为“限制/未验证”
- 规则：
  - **Verified**：代码/测试/官方文件可直接支持；
  - **Partial**：实现存在但覆盖有限，或只在特定条件下成立；
  - **Unverified**：实现了但没有评估；
  - **Refuted/Limitation**：已知不成立或不能声称；
  - **Planned**：尚未实现，不得写成已完成。

> “Verified”只表示“实现/测试支持”，不表示“现实世界为真”。模拟结果不是经验证据。

---

## 1. 系统与模型声明

| ID | 声明 | 类型 | 证据 | 状态 | 位置 | 风险/备注 |
| --- | --- | --- | --- | --- | --- | --- |
| C-01 | 多个行为体在同一回合同时选择行动 | 实现 | `simulation.js` 回合循环；测试 | Verified | `src/logic/simulation.js` | 不证明同时行动符合现实 |
| C-02 | 每个行为体用六项加权效用选择行动 | 实现 | `scoring.js`；测试 | Verified | `src/decision/scoring.js`（兼容 `agentModel.js`） | 权重是研究者假设，非经验估计 |
| C-03 | 行动选择用 softmax + Gumbel-max 抽样 | 实现 | `selection.js`；测试 | Verified | `src/decision/selection.js` | 温度是自由参数 |
| C-04 | 敌意信念用 Beta 形状的分数伪计数更新（默认；严格伯努利模式可选） | 实现 | `betaBelief.js`；测试 | Verified | `src/beliefs/betaBelief.js` | 默认不是严格 Beta-Bernoulli 共轭；先验/伪计数是假设 |
| C-05 | 信任用 Rescorla–Wagner 更新 | 实现 | `beliefUpdate.js`；测试 | Verified | 同上 | 标量信任，非 dyad |
| C-06 | 紧张度有惯性/共振 | 实现 | `tension.js`；测试 | Verified | `src/interaction/tension.js` | 函数形式是 stylized |
| C-07 | 结局按阈值分类 | 实现 | `simulation.js`；测试 | Verified | 同上 | 阈值是研究者设定 |
| C-08 | 利益权重只取总和，重新分配不改变效用 | 已知限制 | `scoring.js`；实测 | Limitation | `review/technical_audit.md` T1 | 行为体异质性弱 |
| C-09 | 立场无行动方向 | 已知限制 | `scoring.js` | Limitation | 同上 T2 | 角色/立场理论效度弱 |
| C-10 | 角色仅调解者/盟友生效 | 已知限制 | `roleWeights.js` | Limitation | 同上 T3 | 其他角色是标签 |
| C-11 | 信任是标量，非 dyad | 已知限制 | `beliefUpdate.js` | Limitation | 同上 T4 | 关系建模弱 |
| C-12 | 十类行动参数跨场景固定，别名只改标签 | 已知限制 | `actionSpace.js`；`simulation.js` | Limitation | 同上 | 场景差异主要在参数/标签 |
| C-36 | 行为体固定属性与动态状态显式分离 | 实现 | `actorState.js`；`tests/agents/actorState.protest.js` | Verified | `src/agents/actorState.js` | 状态契约，不是理论 |
| C-37 | 行动携带战略元数据，但元数据不进入计算 | 实现 | `actionSpace.js`；`tests/agents/decision.protest.js` | Verified | `src/decision/actionSpace.js` | 不能称模型“理解”战略区别 |
| C-38 | 行为体决策受对手行动/状态影响 | 实现 | `context.js`、`beliefUpdate.js`；交互测试 | Verified | `src/decision/context.js` | 广播行动 + dyad 信念 + 标量信任 |
| C-39 | 每回合可追踪有序行为体对的信念/信任 | 实现 | `protocol.js`；`tests/agents/interaction.protest.js` | Verified | `src/interaction/protocol.js` | 矩阵不参与计算 |
| C-40 | 紧张度不反馈到行动评分 | 已知限制 | `tension.js`；`context.js` 不读 x | Limitation | `docs/INTERACTION_PROTOCOL.md` | 只能称“行动→紧张度” |
| C-41 | 行为体差异通过六参数+角色权重进入计算 | 实现 | `scoring.js`、`roleWeights.js`；测试 | Verified（有限） | `docs/AGENT_MODEL.md` §4 | 利益仅总和；角色仅两个生效 |
| C-42 | 默认完全信息，行为体只读取对手能力 | 实现 | `information/structure.js`；信息测试 | Verified | `src/information/structure.js` | 不读取决心/风险容忍/立场/利益 |
| C-43 | 可选能力不完全信息，对手能力观察值为 0.5 | 实现 | `观察对手能力`；信息测试 | Verified | 同上 | 不是不完全信息博弈 |
| C-44 | Beta 更新不是严格共轭贝叶斯 | 方法边界 | `betaBelief.js`；`信念更新数学说明.共轭=false` | Limitation | `docs/BELIEF_UPDATE_MODEL.md` | 连续 h 是分数伪计数 |
| C-70 | 各模块通过显式标识与依赖边连接 | 实现 | `src/integration/provenance.js`；`tests/integration/provenance.protest.js` | Verified（结构） | `ARCHITECTURE.md` | 结构连接不等于因果连接 |
| C-71 | 研究包可导出、导入并恢复各模块 | 实现 | `src/integration/bundle.js`；`tests/integration/bundle.protest.js`；端到端测试 | Verified（结构） | `REPRODUCIBILITY_PROTOCOL.md` | 导入替换当前工作区；大包受存储上限影响 |
| C-72 | 模拟事件/候选机制不能进入经验更新 | 实现 | `src/integration/boundary.js`、`src/bayesian/evidence.js`；边界与端到端测试 | Verified | `src/integration/boundary.js` | 只检查来源标记，不验证来源真实性 |
| C-73 | 反事实差值不能被标为现实因果效应 | 实现 | `src/integration/boundary.js`；边界测试 | Verified | 同上 | 研究者仍可能在外部文档中过度解释 |
| C-74 | 相同版本和环境下推演可精确复现 | 实现 | `src/integration/replay.js`；复现测试 | Verified（本机/Node 24） | `REPRODUCIBILITY_PROTOCOL.md` | 不承诺跨平台逐位一致 |
| C-75 | 研究包校验通过不等于理论或证据有效 | 方法边界 | `review/INTEGRATION_REPORT.md`；schema 描述 | Limitation | 同上 | 只验证结构与来源类型 |
| C-45 | 信任是 RW 标量启发式，不是贝叶斯后验 | 方法边界 | `trust.js`；测试 | Limitation | 同上 | 非 dyad |
| C-46 | 行动即信号，意图不可观察 | 方法边界 | `signals.js`；测试 | Verified（边界） | `docs/SIGNALING_MODEL.md` | 无信号成本/欺骗 |
| C-47 | 紧张度不反馈到行动评分 | 已知限制 | `context.js` 不读 x；`tension.js` | Limitation | `docs/CRISIS_DYNAMICS.md` | 只能称行动→紧张度 |
| C-48 | 终止规则 96/3，无吸收状态 | 实现 | `termination.js`；测试 | Verified | `src/dynamics/termination.js` | 规则性停止 |
| C-49 | 结局是互斥的确定性分区 | 实现 | `outcome.js`；测试 | Verified | `src/dynamics/outcome.js` | 阈值固定、描述性 |
| C-50 | 结局无独立持续时间门槛 | 已知限制 | `outcome.js` 使用末端/开端两回合 | Limitation | `docs/OUTCOME_CLASSIFICATION.md` | 短轨迹敏感 |
| C-51 | 每个关键事件有唯一 ID/run/模型版本/序号 | 实现 | `eventRecorder.js`；tracing 测试 | Verified | `src/tracing/` | ID 确定性 |
| C-52 | 九类事件与六类 provenance 明确区分 | 实现 | `eventTypes.js`；schema | Verified | `docs/EVENT_SCHEMA.md` | 关系不是因果 |
| C-53 | 追踪开/关不改变数值轨迹 | 实现 | `tracing.protest.js`/`performance.protest.js` | Verified | `src/logic/simulation.js` | 默认开启 |
| C-54 | 轨迹可校验唯一性/引用/连续/缺失/干预 | 实现 | `integrity.js`；缺陷注入测试 | Verified | `src/tracing/integrity.js` | 结构校验，非理论正确性 |
| C-55 | 解释只汇总真实事件字段 | 实现 | `query.js`；测试 | Verified | `src/tracing/query.js` | 不调用 LLM |
| C-56 | 事件关系不是现实因果 | 方法边界 | `PROVENANCE_MODEL.md` | Limitation | 同上 | 计算/时间/数据依赖 |
| C-57 | 不是完整研究溯源/PROV/XES 兼容 | 方法边界 | `TRACING_RELATED_WORK.md` | Limitation | 同上 | 仅模型内事件 |
| C-58 | 风险修复模式：严格伯努利/dyad/阈值/信息 | 实现 | `betaBelief.js`/`trust.js`/`outcome.js`/`structure.js`；测试 | Verified | `docs/RISK_RESOLUTION.md` | 默认保持基线 |
| C-59 | 事件级候选机制由显式模板与确定性规则匹配 | 实现 | `src/mechanisms/`；44 项测试 | Verified | `docs/MECHANISM_FRAMEWORK.md` | 匹配不是因果发现 |
| C-60 | 提供 6 个机制模板，5 个活动、1 个未实现 | 实现 | `templates.js`；模板测试 | Verified | `docs/MECHANISM_TEMPLATE_LIBRARY.md` | 战略承诺未实现，不生成候选 |
| C-61 | 每个候选可追溯至真实事件 ID | 实现 | `matcher.js`；integration 测试 | Verified | `review/MECHANISM_VALIDATION_REPORT.md` | 事件存在≠因果 |
| C-62 | 规则满足比例不是机制为真的概率 | 方法边界 | `matcher.js`；UI/导出文案 | Verified（边界） | `docs/MECHANISM_EPISTEMIC_BOUNDARIES.md` | 不得写成概率 |
| C-63 | 研究者审阅状态五种；未审阅不能直接确认 | 实现 | `review.js`；review 测试 | Verified | `src/mechanisms/review.js` | 确认只表示模型内一致 |
| C-64 | 候选支持共存/重叠/嵌套/竞争/替代路径 | 实现 | `compare.js`；compare 测试 | Verified | `docs/MECHANISM_MATCHING_ALGORITHM.md` | 不排序/不裁决 |
| C-65 | 未报告识别准确率/精确率/召回率 | 方法边界 | 无独立人工标注基准 | Limitation | `review/MECHANISM_VALIDATION_REPORT.md` | 不得虚构准确率 |
| C-66 | 模板不以最终结局标签为匹配条件 | 实现 | `templates.js`；模板测试 | Verified | `docs/MECHANISM_EPISTEMIC_BOUNDARIES.md` | 避免结局反推 |
| C-67 | 解释只重排事件字段与模板文本，不调用 LLM | 实现 | `explain.js`；测试 | Verified | `src/mechanisms/explain.js` | 不是语言模型解释 |
| C-68 | 候选机制不是经验验证的现实因果机制 | 方法边界 | 文档/UI/导出声明 | Limitation | `docs/MECHANISM_EPISTEMIC_BOUNDARIES.md` | 论文必须写 |
| C-69 | 导出记录含 SHA-256 内容哈希 | 实现 | `hash.js`；reproducibility 测试 | Verified | `REPRODUCE.md` | 哈希不是签名 |
| C-70 | 导出元数据含版本/commit/构建时间 | 实现 | `version.js`、`vite.config.js`、`exportRecord.js` | Verified | `REPRODUCE.md` | 构建时间随构建变化 |
| C-71 | 提供 REPRODUCE/CI/第三方许可清单 | 工程 | `REPRODUCE.md`、`.github/workflows/ci.yml`、`THIRD_PARTY_LICENSES.md` | Verified（本地文件） | `REPRODUCE.md` | CI 未实际运行；不是同行评议 |
| C-72 | 多假说先验/似然 ±0.1 敏感性 | 实现 | `bayesSensitivity.js`；7 项测试 | Verified（局部） | `src/logic/bayesSensitivity.js` | 不是置信区间/因果稳健性 |
| C-73 | 证据层 P(E|H)/P(E|¬H) 敏感性未做 | 未实现 | 当前仅多假说层 | Planned | `OPEN_ISSUES.md` O-060 | 不能称完整敏感性 |
| C-74 | CI 通过不等于同行评议或经验验证 | 方法边界 | CI 文件 | Verified（边界） | `REPRODUCE.md` | 不得写成验证 |
| C-75 | 英文 JSON/Markdown/CSV 导出 | 实现 | `exportRecordEnglish.js`；5 项测试 | Verified | `README_EN.md` | canonical 中文键保留以兼容导入 |
| C-76 | Phase 4.3 provides 12 synthetic benchmark purposes in 14 frozen scenario files | 实现/基准 | `benchmarks/BENCHMARK_MANIFEST.json`；`tests/benchmarks.protest.js` | Verified（合成基准） | `phase4/SYNTHETIC_BENCHMARK_REPORT.md` | 不是历史案例或经验验证 |
| C-77 | Trace completeness is checked against independent per-round event rules, not the system's own count | 实现/评估 | `experiments/tracing/run-trace-evaluation.mjs`；15/15 通过 | Verified（测试运行） | `phase4/TRACE_EVALUATION_REPORT.md` | 不证明因果完整性或通用防篡改 |
| C-78 | A trace missing a required Decision can still match the threat-escalation template | 已知错误 | `results/raw/mechanisms/mechanism_benchmark.json`；T1 FP 1 | Limitation | `phase4/MECHANISM_BENCHMARK_REPORT.md` | 必须保留，不得写成成功匹配 |
| C-79 | Mechanism precision/recall/F1 are benchmark-specific and small-sample | 方法边界 | 25 个构造案例；micro P .8571/R 1/F1 .9231 | Limitation | 同上 | 不能外推为现实因果识别准确率 |
| C-80 | Same-trace/different-label tests found no outcome leakage in constructed cases | 评估 | `results/raw/mechanisms/outcome_leakage.json` | Verified（有限） | `phase4/OUTCOME_LEAKAGE_REPORT.md` | 不等于全代码无泄漏 |
| C-81 | Bayesian arithmetic matches an independent Python reference on 32 cases | 实现/评估 | `results/raw/bayesian/bayesian_crosscheck.json` | Verified（合成算术） | `phase4/BAYESIAN_EXPERIMENT_REPORT.md` | 不证明经验先验/似然有效 |
| C-82 | Unmodeled dependence and conflicting joint likelihoods are blocked | 实现/评估 | D2/D4；`evaluating joint likelihood` | Verified（构造案例） | `phase4/EVIDENCE_DEPENDENCE_REPORT.md` | 联合似然仍是研究者判断 |
| C-83 | New evidence form requires an explicit epistemic source class | 实现 | `src/components/EvidencePanel.jsx`；`tests/evidencePanel.protest.jsx` | Verified（UI） | `phase4/EPISTEMIC_BOUNDARY_EVALUATION.md` | 空默认 + 五类选择器 + Save 禁用；审计仍不验证来源真实性 |
| C-84 | Bayesian sensitivity ranges are one-factor ranges, not confidence intervals | 方法边界 | S1/S2；报告声明 | Limitation | `phase4/PRIOR_LIKELIHOOD_SENSITIVITY.md` | 不得写成经验不确定性 |

---

## 2. 反事实与可复现

| ID | 声明 | 类型 | 证据 | 状态 | 位置 | 风险/备注 |
| --- | --- | --- | --- | --- | --- | --- |
| C-13 | 反事实重放先正常抽样，再覆盖指定行动 | 实现 | `simulation.js:232–244`；测试 | Verified | `src/logic/simulation.js` | 只保证干预前轨迹一致 |
| C-14 | 同种子重放逐位一致 | 实现 | 测试/实测 | Verified | `tests/` | 同引擎/同版本 |
| C-15 | 反事实是单轨迹，不是分布 | 已知限制 | `simulation.js` | Limitation | `review/technical_audit.md` T14 | 不能称稳健/因果 |
| C-16 | 反事实不能识别因果效应 | 方法边界 | 反事实方法论文献 | Limitation | `review/methodological_audit.md` | 论文必须写 |
| C-17 | 导出 JSON/Markdown/CSV 可复现记录 | 实现 | `exportRecord.js`；版本/commit/构建时间/SHA-256 | Verified | `src/logic/exportRecord.js` | 版本/哈希已写入；跨平台一致性未验证 |
| C-18 | 导入/会话恢复证据 | 实现 | `importRecord.js`/`sessionStore.js`；Research Bundle AJV 校验 | Verified | `src/logic/`、`src/validation/jsonSchema.js` | 规范记录仍走规范化；研究包先做结构校验 |
| C-19 | 跨浏览器/跨版本逐位一致 | 未验证 | Phase 4.0 Chromium + WebKit 工作流 E2E；无逐位对照 | Partial（工作流）/Unverified（数值） | `OPEN_ISSUES` O-027 | Firefox 未完成；跨平台逐位未验证 |

---

## 3. 机制与证据层

| ID | 声明 | 类型 | 证据 | 状态 | 位置 | 风险/备注 |
| --- | --- | --- | --- | --- | --- | --- |
| C-20 | 候选机制链由规则评分/锚点提取 | 实现 | `mechanism.js`；测试 | Verified | `src/logic/mechanism.js` | 权重任意；非因果发现 |
| C-21 | 自动标签只描述事件模式 | 实现 | `mechanism.js`；测试 | Verified | 同上 | 理论标签由研究者填 |
| C-22 | 候选机制需研究者确认 | 实现 | `MechanismPanel`；`确认:false` 默认 | Verified | `src/components/MechanismPanel.jsx` | 导出确认状态 |
| C-23 | 证据层计算 `P(E|H)`/`P(E|¬H)` | 实现 | `evidence.js`；20 项测试 | Verified | `src/logic/evidence.js` | 0/0 未定义；x/0 Infinity |
| C-24 | 顺序更新假设条件独立 | 实现 | `evidence.js:82–112` | Partial | 同上 | 依赖只警告，未建模 |
| C-25 | 证据依赖检测 | 实现 | `evidence.js:118–148` | Partial | 同上 | 仅同源警告 |
| C-26 | Van Evera 四类映射 | 实现 | `vanEvera.js`；12 项测试 | Verified | `src/logic/vanEvera.js` | 查表；不是自动判断 |
| C-27 | 多假说 Bayes 与证据层 Bayes 是两套 | 对账函数/UI/导出 | `evidence.js` `生成贝叶斯对账` | Partial | `docs/MATHEMATICAL_MODEL.md` §9.5 | 已对账，未统一 |
| C-28 | 多假说 Bayes 校验先验和 | 修复 | `bayes.js` 1e-6 校验；测试 | Verified | `tests/bayes.protest.js` | 0.7+0.7 报错 |
| C-29 | 模拟结局可被填入“观察” | 风险 | `BayesPanel` | Limitation | `review/methodological_audit.md` M8 | UI 仍允许演示填充；论文需说明 |

---

## 4. 统计与评估

| ID | 声明 | 类型 | 证据 | 状态 | 位置 | 风险/备注 |
| --- | --- | --- | --- | --- | --- | --- |
| C-30 | 蒙特卡洛是模型内频率，不是现实概率 | 方法边界 | `MonteCarloPanel` 文案；代码 | Verified（文案） | `src/components/MonteCarloPanel.jsx` | 内部字段仍叫“升级概率” |
| C-31 | Wilson 95% CI | 实现 | `statistics.js`；测试 | Verified | `src/logic/statistics.js` | 仅二项比例 |
| C-32 | 参数扰动/单因素敏感性 | 实现 | `simulation.js`；测试 | Verified | `src/logic/simulation.js` | 120 次可能噪声 |
| C-33 | 多种子结局分布 | 未实现 | 无 | Planned | `REVISED_ROADMAP.md` R5 | SSC 前需补 |
| C-34 | 专家 walkthrough | 未做 | 无 | Planned | 同上 R? | 需 5–10 人 |
| C-35 | 与 Mesa/NetLogo baseline | 未做 | 无 | Planned | 同上 R19 | 工作流对比，不比性能 |

---

## 5. 历史案例声明

| ID | 声明 | 类型 | 证据 | 状态 | 位置 | 风险/备注 |
| --- | --- | --- | --- | --- | --- | --- |
| C-36 | 古巴 seed 22 数值可复现 | 实现 | README/实测 34→26.38→88.11 | Verified（数值） | `README.md` | 数值复现≠历史解释 |
| C-37 | 四个历史种子命中历史标签 | 观察 | 实测 | Verified（观察） | Phase 1 审计 | 事后选择，不能称验证 |
| C-38 | 预设场景参数有经验依据 | 未验证 | 无标定 | Unverified | `review/methodological_audit.md` M2 | 必须写“researcher assumptions” |
| C-39 | 佩洛西案例来源充分/中立 | 已移除 | 开发者决定移除 | Resolved | `DECISIONS.md` D-019 | 不再使用该案例 |
| C-40 | 模拟可“解释”历史结局 | 不能声称 | 无 | Refuted | — | 只能 illustrative |

---

## 6. 软件与工程声明

| ID | 声明 | 类型 | 证据 | 状态 | 位置 | 风险/备注 |
| --- | --- | --- | --- | --- | --- | --- |
| C-41 | 测试 750 项通过 | 工程 | Phase 3.11 实测（78 文件、750 项、0 失败） | Verified（当前环境） | `tests/` | 不等于科学有效性 |
| C-42 | 生产构建成功 | 工程 | 768.38 kB JS/gzip 230.68 kB | Verified（当前环境） | `vite build` | 体积警告是预期 |
| C-43 | 单文件离线运行 | 工程 | 构建产物 | Partial | `dist-standalone/` | 需重新构建/验证 |
| C-44 | 无后端/无账号/无云数据库 | 工程 | 代码/架构 | Verified | `src/` | 可选 API 需单独披露 |
| C-45 | 英文 UI 全量 | 工程 | 组件与动态机制文本英文映射；测试通过 | Verified（实现） | `src/i18n/`；`tests/` | 不表示英文写作质量 |
| C-46 | LICENSE/CI/E2E | 工程 | MIT、CI 配置、REPRODUCE；E2E 未做 | Partial | `REPRODUCE.md` | CI 未实际运行 |
| C-47 | 版本/哈希写入导出 | 工程 | 版本/commit/构建时间/SHA-256 | Verified | `exportRecord.js` | 哈希不是签名 |
| C-76 | 严格贝叶斯过程追踪层 | 工程 | 互斥完备集合归一化、先验和检查、可共存假说仅成对更新、条件性假说阻断；80 项新测试 | Verified（实现） | `src/bayesian/`；`tests/bayesian/` | 不是外部方法学验证 |
| C-77 | 认识论隔离 | 工程 | 仅 `EMPIRICAL_EVIDENCE` 可进入经验更新；模拟事件/候选机制硬拒绝 | Verified（实现） | `src/bayesian/evidence.js`；`tests/bayesian/evidence.protest.js` | 不阻止研究者另建不当流程 |
| C-78 | 证据来源透明 | 工程 | 来源字段、原文摘录/研究者解释分离、公开权限、来源审计 | Verified（结构） | `schemas/evidence.schema.json`；`EvidencePanel.jsx` | 来源完整不等于来源真实 |
| C-79 | 证据依赖阻断 | 工程 | 依赖未建模时阻断联合后验；可提供联合似然；顺序更新记录假设 | Verified（实现） | `src/bayesian/multievidence.js` | 不是完整相关证据模型 |
| C-80 | Van Evera 测试的贝叶斯方向 | 方法 | 四类测试只给定性似然方向，不赋固定概率 | Verified（映射） | `src/bayesian/vanEveraBayes.js` | 映射是定性约束，不是概率 |
| C-81 | “已验证的贝叶斯过程追踪” | 不能声称 | 无独立双编码案例/外部专家审查 | Refuted（当前） | — | 只能说“已实现并做计算验证” |
| C-82 | “贝叶斯后验证明因果机制” | 不能声称 | 后验是条件概率，不是因果识别 | Refuted | — | 不得写成因果结论 |
| C-83 | 三场景多种子稳健性 | 工程/实验 | 3 场景 × 100 seeds，结局/紧张度分布与 Wilson 区间 | Verified（模型内） | `research/robustness/MULTI_SEED_REPORT.md` | 不是现实概率或验证 |
| C-84 | 内部方法/代码/英文审查 | 工程 | 三份独立代理审查记录；Critical/Important 已修复 | Verified（内部审查） | `review/REVIEW_*.md` | 不是外部同行评审 |
| C-85 | 古巴案例双编码与校对 | 方法 | 两名独立编码员 + 校对代理；10 条证据 5 verified / 5 partial；严格层阻断联合后验 | Verified（工作流测试） | `research/coding/cuban-1962/` | 不是人工标注基准、信度研究或经验验证；不足正式贝叶斯比较 |
| C-86 | 模型内基线/干预/分支 | 工程 | 基线含场景快照、种子、随机流、参数、事件轨迹、状态快照；五类干预；分支前缀指纹校验 | Verified（实现） | `src/counterfactual/`；`tests/counterfactual/` | 不是现实反事实或因果识别 |
| C-87 | 配对模拟与差值分布 | 工程 | 确定性种子步长、CRN 模式、差值统计、正态近似区间、阻断计数 | Verified（实现） | `src/counterfactual/paired.js`；`COUNTERFACTUAL_VALIDATION.md` | 区间是模型内重复变异，不是现实 CI |
| C-88 | 随机流可核查 | 工程 | 单一共享流/行为体×回合派生流；决策事件记录流 ID 与抽样计数；无干预分支逐位一致 | Verified（实现） | `src/logic/randomStreams.js`；`RANDOM_STREAM_DESIGN.md` | 派生流不是统计独立性证明 |
| C-89 | 干预前轨迹一致性 | 工程 | 每回合完整状态快照稳定哈希；不一致阻断比较 | Verified（实现） | `src/counterfactual/branch.js`；`compare.js` | 前缀一致不等于现实独立 |
| C-90 | “反事实证明现实因果” | 不能声称 | 无识别设计、无经验校准、无外部审查 | Refuted | — | 只能声称“模型内条件差异” |
| C-91 | Phase 4.6 五类干预均接入主循环并可核查 | 工程/评估 | `results/raw/counterfactual/protocol_checks.json` 30/30；五类应用记录 | Verified（实现） | `phase4/COUNTERFACTUAL_EXPERIMENT_REPORT.md` | 只覆盖登记的 5 个目标变量；不是所有支持变量 |
| C-92 | 无干预分支在 50 个场景/模式/种子组合中精确复现基线 | 工程/评估 | `protocol_checks.json` null_control 50/50；紧张度/结局/行动差为零 | Verified（实现） | 同上 | 精确复现是设计内条件，不是现实可复现性 |
| C-93 | 正式配对实验在 5 类 × 50 种子上完成，0 阻断 | 模型内实验 | `results/raw/counterfactual/formal/`；`summary.json` | Verified（模型内） | 同上 | 差值不是现实 ATE、历史反事实或政策效果 |
| C-94 | 配对随机流在共同决策槽上对齐；同种子不自动等于共同随机数 | 工程/评估 | 500 配对 + 500 独立；0 槽失配；5/5 跨模式流不同 | Verified（实现） | `phase4/PAIRED_RANDOMNESS_REPORT.md` | 事件记录扰动噪声，非原始 Gumbel；不覆盖增减行为体/行动集 |
| C-95 | 机制模板对含 `Intervention` 的 episode 有意排除，原始分支候选为零不是匹配器缺陷 | 设计边界 | 五个活动模板均有 `no_intervention`；匹配器返回 `排除` 理由；CF-04 36/50、CF-05 39/50 | Verified（设计行为） | `src/mechanisms/rules.js`；`phase4/INTERVENTION_PATHWAY_REPORT.md`；O-097 | 不得把 0 候选写成“无机制”；过滤视图仅作诊断 |
| C-96 | CF-04 信息干预主要是零效应；CF-02 信任冲击中位数为零 | 结果限制 | CF-04 30/50 无首次分歧、中位数 0；CF-02 32/50 零差 | Limitation | `phase4/COUNTERFACTUAL_EXPERIMENT_REPORT.md` | 不得把均值写成稳定/典型效应 |
| C-97 | CF-03 的 6 个 no-op 对被保留在 50 对分母 | 设计限制 | `summary.json` no_op_pairs=6；基线已选 `full` | Limitation | `phase4/COUNTERFACTUAL_LIMITATIONS.md` | 均值不是 44 个有效干预的均值 |
| C-98 | RNG 通过 pooled 均值/方差/χ²/KS/自相关基本检查，但不是统计认证 | 评估 | `results/raw/monte_carlo/rng_assessment.json` | Verified（基本检查） | `phase4/RNG_ASSESSMENT.md` | 2/8 单种子个别 lag 越界；无周期/独立性保证 |
| C-99 | n=5000 时参数/模拟种子域有一个已知碰撞 | 已知限制 | 模块警告；RNG assessment | Verified（警告） | `phase4/RNG_ASSESSMENT.md`；O-105 | 不能声称两条流完全独立 |
| C-100 | 随机性实验的频率是固定参数、固定种子安排下的模型内频率 | 模型内实验 | `randomness_experiment.json`；n=5000 | Verified（模型内） | `phase4/MONTE_CARLO_EXPERIMENT_REPORT.md` | 不是现实危机概率 |
| C-101 | 参数分布是探索/主观设定，不是经验后验 | 方法边界 | design.json；uniform/Beta/discrete | Limitation | 同上 | 不得写成经验先验/后验 |
| C-102 | 嵌套分解估计 within≈.9506、between≈.0494 | 模型内估计 | `decomposition.json`；ANOVA + cluster bootstrap | Verified（模型内） | `phase4/UNCERTAINTY_DECOMPOSITION_REPORT.md` | 依赖范围、指标、CRN 与 ANOVA 假设 |
| C-103 | 局部/Morris 将风险容忍参数筛在前列 | 筛选 | `local_sensitivity.json`、`morris.json` | Verified（筛选） | `phase4/MONTE_CARLO_EXPERIMENT_REPORT.md`；`MORRIS_VALIDATION_REPORT.md` | 不是全局重要性；sigma 不是交互证明 |
| C-104 | Sobol N=16384 的指数跨种子对不稳定，不建立稳健排序 | 负结果 | 方差 76.16 vs 20.48；最大差 .4456；收敛失败 | Verified（负结果） | `phase4/SOBOL_VALIDATION_REPORT.md`；O-104 | 不得报告单次指数为稳定结论 |
| C-105 | 未使用 MCMC；无经验似然/数据/可识别参数 | 方法边界 | `summary.json` mcmc 段 | Verified（边界） | `phase4/STATISTICAL_LIMITATIONS.md` | 不为复杂度引入 MCMC |
| C-91 | 显式参数抽样设计 | 工程 | 固定/均匀/截断正态/缩放 Beta/离散联合；独立性显式声明；LHS | Verified（实现） | `src/monte_carlo/design.js`；`SAMPLING_DESIGN.md` | 分布是研究者假设，不是经验后验 |
| C-92 | 四类不确定性区分 | 方法/工程 | 模型内、参数、结构、MC 误差分别有实验设计 | Verified（实现） | `UNCERTAINTY_FRAMEWORK.md`；`运行不确定性分解` | 分解是描述性，不是正式方差分解 |
| C-93 | MCSE 与区间 | 统计 | 比例 MCSE/Wilson；均值 t/正态；中位数自举；低频警告 | Verified（实现） | `src/monte_carlo/statistics.js`；`MONTE_CARLO_ESTIMATION.md` | 区间是模型内重复变异，不是现实 CI |
| C-94 | 局部敏感性与 Morris | 统计/工程 | 配对共同种子、标准化效应；Morris EE/mu_star/sigma/成本 | Verified（实现） | `src/sensitivity/`；`SENSITIVITY_METHODS.md` | 局部 ≠ 全局；Morris ≠ 方差分解 |
| C-95 | Sobol/MCMC 适用性与分析引擎 | 方法 | Sobol 适用性评估 + Saltelli/Jansen 指数；MCMC 可行性评估 + 通用 Metropolis 引擎（合成诊断） | Verified（实现/合成） | `src/sensitivity/sobol.js`；`src/monte_carlo/mcmc.js` | 非经验验证；MCMC 默认仍 Not Required |
| C-96 | “模拟频率是现实概率” | 不能声称 | 统计对象是模型内重复集合 | Refuted | — | 只能写“模型内模拟频率” |
| C-97 | Beta 逆 CDF 与高斯 Copula | 工程 | 正则化不完全 Beta/分位数；Cholesky/Copula；经验相关≈0.808（目标 0.8） | Verified（合成数值） | `src/monte_carlo/beta.js`、`copula.js` | 不是经验相关估计 |
| C-98 | Sobol 一阶/总效应 | 工程 | Saltelli/Jansen、bootstrap、收敛前缀；Ishigami S1 最大误差≈0.035；线性份额≈0.185/0.834 | Verified（合成基准） | `src/sensitivity/sobol.js`、`tests/uncertainty/sobol.protest.js` | 指数条件于分布/模型/种子，不是现实因果贡献 |
| C-99 | MCMC 通用引擎 | 工程 | Random-walk Metropolis、R-hat/ESS；合成正态均值≈0、SD≈1 | Verified（合成诊断） | `src/monte_carlo/mcmc.js` | 不是经验后验；需研究者提供 logPosterior |
| C-100 | 校准框架 | 工程 | 研究者目标 + 随机/坐标搜索；合成线性恢复 a≈1.99,b≈1.03 | Verified（合成恢复） | `src/monte_carlo/calibration.js` | 不是经验校准或因果识别 |
| C-101 | 真实经验校准/后验 | 不能声称 | 无经验数据、似然、测量模型 | Refuted（当前） | — | 只能写机制与合成验证 |

---

## 7. 论文/投稿声明

| ID | 声明 | 类型 | 证据 | 状态 | 位置 | 风险/备注 |
| --- | --- | --- | --- | --- | --- | --- |
| C-48 | “human-in-the-loop, provenance-preserving, reproducible” | 贡献 | 系统实现 | Partial | `review/innovation_matrix.md` I3–I6 | 可主张整合，不主张算法 |
| C-49 | “intervention-consistent replay” | 贡献 | `simulation.js` | Verified（实现） | 同上 | 不称因果识别 |
| C-50 | “Bayesian process tracing layer” | 贡献 | `evidence.js` | Partial | 同上 I8 | 不是完整 BPT；需与 Esarey/DrWrinch 对比 |
| C-51 | “new multi-agent algorithm” | 不能声称 | 无 | Refuted | — | 不要写 |
| C-52 | “predicts crises” | 不能声称 | 无 | Refuted | — | 不要写 |
| C-53 | “validated against history” | 不能声称 | 无 | Refuted | — | 不要写 |
| C-54 | “outperforms NetLogo/Mesa/GAMA” | 不能声称 | 无 benchmark | Refuted | — | 不要写 |
| C-55 | “peer-reviewed” | 状态声明 | 尚无 | Refuted（当前） | — | 录用前不写 |

---

## 8. 使用规则

1. 论文/UI/README 中每出现一个 C-xx 类声明，必须能指向本表；
2. 状态为 Limitation/Unverified/Planned 的声明，不得写成“已验证/已实现”；
3. 新增实验/功能后更新本表；
4. 外部审稿意见若指出声明不成立，更新状态并写入 `OPEN_ISSUES.md`；
5. 不把“代码存在”当成“科学成立”。

---

## 9. 待补声明（Phase 3）

- 多种子分布的结果；
- 专家 walkthrough 的定性发现；
- 跨浏览器复现结果；
- 与 Mesa/NetLogo 的工作流对比；
- 软著/许可证/DOI 状态；
- 会议/预印本的实际录用/上线状态。


---

## Phase 4.0 新增声明（2026-12-02）

| ID | 声明 | 类型 | 证据 | 状态 | 位置 | 风险/备注 |
| --- | --- | --- | --- | --- | --- | --- |
| C-102 | `pro/` 可从独立 manifest/lock 干净安装 | 工程 | `npm ci` 169 包；82 文件/792 项测试；构建成功 | Verified（本机） | `pro/package.json`、`pro/package-lock.json` | 跨平台安装未验证 |
| C-103 | 引擎默认拒绝非法直接 API 输入 | 实现 | `EngineInputError`；11 项测试 | Verified | `src/logic/engineInput.js` | 合法输入仍走模型内部钳制 |
| C-104 | 研究包导入先做 JSON Schema 结构校验 | 实现 | AJV 2020；8 项 schema 测试；导入测试 | Verified | `src/validation/jsonSchema.js`、`src/integration/bundle.js` | 结构合法不等于科学有效 |
| C-105 | 浏览器工作流可完成研究包导出/导入 | 工程 | Chromium 147、WebKit 26.4 E2E | Verified（两引擎） | `tests/e2e/workflow.spec.js` | Firefox 未完成；仅一条工作流 |
| C-106 | 实验原始记录可写入文件系统并校验哈希 | 工程 | `run-experiment.mjs` 测试；SHA256SUMS | Verified | `scripts/run-experiment.mjs` | 不替代研究者归档决策 |
| C-107 | `actor_round` 在测试场景中行为体顺序不变 | 实现 | `tests/randomness/protocol.protest.js` | Verified（测试场景） | `src/logic/randomStreams.js` | 不证明统计独立或所有场景 |
| C-108 | 大 n 下参数/模拟种子可能碰撞并可被检出 | 实现 | n=5000 警告测试 | Verified | `src/monte_carlo/run.js` | 不改变数值；正式实验应记录 n |

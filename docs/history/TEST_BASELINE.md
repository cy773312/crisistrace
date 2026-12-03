# TEST BASELINE — CrisisTrace

> **Version note (2026-12-03).** This file records the frozen v1 baseline through
> Phase 4.7. The current `v2.0.0-prng` candidate baseline is **89 test files /
> 850 tests**, 21 Python tests, and a **966.11 kB** build (289.7 kB gzip). The
> seed-22 and Cuban figures below are v1; v2 values are in `REPRODUCE.md`,
> `phase8/PACKAGE_MANIFEST.md`, and the manuscript.

- 版本：1.0（2026-12-02）
- 目的：记录 Phase 3.0 起点的测试/构建基线，供后续回归比较
- 原则：不以“测试通过”代替科学有效性；测试只证明实现行为符合断言

---

## 1. 基线结果

| 项 | 基线（tag `baseline-2026-12-02`） | Bayes 核心后（176 项） | Phase 3.3 后 | Phase 3.4 后 | Phase 3.5 后 | Phase 3.6 后 | 3.3E 后 | Phase 3.7 后 | Phase 3.8 后 | Phase 3.9 后 | Phase 3.10 后 | Phase 3.11 后 | Phase 4.0 后 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 测试文件 | 15 | 15 | 20 | 24 | 29 | 35 | 39 | 48 | 58 | 71 | 78 | 78 | 82 |
| 测试项 | 166 | 176 | 239 | 272 | 303 | 347 | 366 | 473 | 545 | 703 | 749 | 762 | 792 |
| 通过 | 166 | 176 | 239 | 272 | 303 | 347 | 366 | 473 | 545 | 703 | 749 | 762 | 792 |
| 失败 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 覆盖率工具 | 未配置 | 未配置 | 未配置 | 未配置 | 未配置 | 未配置 | 未配置 | 未配置 | 未配置 | 未配置 | 未配置 | 未配置 | 未配置 |
| 构建 | 成功 | 成功 | 成功 | 成功 | 成功 | 成功 | 成功 | 成功 | 成功 | 成功 | 成功 | 成功 | 成功 |
| JS 体积 | 391.92 kB（gzip 118.73 kB） | 396.76 kB（gzip 120.12 kB） | 402.67 kB（gzip 122.05 kB） | 404.30 kB（gzip 122.53 kB） | 414.90 kB（gzip 125.71 kB） | 475.52 kB（gzip 142.59 kB） | 504.18 kB（gzip 150.16 kB） | 553.21 kB（gzip 163.34 kB） | 625.64 kB（gzip 184.31 kB） | 731.55 kB（gzip 219.19 kB） | 768.38 kB（gzip 230.68 kB） | 775.42 kB（gzip 232.85 kB） | 962.30 kB（gzip 287.97 kB） |
| 单文件 HTML | 365,452 bytes（基线） | — | 394 KB | 395 KB | 406 KB | 476,010 bytes（465 KB） | 504,673 bytes（493 KB） | 553,701 bytes（541 KB） | 626,127 bytes（611 KB） | 732,041 bytes（715 KB） | 768,873 bytes（751 KB） | 775,915 bytes（758 KB） | 未重建；release HTML 保持 775,915 bytes |

Phase 3.7 新增 `tests/bayesian/` 9 个文件、92 项测试，覆盖数值、假说集合、来源审计、认识论隔离、多证据依赖、敏感性、Van Evera 定性映射、工作区适配与 schema 结构。

Phase 3.8 新增 `tests/counterfactual/` 9 个文件、69 项测试，以及 `tests/counterfactualPanel.protest.jsx` 3 项测试，覆盖干预规范化、基线元数据、五类干预、前缀校验、随机流、比较指标、配对差值、极端值、状态恢复、schema 与面板交互。

Phase 3.9 新增 `tests/uncertainty/` 12 个文件、148 项测试，以及 `tests/uncertaintyPanel.protest.jsx` 10 项测试，覆盖分布矩/边界、Beta 逆 CDF、高斯 Copula、抽样设计与独立性、LHS、统计量与自举、参数 MC、不确定性分解、稳定性、局部敏感性、Morris、Sobol 分析、MCMC 引擎、校准与面板交互。

Phase 3.10 新增 `tests/integration/` 6 个文件、40 项测试，以及 `tests/end_to_end/workflow.protest.js` 5 项测试；`tests/sessionStore.protest.js` 增加 1 项。覆盖 study_id/场景指纹、溯源节点与边、跨模块引用校验、证据/候选机制/反事实边界、Research Bundle 构建与恢复、限制证据脱敏、复现分类、schema 契约、导出面板研究包界面、完整工作流与 JSON 导入回合。合计 78 个文件、749 项。

Phase 3.11 综合验收新增/收紧审查回归：one-shot 干预、场景快照一致、非法贝叶斯输入、冲突联合似然、回放假 exact、研究包元数据/工件哈希、空反事实、导入上限、分解中心、校准零目标、Sobol/Morris 相关性、配对 t 区间、脱敏与 Python 参考分类器。Phase 3.11 当前 **78 个文件、762 项**；Phase 4.0 增加引擎输入校验、JSON Schema、随机性协议与实验运行器测试，当时 **82 个文件、792 项**。Phase 4.3 增加 8 项基准测试（800 项）；Phase 4.4 增加 7 项追踪/机制评估测试（807 项）；Phase 4.5 增加 6 项贝叶斯评估测试（813 项）；Phase 4.6 增加 1 项分支未运行回归与 10 项反事实/随机性/机制诊断测试（824 项）；Phase 4.7 增加 7 项统计工件测试与 1 项 UI 来源选择器测试（**87 个文件、833 项**）。另执行 Python 数学参考测试 **21 项**。这 832 项不等于科学有效性。

测试必须在 `pro/` 目录运行：现有 schema 测试使用 `./schemas/...` 相对路径；从仓库根目录运行同一配置会导致两个既有测试的 ENOENT 失败。命令为：

```bash
cd pro
npx vitest run
```

证据文件：

- `baseline/test-output.txt`（基线测试输出）
- `baseline/build-output.txt`（基线构建输出）
- `baseline/current-build-output.txt`（当前构建输出）
- `baseline/checksums.txt`（校验值/环境）
- `baseline/representative-run-cuban-seed22.json`（代表性运行）

---

## 2. 运行命令

```bash
# 从仓库根目录运行 pro 测试
cd <repo-root>
npx vitest run --config pro/vitest.config.js

# 基线构建（输出到 baseline/build）
npx vite build --config pro/vite.config.js --outDir baseline/build

# 当前单文件构建
cd pro
npx vite build
node scripts/inline-build.cjs
```

---

## 3. 测试覆盖

| 测试文件 | 项数 | 覆盖内容 | 关键断言 |
| --- | ---: | --- | --- |
| `agentModel.protest.js` | 11 | 效用、选择、信念/信任更新 | 六项分解、softmax 概率、Beta/RW |
| `simulation.protest.js` | 20 | 推演、反事实、场景、时间、行动集 | 同种子一致、干预前轨迹一致、结局 |
| `bayes.protest.js` | 8 | 多假说 Bayes | LR、WOE、后验、错误输入 |
| `evidence.protest.js` | 20 | 证据层 | P(E|¬H)、顺序更新、依赖、诊断 |
| `vanEvera.protest.js` | 12 | Van Evera | 四类映射/推断 |
| `mechanism.protest.js` | 9 | 机制 | 候选、确认、标签、诊断 |
| `diagnostics.protest.js` | 7 | 诊断 | 规则检查 |
| `monteCarlo.protest.js` | 11 | MC/敏感性 | 频率、CI、参数范围 |
| `validation.protest.js` | 20 | 规范化/校验 | 场景/记录/证据边界 |
| `exportRecord.protest.js` | 10 | 导出 | JSON/MD/CSV 内容 |
| `importRecord.protest.js` | 8 | 导入 | 回合、错误处理 |
| `sessionStore.protest.js` | 7 | 会话 | 保存/读取/清除 |
| `uiResilience.protest.jsx` | 13 | UI 韧性 | 自动保存、恢复、错误 |
| `evidencePanel.protest.jsx` | 3 | 证据面板 | 交互、显式来源选择 |
| `llmClient.protest.js` | 8 | 可选 AI | 配置/错误 |
| `agents/actorState.protest.js` | 11 | 固定/动态状态、Beta、快照、校验 | 状态边界、终态 |
| `agents/decision.protest.js` | 14 | 行动元数据、角色权重、上下文、评分、选择 | 十类行动、权重、概率 |
| `agents/interaction.protest.js` | 21 | 信念/信任方向、紧张度、事件、结局、矩阵 | 方向性、边界 |
| `agents/scheduler.protest.js` | 7 | 同步调度、顺序、回合边界 | 顺序不改变更新 |
| `agents/engine.protest.js` | 10 | 单/双/异质/极端/约束/基线 | 239 项中的新引擎测试 |
| `dynamics/information.protest.js` | 6 | 信息模式/能力观察/隐藏属性 | 完全/不完全信息 |
| `dynamics/belief.protest.js` | 10 | Beta/信任数学边界 | 非共轭、极端值、收敛 |
| `dynamics/signals.protest.js` | 4 | 信号解释/意图不可观察 | 确定性偏差 |
| `dynamics/dynamics.protest.js` | 11 | 紧张度/终止/结局/反馈 | 96/3、互斥、信息不对称 |
| `tracing/eventSchema.protest.js` | 4 | 事件常量/schema/实际记录 | 唯一 ID、必填字段 |
| `tracing/tracing.protest.js` | 6 | 事件链路/干预/行为一致 | 父链、关闭追踪 |
| `tracing/query.protest.js` | 5 | 查询/解释/祖先链 | 条件过滤、真实字段 |
| `tracing/integrity.protest.js` | 9 | 完整性缺陷注入 | 重复/缺失/污染/断点 |
| `tracing/performance.protest.js` | 2 | 体积/一致性 | 131 KB、无数值变化 |
| `mechanisms/template.protest.js` | 7 | 模板字段/schema/未实现模板 | 六方向、活动状态、边界 |
| `mechanisms/matching.protest.js` | 15 | 五模板匹配/排除/部分/共存/确定性 | 证据 ID、条件、比例 |
| `mechanisms/compare.protest.js` | 6 | 共存/重叠/嵌套/竞争/替代 | 结构关系 |
| `mechanisms/review.protest.js` | 8 | 审阅状态/禁止自动确认 | 状态转换、备注 |
| `mechanisms/integration.protest.js` | 6 | 真实轨迹/解释/导出 | 可追溯、边界声明 |
| `mechanisms/ui.protest.jsx` | 2 | 候选显示/确认禁用/拒绝 | 交互 |
| `reproducibility.protest.js` | 6 | SHA-256/版本/导出元数据 | 标准向量、稳定哈希 |
| `bayesSensitivity.protest.js` | 7 | 先验/似然扰动区间 | 基线包含、错误处理 |
| `bayesPanel.protest.jsx` | 1 | 敏感性视图 | 区间与边界说明 |
| `exportRecordEnglish.protest.js` | 5 | 英文 JSON/Markdown/CSV | 英文字段、候选、哈希 |
| `phase4_6.protest.js` | 9 | Phase 4.6 预注册、协议、正式结果、随机性、机制诊断 | 冻结哈希、30/30 协议、500+500 配对、0 流失配、候选事件排除 |
| `phase4_7.protest.js` | 7 | Phase 4.7 RNG、随机性、参数 MC、分解、局部/Morris/Sobol | n=5000、种子碰撞、Sobol N=16384 不稳定、结构比较 |

> 合计 **366**（Phase 3.5 的 303 + Phase 3.6 机制 44 + 3.5E/B-006 新增 14 + 英文导出 5）。测试文件名为 `*.protest.js/jsx`，不会与根目录 2.0 测试混跑。

---

## 4. 代表性运行

| 项 | 值 |
| --- | --- |
| 场景 | 古巴导弹危机（1962） |
| 种子 | 22 |
| 回合数 | 10 |
| 结局 | 妥协降级 |
| 最终紧张度 | 26.8（v1） |
| 文件 | `baseline/representative-run-cuban-seed22.json`（v1 基线） |

用途：

- 后续改动若影响古巴 seed 22 的轨迹，必须显式说明原因；
- 论文/演示可用作“可复现”示例；
- 不构成历史验证。

---

## 5. 已知测试缺口

| 缺口 | 风险 | 计划 |
| --- | --- | --- |
| 无 E2E（浏览器点击流） | UI 回归漏检 | Phase 3.7 Playwright |
| 仅 Chromium | 跨浏览器差异 | Phase 3.7 Firefox/Safari |
| 无覆盖率报告 | 盲区 | Phase 3.7 |
| 无性能基准 | 大样本卡顿 | Phase 3.7 |
| 无视觉回归 | UI 布局漂移 | Phase 3.7 |
| 无跨版本哈希 | 复现性 | Phase 3.7 |
| 无真实用户测试 | 可用性/理解 | Phase 3.8 |

---

## 6. 回归政策

1. 任何代码改动必须运行全量测试（v1 冻结时 833 项；v2 当前 850 项）；
2. 若测试数变化，必须是“新增/删除测试”的明确决定，并在 `CHANGELOG.md` 记录；
3. 不得为了通过测试而删除/放宽有效断言；
4. 失败测试必须修复或明确记录为已知限制；
5. 涉及 schema/存储/导入导出/证据/贝叶斯/机制/场景的改动，必须增加专项回归；
6. 提交前运行 `git diff --check`；
7. 构建成功不等于科学有效；测试通过不等于论文可发表。

---

## 7. 构建基线说明

- 基线构建使用 tag 内源码，输出到 `baseline/build`；
- 当前构建使用移除佩洛西后的源码，输出到 `dist-standalone` 并生成顶层 HTML；
- 体积差异来自场景数据减少，不是算法变化；
- 若依赖版本变化导致体积/哈希变化，记录在 `CHANGELOG.md`。

---

## 8. 验收

- [x] 测试基线记录（166 项）
- [x] 构建基线记录（391.92 kB / 118.73 kB）
- [x] 代表性运行保存
- [x] 环境/校验值记录
- [x] 回归政策
- [ ] E2E/跨浏览器/性能（Phase 3.7）
- [ ] 覆盖率报告（Phase 3.7）

#!/usr/bin/env node
/**
 * Phase 4.4 trace evaluation.
 *
 * Checks independent event-generation rules, trace non-interference, state
 * recomputation, decision-input and probability accuracy, and recording cost.
 * It does not add production features and does not modify the model.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';

import { 运行推演 } from '../../src/logic/simulation.js';
import { 校验轨迹 } from '../../src/tracing/integrity.js';
import { 查询事件, 解释行动 } from '../../src/tracing/query.js';
import { 构建导出记录, 导出JSON } from '../../src/logic/exportRecord.js';
import { 提取事件候选机制 } from '../../src/mechanisms/matcher.js';
import { 获取模型版本 } from '../../src/logic/modelVersion.js';

const 根 = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const 场景目录 = path.join(根, 'benchmarks', 'scenarios');
const 输出目录 = path.join(根, 'results', 'raw', 'tracing');
const 处理目录 = path.join(根, 'results', 'processed', 'tracing');
const 图目录 = path.join(根, 'figures', 'trace_integrity');
const 种子列表 = [1001, 1002, 1003, 1004, 1005];
const 场景文件 = ['SYN-05.json', 'SYN-08.json', 'SYN-09-fast.json'];
const 行动攻击性 = {
  concede: 0,
  negotiate: 0.12,
  signal: 0.34,
  coalition: 0.24,
  delay: 0.04,
  legal: 0.18,
  sanction: 0.44,
  limited: 0.64,
  full: 1,
  exercise: 0.62,
};

function 读取JSON(路径) {
  return JSON.parse(fs.readFileSync(路径, 'utf8'));
}

function 稳定文本(值) {
  if (Array.isArray(值)) return `[${值.map(稳定文本).join(',')}]`;
  if (值 && typeof 值 === 'object') {
    return `{${Object.keys(值).sort().map((k) => `${JSON.stringify(k)}:${稳定文本(值[k])}`).join(',')}}`;
  }
  return JSON.stringify(值);
}

function 哈希(文本) {
  return crypto.createHash('sha256').update(文本).digest('hex');
}

function 写(路径, 对象) {
  fs.mkdirSync(path.dirname(路径), { recursive: true });
  fs.writeFileSync(路径, `${JSON.stringify(对象, null, 2)}\n`, 'utf8');
}

function 近似(a, b, 容差 = 1e-6) {
  return Number.isFinite(Number(a)) && Number.isFinite(Number(b)) && Math.abs(Number(a) - Number(b)) <= 容差;
}

function 取整(x, n = 4) {
  const p = 10 ** n;
  return Math.round((Number(x) + Number.EPSILON) * p) / p;
}

function 敌意(b) {
  const 总 = Number(b?.alpha) + Number(b?.beta);
  return 总 > 0 ? Math.min(1, Math.max(0, Number(b.beta) / 总)) : 0.5;
}

function 行动(id, 回合) {
  return (回合?.动作 || []).find((a) => a.行为体id === id);
}

function 检查单次(记录, 场景) {
  const 错误 = [];
  const 检查 = [];
  const 警告 = [];
  const 事件 = 记录.事件 || [];
  const 回合列表 = 记录.回合 || [];
  const actors = 场景.行为体.map((a) => a.id);
  const n = actors.length;
  const 基础校验 = 校验轨迹(事件, {
    run_id: 记录.记录id,
    预期行为体: actors,
    预期干预: false,
  });
  if (!基础校验.通过) 错误.push(...基础校验.错误.map((e) => `integrity: ${e}`));
  警告.push(...基础校验.警告);

  // 1. Independent per-round event generation rules.
  for (const 回合 of 回合列表) {
    const r = 回合.回合;
    const 本轮 = 事件.filter((e) => e.round === r);
    const 数 = (类型) => 本轮.filter((e) => e.event_type === 类型).length;
    if (数('Observation') !== n) 错误.push(`round ${r}: Observation count ${数('Observation')} != ${n}`);
    if (数('Decision') !== n) 错误.push(`round ${r}: Decision count ${数('Decision')} != ${n}`);
    if (数('Action') !== n) 错误.push(`round ${r}: Action count ${数('Action')} != ${n}`);
    if (数('BeliefUpdate') !== n) 错误.push(`round ${r}: BeliefUpdate count ${数('BeliefUpdate')} != ${n}`);
    if (数('Environmental') !== 1) 错误.push(`round ${r}: Environmental count ${数('Environmental')} != 1`);
    if (数('StateTransition') !== 1) 错误.push(`round ${r}: StateTransition count ${数('StateTransition')} != 1`);
    if (数('Interaction') > 1) 错误.push(`round ${r}: Interaction count ${数('Interaction')} > 1`);
    for (const actor of actors) {
      for (const 类型 of ['Observation', 'Decision', 'Action', 'BeliefUpdate']) {
        const 数项 = 本轮.filter((e) => e.event_type === 类型 && e.actor_id === actor).length;
        if (数项 !== 1) 错误.push(`round ${r} ${actor}: ${类型} count ${数项} != 1`);
      }
    }
  }
  const 终止 = 事件.filter((e) => e.event_type === 'Termination');
  if (终止.length !== 1) 错误.push(`Termination count ${终止.length} != 1`);
  const 互动数 = 事件.filter((e) => e.event_type === 'Interaction').length;
  const 期望总数 = 回合列表.length * (4 * n + 2) + 互动数 + 1;
  if (事件.length !== 期望总数) 错误.push(`total event count ${事件.length} != independent rule ${期望总数}`);
  检查.push({
    id: 'TRACE-01-event-generation-rules',
    pass: 错误.length === 0,
    expected_total: 期望总数,
    actual_total: 事件.length,
    interaction_events: 互动数,
  });

  // 2. Identity and sequence.
  const ids = 事件.map((e) => e.event_id);
  if (new Set(ids).size !== ids.length) 错误.push('event_id is not unique');
  const 序号 = 事件.map((e) => e.sequence);
  if (序号.some((x, i) => x !== i + 1)) 错误.push('event sequence is not contiguous from 1');
  检查.push({ id: 'TRACE-02-identity-sequence', pass: new Set(ids).size === ids.length && 序号.every((x, i) => x === i + 1) });

  // 3. References.
  const 索引 = new Map(事件.map((e) => [e.event_id, e]));
  const 引用错误 = [];
  for (const e of 事件) {
    for (const id of [...(e.parent_event_ids || []), ...(e.related_event_ids || [])]) {
      if (!索引.has(id)) 引用错误.push(`${e.event_id} -> ${id}`);
      if (id === e.event_id) 引用错误.push(`${e.event_id} -> self`);
    }
  }
  错误.push(...引用错误.map((x) => `reference: ${x}`));
  检查.push({ id: 'TRACE-03-references', pass: 引用错误.length === 0, checked: 事件.length });

  // 4. Decision inputs and probabilities.
  const 决策错误 = [];
  const 状态快照 = 记录.状态快照 || [];
  for (const 回合 of 回合列表) {
    const r = 回合.回合;
    const 观察 = 事件.filter((e) => e.round === r && e.event_type === 'Observation');
    const 决策Events = 事件.filter((e) => e.round === r && e.event_type === 'Decision');
    const 行动Events = 事件.filter((e) => e.round === r && e.event_type === 'Action');
    const 上回合 = 回合列表.find((x) => x.回合 === r - 1);
    for (const actor of actors) {
      const obs = 观察.find((e) => e.actor_id === actor);
      const dec = 决策Events.find((e) => e.actor_id === actor);
      const act = 行动Events.find((e) => e.actor_id === actor);
      if (!obs || !dec || !act) continue;
      if (dec.decision_rule_id !== 'rule:weighted-score-softmax/v1') {
        决策错误.push(`round ${r} ${actor}: invalid decision_rule_id`);
      }
      if (!近似(dec.decision_inputs?.上下文?.威胁, obs.observations?.威胁, 1e-6)) {
        决策错误.push(`round ${r} ${actor}: decision threat != observation threat`);
      }
      const 对手 = actors.filter((a) => a !== actor);
      const 期望合作 = 上回合
        ? 对手.reduce((s, o) => s + (1 - (行动攻击性[行动(o, 上回合)?.行动] ?? 0.5)), 0) / 对手.length
        : 场景.parameters.初始合作度;
      if (!近似(dec.decision_inputs?.上下文?.上轮合作度, 取整(期望合作), 1e-6)) {
        决策错误.push(`round ${r} ${actor}: last cooperation mismatch`);
      }
      const 期望能力 = 对手.reduce((s, o) => {
        const 目标 = 场景.行为体.find((x) => x.id === o);
        return s + (场景.parameters.信息模式 === '能力不完全信息' ? 0.5 : 目标.能力);
      }, 0) / 对手.length;
      if (!近似(dec.decision_inputs?.上下文?.平均对手能力, 取整(期望能力), 1e-6)) {
        决策错误.push(`round ${r} ${actor}: average opponent capability mismatch`);
      }
      const 预 = 状态快照[r - 1]?.行为体?.find((a) => a.id === actor);
      if (预) {
        const 期望威胁 = Math.max(...对手.map((o) => 敌意(预.信念矩阵?.[o])));
        if (!近似(obs.observations?.威胁, 取整(期望威胁), 1e-6)) {
          决策错误.push(`round ${r} ${actor}: observed threat != pre-state Beta hostility`);
        }
      }
      const 分数 = dec.decision_scores || [];
      const 总和 = 分数.reduce((s, x) => s + Number(x.probability), 0);
      if (!近似(总和, 1, 0.001)) 决策错误.push(`round ${r} ${actor}: probabilities sum ${总和}`);
      if (分数.some((x) => !Number.isFinite(x.utility) || !Number.isFinite(x.probability))) {
        决策错误.push(`round ${r} ${actor}: non-finite score`);
      }
      const 温度 = Number(dec.decision_inputs?.温度);
      if (分数.length > 1 && Number.isFinite(温度) && 温度 > 0) {
        const maxU = Math.max(...分数.map((x) => x.utility));
        const exps = 分数.map((x) => Math.exp((x.utility - maxU) / 温度));
        const sumExp = exps.reduce((a, b) => a + b, 0);
        const probs = exps.map((x) => x / sumExp);
        for (let i = 0; i < 分数.length; i += 1) {
          if (!近似(分数[i].probability, probs[i], 0.002)) {
            决策错误.push(`round ${r} ${actor}: probability[${i}] does not match independent softmax`);
            break;
          }
        }
      }
      const 索引值 = Number(dec.random_draws?.selected_index);
      if (Number.isInteger(索引值) && 分数[索引值] && 分数[索引值].action !== act.action) {
        决策错误.push(`round ${r} ${actor}: selected_index does not point to action`);
      }
      const 选中概率 = 分数.find((x) => x.action === act.action)?.probability;
      if (!近似(act.observations?.选择概率, 选中概率, 1e-6)) {
        决策错误.push(`round ${r} ${actor}: action probability != decision score`);
      }
      if (!近似(act.observations?.攻击性, 行动攻击性[act.action], 1e-9)) {
        决策错误.push(`round ${r} ${actor}: action aggression mismatch`);
      }
    }
  }
  错误.push(...决策错误.map((x) => `decision: ${x}`));
  检查.push({ id: 'TRACE-04-decision-inputs-probabilities', pass: 决策错误.length === 0 });

  // 5. Independent state recomputation from snapshots.
  const 状态错误 = [];
  if (!Array.isArray(状态快照) || 状态快照.length !== 回合列表.length + 1) {
    状态错误.push('missing or incomplete full state snapshots');
  } else {
    const lambda = Number(记录.参数.学习率);
    for (const 回合 of 回合列表) {
      const r = 回合.回合;
      const 前 = 状态快照[r - 1];
      const 后 = 状态快照[r];
      if (!前 || !后) continue;
      const 攻击 = actors.map((a) => 行动攻击性[行动(a, 回合)?.行动] ?? 0);
      const 平均 = 取整(攻击.reduce((a, b) => a + b, 0) / n, 4);
      const 最高 = 取整(Math.max(...攻击), 4);
      const 共振 = 最高 >= 0.62 && 平均 >= 0.5 ? 9 : 最高 <= 0.2 ? -7 : 平均 <= 0.25 ? -3 : 0;
      const 目标 = 100 * (0.55 * 平均 + 0.45 * 最高);
      const 期望紧张 = 取整(Math.min(100, Math.max(0, 0.55 * 前.紧张度 + 0.45 * 目标 + 共振)), 2);
      if (!近似(回合.紧张度, 期望紧张, 1e-6)) 状态错误.push(`round ${r}: tension recomputation mismatch`);
      for (const actor of actors) {
        const 前a = 前.行为体.find((a) => a.id === actor);
        const 后a = 后.行为体.find((a) => a.id === actor);
        if (!前a || !后a) continue;
        for (const 对手 of actors.filter((a) => a !== actor)) {
          const h = 行动攻击性[行动(对手, 回合)?.行动] ?? 0;
          const b0 = 前a.信念矩阵?.[对手];
          const b1 = 后a.信念矩阵?.[对手];
          if (!b0 || !b1) continue;
          const 期望Alpha = b0.alpha + (1 - h) * 4 * lambda;
          const 期望Beta = b0.beta + h * 4 * lambda;
          if (!近似(b1.alpha, 期望Alpha, 1e-8) || !近似(b1.beta, 期望Beta, 1e-8)) {
            状态错误.push(`round ${r} ${actor}->${对手}: Beta update mismatch`);
          }
        }
        if (!前a.信任矩阵) {
          const 合作 = actors.filter((a) => a !== actor)
            .reduce((s, o) => s + (1 - (行动攻击性[行动(o, 回合)?.行动] ?? 0.5)), 0) / (n - 1);
          const 期望信任 = 取整(Math.min(1, Math.max(0, 前a.信任 + lambda * (合作 - 前a.信任))), 4);
          if (!近似(后a.信任, 期望信任, 1e-8)) 状态错误.push(`round ${r} ${actor}: trust update mismatch`);
        }
      }
      const env = 事件.find((e) => e.round === r && e.event_type === 'Environmental');
      if (env) {
        if (!近似(env.pre_state?.紧张度, 前.紧张度, 1e-6)) 状态错误.push(`round ${r}: env pre != snapshot pre`);
        if (!近似(env.post_state?.紧张度, 后.紧张度, 1e-6)) 状态错误.push(`round ${r}: env post != snapshot post`);
        if (!近似(env.state_delta?.紧张度, 取整(后.紧张度 - 前.紧张度, 2), 1e-6)) {
          状态错误.push(`round ${r}: env delta mismatch`);
        }
      }
    }
  }
  错误.push(...状态错误.map((x) => `state: ${x}`));
  检查.push({ id: 'TRACE-05-independent-state-recomputation', pass: 状态错误.length === 0 });

  // 6. Explainability query resolves for each action event.
  const 查询错误 = [];
  for (const e of 事件.filter((x) => x.event_type === 'Action')) {
    const 解释 = 解释行动(事件, e.event_id);
    if (!解释 || !解释.决策 || !解释.观察) 查询错误.push(`action ${e.event_id}: explanation incomplete`);
  }
  错误.push(...查询错误.map((x) => `query: ${x}`));
  检查.push({ id: 'TRACE-06-action-explanations', pass: 查询错误.length === 0 });

  return {
    pass: 错误.length === 0,
    errors: 错误.slice(0, 30),
    warnings: 警告.slice(0, 10),
    checks: 检查,
  };
}

function 测时(fn, 次 = 3) {
  const 值 = [];
  for (let i = 0; i < 次; i += 1) {
    const t = performance.now();
    fn();
    值.push(performance.now() - t);
  }
  值.sort((a, b) => a - b);
  return 值[Math.floor(值.length / 2)];
}

function 主流程() {
  if (fs.existsSync(输出目录) && fs.readdirSync(输出目录).length) {
    throw new Error(`Refusing to overwrite tracing results: ${输出目录}`);
  }
  fs.mkdirSync(输出目录, { recursive: true });
  fs.mkdirSync(处理目录, { recursive: true });
  fs.mkdirSync(图目录, { recursive: true });

  const 运行结果 = [];
  for (const 文件 of 场景文件) {
    const 包装 = 读取JSON(path.join(场景目录, 文件));
    const 场景 = 包装.scenario;
    for (const 种子 of 种子列表) {
      const 追踪记录 = 运行推演(场景, { 种子, 追踪: true, 状态快照: true });
      const 无追踪记录 = 运行推演(场景, { 种子, 追踪: false, 状态快照: true });
      const 检查 = 检查单次(追踪记录, 场景);
      const 对照键 = {
        回合: 追踪记录.回合,
        结局: 追踪记录.结局,
        行为体终态: 追踪记录.行为体终态,
        参数: 追踪记录.参数,
        初始状态: 追踪记录.初始状态,
        状态快照: 追踪记录.状态快照,
      };
      const 对照键2 = {
        回合: 无追踪记录.回合,
        结局: 无追踪记录.结局,
        行为体终态: 无追踪记录.行为体终态,
        参数: 无追踪记录.参数,
        初始状态: 无追踪记录.初始状态,
        状态快照: 无追踪记录.状态快照,
      };
      const 非干扰 = 哈希(稳定文本(对照键)) === 哈希(稳定文本(对照键2));
      const 事件文本 = JSON.stringify(追踪记录.事件);
      const 追踪毫秒 = 测时(() => 运行推演(场景, { 种子, 追踪: true, 状态快照: true }));
      const 无追踪毫秒 = 测时(() => 运行推演(场景, { 种子, 追踪: false, 状态快照: true }));
      const 内存前 = process.memoryUsage().heapUsed;
      const 临时记录 = 运行推演(场景, { 种子, 追踪: true, 状态快照: true });
      const 内存后 = process.memoryUsage().heapUsed;
      const 校验毫秒 = 测时(() => 校验轨迹(临时记录.事件));
      const 查询毫秒 = 测时(() => 查询事件(临时记录.事件, { event_type: 'Action', round: 1 }));
      let 导出字节 = 0;
      const 导出毫秒 = 测时(() => {
        const 导出 = 构建导出记录({
          场景,
          记录: 临时记录,
          机制: null,
          贝叶斯: null,
          证据: [],
          元数据: { purpose: 'Phase 4.4 trace cost measurement' },
        });
        const 文本 = 导出JSON(导出);
        导出字节 = Buffer.byteLength(文本, 'utf8');
      }, 1);
      const 机制 = 提取事件候选机制(追踪记录);
      运行结果.push({
        scenario_file: 文件,
        scenario_id: 场景.id,
        seed: 种子,
        outcome: 追踪记录.结局.标签,
        rounds: 追踪记录.回合.length,
        event_count: 追踪记录.事件.length,
        event_bytes: Buffer.byteLength(事件文本, 'utf8'),
        trace_integrity: 校验轨迹(追踪记录.事件, { 预期行为体: 场景.行为体.map((a) => a.id) }).通过,
        checks: 检查.checks,
        check_pass: 检查.pass,
        check_errors: 检查.errors,
        non_interference: 非干扰,
        non_interference_fields: ['回合', '结局', '行为体终态', '参数', '初始状态', '状态快照'],
        candidate_count: 机制.候选.length,
        cost: {
          trace_ms_median: Number(追踪毫秒.toFixed(3)),
          no_trace_ms_median: Number(无追踪毫秒.toFixed(3)),
          trace_overhead_ms: Number((追踪毫秒 - 无追踪毫秒).toFixed(3)),
          heap_delta_bytes_rough: 内存后 - 内存前,
          integrity_check_ms_median: Number(校验毫秒.toFixed(3)),
          query_ms_median: Number(查询毫秒.toFixed(3)),
          export_ms: Number(导出毫秒.toFixed(3)),
          export_bytes: 导出字节,
          note: 'Heap delta is rough because garbage collection is not controlled.',
        },
      });
    }
  }

  const 汇总 = {
    schema: 'crisistrace-trace-evaluation/v1',
    phase: '4.4',
    created_at: new Date().toISOString(),
    model_version: 获取模型版本(),
    seeds: 种子列表,
    scenarios: 场景文件,
    run_count: 运行结果.length,
    all_checks_pass: 运行结果.every((r) => r.check_pass),
    all_non_interference: 运行结果.every((r) => r.non_interference),
    all_trace_integrity: 运行结果.every((r) => r.trace_integrity),
    failures: 运行结果.filter((r) => !r.check_pass || !r.non_interference || !r.trace_integrity),
    runs: 运行结果,
    boundary:
      'Event counts, state recomputation, and timing are model-internal software checks. They do not validate the model against real crises or establish general efficiency.',
  };
  const 原始路径 = path.join(输出目录, 'trace_evaluation.json');
  写(原始路径, 汇总);
  写(path.join(处理目录, 'summary.json'), {
    schema: 'crisistrace-trace-evaluation-summary/v1',
    run_count: 汇总.run_count,
    all_checks_pass: 汇总.all_checks_pass,
    all_non_interference: 汇总.all_non_interference,
    all_trace_integrity: 汇总.all_trace_integrity,
    event_count_range: [Math.min(...运行结果.map((r) => r.event_count)), Math.max(...运行结果.map((r) => r.event_count))],
    event_bytes_range: [Math.min(...运行结果.map((r) => r.event_bytes)), Math.max(...运行结果.map((r) => r.event_bytes))],
    trace_ms_range: [Math.min(...运行结果.map((r) => r.cost.trace_ms_median)), Math.max(...运行结果.map((r) => r.cost.trace_ms_median))],
    no_trace_ms_range: [Math.min(...运行结果.map((r) => r.cost.no_trace_ms_median)), Math.max(...运行结果.map((r) => r.cost.no_trace_ms_median))],
    export_bytes_range: [Math.min(...运行结果.map((r) => r.cost.export_bytes)), Math.max(...运行结果.map((r) => r.cost.export_bytes))],
    boundary: 汇总.boundary,
  });

  // Simple SVG bar chart: events per run.
  const 最大事件 = Math.max(...运行结果.map((r) => r.event_count), 1);
  const 宽 = 900;
  const 高 = 320;
  const barW = Math.max(6, Math.floor((宽 - 80) / 运行结果.length));
  const bars = 运行结果.map((r, i) => {
    const h = Math.round((r.event_count / 最大事件) * 220);
    return `<rect x="${50 + i * barW}" y="${280 - h}" width="${barW - 2}" height="${h}" fill="#5B8DEF"><title>${r.scenario_file} seed ${r.seed}: ${r.event_count}</title></rect>`;
  }).join('');
  fs.writeFileSync(path.join(图目录, 'event_counts.svg'), `<svg xmlns="http://www.w3.org/2000/svg" width="${宽}" height="${高}" viewBox="0 0 ${宽} ${高}"><text x="20" y="24" font-size="16">Events per traced run (Phase 4.4 verification seeds)</text><line x1="45" y1="280" x2="${宽 - 20}" y2="280" stroke="#333"/>${bars}<text x="20" y="308" font-size="12">${运行结果.length} runs; max ${最大事件} events</text></svg>\n`);

  process.stdout.write(`${JSON.stringify({
    ok: true,
    runs: 汇总.run_count,
    all_checks_pass: 汇总.all_checks_pass,
    all_non_interference: 汇总.all_non_interference,
    all_trace_integrity: 汇总.all_trace_integrity,
    failures: 汇总.failures.length,
  }, null, 2)}\n`);
}

try {
  主流程();
} catch (错误) {
  process.stderr.write(`Trace evaluation failed: ${错误?.stack || 错误}\n`);
  process.exitCode = 1;
}

/**
 * Phase 3.10 — 研究标识与跨模块溯源。
 *
 * 纯函数：只读取已有场景、推演记录、事件、机制、证据和实验配置，
 * 生成稳定标识与引用检查。不补造事件，不推断因果，不把“同一次运行”
 * 扩大解释为“同一因果机制”。
 */

import { sha256 } from '../logic/hash.js';
import { 获取模型版本 } from '../logic/modelVersion.js';
import { 研究包schema, 溯源schema } from './constants.js';

export function 稳定序列化(值) {
  if (值 === null || typeof 值 !== 'object') return JSON.stringify(值 ?? null);
  if (Array.isArray(值)) return `[${值.map((项) => 稳定序列化(项)).join(',')}]`;
  const 键 = Object.keys(值).sort();
  return `{${键.map((k) => `${JSON.stringify(k)}:${稳定序列化(值[k])}`).join(',')}}`;
}

export function 稳定哈希(值) {
  return sha256(稳定序列化(值));
}

export function 短哈希(值, 长度 = 12) {
  return 稳定哈希(值).slice(0, Math.max(4, Math.min(64, 长度)));
}

export function 场景指纹(场景) {
  if (!场景 || typeof 场景 !== 'object') return null;
  return 稳定哈希({
    id: 场景.id,
    name: 场景.name,
    行为体: 场景.行为体,
    parameters: 场景.parameters,
    行动集: 场景.行动集,
    initialConditions: 场景.initialConditions,
    时间段: 场景.时间段,
    时间起点: 场景.时间起点,
    每回合天数: 场景.每回合天数,
    actionAliases: 场景.actionAliases || 场景.行动别名 || null,
  });
}

/**
 * 研究标识。study_id 由场景指纹、种子和模型版本决定；
 * 同一场景/种子/模型版本重跑得到同一个 study_id，便于发现“换了输入却沿用旧结论”。
 */
export function 研究标识({ 场景, 记录, 种子 } = {}) {
  const scenarioId = 文本(场景?.id) || 文本(记录?.场景id) || 'unknown-scenario';
  const scenarioFingerprint = 场景指纹(场景);
  const runId = 文本(记录?.记录id);
  const seed = 有效种子(种子 ?? 记录?.种子);
  const version = 文本(记录?.追踪?.模型版本) || 获取模型版本();
  const studyId = `study-${短哈希({
    scenario_id: scenarioId,
    scenario_fingerprint: scenarioFingerprint,
    seed,
    model_version: version,
  })}`;
  return {
    study_id: studyId,
    scenario_id: scenarioId,
    scenario_fingerprint: scenarioFingerprint,
    run_id: runId || null,
    seed,
    model_version: version,
  };
}

/**
 * 构建跨模块溯源图。节点只引用真实存在的数据；缺失的模块不会伪造节点。
 */
export function 构建溯源图({
  场景,
  记录,
  机制,
  机制审阅,
  事件候选机制,
  贝叶斯,
  证据 = [],
  反事实 = null,
  不确定性 = null,
} = {}) {
  const 标识 = 研究标识({ 场景, 记录 });
  const nodes = [];
  const edges = [];

  const addNode = (node) => {
    nodes.push(node);
    for (const 依赖 of node.depends_on || []) {
      edges.push({ from: 依赖, to: node.id, relation: 'data_dependency' });
    }
  };

  if (场景) {
    addNode({
      id: `scenario:${标识.scenario_id}`,
      type: 'scenario',
      label: 场景.name || 场景.shortName || 标识.scenario_id,
      source: 'researcher_input',
      record_id: 标识.scenario_id,
      depends_on: [],
      fingerprint: 标识.scenario_fingerprint,
    });
  }

  const 事件 = Array.isArray(记录?.事件) ? 记录.事件 : [];
  const 事件ids = new Set(事件.map((e) => 文本(e?.event_id)).filter(Boolean));

  if (记录) {
    addNode({
      id: `run:${标识.run_id || 标识.study_id}`,
      type: 'simulation_run',
      label: `Run ${标识.run_id || '(no id)'}`,
      source: 'simulation_output',
      record_id: 标识.run_id || null,
      depends_on: 场景 ? [`scenario:${标识.scenario_id}`] : [],
      seed: 记录.种子 ?? null,
      model_version: 文本(记录.追踪?.模型版本) || null,
    });
    addNode({
      id: `events:${标识.run_id || 标识.study_id}`,
      type: 'event_trace',
      label: `${事件.length} structured events`,
      source: 'simulation_output',
      record_id: 标识.run_id || null,
      depends_on: [`run:${标识.run_id || 标识.study_id}`],
      event_count: 事件.length,
    });
  }

  const 环节 = Array.isArray(机制?.环节) ? 机制.环节 : [];
  if (机制 && 环节.length) {
    addNode({
      id: `mechanism-chain:${文本(机制.记录id) || 标识.run_id || 标识.study_id}`,
      type: 'candidate_mechanism_chain',
      label: `${环节.length} candidate steps`,
      source: 'candidate_mechanism',
      depends_on: 记录 ? [`events:${标识.run_id || 标识.study_id}`] : [],
      confirmed_steps: 环节.filter((s) => s.确认 === true).length,
    });
  }

  const 候选 = Array.isArray(事件候选机制?.候选) ? 事件候选机制.候选 : [];
  if (候选.length || 事件候选机制) {
    addNode({
      id: `mechanism-candidates:${文本(事件候选机制?.run_id) || 标识.run_id || 标识.study_id}`,
      type: 'event_level_candidates',
      label: `${候选.length} matched candidates`,
      source: 'candidate_mechanism',
      depends_on: 记录 ? [`events:${标识.run_id || 标识.study_id}`] : [],
      candidate_ids: 候选.map((c) => 文本(c?.candidate_id)).filter(Boolean),
    });
  }

  const 证据列表 = Array.isArray(证据) ? 证据 : [];
  for (const e of 证据列表) {
    const id = 文本(e?.id);
    if (!id) continue;
    addNode({
      id: `evidence:${id}`,
      type: 'evidence',
      label: 文本(e?.标题) || id,
      source: 文本(e?.epistemic_source) === 'EMPIRICAL_EVIDENCE'
        ? 'empirical_evidence'
        : (文本(e?.epistemic_source) || 'unspecified'),
      depends_on: [],
      access: 文本(e?.公开权限, 'unknown'),
      linked_hypothesis: 文本(e?.关联假说id) || null,
      linked_mechanism_step: 文本(e?.关联环节id) || null,
      derived_from_simulation: e?.derived_from_simulation === true,
      derived_from_candidate_mechanism: e?.derived_from_candidate_mechanism === true,
    });
  }

  if (贝叶斯 && Array.isArray(贝叶斯?.假说) && 贝叶斯.假说.length) {
    const 证据ids = 证据列表.map((e) => `evidence:${文本(e?.id)}`).filter((x) => x !== 'evidence:');
    addNode({
      id: `bayesian:${标识.study_id}`,
      type: 'bayesian_evaluation',
      label: `${贝叶斯.假说.length} competing explanations`,
      source: 'researcher_input',
      depends_on: 证据ids,
      hypothesis_count: 贝叶斯.假说.length,
      observation_source: 文本(贝叶斯?.观察来源, 'researcher'),
    });
  }

  if (反事实) {
    const 基线 = 反事实?.基准 || 反事实?.baseline || null;
    const 基线id = 文本(基线?.baseline_run_id) || 文本(反事实?.baseline_run_id) || 'unrecorded-baseline';
    addNode({
      id: `counterfactual-baseline:${基线id}`,
      type: 'counterfactual_baseline',
      label: `Baseline ${基线id}`,
      source: 'simulation_output',
      depends_on: [`scenario:${标识.scenario_id}`],
      seed: 基线?.seed ?? 反事实?.种子 ?? null,
    });
    const 比较 = 反事实?.比较 || 反事实?.comparison || null;
    const 配对 = 反事实?.配对 || 反事实?.paired || null;
    if (比较) {
      addNode({
        id: `counterfactual-comparison:${基线id}`,
        type: 'counterfactual_comparison',
        label: 文本(比较?.status, 'comparison'),
        source: 'simulation_output',
        depends_on: [`counterfactual-baseline:${基线id}`],
        comparable: 比较?.comparable === true,
      });
    }
    if (配对) {
      addNode({
        id: `counterfactual-paired:${基线id}`,
        type: 'paired_counterfactual',
        label: `${配对?.replications ?? 配对?.汇总?.配对数 ?? '?'} pairs`,
        source: 'simulation_output',
        depends_on: [`counterfactual-baseline:${基线id}`],
      });
    }
  }

  if (不确定性) {
    const 设计 = 不确定性?.设计 || 不确定性?.design || null;
    const 结果 = 不确定性?.结果 || 不确定性?.monte_carlo || null;
    const id = `uncertainty:${标识.study_id}`;
    addNode({
      id,
      type: 'uncertainty_analysis',
      label: 文本(设计?.sampling_strategy, 'uncertainty analysis'),
      source: 'simulation_output',
      depends_on: 场景 ? [`scenario:${标识.scenario_id}`] : [],
      replications: 结果?.n ?? 不确定性?.次数 ?? null,
      design_seed: 结果?.seed ?? null,
      design_parameters: Array.isArray(设计?.parameters)
        ? 设计.parameters.map((p) => 文本(p?.name)).filter(Boolean)
        : [],
    });
    const 已产生 = [
      ['decomposition', 不确定性?.分解 || 不确定性?.decomposition],
      ['stability', 不确定性?.稳定 || 不确定性?.stability],
      ['local_sensitivity', 不确定性?.局部 || 不确定性?.local_sensitivity],
      ['morris', 不确定性?.morris],
      ['sobol', 不确定性?.sobol分析 || 不确定性?.sobol],
      ['calibration', 不确定性?.校准结果 || 不确定性?.calibration],
    ].filter(([, v]) => Boolean(v));
    for (const [类型, 值] of 已产生) {
      addNode({
        id: `${类型}:${标识.study_id}`,
        type: 类型,
        label: 文本(值?.schema, 类型),
        source: 'simulation_output',
        depends_on: [id],
      });
    }
  }

  return {
    schema: 溯源schema,
    study: 标识,
    nodes,
    edges,
    event_ids_available: [...事件ids],
  };
}

/**
 * 检查跨模块引用是否真实有效。
 * 只报告结构引用问题，不评价理论是否正确。
 */
export function 验证溯源引用({
  场景,
  记录,
  机制,
  事件候选机制,
  贝叶斯,
  证据 = [],
  反事实 = null,
  不确定性 = null,
} = {}) {
  const errors = [];
  const warnings = [];
  const checks = [];

  const push = (name, ok, detail = '') => {
    checks.push({ check: name, ok, detail });
    if (!ok) errors.push(`${name}: ${detail}`);
  };

  push('scenario_present', Boolean(场景?.id), 'scene id is missing');
  if (记录 && 场景 && 文本(记录.场景id) && 文本(记录.场景id) !== 文本(场景.id)) {
    push('run_scenario_match', false, `run scenario ${记录.场景id} ≠ current ${场景.id}`);
  } else {
    push('run_scenario_match', true, '');
  }

  const 事件 = Array.isArray(记录?.事件) ? 记录.事件 : [];
  const 事件ids = new Set(事件.map((e) => 文本(e?.event_id)).filter(Boolean));
  const 回合ids = new Set((记录?.回合 || []).map((t) => `turn-${t.回合}`));

  if (机制?.环节) {
    if (文本(机制.记录id) && 记录?.记录id && 文本(机制.记录id) !== 文本(记录.记录id)) {
      push('mechanism_run_match', false, `mechanism chain belongs to ${机制.记录id}, current run is ${记录.记录id}`);
    } else {
      push('mechanism_run_match', true, '');
    }
    const 缺失锚点 = [];
    for (const 步 of 机制.环节) {
      for (const 锚点 of 步?.锚点 || []) {
        if (锚点 === 'init' || 锚点 === 'outcome') continue;
        if (锚点.startsWith('turn-')) {
          const 回合 = 锚点.split('-')[1];
          if (!回合ids.has(`turn-${回合}`)) 缺失锚点.push(`${步.id}:${锚点}`);
        }
      }
    }
    push('mechanism_anchor_rounds', 缺失锚点.length === 0, 缺失锚点.slice(0, 5).join(', '));
  }

  if (事件候选机制) {
    if (文本(事件候选机制.run_id) && 记录?.记录id && 文本(事件候选机制.run_id) !== 文本(记录.记录id)) {
      push('event_candidate_run_match', false, `candidates belong to ${事件候选机制.run_id}`);
    } else {
      push('event_candidate_run_match', true, '');
    }
    const 缺失 = [];
    for (const c of 事件候选机制.候选 || []) {
      const ids = [c?.anchor_event_id, ...(c?.matched_event_ids || [])].filter(Boolean);
      for (const id of ids) if (!事件ids.has(文本(id))) 缺失.push(`${c?.candidate_id || '?'}:${id}`);
    }
    push('event_candidate_event_ids', 缺失.length === 0, 缺失.slice(0, 5).join(', '));
  }

  if (贝叶斯) {
    const 假说ids = new Set((贝叶斯.假说 || []).map((h) => 文本(h?.id)));
    const 孤立 = (证据 || [])
      .filter((e) => 文本(e?.关联假说id) && !假说ids.has(文本(e.关联假说id)))
      .map((e) => 文本(e?.id));
    push('evidence_hypothesis_links', 孤立.length === 0, 孤立.join(', '));
    if (贝叶斯?.观察来源 === 'simulation_demo') {
      warnings.push('The observation E is explicitly marked as a simulation demo, not independent empirical evidence.');
    }
  }

  if (机制?.环节) {
    const 环节ids = new Set((机制.环节 || []).map((s) => 文本(s?.id)).filter(Boolean));
    const 孤立环节 = (证据 || [])
      .filter((e) => 文本(e?.关联环节id) && !环节ids.has(文本(e.关联环节id)))
      .map((e) => 文本(e?.id));
    // 机制链会随新种子/新推演变化；旧证据的环境关联可能失效。
    // 这是需要研究者复核的陈旧链接，不应阻止导出整个研究包。
    checks.push({
      check: 'evidence_mechanism_links',
      ok: 孤立环节.length === 0,
      severity: 孤立环节.length ? 'warning' : 'info',
      detail: 孤立环节.join(', '),
    });
    if (孤立环节.length) {
      warnings.push(
        `Evidence items reference mechanism steps that are absent from the current chain: ${孤立环节.join(', ')}. Review or relink them.`,
      );
    }
  }

  if (反事实) {
    const 基线 = 反事实?.基准 || 反事实?.baseline || null;
    const 基线id = 文本(基线?.baseline_run_id) || 文本(反事实?.baseline_run_id);
    push('counterfactual_baseline_id', Boolean(基线id), 'counterfactual has no baseline_run_id');
    if (基线?.scenario_id && 场景?.id && 文本(基线.scenario_id) !== 文本(场景.id)) {
      push('counterfactual_scenario_match', false, `baseline scenario ${基线.scenario_id} ≠ ${场景.id}`);
    } else {
      push('counterfactual_scenario_match', true, '');
    }
    const 比较 = 反事实?.比较 || 反事实?.comparison;
    const 前缀 = 比较?.prefix_check || 比较?.前缀校验;
    if (比较?.comparable === true && 前缀 && (前缀.一致 === false || 前缀.consistent === false)) {
      push('counterfactual_prefix', false, 'prefix check failed but comparison is marked comparable');
    }
  }

  if (不确定性) {
    const 设计 = 不确定性?.设计 || 不确定性?.design || null;
    const 结果 = 不确定性?.结果 || 不确定性?.monte_carlo || null;
    if (设计 && 结果) {
      const 设计参数 = new Set((设计.parameters || []).map((p) => 文本(p?.name)));
      const 结果参数 = new Set((结果.design?.parameters || []).map((p) => 文本(p?.name)));
      const 不一致 = [...设计参数].filter((x) => !结果参数.has(x));
      push('uncertainty_design_matches_result', 不一致.length === 0, `result design missing ${不一致.join(', ')}`);
      if (结果.n !== undefined && 不确定性?.次数 !== undefined && Number(结果.n) !== Number(不确定性.次数)) {
        warnings.push(`Recorded replications ${不确定性.次数} differ from result n=${结果.n}.`);
      }
    } else {
      warnings.push('Uncertainty module is present without a complete design/result pair.');
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    checks,
  };
}

export function 文本(值, 默认 = '') {
  if (typeof 值 === 'string') return 值;
  if (值 === null || 值 === undefined) return 默认;
  return String(值);
}

function 有效种子(值) {
  if (值 === '' || 值 === null || 值 === undefined) return null;
  const n = Number(值);
  return Number.isFinite(n) ? Math.trunc(n) : null;
}

export { 研究包schema };

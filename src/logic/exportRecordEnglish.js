/**
 * English research-record export.
 *
 * This is a presentation-layer export for international readers. The
 * canonical internal record keeps Chinese keys for import compatibility.
 * English candidates remain model-internal hypotheses, not empirical
 * causal mechanisms.
 */

import { 行动英, 结局英, 英文角色, 英文严重程度, 英文诊断类型, 机制名英, 证据强度英, 互动英, 属性英 } from '../i18n/en.js';
import {
  条件描述英,
  中间状态英,
  替代解释英,
  不能证明英,
  缺失证据英,
} from '../i18n/mechanism.js';

const 方法边界英 = [
  'This record is one possible trajectory under explicit modeling assumptions, not a prediction of real history or real-world conflict.',
  'Actor parameters (capability, resolve, risk tolerance, trust, position) are researcher assumptions, not measurements of real decision-makers.',
  'Candidate mechanism chains are extracted by deterministic rules and require researcher confirmation; they are not causal proof.',
  'Priors and P(E|H) in the Bayesian comparison are entered manually by the researcher; the system only normalizes them.',
  'P(E|H) and P(E|¬H) in the evidence layer are researcher inputs; ¬H means all alternatives to the focal hypothesis.',
  'Sequential Bayesian updating assumes conditional independence; same-source items can be flagged and discounted or excluded by the researcher.',
  'Van Evera test types are derived from researcher-coded certainty and uniqueness; the system does not decide whether a hypothesis holds.',
  'Counterfactual trajectories force one action and rerun with the same seed; they are conditional comparisons, not predictions or causal identification.',
  'Event-level candidate mechanisms are rule-matched model-internal event sequences, not empirically validated causal mechanisms.',
  'The core workflow runs without any cloud model; optional API text is disabled by default and never writes academic judgments.',
];

function 行动(动作) {
  return {
    actor_id: 动作.行为体id,
    actor_name: 动作.名称,
    role: 英文角色[动作.角色] || 动作.角色,
    action: 动作.行动,
    action_label: 行动英(动作.行动),
    aggression: 动作.攻击性,
    perceived_threat: 动作.感知威胁,
    selection_probability: 动作.选择概率,
    utility: 动作.效用,
    intervention: Boolean(动作.干预),
  };
}

function 英文场景(场景) {
  if (!场景) return null;
  return {
    id: 场景.id,
    name: 场景.name,
    short_name: 场景.shortName,
    era: 场景.era,
    tag: 场景.tag,
    background: 场景.background,
    research_question: 场景.question,
    outcome_variable: 场景.outcomeVariable,
    period: 场景.时间段,
    start_date: 场景.时间起点,
    days_per_round: 场景.每回合天数,
    initial_conditions: 场景.initialConditions,
    actors: (场景.行为体 || []).map((a) => ({
      id: a.id,
      name: a.名称,
      short_name: a.简称,
      role: 英文角色[a.角色] || a.角色,
      capability: a.能力,
      resolve: a.决心,
      risk_tolerance: a.风险容忍,
      initial_trust: a.初始信任,
      position: a.立场,
      interests: (a.利益 || []).map((x) => ({ name: x.名称, weight: x.权重 })),
    })),
    historical: 场景.historical
      ? {
          outcome: 结局英(场景.historical.outcome),
          summary: 场景.historical.summary,
          key_events: 场景.historical.keyEvents,
          references: 场景.historical.references,
        }
      : null,
  };
}

function 英文回合(回合) {
  return {
    round: 回合.回合,
    time: 回合.时间,
    tension: 回合.紧张度,
    tension_change: 回合.紧张度变化,
    aggression: {
      mean: 回合.攻击性?.平均,
      max: 回合.攻击性?.最高,
    },
    actions: (回合.动作 || []).map(行动),
    interactions: (回合.互动 || []).map((e) => 互动英(e.类型)),
  };
}

function 英文值(值) {
  if (Array.isArray(值)) return 值.map(英文值);
  if (值 && typeof 值 === 'object') {
    if (值.类型) return { type: 互动英(值.类型) };
    return Object.fromEntries(Object.entries(值).map(([k, v]) => [k, 英文值(v)]));
  }
  return 值;
}

function 英文候选(候选) {
  return {
    candidate_id: 候选.candidate_id,
    run_id: 候选.run_id,
    mechanism_id: 候选.mechanism_id,
    mechanism_name: 机制名英(候选.mechanism_id, 候选.mechanism_name),
    match_status: 候选.match_status,
    rule_satisfaction: 候选.rule_satisfaction,
    rule_satisfaction_meaning: 'Rule satisfaction = satisfied condition weight / total non-exclusion condition weight; not a probability that the mechanism is true.',
    required_satisfied: 候选.required_satisfied,
    required_total: 候选.required_total,
    matched_event_ids: 候选.matched_event_ids,
    round_start: 候选.round_start,
    round_end: 候选.round_end,
    conditions: (候选.conditions || []).map((c) => ({
      rule_id: c.rule_id,
      description: 条件描述英(c.rule_id, c.description),
      required: c.required,
      satisfied: c.satisfied,
      evidence_event_ids: c.evidence_event_ids,
    })),
    intermediate_states: (候选.intermediate_states || []).map((s) => ({
      id: s.id,
      label: 中间状态英(s.id, s.label),
      event_id: s.event_id,
      value: 英文值(s.观察值),
    })),
    alternative_explanations: 替代解释英(候选.mechanism_id, 候选.alternative_explanations),
    does_not_establish: 不能证明英(候选.mechanism_id, 候选.does_not_establish),
    missing_empirical_evidence: 缺失证据英(候选.mechanism_id, 候选.missing_empirical_evidence),
    researcher: 候选.researcher,
  };
}

function 英文比较(比较) {
  if (!比较) return null;
  return {
    coexistence: (比较.共存 || []).map((x) => ({ a: x.a, b: x.b })),
    overlap: (比较.重叠 || []).map((x) => ({ a: x.a, b: x.b, shared_event_ids: x.shared_event_ids })),
    nesting: (比较.嵌套 || []).map((x) => ({ outer: x.outer, inner: x.inner, shared_event_ids: x.shared_event_ids })),
    competition: (比较.竞争 || []).map((x) => ({ a: x.a, b: x.b, shared_event_ids: x.shared_event_ids })),
    alternative_paths: (比较.替代路径 || []).map((x) => ({ mechanism_id: x.mechanism_id, candidates: x.candidates })),
    summary: 比较.摘要 ? {
      candidates: 比较.摘要.候选数,
      templates: 比较.摘要.模板数,
      coexistence_pairs: 比较.摘要.共存对数,
      overlap_pairs: 比较.摘要.重叠对数,
      nesting_pairs: 比较.摘要.嵌套对数,
      competition_pairs: 比较.摘要.竞争对数,
      alternative_path_groups: 比较.摘要.替代路径组数,
    } : null,
  };
}

export function 构建英文导出记录(数据 = {}) {
  const 场景 = 英文场景(数据.场景);
  const 推演 = 数据.推演;
  const 候选 = 数据.事件候选机制?.候选 || [];
  const 贝叶斯 = 数据.贝叶斯;
  const 证据 = Array.isArray(数据.证据) ? 数据.证据 : [];
  const 蒙特卡洛 = 数据.蒙特卡洛;
  const 敏感性 = 数据.敏感性;
  const 诊断 = 数据.诊断?.提示 || [];
  return {
    schema: 'crisistrace-record-en/v1',
    exported_at: 数据.导出时间 || null,
    metadata: {
      product: 'CrisisTrace',
      version: 数据.元数据?.版本 || null,
      commit: 数据.元数据?.commit || null,
      build_time: 数据.元数据?.构建时间 || null,
      content_hash_algorithm: 数据.元数据?.内容哈希算法 || 'SHA-256',
      content_hash: 数据.元数据?.内容哈希 || null,
    },
    scenario: 场景,
    simulation: 推演
      ? {
          run_id: 推演.记录id,
          seed: 推演.种子,
          parameters: {
            max_rounds: 推演.参数?.最大回合,
            temperature: 推演.参数?.温度,
            learning_rate: 推演.参数?.学习率,
            initial_tension: 推演.参数?.初始紧张度,
            initial_cooperation: 推演.参数?.初始合作度,
            information_mode: 推演.参数?.信息模式 === '能力不完全信息'
              ? 'Capability-incomplete information'
              : 'Complete information',
            belief_update_mode: 推演.参数?.信念更新模式 === '严格伯努利'
              ? 'Strict Bernoulli'
              : 'Fractional pseudo-count',
            trust_mode: 推演.参数?.信任模式 === 'dyad' ? 'Dyad' : 'Scalar',
          },
          rounds: (推演.回合 || []).map(英文回合),
          outcome: {
            label: 结局英(推演.结局?.标签),
            final_tension: 推演.结局?.最终紧张度,
            peak_tension: 推演.结局?.峰值紧张度,
            initial_tension: 推演.结局?.初始紧张度,
            turning_round: 推演.结局?.转折回合,
          },
          intervention: 推演.干预
            ? {
                round: 推演.干预.回合,
                actor_id: 推演.干预.行为体id,
                action: 推演.干预.行动,
                action_label: 行动英(推演.干预.行动),
              }
            : null,
          event_count: 推演.事件?.length || 0,
        }
      : null,
    legacy_mechanism: 数据.机制
      ? {
          tags: 数据.机制.机制标签,
          theory_tags: 数据.机制.理论标签,
          steps: (数据.机制.环节 || []).map((s) => ({
            id: s.id,
            type: s.类型英 || s.类型,
            title: s.标题英 || s.标题,
            description: s.描述英 || s.描述,
            anchors: s.锚点,
            confirmed: Boolean(s.确认),
          })),
          note: 数据.机制.说明英 || 数据.机制.说明,
        }
      : null,
    candidate_mechanisms: {
      schema: 数据.事件候选机制?.schema || null,
      template_version: 数据.事件候选机制?.template_version || null,
      matcher_version: 数据.事件候选机制?.matcher_version || null,
      candidates: 候选.map(英文候选),
      excluded: (数据.事件候选机制?.排除 || []).map((e) => ({
        mechanism_id: e.mechanism_id,
        anchor_event_id: e.anchor_event_id,
        round_start: e.round_start,
        round_end: e.round_end,
        reasons: (e.reasons || []).map((r) => r.rule_id),
      })),
      comparison: 英文比较(数据.事件候选机制?.比较),
      boundaries: [
        'Candidates are deterministic rule matches over model events; they only mean that an event sequence satisfies template conditions.',
        'Candidates are not empirically validated causal mechanisms and not real-world causal evidence.',
        'The rule-satisfaction ratio is not a probability that the mechanism is true.',
        'Researchers must review each candidate manually.',
        'Mechanisms not implemented in the model are never generated from textual similarity.',
      ],
    },
    bayesian: 贝叶斯
      ? {
          observation: 贝叶斯.观察,
          hypothesis_relationships: 贝叶斯.假说关系 || null,
          hypotheses: (贝叶斯.假说 || []).map((h) => ({
            id: h.id,
            name: h.名称,
            prior: h.先验,
            p_e_given_h: h.pEgivenH,
          })),
          table: (贝叶斯.对照?.行 || []).map((h) => ({
            name: h.名称,
            prior: h.先验,
            p_e_given_h: h.pEgivenH,
            relative_likelihood_ratio: h.相对似然比,
            evidence_strength: 证据强度英(h.证据强度),
            posterior: h.后验,
          })),
          reconciliation: 贝叶斯.对账
            ? {
                rows: (贝叶斯.对账.行 || []).map((r) => ({
                  name: r.名称,
                  prior: r.先验,
                  joint_posterior: r.多假说后验,
                  evidence_layer_posterior: r.证据层后验,
                  difference: r.差异,
                  status: r.状态,
                  evidence_count: r.证据数,
                })),
                errors: 贝叶斯.对账.错误英 || 贝叶斯.对账.错误,
              }
            : null,
        }
      : null,
    evidence: 证据.map((e) => ({
      id: e.id,
      title: e.标题,
      source_type: e.来源类型,
      citation: e.引用,
      date: e.日期,
      author_or_institution: e.作者或机构,
      page_number: e.页码,
      source_url: e.来源链接,
      original_excerpt: e.原文摘录,
      researcher_interpretation: e.研究者解释,
      evidence_reliability: e.证据可靠性,
      relevance: e.相关性,
      redistribution_status: e.公开权限,
      epistemic_source: e.epistemic_source,
      derived_from_simulation: e.derived_from_simulation === true,
      derived_from_candidate_mechanism: e.derived_from_candidate_mechanism === true,
      independence: e.独立状态
        ? {
            status: e.独立状态,
            note: e.独立说明,
            group_id: e.依赖组,
            assumption_recorded: Boolean(e.独立说明),
          }
        : null,
      joint_likelihood_by_hypothesis: e.joint_likelihood_by_hypothesis || null,
      summary: e.摘要,
      hypothesis_id: e.关联假说id,
      mechanism_step_id: e.关联环节id,
      observable_implication: e.可观察含义,
      certainty: e.确定性,
      uniqueness: e.独特性,
      test_type: e.检验类型,
      test_result: e.检验结果,
      p_e_given_h: e.pEgivenH,
      p_e_given_not_h: e.pEgivenNotH,
      dependency_group: e.依赖组,
      dependency_weight: e.依赖权重,
      notes: e.笔记,
    })),
    monte_carlo: 蒙特卡洛
      ? {
          runs: 蒙特卡洛.次数,
          perturbation_sd: 蒙特卡洛.抖动,
          seed: 蒙特卡洛.种子,
          escalation_frequency: 蒙特卡洛.升级概率,
          non_deescalation_frequency: 蒙特卡洛.未降级概率,
          mean_final_tension: 蒙特卡洛.平均最终紧张度,
          mean_peak_tension: 蒙特卡洛.平均峰值紧张度,
          mean_rounds: 蒙特卡洛.平均回合数,
          outcome_distribution: (蒙特卡洛.结局分布 || []).map((d) => ({
            label: 结局英(d.标签),
            count: d.次数,
            share: d.占比,
          })),
        }
      : null,
    sensitivity: 敏感性
      ? {
          runs: 敏感性.次数,
          baseline_escalation_frequency: 敏感性.基线升级概率,
          results: (敏感性.结果 || []).map((r) => ({
            actor: r.行为体,
            attribute: 属性英(r.属性),
            change: r.变化,
            escalation_frequency: r.升级概率,
            relative_change: r.变化量,
          })),
        }
      : null,
    diagnostics: 诊断.map((d) => ({
      id: d.id,
      type: 英文诊断类型[d.类型] || d.类型,
      severity: 英文严重程度[d.严重程度] || d.严重程度,
      description: d.描述,
    })),
    method_boundaries: 方法边界英,
  };
}

export function 导出英文JSON(数据) {
  return JSON.stringify(构建英文导出记录(数据), null, 2);
}

function 表格(表头, 行) {
  return [
    `| ${表头.join(' | ')} |`,
    `| ${表头.map(() => '---').join(' | ')} |`,
    ...行.map((r) => `| ${r.map((x) => String(x ?? '').replace(/\r?\n/g, ' ').replace(/\|/g, '\\|')).join(' | ')} |`),
  ].join('\n');
}

export function 导出英文Markdown(数据) {
  const 记录 = 构建英文导出记录(数据);
  const out = [];
  out.push(`# ${记录.scenario?.name || 'CrisisTrace record'} — reproducible research record`);
  out.push('');
  out.push(`> Exported: ${记录.exported_at || '—'} · Version: ${记录.metadata.version || '—'} · Commit: ${记录.metadata.commit || '—'}`);
  out.push(`> Content hash (SHA-256): ${记录.metadata.content_hash || '—'}`);
  out.push('');

  out.push('## 1. Research design');
  out.push('');
  out.push(`- **Research question**: ${记录.scenario?.research_question || '—'}`);
  out.push(`- **Outcome variable**: ${记录.scenario?.outcome_variable || '—'}`);
  out.push(`- **Period**: ${记录.scenario?.period || '—'}`);
  out.push(`- **Background**: ${记录.scenario?.background || '—'}`);
  out.push('');

  out.push('## 2. Actors and modeling assumptions');
  out.push('');
  out.push(表格(
    ['Actor', 'Role', 'Capability', 'Resolve', 'Risk tolerance', 'Initial trust', 'Position'],
    (记录.scenario?.actors || []).map((a) => [
      a.name, a.role, a.capability, a.resolve, a.risk_tolerance, a.initial_trust, a.position,
    ]),
  ));
  out.push('');
  out.push('> These parameters are researcher assumptions, not measurements of real decision-makers.');
  out.push('');

  if (记录.simulation) {
    out.push('## 3. Simulation and reproducibility');
    out.push('');
    out.push(`- Run ID: \`${记录.simulation.run_id}\``);
    out.push(`- Seed: \`${记录.simulation.seed}\``);
    out.push(`- Rounds: ${记录.simulation.rounds.length}`);
    out.push(`- Outcome: ${记录.simulation.outcome.label}`);
    out.push(`- Final tension: ${记录.simulation.outcome.final_tension}`);
    out.push(`- Peak tension: ${记录.simulation.outcome.peak_tension}`);
    out.push('');
    out.push('## 4. Trajectory');
    out.push('');
    out.push(表格(
      ['Round', 'Time', 'Tension', 'Change', 'Mean aggression', 'Max aggression', 'Interactions'],
      (记录.simulation.rounds || []).map((r) => [
        r.round,
        r.time || '—',
        r.tension,
        r.tension_change,
        r.aggression?.mean,
        r.aggression?.max,
        (r.interactions || []).join(', ') || '—',
      ]),
    ));
    out.push('');
    out.push('## 5. Decision log');
    out.push('');
    for (const r of 记录.simulation.rounds || []) {
      out.push(`### Round ${r.round}`);
      for (const a of r.actions || []) {
        out.push(`- **${a.actor_name}** (${a.role}) chose “${a.action_label}” (aggression ${a.aggression}, selection probability ${a.selection_probability}${a.intervention ? ', researcher-forced' : ''}).`);
      }
      out.push('');
    }
  }

  out.push('## 6. Candidate mechanisms');
  out.push('');
  const 旧 = 记录.legacy_mechanism;
  if (旧) {
    out.push(`- Automatic tags: ${(旧.tags || []).join(', ') || '—'}`);
    out.push(`- Researcher theory tags: ${(旧.theory_tags || []).join(', ') || '—'}`);
    for (const s of 旧.steps || []) {
      out.push(`- **${s.title}** (${s.type})${s.confirmed ? ' — researcher confirmed' : ' — candidate'}`);
    }
    out.push('');
  }
  const 候选 = 记录.candidate_mechanisms?.candidates || [];
  if (候选.length) {
    out.push(表格(
      ['Candidate', 'Mechanism', 'Status', 'Rule satisfaction', 'Events', 'Review'],
      候选.map((c) => [
        c.candidate_id, c.mechanism_name, c.match_status,
        `${c.required_satisfied}/${c.required_total} (${c.rule_satisfaction})`,
        (c.matched_event_ids || []).length,
        c.researcher?.review_status || '—',
      ]),
    ));
    out.push('');
    for (const c of 候选) {
      out.push(`### ${c.mechanism_name} (${c.candidate_id})`);
      out.push('');
      out.push(`- Evidence events: ${(c.matched_event_ids || []).join(', ') || '—'}`);
      out.push(`- Rule satisfaction: ${c.rule_satisfaction} (${c.rule_satisfaction_meaning})`);
      if (c.does_not_establish?.length) out.push(`- Does not establish: ${c.does_not_establish.join('; ')}`);
      out.push('');
    }
    out.push('> Event-level candidates are model-internal rule matches, not empirically validated causal mechanisms.');
    out.push('');
  }

  if (记录.bayesian) {
    out.push('## 7. Bayesian comparison');
    out.push('');
    out.push(`- Observation: ${记录.bayesian.observation || '—'}`);
    out.push(表格(
      ['Hypothesis', 'Prior', 'P(E|H)'],
      (记录.bayesian.hypotheses || []).map((h) => [h.name, h.prior, h.p_e_given_h]),
    ));
    out.push('');
  }

  if (记录.evidence?.length) {
    out.push('## 8. Evidence and Bayesian process tracing');
    out.push('');
    out.push(表格(
      ['Evidence', 'Hypothesis', 'Test type', 'Result', 'P(E|H)', 'P(E|¬H)'],
      记录.evidence.map((e) => [
        e.title || '—', e.hypothesis_id || '—', e.test_type || '—',
        e.test_result || '—', e.p_e_given_h, e.p_e_given_not_h,
      ]),
    ));
    out.push('');
  }

  if (记录.monte_carlo) {
    out.push('## 9. Robustness');
    out.push('');
    out.push(`- Runs: ${记录.monte_carlo.runs}; seed: ${记录.monte_carlo.seed}; perturbation SD: ${记录.monte_carlo.perturbation_sd}`);
    out.push(`- Model-internal escalation frequency: ${(记录.monte_carlo.escalation_frequency * 100).toFixed(1)}%`);
    out.push(`- Mean final tension: ${记录.monte_carlo.mean_final_tension}; mean peak: ${记录.monte_carlo.mean_peak_tension}`);
    out.push('');
  }

  out.push('## 10. Diagnostics');
  out.push('');
  if (!记录.diagnostics?.length) {
    out.push('No structural prompts found.');
  } else {
    out.push(表格(
      ['Severity', 'Type', 'Prompt'],
      记录.diagnostics.map((d) => [d.severity, d.type, d.description]),
    ));
  }
  out.push('');
  out.push('## 11. Method boundaries');
  out.push('');
  for (const line of 记录.method_boundaries) out.push(`- ${line}`);
  out.push('');
  return out.join('\n');
}

export function 导出英文CSV(记录) {
  const 行 = [[
    'round', 'time', 'tension', 'tension_change', 'actor', 'role',
    'action', 'action_label', 'aggression', 'selection_probability',
    'utility', 'perceived_threat', 'intervention',
  ]];
  for (const r of 记录?.回合 || []) {
    for (const a of r.动作 || []) {
      行.push([
        r.回合, r.时间 || '', r.紧张度, r.紧张度变化,
        a.名称, 英文角色[a.角色] || a.角色,
        a.行动, 行动英(a.行动), a.攻击性, a.选择概率,
        a.效用, a.感知威胁, a.干预 ? 'researcher-forced' : '',
      ]);
    }
  }
  const 单元 = (v) => {
    let s = String(v ?? '');
    if (/^[=+\-@]/.test(s)) s = `'${s}`;
    if (/[",\r\n]/.test(s)) s = `"${s.replace(/"/g, '""')}"`;
    return s;
  };
  return '\ufeff' + 行.map((r) => r.map(单元).join(',')).join('\n');
}

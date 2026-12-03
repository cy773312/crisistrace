#!/usr/bin/env node
/**
 * Build the Phase 4.3 synthetic benchmark files.
 *
 * This builder is a provenance artifact, not a scientific result. It writes
 * scenario wrappers, expected-property files, and manually constructed event
 * traces. The manually constructed traces are test data: they are not model
 * runs and must never be described as empirical or historical evidence.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const 根 = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const 场景目录 = path.join(根, 'benchmarks', 'scenarios');
const 性质目录 = path.join(根, 'benchmarks', 'expected_properties');
const 轨迹目录 = path.join(根, 'benchmarks', 'event_traces');
const 控制目录 = path.join(根, 'benchmarks', 'controls');
const 版本 = '1.0.0-phase4.3';
const 基准日期 = '2026-12-03';

function 写(路径, 对象) {
  fs.mkdirSync(path.dirname(路径), { recursive: true });
  fs.writeFileSync(路径, `${JSON.stringify(对象, null, 2)}\n`, 'utf8');
}

function 行为体({ id, 名称, 简称, 角色 = '现状维护者', 颜色, 能力, 决心, 风险容忍, 初始信任, 立场, 利益 }) {
  return {
    id,
    名称,
    简称,
    角色,
    颜色,
    能力,
    决心,
    风险容忍,
    初始信任,
    立场,
    利益,
  };
}

function 场景({
  id,
  name,
  shortName,
  era,
  tag,
  background,
  question,
  outcomeVariable,
  时间段,
  时间起点,
  每回合天数 = 1,
  行动集,
  initialConditions,
  行为体,
  parameters,
}) {
  return {
    id,
    name,
    shortName,
    era,
    tag,
    background,
    question,
    outcomeVariable,
    时间段,
    时间起点: 时间起点 || 'T+0',
    每回合天数,
    行动集,
    initialConditions,
    行为体,
    parameters,
    historical: null,
  };
}

const 六行动 = ['concede', 'negotiate', 'signal', 'coalition', 'limited', 'full'];
const 克制行动 = ['concede', 'negotiate', 'delay', 'legal', 'coalition'];
const 三方行动 = ['concede', 'negotiate', 'signal', 'coalition', 'delay', 'limited', 'full'];

function 标准参数(覆盖 = {}) {
  return {
    最大回合: 8,
    温度: 0.3,
    学习率: 0.12,
    初始紧张度: 30,
    初始合作度: 0.5,
    信息模式: '完全信息',
    信念更新模式: '分数伪计数',
    信任模式: '标量',
    随机流模式: 'actor_round',
    ...覆盖,
  };
}

function 常见局限(额外 = []) {
  return [
    'This is a synthetic scenario, not a historical case or an empirical claim.',
    'Actor parameters are researcher-specified modeling assumptions.',
    'The outcome label is a descriptive threshold partition, not a prediction or equilibrium.',
    'No signaling, audience-cost, alliance-commitment, or targeted-interaction mechanism is implemented.',
    ...额外,
  ];
}

function 包装({
  benchmark_id,
  condition_id = 'BASE',
  title,
  research_purpose,
  theoretical_motivation,
  scenario,
  expected_properties,
  potential_alternative_outcomes,
  known_limitations,
  conditions = [],
  status = 'freeze-candidate',
}) {
  return {
    schema: 'crisistrace-synthetic-benchmark/v1',
    benchmark_id,
    condition_id,
    version: 版本,
    status,
    created_at: 基准日期,
    title,
    research_purpose,
    theoretical_motivation,
    initial_conditions: scenario.initialConditions,
    agent_parameters: {
      note: 'Parameters are modeling assumptions, not measurements of real decision makers.',
      actors: scenario.行为体.map((a) => ({
        id: a.id,
        名称: a.名称,
        角色: a.角色,
        能力: a.能力,
        决心: a.决心,
        风险容忍: a.风险容忍,
        初始信任: a.初始信任,
        立场: a.立场,
      })),
    },
    information_structure: {
      mode: scenario.parameters.信息模式,
      description:
        scenario.parameters.信息模式 === '能力不完全信息'
          ? 'Opponent capability is observed as a neutral 0.5 estimate. This is stylistic incomplete information, not a Bayesian game.'
          : 'Opponent capability is visible; resolve, risk tolerance, stance, interests, and initial trust are not visible to actors.',
    },
    decision_rules: {
      rule_id: 'rule:weighted-score-softmax/v1',
      description:
        'Six-term weighted score followed by softmax/Gumbel-max selection. Actions are broadcast; there is no targeted signalling or formal alliance commitment.',
      model_version: 'crisistrace-model/v1',
    },
    randomness_configuration: {
      stream_mode: scenario.parameters.随机流模式,
      note: 'Pilot seeds come from the PILOT block 1001–1010. Formal seeds are not selected here.',
      pilot_seed_block: [1001, 1010],
    },
    expected_model_properties: expected_properties.map((p) => p.id),
    expected_property_details: expected_properties,
    potential_alternative_outcomes,
    known_limitations,
    scenario,
    conditions,
  };
}

const 场景定义 = [];

// ---------------------------------------------------------------------------
// SYN-01 — symmetric actors
// ---------------------------------------------------------------------------
{
  const 对称 = (id, 名称, 简称, 颜色) => 行为体({
    id, 名称, 简称, 颜色,
    能力: 0.6, 决心: 0.6, 风险容忍: 0.4, 初始信任: 0.5, 立场: 60,
    利益: [
      { 名称: 'Security', 权重: 0.5 },
      { 名称: 'Autonomy', 权重: 0.3 },
      { 名称: 'Reputation', 权重: 0.2 },
    ],
  });
  const scenario = 场景({
    id: 'syn-01-symmetric',
    name: 'SYN-01 Symmetric Actor Interaction',
    shortName: 'SYN-01 Symmetric',
    era: 'Synthetic benchmark',
    tag: 'Null baseline',
    background:
      'Two structurally identical actors interact under the frozen broadcast-action model. The scenario is a reference point for symmetry checks, not a crisis narrative.',
    question: 'When actor parameters are identical, which model-internal differences remain due to ordering and random streams?',
    outcomeVariable: 'Descriptive threshold outcome label',
    时间段: 'Synthetic rounds 1–8',
    时间起点: null,
    每回合天数: 1,
    行动集: 六行动,
    initialConditions: [
      'Both actors have identical capability, resolve, risk tolerance, initial trust, and stance.',
      'The action set and interests are identical.',
      'No intervention is applied.',
    ],
    行为体: [
      对称('alpha', 'Actor Alpha', 'AL', '#5B8DEF'),
      对称('beta', 'Actor Beta', 'BE', '#E0677A'),
    ],
    parameters: 标准参数({ 初始紧张度: 30, 初始合作度: 0.5 }),
  });
  const expected = [
    {
      id: 'SYN01-P1',
      property: 'Parameter symmetry is exact at initialization.',
      assertion: 'All six numeric actor parameters and the action set are equal between alpha and beta.',
      basis: 'Construction; testable by structural comparison.',
      guaranteed: true,
    },
    {
      id: 'SYN01-P2',
      property: 'Trajectory symmetry is not guaranteed.',
      assertion: 'Reversing actor order may change random-stream allocation even when parameters are symmetric.',
      basis: 'Phase 4.2 order-sensitivity result; actor_round derives streams from actor IDs.',
      guaranteed: false,
    },
    {
      id: 'SYN01-P3',
      property: 'No outcome tendency is claimed.',
      assertion: 'The scenario may produce any of the six labels across seeds.',
      basis: 'No empirical calibration; descriptive partition only.',
      guaranteed: false,
    },
  ];
  场景定义.push(包装({
    benchmark_id: 'SYN-01',
    title: 'Symmetric actor interaction',
    research_purpose: 'Provide a null-reference synthetic case for structural symmetry and stream-order checks.',
    theoretical_motivation: 'A symmetric baseline helps separate parameter effects from ordering and stochastic effects.',
    scenario,
    expected_properties: expected,
    potential_alternative_outcomes: [
      'The same label can arise from different action paths.',
      'A label difference across seeds is not evidence of a causal effect.',
    ],
    known_limitations: 常见局限(['Identical parameters do not make the stochastic trajectory identical.']),
  }));
}

// ---------------------------------------------------------------------------
// SYN-02 — capability asymmetry
// ---------------------------------------------------------------------------
{
  const base = {
    角色: '现状维护者',
    决心: 0.6,
    风险容忍: 0.4,
    初始信任: 0.5,
    立场: 60,
    利益: [
      { 名称: 'Security', 权重: 0.5 },
      { 名称: 'Autonomy', 权重: 0.3 },
      { 名称: 'Reputation', 权重: 0.2 },
    ],
  };
  const scenario = 场景({
    id: 'syn-02-capability-asymmetry',
    name: 'SYN-02 Capability Asymmetry',
    shortName: 'SYN-02 Capability',
    era: 'Synthetic benchmark',
    tag: 'Asymmetry',
    background:
      'Two actors differ only in capability. The model uses capability in security benefit and action-cost terms; it does not model coercion success or bargaining leverage beyond those terms.',
    question: 'How does a capability difference enter the six-term score when other parameters are held equal?',
    outcomeVariable: 'Descriptive threshold outcome label',
    时间段: 'Synthetic rounds 1–8',
    时间起点: null,
    每回合天数: 1,
    行动集: 六行动,
    initialConditions: [
      'Actor alpha is highly capable; actor beta is much less capable.',
      'Resolve, risk tolerance, trust, stance, interests, and the action set are otherwise equal.',
      'No intervention is applied.',
    ],
    行为体: [
      行为体({ id: 'alpha', 名称: 'High-Capability Actor', 简称: 'HC', 颜色: '#5B8DEF', ...base, 能力: 0.9 }),
      行为体({ id: 'beta', 名称: 'Low-Capability Actor', 简称: 'LC', 颜色: '#E0677A', ...base, 能力: 0.3 }),
    ],
    parameters: 标准参数(),
  });
  const expected = [
    {
      id: 'SYN02-P1',
      property: 'Capability enters only through specified score terms.',
      assertion: 'The difference is limited to security benefit scaling and opponent-capability cost scaling; no separate coercion-success term exists.',
      basis: 'docs/MATHEMATICAL_MODEL.md and decision/scoring.js.',
      guaranteed: true,
    },
    {
      id: 'SYN02-P2',
      property: 'Capability does not determine the outcome label.',
      assertion: 'The label is computed from actions and tension, not directly from capability.',
      basis: 'Outcome partition code.',
      guaranteed: true,
    },
  ];
  场景定义.push(包装({
    benchmark_id: 'SYN-02',
    title: 'Capability asymmetry',
    research_purpose: 'Isolate a capability difference without claiming that capability causes a crisis outcome.',
    theoretical_motivation: 'Capability is a standard component of coercive bargaining, but the model represents it only through score terms.',
    scenario,
    expected_properties: expected,
    potential_alternative_outcomes: [
      'The high-capability actor may still choose low-aggression actions because score weights and sampling matter.',
      'The low-capability actor may escalate because resolve and risk tolerance are unchanged.',
    ],
    known_limitations: 常见局限(['No alliance, coercion-success, or bargaining-leverage mechanism is implemented.']),
  }));
}

// ---------------------------------------------------------------------------
// SYN-03 — resolve asymmetry
// ---------------------------------------------------------------------------
{
  const base = {
    角色: '现状维护者',
    能力: 0.6,
    风险容忍: 0.4,
    初始信任: 0.5,
    立场: 70,
    利益: [
      { 名称: 'Security', 权重: 0.45 },
      { 名称: 'Credibility', 权重: 0.35 },
      { 名称: 'Autonomy', 权重: 0.2 },
    ],
  };
  const scenario = 场景({
    id: 'syn-03-resolve-asymmetry',
    name: 'SYN-03 Resolve Asymmetry',
    shortName: 'SYN-03 Resolve',
    era: 'Synthetic benchmark',
    tag: 'Asymmetry',
    background:
      'Two actors differ only in resolve. Resolve increases the reputational benefit of high-aggression actions; it is not a direct measure of real-world determination.',
    question: 'How does resolve asymmetry alter action scores when capability is equal?',
    outcomeVariable: 'Descriptive threshold outcome label',
    时间段: 'Synthetic rounds 1–8',
    时间起点: null,
    每回合天数: 1,
    行动集: 六行动,
    initialConditions: [
      'Actor alpha has high resolve; actor beta has low resolve.',
      'Capability, risk tolerance, trust, stance, interests, and the action set are equal.',
      'No intervention is applied.',
    ],
    行为体: [
      行为体({ id: 'alpha', 名称: 'High-Resolve Actor', 简称: 'HR', 颜色: '#5B8DEF', ...base, 决心: 0.9 }),
      行为体({ id: 'beta', 名称: 'Low-Resolve Actor', 简称: 'LR', 颜色: '#E0677A', ...base, 决心: 0.25 }),
    ],
    parameters: 标准参数({ 初始紧张度: 38 }),
  });
  const expected = [
    {
      id: 'SYN03-P1',
      property: 'Resolve affects the credibility term only.',
      assertion: 'The utility decomposition includes action.aggression × resolve × 0.7 in the credibility term.',
      basis: 'decision/scoring.js.',
      guaranteed: true,
    },
    {
      id: 'SYN03-P2',
      property: 'Resolve asymmetry does not guarantee asymmetric outcomes.',
      assertion: 'Softmax sampling, risk, and interaction feedback can produce many paths.',
      basis: 'Frozen stochastic decision rule.',
      guaranteed: false,
    },
  ];
  场景定义.push(包装({
    benchmark_id: 'SYN-03',
    title: 'Resolve asymmetry',
    research_purpose: 'Test the score-level effect of a resolve difference without treating resolve as an empirical measurement.',
    theoretical_motivation: 'Resolve and credibility are central to crisis bargaining, but the model operationalizes resolve as a score input.',
    scenario,
    expected_properties: expected,
    potential_alternative_outcomes: [
      'The low-resolve actor can still choose high-aggression actions.',
      'The outcome label may be identical across seeds despite different action paths.',
    ],
    known_limitations: 常见局限(['Resolve is a fixed scenario parameter, not a belief or a learning outcome.']),
  }));
}

// ---------------------------------------------------------------------------
// SYN-04 — high and low trust
// ---------------------------------------------------------------------------
{
  const mk = (trust, tension) => 场景({
    id: trust > 0.5 ? 'syn-04-high-trust' : 'syn-04-low-trust',
    name: trust > 0.5 ? 'SYN-04 High-Trust Condition' : 'SYN-04 Low-Trust Condition',
    shortName: trust > 0.5 ? 'SYN-04 High Trust' : 'SYN-04 Low Trust',
    era: 'Synthetic benchmark',
    tag: 'Trust contrast',
    background:
      'Two actors share a structural setting but differ in initial trust. Initial trust initializes Beta hostility priors and the trust state; it is not a measured relationship.',
    question: 'How does the initial trust parameter change model-internal cooperation and hostility under otherwise equal conditions?',
    outcomeVariable: 'Descriptive threshold outcome label',
    时间段: 'Synthetic rounds 1–8',
    时间起点: null,
    每回合天数: 1,
    行动集: 六行动,
    initialConditions: [
      `Both actors begin with initial trust ${trust}.`,
      'Capability, resolve, risk tolerance, stance, interests, and the action set are equal.',
      'No intervention is applied.',
    ],
    行为体: [
      行为体({
        id: 'alpha', 名称: 'Actor Alpha', 简称: 'AL', 颜色: '#5B8DEF',
        能力: 0.55, 决心: 0.55, 风险容忍: 0.4, 初始信任: trust, 立场: 58,
        利益: [{ 名称: 'Security', 权重: 0.5 }, { 名称: 'Welfare', 权重: 0.3 }, { 名称: 'Reputation', 权重: 0.2 }],
      }),
      行为体({
        id: 'beta', 名称: 'Actor Beta', 简称: 'BE', 颜色: '#E0677A',
        能力: 0.55, 决心: 0.55, 风险容忍: 0.4, 初始信任: trust, 立场: 58,
        利益: [{ 名称: 'Security', 权重: 0.5 }, { 名称: 'Welfare', 权重: 0.3 }, { 名称: 'Reputation', 权重: 0.2 }],
      }),
    ],
    parameters: 标准参数({ 初始紧张度: tension, 初始合作度: trust }),
  });
  const high = mk(0.8, 22);
  const low = mk(0.15, 48);
  const props = (id, trust) => [
    {
      id: `${id}-P1`,
      property: 'Initial trust initializes both trust and Beta priors.',
      assertion: `Alpha and beta start at trust ${trust}; alpha0 = 2 + 4×trust and beta0 = 2 + 4×(1−trust).`,
      basis: 'agents/actorState.js and beliefs/betaBelief.js.',
      guaranteed: true,
    },
    {
      id: `${id}-P2`,
      property: 'Trust is not an empirical relationship measure.',
      assertion: 'The parameter is a modeling assumption and may be revised only as a new scenario version.',
      basis: 'Scenario metadata and model documentation.',
      guaranteed: true,
    },
    {
      id: `${id}-P3`,
      property: 'The high/low contrast is a paired design at the scenario level, not a causal experiment.',
      assertion: 'Any difference is model-internal and conditional on the frozen model.',
      basis: 'Phase 4.1 design rules.',
      guaranteed: true,
    },
  ];
  场景定义.push(包装({
    benchmark_id: 'SYN-04', condition_id: 'HIGH',
    title: 'High-trust condition',
    research_purpose: 'Provide the high-trust half of a controlled synthetic contrast.',
    theoretical_motivation: 'Trust is a core variable in cooperation and crisis bargaining; the model represents it as a scalar or dyad state.',
    scenario: high,
    expected_properties: props('SYN04H', 0.8),
    potential_alternative_outcomes: ['High initial trust may still erode after high-aggression actions.', 'The outcome label may not differ from the low-trust condition.'],
    known_limitations: 常见局限(['Trust is not inferred from evidence; it is initialized by the researcher.']),
  }));
  场景定义.push(包装({
    benchmark_id: 'SYN-04', condition_id: 'LOW',
    title: 'Low-trust condition',
    research_purpose: 'Provide the low-trust half of a controlled synthetic contrast.',
    theoretical_motivation: 'Low trust is associated in the model with higher prior hostility and lower cooperation benefit.',
    scenario: low,
    expected_properties: props('SYN04L', 0.15),
    potential_alternative_outcomes: ['Low trust may still produce cooperation if expected costs dominate.', 'The outcome label may not differ from the high-trust condition.'],
    known_limitations: 常见局限(['Trust is not a measured relationship; it is a fixed scenario input.']),
  }));
}

// ---------------------------------------------------------------------------
// SYN-05 — threat-perception feedback
// ---------------------------------------------------------------------------
{
  const scenario = 场景({
    id: 'syn-05-threat-feedback',
    name: 'SYN-05 Threat-Perception Feedback',
    shortName: 'SYN-05 Threat Feedback',
    era: 'Synthetic benchmark',
    tag: 'Feedback',
    background:
      'Low initial trust creates high prior hostility, and observed high-aggression actions update Beta hostility. The loop is model-internal; it does not prove that real actors perceive threat.',
    question: 'Can the frozen model produce an action → hostility belief → next observation → action feedback sequence?',
    outcomeVariable: 'Descriptive threshold outcome label',
    时间段: 'Synthetic rounds 1–10',
    时间起点: null,
    每回合天数: 1,
    行动集: 六行动,
    initialConditions: [
      'Both actors begin with low trust and high stakes.',
      'Initial tension is elevated but below the early-termination threshold.',
      'No intervention is applied.',
    ],
    行为体: [
      行为体({
        id: 'alpha', 名称: 'Actor Alpha', 简称: 'AL', 颜色: '#5B8DEF',
        能力: 0.7, 决心: 0.78, 风险容忍: 0.55, 初始信任: 0.1, 立场: 82,
        利益: [{ 名称: 'Security', 权重: 0.6 }, { 名称: 'Credibility', 权重: 0.25 }, { 名称: 'Autonomy', 权重: 0.15 }],
      }),
      行为体({
        id: 'beta', 名称: 'Actor Beta', 简称: 'BE', 颜色: '#E0677A',
        能力: 0.65, 决心: 0.72, 风险容忍: 0.5, 初始信任: 0.1, 立场: 80,
        利益: [{ 名称: 'Security', 权重: 0.55 }, { 名称: 'Credibility', 权重: 0.3 }, { 名称: 'Autonomy', 权重: 0.15 }],
      }),
    ],
    parameters: 标准参数({ 最大回合: 10, 温度: 0.4, 初始紧张度: 65, 初始合作度: 0.1 }),
  });
  const expected = [
    {
      id: 'SYN05-P1',
      property: 'Observation threat is the maximum Beta hostility belief over opponents.',
      assertion: 'No separate threat-perception variable exists; threat is computed from the opponent-level Beta beliefs.',
      basis: 'decision/context.js and agents/actorState.js.',
      guaranteed: true,
    },
    {
      id: 'SYN05-P2',
      property: 'A feedback loop is possible, not guaranteed.',
      assertion: 'High-aggression actions can increase hostility beliefs, which can raise the next observed threat.',
      basis: 'belief update and score equations; stochastic actions may break the loop.',
      guaranteed: false,
    },
    {
      id: 'SYN05-P3',
      property: 'No misperception is claimed.',
      assertion: 'The model has no true intentions to misperceive; it only records perceived hostility from actions.',
      basis: 'MECHANISM_EPISTEMIC_BOUNDARIES.md.',
      guaranteed: true,
    },
  ];
  场景定义.push(包装({
    benchmark_id: 'SYN-05',
    title: 'Threat-perception feedback',
    research_purpose: 'Exercise the model-internal action–belief–observation feedback loop.',
    theoretical_motivation: 'Security-dilemma and spiral arguments link perceived threat, action, and further threat.',
    scenario,
    expected_properties: expected,
    potential_alternative_outcomes: ['The loop may not activate if both actors sample low-aggression actions.', 'The outcome label may be conflict escalation or sustained confrontation.'],
    known_limitations: 常见局限(['No intention, misperception, or audience-cost mechanism is implemented.']),
  }));
}

// ---------------------------------------------------------------------------
// SYN-06 — mutual restraint and negotiation
// ---------------------------------------------------------------------------
{
  const scenario = 场景({
    id: 'syn-06-mutual-restraint',
    name: 'SYN-06 Mutual Restraint and Negotiation',
    shortName: 'SYN-06 Restraint',
    era: 'Synthetic benchmark',
    tag: 'De-escalation',
    background:
      'Both actors have high initial trust, low stakes, and a restrained action set. The scenario tests whether low-aggression actions and falling tension are generated, not whether real negotiation would succeed.',
    question: 'Under high trust and a restrained action set, does the model produce low-aggression interaction and a tension decline?',
    outcomeVariable: 'Descriptive threshold outcome label',
    时间段: 'Synthetic rounds 1–8',
    时间起点: null,
    每回合天数: 1,
    行动集: 克制行动,
    initialConditions: [
      'Both actors begin with high trust and low tension.',
      'Only concession, negotiation, delay, legal action, and coalition action are available.',
      'No intervention is applied.',
    ],
    行为体: [
      行为体({
        id: 'alpha', 名称: 'Actor Alpha', 简称: 'AL', 颜色: '#5B8DEF',
        能力: 0.5, 决心: 0.4, 风险容忍: 0.2, 初始信任: 0.85, 立场: 42,
        利益: [{ 名称: 'Welfare', 权重: 0.55 }, { 名称: 'Relationship', 权重: 0.3 }, { 名称: 'Security', 权重: 0.15 }],
      }),
      行为体({
        id: 'beta', 名称: 'Actor Beta', 简称: 'BE', 颜色: '#E0677A',
        能力: 0.5, 决心: 0.4, 风险容忍: 0.2, 初始信任: 0.85, 立场: 42,
        利益: [{ 名称: 'Welfare', 权重: 0.55 }, { 名称: 'Relationship', 权重: 0.3 }, { 名称: 'Security', 权重: 0.15 }],
      }),
    ],
    parameters: 标准参数({ 温度: 0.2, 初始紧张度: 15, 初始合作度: 0.85 }),
  });
  const expected = [
    {
      id: 'SYN06-P1',
      property: 'Only low-aggression actions are available.',
      assertion: 'The action set excludes signal, limited, and full escalation.',
      basis: 'Scenario action set.',
      guaranteed: true,
    },
    {
      id: 'SYN06-P2',
      property: 'Tension decline is likely but not guaranteed.',
      assertion: 'Low-aggression actions produce a negative tension target; random choices can still vary the path.',
      basis: 'dynamics/tension.js.',
      guaranteed: false,
    },
    {
      id: 'SYN06-P3',
      property: 'Negotiation is an action, not evidence of successful bargaining.',
      assertion: 'The model has no agreement, implementation, or audience-cost variable.',
      basis: 'ACTION_SPACE.md.',
      guaranteed: true,
    },
  ];
  场景定义.push(包装({
    benchmark_id: 'SYN-06',
    title: 'Mutual restraint and negotiation',
    research_purpose: 'Test de-escalation under a constrained, low-aggression action set.',
    theoretical_motivation: 'Mutual restraint and negotiation are central de-escalation mechanisms, but the model only represents action intensity.',
    scenario,
    expected_properties: expected,
    potential_alternative_outcomes: ['A deadlock can occur if low-aggression actions do not move tension below the de-escalation threshold.', 'The label may be crisis de-escalation, compromise, or stalemate.'],
    known_limitations: 常见局限(['The model does not represent negotiated settlements or compliance.']),
  }));
}

// ---------------------------------------------------------------------------
// SYN-07 — repeated escalation feedback
// ---------------------------------------------------------------------------
{
  const mk = (id, 名称, 简称, 颜色, cap, res, risk, trust, stance) => 行为体({
    id, 名称, 简称, 角色: '修正主义者', 颜色, 能力: cap, 决心: res, 风险容忍: risk, 初始信任: trust, 立场: stance,
    利益: [{ 名称: 'Security', 权重: 0.5 }, { 名称: 'Status', 权重: 0.35 }, { 名称: 'Regime', 权重: 0.15 }],
  });
  const scenario = 场景({
    id: 'syn-07-repeated-escalation',
    name: 'SYN-07 Repeated Escalation Feedback',
    shortName: 'SYN-07 Escalation',
    era: 'Synthetic benchmark',
    tag: 'Escalation',
    background:
      'Three actors have high resolve, low trust, and permissive risk tolerance. The scenario is designed to exercise repeated high-aggression interaction and possible early termination.',
    question: 'Can the model generate repeated escalation and early termination under high-resolve, low-trust parameters?',
    outcomeVariable: 'Descriptive threshold outcome label',
    时间段: 'Synthetic rounds 1–10',
    时间起点: null,
    每回合天数: 1,
    行动集: 三方行动,
    initialConditions: [
      'All actors have high resolve and low trust.',
      'Initial tension is high but below 96.',
      'No intervention is applied.',
    ],
    行为体: [
      mk('alpha', 'Actor Alpha', 'AL', '#5B8DEF', 0.8, 0.9, 0.65, 0.1, 86),
      mk('beta', 'Actor Beta', 'BE', '#E0677A', 0.72, 0.86, 0.6, 0.12, 84),
      mk('gamma', 'Actor Gamma', 'GA', '#E3B45C', 0.62, 0.82, 0.58, 0.14, 82),
    ],
    parameters: 标准参数({ 最大回合: 10, 温度: 0.45, 初始紧张度: 60, 初始合作度: 0.12 }),
  });
  const expected = [
    {
      id: 'SYN07-P1',
      property: 'Early termination is a rule, not a finding.',
      assertion: 'If tension ≥ 96 at round ≥ 3, the run stops with a Termination event.',
      basis: 'dynamics/termination.js.',
      guaranteed: false,
    },
    {
      id: 'SYN07-P2',
      property: 'High-aggression actions are available.',
      assertion: 'The action set includes limited and full escalation.',
      basis: 'Scenario action set.',
      guaranteed: true,
    },
    {
      id: 'SYN07-P3',
      property: 'Repeated escalation is not guaranteed across seeds.',
      assertion: 'Softmax sampling can produce restraint even under escalation-favoring parameters.',
      basis: 'Frozen decision rule.',
      guaranteed: false,
    },
  ];
  场景定义.push(包装({
    benchmark_id: 'SYN-07',
    title: 'Repeated escalation feedback',
    research_purpose: 'Exercise escalation loops, interaction events, and the early-termination rule.',
    theoretical_motivation: 'Spiral models predict repeated escalation when threat and resolve are high and trust is low.',
    scenario,
    expected_properties: expected,
    potential_alternative_outcomes: ['Early termination may not occur.', 'The run may end at maximum rounds in sustained confrontation.'],
    known_limitations: 常见局限(['The scenario is designed to exercise a path; it does not estimate the frequency of real escalation.']),
  }));
}

// ---------------------------------------------------------------------------
// SYN-08 — competing mechanisms
// ---------------------------------------------------------------------------
{
  const scenario = 场景({
    id: 'syn-08-competing-mechanisms',
    name: 'SYN-08 Competing Mechanisms in One Interaction',
    shortName: 'SYN-08 Competing',
    era: 'Synthetic benchmark',
    tag: 'Mechanism coexistence',
    background:
      'One high-resolve actor and two restrained actors create a mixed interaction. The benchmark asks whether escalation and restraint patterns can coexist in the same trajectory, not which mechanism is true.',
    question: 'Can competing mechanism templates be supported by different parts of the same model trajectory?',
    outcomeVariable: 'Descriptive threshold outcome label',
    时间段: 'Synthetic rounds 1–12',
    时间起点: null,
    每回合天数: 1,
    行动集: 三方行动,
    initialConditions: [
      'Actor alpha is high-resolve, low-trust, and escalation-prone.',
      'Actors beta and gamma are lower-resolve, high-trust, and restrained.',
      'No intervention is applied.',
    ],
    行为体: [
      行为体({
        id: 'alpha', 名称: 'Escalatory Actor', 简称: 'EA', 角色: '修正主义者', 颜色: '#E0677A',
        能力: 0.85, 决心: 0.9, 风险容忍: 0.65, 初始信任: 0.1, 立场: 86,
        利益: [{ 名称: 'Security', 权重: 0.55 }, { 名称: 'Status', 权重: 0.3 }, { 名称: 'Regime', 权重: 0.15 }],
      }),
      行为体({
        id: 'beta', 名称: 'Restrained Actor Beta', 简称: 'RB', 颜色: '#5B8DEF',
        能力: 0.5, 决心: 0.4, 风险容忍: 0.2, 初始信任: 0.7, 立场: 45,
        利益: [{ 名称: 'Welfare', 权重: 0.5 }, { 名称: 'Relationship', 权重: 0.35 }, { 名称: 'Security', 权重: 0.15 }],
      }),
      行为体({
        id: 'gamma', 名称: 'Restrained Actor Gamma', 简称: 'RG', 颜色: '#6FB3A8',
        能力: 0.48, 决心: 0.42, 风险容忍: 0.22, 初始信任: 0.72, 立场: 46,
        利益: [{ 名称: 'Welfare', 权重: 0.5 }, { 名称: 'Relationship', 权重: 0.35 }, { 名称: 'Security', 权重: 0.15 }],
      }),
    ],
    parameters: 标准参数({ 最大回合: 12, 温度: 0.35, 初始紧张度: 45, 初始合作度: 0.35 }),
  });
  const expected = [
    {
      id: 'SYN08-P1',
      property: 'Multiple candidate mechanisms may coexist.',
      assertion: 'Candidates are independently matched to episodes; the matcher does not require a single exclusive mechanism.',
      basis: 'mechanisms/matcher.js.',
      guaranteed: false,
    },
    {
      id: 'SYN08-P2',
      property: 'Coexistence is not evidence for either mechanism.',
      assertion: 'A matched template only means the event sequence satisfies its rules.',
      basis: 'MECHANISM_EPISTEMIC_BOUNDARIES.md.',
      guaranteed: true,
    },
  ];
  场景定义.push(包装({
    benchmark_id: 'SYN-08',
    title: 'Competing mechanisms',
    research_purpose: 'Test multi-candidate output and the non-exclusivity of mechanism templates.',
    theoretical_motivation: 'Real crises can contain simultaneous escalation and restraint; the model should not force a single narrative.',
    scenario,
    expected_properties: expected,
    potential_alternative_outcomes: ['Only one template may match.', 'No template may match even if the trajectory looks narratively plausible.'],
    known_limitations: 常见局限(['Template coexistence does not adjudicate between theories.']),
  }));
}

// ---------------------------------------------------------------------------
// SYN-09 — same outcome, different paths
// ---------------------------------------------------------------------------
{
  const fast = 场景({
    id: 'syn-09a-fast-path',
    name: 'SYN-09A Fast Escalation Path',
    shortName: 'SYN-09A Fast',
    era: 'Synthetic benchmark',
    tag: 'Pathway',
    background:
      'A high-temperature, high-resolve condition intended to reach a high-tension region quickly. The benchmark does not assume the final label in advance.',
    question: 'Can a fast path and a delayed path produce the same descriptive label by different trajectories?',
    outcomeVariable: 'Descriptive threshold outcome label',
    时间段: 'Synthetic rounds 1–6',
    时间起点: null,
    每回合天数: 1,
    行动集: 六行动,
    initialConditions: ['High resolve, low trust, high temperature.', 'Initial tension is already elevated.', 'No intervention is applied.'],
    行为体: [
      行为体({ id: 'alpha', 名称: 'Actor Alpha', 简称: 'AL', 颜色: '#5B8DEF', 能力: 0.7, 决心: 0.9, 风险容忍: 0.7, 初始信任: 0.1, 立场: 86, 利益: [{ 名称: 'Security', 权重: 0.6 }, { 名称: 'Status', 权重: 0.4 }] }),
      行为体({ id: 'beta', 名称: 'Actor Beta', 简称: 'BE', 颜色: '#E0677A', 能力: 0.7, 决心: 0.88, 风险容忍: 0.68, 初始信任: 0.12, 立场: 84, 利益: [{ 名称: 'Security', 权重: 0.6 }, { 名称: 'Status', 权重: 0.4 }] }),
    ],
    parameters: 标准参数({ 最大回合: 6, 温度: 0.5, 初始紧张度: 72, 初始合作度: 0.1 }),
  });
  const slow = 场景({
    id: 'syn-09b-delayed-path',
    name: 'SYN-09B Delayed Escalation Path',
    shortName: 'SYN-09B Delayed',
    era: 'Synthetic benchmark',
    tag: 'Pathway',
    background:
      'A lower-temperature condition starting from lower tension. The benchmark does not assume the final label in advance.',
    question: 'Can a delayed path reach the same descriptive label as a fast path without matching its intermediate trajectory?',
    outcomeVariable: 'Descriptive threshold outcome label',
    时间段: 'Synthetic rounds 1–12',
    时间起点: null,
    每回合天数: 1,
    行动集: 六行动,
    initialConditions: ['Moderate resolve and trust.', 'Initial tension is lower than in SYN-09A.', 'No intervention is applied.'],
    行为体: [
      行为体({ id: 'alpha', 名称: 'Actor Alpha', 简称: 'AL', 颜色: '#5B8DEF', 能力: 0.65, 决心: 0.68, 风险容忍: 0.45, 初始信任: 0.3, 立场: 72, 利益: [{ 名称: 'Security', 权重: 0.5 }, { 名称: 'Status', 权重: 0.3 }, { 名称: 'Welfare', 权重: 0.2 }] }),
      行为体({ id: 'beta', 名称: 'Actor Beta', 简称: 'BE', 颜色: '#E0677A', 能力: 0.63, 决心: 0.66, 风险容忍: 0.44, 初始信任: 0.32, 立场: 70, 利益: [{ 名称: 'Security', 权重: 0.5 }, { 名称: 'Status', 权重: 0.3 }, { 名称: 'Welfare', 权重: 0.2 }] }),
    ],
    parameters: 标准参数({ 最大回合: 12, 温度: 0.35, 初始紧张度: 48, 初始合作度: 0.3 }),
  });
  const props = (id) => [
    {
      id: `${id}-P1`,
      property: 'Outcome labels are computed from the full trajectory.',
      assertion: 'The label is not stored as an input and can change with the trajectory.',
      basis: 'dynamics/outcome.js.',
      guaranteed: true,
    },
    {
      id: `${id}-P2`,
      property: 'Same label does not imply same path.',
      assertion: 'Different final tension, peak tension, action sequences, and event traces can share a label.',
      basis: 'Threshold partition allows multiple paths into one region.',
      guaranteed: true,
    },
    {
      id: `${id}-P3`,
      property: 'The pair is not guaranteed to share a label.',
      assertion: 'The pilot must report the observed labels; no label is baked into the scenario.',
      basis: 'Benchmark design rule.',
      guaranteed: false,
    },
  ];
  场景定义.push(包装({
    benchmark_id: 'SYN-09', condition_id: 'FAST',
    title: 'Fast escalation path',
    research_purpose: 'Provide one path for the same-label/different-path exploration.',
    theoretical_motivation: 'Equifinality is a process-tracing concern: outcomes can be reached by different sequences.',
    scenario: fast,
    expected_properties: props('SYN09A'),
    potential_alternative_outcomes: ['May end in conflict escalation, sustained confrontation, or another label.', 'May terminate before the maximum round.'],
    known_limitations: 常见局限(['The label is descriptive, not evidence of equifinality in the world.']),
  }));
  场景定义.push(包装({
    benchmark_id: 'SYN-09', condition_id: 'DELAYED',
    title: 'Delayed escalation path',
    research_purpose: 'Provide a second path for the same-label/different-path exploration.',
    theoretical_motivation: 'A slow path tests whether the same label can hide different intermediate dynamics.',
    scenario: slow,
    expected_properties: props('SYN09B'),
    potential_alternative_outcomes: ['May not share the fast path label.', 'May end in stalemate or sustained confrontation.'],
    known_limitations: 常见局限(['No conclusion about real-world equifinality is permitted.']),
  }));
}

// ---------------------------------------------------------------------------
// SYN-10 — similar trajectory, multiple explanations
// ---------------------------------------------------------------------------
{
  const scenario = 场景({
    id: 'syn-10-ambiguous-explanation',
    name: 'SYN-10 Similar Trajectory, Multiple Explanations',
    shortName: 'SYN-10 Ambiguity',
    era: 'Synthetic benchmark',
    tag: 'Explanatory ambiguity',
    background:
      'A mixed actor configuration can support both a threat-feedback reading and a mutual-restraint reading at different points. The benchmark tests whether the software keeps alternatives visible instead of choosing one.',
    question: 'When one trajectory supports multiple candidate templates, does the output preserve the alternatives rather than declaring a single mechanism?',
    outcomeVariable: 'Descriptive threshold outcome label',
    时间段: 'Synthetic rounds 1–12',
    时间起点: null,
    每回合天数: 1,
    行动集: 三方行动,
    initialConditions: [
      'One actor is escalation-prone; one is a mediator; one is restrained.',
      'Initial tension is moderate.',
      'No intervention is applied.',
    ],
    行为体: [
      行为体({ id: 'alpha', 名称: 'Escalatory Actor', 简称: 'EA', 角色: '修正主义者', 颜色: '#E0677A', 能力: 0.8, 决心: 0.82, 风险容忍: 0.5, 初始信任: 0.2, 立场: 78, 利益: [{ 名称: 'Security', 权重: 0.5 }, { 名称: 'Status', 权重: 0.35 }, { 名称: 'Regime', 权重: 0.15 }] }),
      行为体({ id: 'beta', 名称: 'Mediator', 简称: 'ME', 角色: '调解者', 颜色: '#6FB3A8', 能力: 0.55, 决心: 0.4, 风险容忍: 0.2, 初始信任: 0.7, 立场: 50, 利益: [{ 名称: 'Stability', 权重: 0.6 }, { 名称: 'Relationship', 权重: 0.4 }] }),
      行为体({ id: 'gamma', 名称: 'Restrained Actor', 简称: 'RA', 角色: '现状维护者', 颜色: '#5B8DEF', 能力: 0.5, 决心: 0.45, 风险容忍: 0.25, 初始信任: 0.65, 立场: 48, 利益: [{ 名称: 'Welfare', 权重: 0.5 }, { 名称: 'Security', 权重: 0.3 }, { 名称: 'Relationship', 权重: 0.2 }] }),
    ],
    parameters: 标准参数({ 最大回合: 12, 温度: 0.4, 初始紧张度: 50, 初始合作度: 0.4 }),
  });
  const expected = [
    {
      id: 'SYN10-P1',
      property: 'Alternative explanations remain attached to candidates.',
      assertion: 'Each candidate carries its template alternative_explanations; the software does not select a true explanation.',
      basis: 'mechanisms/templates.js and matcher output.',
      guaranteed: true,
    },
    {
      id: 'SYN10-P2',
      property: 'The same trace may support more than one template.',
      assertion: 'No uniqueness constraint is imposed across mechanism candidates.',
      basis: 'matcher design.',
      guaranteed: false,
    },
  ];
  场景定义.push(包装({
    benchmark_id: 'SYN-10',
    title: 'Similar trajectory, multiple explanations',
    research_purpose: 'Test preservation of competing interpretations in mechanism output.',
    theoretical_motivation: 'Process tracing requires differentiating rival explanations rather than selecting the first plausible story.',
    scenario,
    expected_properties: expected,
    potential_alternative_outcomes: ['Only a threat-feedback candidate may appear.', 'Only a restraint or negotiation candidate may appear.', 'No candidate may clear the partial threshold.'],
    known_limitations: 常见局限(['The model does not perform causal adjudication between theories.']),
  }));
}

// ---------------------------------------------------------------------------
// SYN-11 — no intervention and paired intervention
// ---------------------------------------------------------------------------
{
  const scenario = 场景({
    id: 'syn-11-paired-intervention',
    name: 'SYN-11 Baseline and Paired Action Intervention',
    shortName: 'SYN-11 Paired',
    era: 'Synthetic benchmark',
    tag: 'Counterfactual protocol',
    background:
      'A symmetric pair is run once without intervention and once with a researcher-forced action at round 3. The intervention is a model-internal condition, not a real-world causal treatment.',
    question: 'At the same seed, does the forced action leave the pre-intervention prefix unchanged and change only the post-intervention path?',
    outcomeVariable: 'Descriptive threshold outcome label',
    时间段: 'Synthetic rounds 1–8',
    时间起点: null,
    每回合天数: 1,
    行动集: 六行动,
    initialConditions: ['Two moderately matched actors.', 'No intervention in the baseline condition.', 'A single forced action is applied in the paired condition.'],
    行为体: [
      行为体({ id: 'alpha', 名称: 'Actor Alpha', 简称: 'AL', 颜色: '#5B8DEF', 能力: 0.6, 决心: 0.6, 风险容忍: 0.4, 初始信任: 0.45, 立场: 62, 利益: [{ 名称: 'Security', 权重: 0.5 }, { 名称: 'Autonomy', 权重: 0.3 }, { 名称: 'Reputation', 权重: 0.2 }] }),
      行为体({ id: 'beta', 名称: 'Actor Beta', 简称: 'BE', 颜色: '#E0677A', 能力: 0.58, 决心: 0.58, 风险容忍: 0.42, 初始信任: 0.47, 立场: 60, 利益: [{ 名称: 'Security', 权重: 0.5 }, { 名称: 'Autonomy', 权重: 0.3 }, { 名称: 'Reputation', 权重: 0.2 }] }),
    ],
    parameters: 标准参数({ 初始紧张度: 40 }),
  });
  const expected = [
    {
      id: 'SYN11-P1',
      property: 'Pre-intervention prefix is identical at the same seed.',
      assertion: 'The engine samples the normal action before applying a forced action, preserving the prefix; actor_round streams make this robust to slot order.',
      basis: 'Phase 4.2 counterfactual checks and simulation.js.',
      guaranteed: true,
    },
    {
      id: 'SYN11-P2',
      property: 'Post-intervention differences are model-internal.',
      assertion: 'Any difference is conditional on the forced action and frozen model; it is not a causal effect estimate.',
      basis: 'Counterfactual framework boundaries.',
      guaranteed: true,
    },
  ];
  场景定义.push(包装({
    benchmark_id: 'SYN-11',
    title: 'Baseline and paired action intervention',
    research_purpose: 'Provide a paired baseline/intervention case for protocol checks.',
    theoretical_motivation: 'Counterfactual comparison is useful only if the pre-intervention path is held fixed.',
    scenario,
    expected_properties: expected,
    conditions: [
      { condition_id: 'BASE', description: 'No intervention.' },
      {
        condition_id: 'ACTION-R3-FULL',
        description: 'Force alpha to choose full escalation at round 3, one shot.',
        intervention: { 回合: 3, 行为体id: 'alpha', 行动: 'full' },
      },
      {
        condition_id: 'NULL-INITIAL-PARAMETER',
        description:
          'Record an INITIAL_PARAMETER intervention whose original and modified values are identical; the trajectory should remain equal to baseline.',
        option_overrides: {
          扩展干预: {
            类型: 'INITIAL_PARAMETER',
            原始值: [{ path: '初始紧张度', value: 40 }],
            修改值: [{ path: '初始紧张度', value: 40 }],
            说明: 'Null intervention for a software control; no state change is intended.',
          },
        },
      },
    ],
    potential_alternative_outcomes: ['The forced action may not change the final label.', 'The forced action may change the path but not the label.'],
    known_limitations: 常见局限(['One forced action is not a treatment or a real-world intervention.']),
  }));
}

// ---------------------------------------------------------------------------
// SYN-12 — parameter uncertainty and outcome boundary
// ---------------------------------------------------------------------------
{
  const scenario = 场景({
    id: 'syn-12-outcome-boundary',
    name: 'SYN-12 Parameter Uncertainty and Outcome Boundary',
    shortName: 'SYN-12 Boundary',
    era: 'Synthetic benchmark',
    tag: 'Boundary',
    background:
      'A moderate scenario is used to test threshold sensitivity. The same trajectory can receive different labels when an outcome threshold changes; this is a property of the descriptive partition, not evidence of instability in the world.',
    question: 'How sensitive is the outcome label to the pre-specified threshold settings and to small initial-tension differences?',
    outcomeVariable: 'Descriptive threshold outcome label',
    时间段: 'Synthetic rounds 1–8',
    时间起点: null,
    每回合天数: 1,
    行动集: 六行动,
    initialConditions: ['Two moderate actors near the middle of the tension range.', 'No intervention is applied.', 'Threshold and initial-tension variants are run separately.'],
    行为体: [
      行为体({ id: 'alpha', 名称: 'Actor Alpha', 简称: 'AL', 颜色: '#5B8DEF', 能力: 0.55, 决心: 0.55, 风险容忍: 0.45, 初始信任: 0.5, 立场: 60, 利益: [{ 名称: 'Security', 权重: 0.5 }, { 名称: 'Autonomy', 权重: 0.3 }, { 名称: 'Reputation', 权重: 0.2 }] }),
      行为体({ id: 'beta', 名称: 'Actor Beta', 简称: 'BE', 颜色: '#E0677A', 能力: 0.55, 决心: 0.55, 风险容忍: 0.45, 初始信任: 0.5, 立场: 60, 利益: [{ 名称: 'Security', 权重: 0.5 }, { 名称: 'Autonomy', 权重: 0.3 }, { 名称: 'Reputation', 权重: 0.2 }] }),
    ],
    parameters: 标准参数({ 初始紧张度: 32 }),
  });
  const expected = [
    {
      id: 'SYN12-P1',
      property: 'Outcome labels are threshold-dependent.',
      assertion: 'Changing the crisis-de-escalation final-tension threshold can change the label for the same path.',
      basis: 'dynamics/outcome.js and Phase 4.2 threshold report.',
      guaranteed: true,
    },
    {
      id: 'SYN12-P2',
      property: 'Small initial differences can change paths.',
      assertion: 'Initial tension is an input to the tension recursion and can alter later states.',
      basis: 'dynamics/tension.js.',
      guaranteed: true,
    },
    {
      id: 'SYN12-P3',
      property: 'Threshold sensitivity is not empirical uncertainty.',
      assertion: 'A label change under a threshold variant is a property of the descriptive partition.',
      basis: 'Outcome classification documentation.',
      guaranteed: true,
    },
  ];
  场景定义.push(包装({
    benchmark_id: 'SYN-12',
    title: 'Parameter uncertainty and outcome boundary',
    research_purpose: 'Provide a boundary case for threshold sensitivity and initial-condition variation.',
    theoretical_motivation: 'Outcome labels should not be treated as natural kinds when they are threshold partitions.',
    scenario,
    expected_properties: expected,
    conditions: [
      { condition_id: 'BASE', description: 'Default thresholds and initial tension 32.' },
      {
        condition_id: 'TENSION-31',
        description: 'Start at initial tension 31.',
        parameter_overrides: { 初始紧张度: 31 },
      },
      {
        condition_id: 'TENSION-33',
        description: 'Start at initial tension 33.',
        parameter_overrides: { 初始紧张度: 33 },
      },
      {
        condition_id: 'THRESHOLD-CRISIS-31',
        description: 'Lower the crisis-de-escalation final-tension threshold to 31.',
        option_overrides: { 结局阈值: { 危机降级最终紧张度: 31 } },
      },
      {
        condition_id: 'THRESHOLD-CRISIS-33',
        description: 'Raise the crisis-de-escalation final-tension threshold to 33.',
        option_overrides: { 结局阈值: { 危机降级最终紧张度: 33 } },
      },
      {
        condition_id: 'THRESHOLD-CRISIS-38',
        description: 'Set the crisis-de-escalation final-tension threshold to 38.',
        option_overrides: { 结局阈值: { 危机降级最终紧张度: 38 } },
      },
      {
        condition_id: 'THRESHOLD-CRISIS-40',
        description: 'Set the crisis-de-escalation final-tension threshold to 40.',
        option_overrides: { 结局阈值: { 危机降级最终紧张度: 40 } },
      },
    ],
    potential_alternative_outcomes: ['The base path may not be near any threshold.', 'Threshold variants may not change the label for a given seed.'],
    known_limitations: 常见局限(['This is not a probabilistic sensitivity analysis or an uncertainty distribution.']),
  }));
}

// ---------------------------------------------------------------------------
// Write scenario files and expected-property files.
// ---------------------------------------------------------------------------
fs.mkdirSync(场景目录, { recursive: true });
fs.mkdirSync(性质目录, { recursive: true });
for (const 包装对象 of 场景定义) {
  const suffix = 包装对象.condition_id && 包装对象.condition_id !== 'BASE'
    ? `-${包装对象.condition_id.toLowerCase()}`
    : '';
  const 文件名 = `${包装对象.benchmark_id}${suffix}.json`;
  写(path.join(场景目录, 文件名), 包装对象);
  写(path.join(性质目录, `${包装对象.benchmark_id}${suffix}.json`), {
    schema: 'crisistrace-expected-properties/v1',
    benchmark_id: 包装对象.benchmark_id,
    condition_id: 包装对象.condition_id,
    version: 版本,
    status: 包装对象.status,
    properties: 包装对象.expected_property_details,
    outcome_hypotheses: (包装对象.potential_alternative_outcomes || []).map((text, index) => ({
      id: `${包装对象.benchmark_id}-${包装对象.condition_id}-O${index + 1}`,
      hypothesis: text,
      status: 'hypothesis_not_guarantee',
      not_claim: 'Not a predicted outcome; the pilot must report what was observed.',
    })),
    prohibited_claims: [
      'This scenario represents a real historical crisis.',
      'The expected properties are empirical findings.',
      'The outcome label is a prediction or a probability.',
    ],
    frozen_with: 'BENCHMARK_MANIFEST.json',
  });
}

// ---------------------------------------------------------------------------
// Manually constructed event traces.
// ---------------------------------------------------------------------------
const RUN = 'manual-trace';
const MODEL = 'crisistrace-model/v1';

function 事件(seq, round, type, actor, extra = {}) {
  return {
    event_id: `${RUN}:${String(seq).padStart(6, '0')}`,
    run_id: RUN,
    scenario_id: 'SYN-MANUAL-TRACE',
    model_version: MODEL,
    sequence: seq,
    round,
    event_type: type,
    actor_id: actor,
    ...extra,
  };
}

function 观察(seq, round, actor, threat, lastCoop, oppCap) {
  return 事件(seq, round, 'Observation', actor, {
    observations: { 威胁: threat, 上轮合作度: lastCoop, 对手能力: { [actor === 'alpha' ? 'beta' : 'alpha']: oppCap } },
    provenance_type: 'observed',
  });
}

function 决策(seq, round, actor, parent, threat, lastCoop, scores) {
  return 事件(seq, round, 'Decision', actor, {
    decision_rule_id: 'rule:weighted-score-softmax/v1',
    decision_inputs: {
      上下文: { 威胁: threat, 上轮合作度: lastCoop, 对手信任: { [actor === 'alpha' ? 'beta' : 'alpha']: 0.4 } },
      温度: 0.3,
      信息模式: '完全信息',
    },
    decision_scores: scores,
    random_draws: { 种子: 20001, 随机流模式: 'actor_round' },
    provenance_type: 'computed',
    parent_event_ids: parent ? [parent] : [],
  });
}

function 行动(seq, round, actor, parent, action, aggression) {
  return 事件(seq, round, 'Action', actor, {
    action,
    target_id: null,
    observations: { 攻击性: aggression, 选择概率: 0.5, 实际干预: false },
    provenance_type: 'rule_triggered',
    parent_event_ids: parent ? [parent] : [],
  });
}

function 环境(seq, round, parents, pre, post, delta) {
  return 事件(seq, round, 'Environmental', null, {
    observations: { 攻击性统计: { 平均: (post > pre ? 0.56 : 0.06), 最高: (post > pre ? 1 : 0.12) } },
    pre_state: { 紧张度: pre },
    post_state: { 紧张度: post },
    state_delta: { 紧张度: delta },
    triggering_conditions: { 惯性: 0.55 },
    provenance_type: 'rule_triggered',
    parent_event_ids: parents,
    related_event_ids: parents,
  });
}

function 互动(seq, round, parents, types) {
  return 事件(seq, round, 'Interaction', null, {
    observations: { 互动: types.map((类型) => ({ 类型, 描述: 类型 })) },
    triggering_conditions: { 规则: '互动事件识别' },
    provenance_type: 'rule_triggered',
    parent_event_ids: parents,
    related_event_ids: parents,
  });
}

function 信念(seq, round, actor, parents, hostilityDelta, trustDelta) {
  return 事件(seq, round, 'BeliefUpdate', actor, {
    pre_state: { 信任: 0.4, 敌意: { [actor === 'alpha' ? 'beta' : 'alpha']: 0.6 } },
    post_state: { 信任: 0.4 + trustDelta, 敌意: { [actor === 'alpha' ? 'beta' : 'alpha']: 0.6 + hostilityDelta } },
    state_delta: { 信任: trustDelta, 敌意: { [actor === 'alpha' ? 'beta' : 'alpha']: hostilityDelta } },
    triggering_conditions: { 规则: 'Beta 信念 / RW 信任更新' },
    provenance_type: 'data_dependency',
    parent_event_ids: parents,
    related_event_ids: parents,
  });
}

function 状态(seq, round, parents, pre, post) {
  return 事件(seq, round, 'StateTransition', null, {
    pre_state: { 紧张度: pre },
    post_state: { 紧张度: post },
    state_delta: { 紧张度: Number((post - pre).toFixed(2)) },
    provenance_type: 'computed',
    parent_event_ids: parents,
    related_event_ids: parents,
  });
}

function 终止(seq, round, parent, final, label) {
  return 事件(seq, round, 'Termination', null, {
    observations: { 原因: `达到最大回合（${round}）`, 回合数: round, 最大回合: round },
    pre_state: { 紧张度: final },
    post_state: { 结局: label, 最终紧张度: final },
    provenance_type: 'rule_triggered',
    parent_event_ids: parent ? [parent] : [],
  });
}

function 完整轨迹(seqStart = 1) {
  let s = seqStart;
  const 事件列表 = [];
  // Round 1
  const oa1 = 观察(s++, 1, 'alpha', 0.7, 0.5, 0.6); 事件列表.push(oa1);
  const ob1 = 观察(s++, 1, 'beta', 0.2, 0.5, 0.6); 事件列表.push(ob1);
  const da1 = 决策(s++, 1, 'alpha', oa1.event_id, 0.7, 0.5, [
    { action: 'full', label: '全面升级', utility: 1.2, probability: 0.7 },
    { action: 'negotiate', label: '外交磋商', utility: 0.2, probability: 0.3 },
  ]); 事件列表.push(da1);
  const db1 = 决策(s++, 1, 'beta', ob1.event_id, 0.2, 0.5, [
    { action: 'negotiate', label: '外交磋商', utility: 0.8, probability: 0.8 },
    { action: 'full', label: '全面升级', utility: 0.1, probability: 0.2 },
  ]); 事件列表.push(db1);
  const aa1 = 行动(s++, 1, 'alpha', da1.event_id, 'full', 1); 事件列表.push(aa1);
  const ab1 = 行动(s++, 1, 'beta', db1.event_id, 'negotiate', 0.12); 事件列表.push(ab1);
  const e1 = 环境(s++, 1, [aa1.event_id, ab1.event_id], 50, 70.61, 20.61); 事件列表.push(e1);
  const i1 = 互动(s++, 1, [aa1.event_id, ab1.event_id], ['共振升级', '不对称施压']); 事件列表.push(i1);
  const ba1 = 信念(s++, 1, 'alpha', [aa1.event_id, ab1.event_id], 0.12, -0.02); 事件列表.push(ba1);
  const bb1 = 信念(s++, 1, 'beta', [aa1.event_id, ab1.event_id], 0.03, -0.03); 事件列表.push(bb1);
  const st1 = 状态(s++, 1, [e1.event_id, ba1.event_id, bb1.event_id], 50, 70.61); 事件列表.push(st1);

  // Round 2
  const oa2 = 观察(s++, 2, 'alpha', 0.78, 0.48, 0.6); 事件列表.push(oa2);
  const ob2 = 观察(s++, 2, 'beta', 0.3, 0.48, 0.6); 事件列表.push(ob2);
  const da2 = 决策(s++, 2, 'alpha', oa2.event_id, 0.78, 0.48, [
    { action: 'full', label: '全面升级', utility: 1.3, probability: 0.75 },
    { action: 'limited', label: '有限升级', utility: 0.7, probability: 0.25 },
  ]); 事件列表.push(da2);
  const db2 = 决策(s++, 2, 'beta', ob2.event_id, 0.3, 0.48, [
    { action: 'limited', label: '有限升级', utility: 0.6, probability: 0.6 },
    { action: 'negotiate', label: '外交磋商', utility: 0.4, probability: 0.4 },
  ]); 事件列表.push(db2);
  const aa2 = 行动(s++, 2, 'alpha', da2.event_id, 'full', 1); 事件列表.push(aa2);
  const ab2 = 行动(s++, 2, 'beta', db2.event_id, 'limited', 0.64); 事件列表.push(ab2);
  const e2 = 环境(s++, 2, [aa2.event_id, ab2.event_id], 70.61, 88.38, 17.77); 事件列表.push(e2);
  const i2 = 互动(s++, 2, [aa2.event_id, ab2.event_id], ['共振升级']); 事件列表.push(i2);
  const ba2 = 信念(s++, 2, 'alpha', [aa2.event_id, ab2.event_id], 0.05, -0.01); 事件列表.push(ba2);
  const bb2 = 信念(s++, 2, 'beta', [aa2.event_id, ab2.event_id], 0.06, -0.02); 事件列表.push(bb2);
  const st2 = 状态(s++, 2, [e2.event_id, ba2.event_id, bb2.event_id], 70.61, 88.38); 事件列表.push(st2);

  return { 事件列表, 最后状态: st2, 最终紧张度: 88.38, 下一序号: s };
}

function 添加克制回合(事件列表, s) {
  const oa = 观察(s++, 3, 'alpha', 0.82, 0.45, 0.6); 事件列表.push(oa);
  const ob = 观察(s++, 3, 'beta', 0.4, 0.45, 0.6); 事件列表.push(ob);
  const da = 决策(s++, 3, 'alpha', oa.event_id, 0.82, 0.45, [
    { action: 'concede', label: '让步', utility: 0.7, probability: 0.65 },
    { action: 'negotiate', label: '外交磋商', utility: 0.3, probability: 0.35 },
  ]); 事件列表.push(da);
  const db = 决策(s++, 3, 'beta', ob.event_id, 0.4, 0.45, [
    { action: 'negotiate', label: '外交磋商', utility: 0.8, probability: 0.75 },
    { action: 'concede', label: '让步', utility: 0.2, probability: 0.25 },
  ]); 事件列表.push(db);
  const aa = 行动(s++, 3, 'alpha', da.event_id, 'concede', 0); 事件列表.push(aa);
  const ab = 行动(s++, 3, 'beta', db.event_id, 'negotiate', 0.12); 事件列表.push(ab);
  const e = 环境(s++, 3, [aa.event_id, ab.event_id], 88.38, 45.52, -42.86); 事件列表.push(e);
  const i = 互动(s++, 3, [aa.event_id, ab.event_id], ['共同克制']); 事件列表.push(i);
  const ba = 信念(s++, 3, 'alpha', [aa.event_id, ab.event_id], -0.1, 0.03); 事件列表.push(ba);
  const bb = 信念(s++, 3, 'beta', [aa.event_id, ab.event_id], -0.08, 0.04); 事件列表.push(bb);
  const st = 状态(s++, 3, [e.event_id, ba.event_id, bb.event_id], 88.38, 45.52); 事件列表.push(st);
  return { 最后状态: st, 最终紧张度: 45.52, 下一序号: s };
}

function 记录对象(事件列表, 结局标签, 最终紧张度) {
  return {
    记录id: RUN,
    场景id: 'SYN-MANUAL-TRACE',
    场景名称: 'Manually constructed trace benchmark',
    种子: 20001,
    参数: { 最大回合: 3, 信息模式: '完全信息', 温度: 0.3, 学习率: 0.12 },
    初始状态: [
      { id: 'alpha', 名称: 'Actor Alpha', 初始信任: 0.4 },
      { id: 'beta', 名称: 'Actor Beta', 初始信任: 0.4 },
    ],
    结局: { 标签: 结局标签, 最终紧张度, 峰值紧张度: 88.38 },
    事件: 事件列表,
  };
}

function 轨迹包装(trace_id, description, defectClass, record, labels) {
  return {
    schema: 'crisistrace-manual-trace/v1',
    trace_id,
    version: 版本,
    manual_test_data: true,
    warning: 'This is manually constructed test data, not a simulation run, historical record, or empirical evidence.',
    description,
    defect_class: defectClass,
    record,
    independent_labels: labels,
  };
}

const 完整 = 完整轨迹(1);
const 完整事件 = [...完整.事件列表];
const 终止完整 = 终止(完整.下一序号, 2, 完整.最后状态.event_id, 88.38, '冲突升级');
完整事件.push(终止完整);
写(path.join(轨迹目录, 'complete.json'), 轨迹包装(
  'complete',
  'Complete two-round trajectory with a full threat-escalation path.',
  'none',
  记录对象(完整事件, '冲突升级', 88.38),
  { expected_integrity_errors: [], expected_candidates: [{ mechanism_id: 'MECH-THREAT-ESCALATION', status: 'matched' }] },
));

const 缺失事件 = 完整事件.filter((e) => !(e.round === 1 && e.event_type === 'Decision' && e.actor_id === 'beta'));
写(path.join(轨迹目录, 'missing-decision.json'), 轨迹包装(
  'missing-decision',
  'The same trajectory with one Decision event removed.',
  'missing_required_event',
  记录对象(缺失事件, '冲突升级', 88.38),
  {
    expected_integrity_errors: ['missing Decision beta round 1'],
    expected_candidates: [{ mechanism_id: 'MECH-THREAT-ESCALATION', status: 'matched' }],
    matcher_note:
      'By independent rule reading, T1.order filters missing events out of the sequence list, so removing a Decision does not change the order result; the integrity check, not the template, detects the missing event.',
  },
));

const 错序 = 完整事件.map((e) => ({ ...e }));
{
  const a = 错序.find((e) => e.round === 1 && e.event_type === 'Decision' && e.actor_id === 'alpha');
  const b = 错序.find((e) => e.round === 1 && e.event_type === 'Action' && e.actor_id === 'alpha');
  const tmp = a.sequence; a.sequence = b.sequence; b.sequence = tmp;
  错序.sort((x, y) => x.sequence - y.sequence);
}
写(path.join(轨迹目录, 'wrong-order.json'), 轨迹包装(
  'wrong-order',
  'Decision and Action sequence numbers are exchanged for alpha in round 1.',
  'wrong_event_order',
  记录对象(错序, '冲突升级', 88.38),
  { expected_integrity_errors: [], expected_candidates: [{ mechanism_id: 'MECH-THREAT-ESCALATION', status: 'partial' }] },
));

const 重复 = [...完整事件, { ...完整事件[0] }];
写(path.join(轨迹目录, 'duplicate-event.json'), 轨迹包装(
  'duplicate-event',
  'The first Observation event is duplicated with the same event_id.',
  'duplicate_event_id',
  记录对象(重复, '冲突升级', 88.38),
  { expected_integrity_errors: ['duplicate event_id'], expected_candidates: [{ mechanism_id: 'MECH-THREAT-ESCALATION', status: 'matched' }] },
));

const 无效引用 = 完整事件.map((e) => ({ ...e }));
无效引用[4] = { ...无效引用[4], parent_event_ids: ['missing-parent-id'] };
写(path.join(轨迹目录, 'invalid-reference.json'), 轨迹包装(
  'invalid-reference',
  'One Action event points to a non-existent parent event.',
  'invalid_reference',
  记录对象(无效引用, '冲突升级', 88.38),
  { expected_integrity_errors: ['parent event does not exist'], expected_candidates: [{ mechanism_id: 'MECH-THREAT-ESCALATION', status: 'matched' }] },
));

const 状态不一致 = 完整事件.map((e) => ({ ...e }));
状态不一致[6] = { ...状态不一致[6], state_delta: { 紧张度: 99 } };
写(path.join(轨迹目录, 'state-inconsistent.json'), 轨迹包装(
  'state-inconsistent',
  'The first Environmental event has a state_delta that does not equal post minus pre.',
  'state_inconsistency',
  记录对象(状态不一致, '冲突升级', 88.38),
  { expected_integrity_errors: ['state delta mismatch'], expected_candidates: [{ mechanism_id: 'MECH-THREAT-ESCALATION', status: 'matched' }] },
));

const 重叠事件 = [...完整事件.filter((e) => e.sequence <= 完整.最后状态.sequence)];
const 克制 = 添加克制回合(重叠事件, 完整.下一序号);
const 终止重叠 = 终止(克制.下一序号, 3, 克制.最后状态.event_id, 45.52, '妥协降级');
重叠事件.push(终止重叠);
写(path.join(轨迹目录, 'overlapping-mechanisms.json'), 轨迹包装(
  'overlapping-mechanisms',
  'A threat-escalation episode is followed by a mutual-restraint episode in the same manual trace.',
  'none',
  记录对象(重叠事件, '妥协降级', 45.52),
  {
    expected_integrity_errors: [],
    expected_candidates: [
      { mechanism_id: 'MECH-THREAT-ESCALATION', status: 'matched' },
      { mechanism_id: 'MECH-MUTUAL-CONCESSION', status: 'matched' },
      { mechanism_id: 'MECH-TRUST-NEGOTIATION', status: 'partial' },
    ],
    matcher_note:
      'The third candidate is expected from the manually constructed round-3 negotiation and the previous trust state; it is a partial rule match, not an additional causal claim.',
  },
));

写(path.join(轨迹目录, 'outcome-only.json'), 轨迹包装(
  'outcome-only',
  'A Termination event with an outcome label but no intermediate mechanism events.',
  'insufficient_process_information',
  {
    记录id: RUN,
    场景id: 'SYN-MANUAL-TRACE',
    场景名称: 'Manually constructed trace benchmark',
    种子: 20001,
    参数: { 最大回合: 3, 信息模式: '完全信息' },
    初始状态: [{ id: 'alpha', 名称: 'Actor Alpha', 初始信任: 0.4 }, { id: 'beta', 名称: 'Actor Beta', 初始信任: 0.4 }],
    结局: { 标签: '冲突升级', 最终紧张度: 88.38, 峰值紧张度: 88.38 },
    事件: [终止(1, 3, null, 88.38, '冲突升级')],
  },
  { expected_integrity_errors: [], expected_candidates: [] },
));

写(path.join(轨迹目录, 'labels.json'), {
  schema: 'crisistrace-manual-trace-labels/v1',
  version: 版本,
  created_at: 基准日期,
  labeling_basis:
    'Labels are derived from the explicit construction requirements of each trace, not from the matcher output. They are benchmark-author labels, not independent human inter-coder labels and not empirical ground truth.',
  not_a_gold_standard: true,
  traces: Object.fromEntries(
    ['complete', 'missing-decision', 'wrong-order', 'duplicate-event', 'invalid-reference', 'state-inconsistent', 'overlapping-mechanisms', 'outcome-only']
      .map((id) => [id, JSON.parse(fs.readFileSync(path.join(轨迹目录, `${id}.json`), 'utf8')).independent_labels]),
  ),
});

// ---------------------------------------------------------------------------
// Controls.
// ---------------------------------------------------------------------------
写(path.join(控制目录, 'CONTROLS.json'), {
  schema: 'crisistrace-benchmark-controls/v1',
  version: 版本,
  controls: [
    {
      control_id: 'CTRL-POSITIVE-01',
      type: 'positive_control',
      reference: 'event_traces/complete.json',
      expectation: 'The complete manual trace should pass integrity checks and support MECH-THREAT-ESCALATION.',
      not_claim: 'This is a test of the matcher against constructed events, not empirical mechanism detection.',
    },
    {
      control_id: 'CTRL-NEGATIVE-01',
      type: 'negative_control',
      reference: 'event_traces/outcome-only.json',
      expectation: 'A trace with only a Termination event should pass basic integrity but produce no mechanism candidates.',
      not_claim: 'The absence of a candidate does not prove the absence of a mechanism in the world.',
    },
    {
      control_id: 'CTRL-NULL-01',
      type: 'null_intervention',
      reference: 'SYN-11 BASE',
      expectation: 'Baseline and a no-op condition at the same seed should be identical.',
      not_claim: 'A no-op condition is a software check, not a substantive control group.',
    },
    {
      control_id: 'CTRL-BOUNDARY-01',
      type: 'boundary_case',
      reference: 'SYN-12 THRESHOLD-CRISIS-31 / THRESHOLD-CRISIS-33',
      expectation: 'Outcome labels may change when a threshold changes while the path is unchanged.',
      not_claim: 'Threshold sensitivity is not empirical uncertainty.',
    },
    {
      control_id: 'CTRL-ADVERSARIAL-01',
      type: 'adversarial_case',
      reference: 'event_traces/missing-decision.json, wrong-order.json, duplicate-event.json, invalid-reference.json, state-inconsistent.json',
      expectation: 'Integrity checks should detect the constructed defects; the matcher may still return a candidate, which must not be treated as valid.',
      not_claim: 'Detection of these defects does not prove general tamper resistance.',
    },
  ],
});

process.stdout.write(`Built ${场景定义.length} scenario wrappers, ${fs.readdirSync(轨迹目录).length} trace files, and controls.\n`);

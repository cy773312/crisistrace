/**
 * 机制匹配器（确定性规则）
 *
 * 对每个活动模板：先检查范围条件，再寻找锚点事件，最后逐条检查
 * 事件、顺序、行为体关系与状态条件。所有结果都带证据事件 ID。
 *
 * 匹配分数是“规则满足比例”，不是机制为真的概率。匹配器不预测现实，
 * 也不自动确认任何候选。
 */

import { 整理事件链, 数值 } from './eventChain.js';
import { 活动模板, 模板版本 } from './templates.js';
import { 锚点规则, 范围规则, 条件规则, 排除规则, 执行规则 } from './rules.js';
import { 比较候选机制 } from './compare.js';

export const 匹配器版本 = 'mechanism-matcher/v2';
export const 机制schema = 'crisistrace-mechanism/v1';

export const 匹配状态 = Object.freeze({
  完整: 'matched',
  部分: 'partial',
  排除: 'excluded',
});

export const 匹配状态标签 = Object.freeze({
  matched: '完整匹配',
  partial: '部分匹配',
  excluded: '已排除',
});

export const 规则满足比例说明 =
  '规则满足比例 = 满足条件权重 / 全部非排除条件权重；不是机制为真的概率，也不是经验置信度。';

function 取值(对象, 路径) {
  if (!对象 || !路径) return undefined;
  return String(路径).split('.').reduce((当前, 键) => (
    当前 && typeof 当前 === 'object' ? 当前[键] : undefined
  ), 对象);
}

function 区间事件(ctx, episode) {
  return ctx.事件.filter((e) => 数值(e.round) >= episode.round_start && 数值(e.round) <= episode.round_end);
}

/**
 * 必要事件完整性检查。
 *
 * 模板声明的 required_event_types 是机制序列的构成条件，不是可加权的
 * 经验证据。缺少任一必要事件时，该段轨迹不能构成完整或部分机制候选；
 * 返回排除记录并保留缺失类型，避免“缺失 Decision 仍完整匹配”的缺陷。
 */
function 必要事件排除(模板, ctx, episode) {
  const 要求 = 模板.required_event_types || [];
  if (!要求.length) return null;
  const 窗口事件 = 区间事件(ctx, episode);
  const 出现 = new Set(窗口事件.map((e) => e.event_type));
  const 缺失 = 要求.filter((类型) => !出现.has(类型));
  // 行为体级完整性：对 Observation/Decision/Action/BeliefUpdate 等
  // 行为体事件，要求窗口中每个出现过事件的行为体都有该类事件。
  // 这防止“beta 缺少 Decision 但 alpha 的候选仍完整匹配”。
  const 行为体事件类型 = new Set(['Observation', 'Decision', 'Action', 'BeliefUpdate']);
  const 行为体 = [...new Set(窗口事件.map((e) => e.actor_id).filter(Boolean))].sort();
  const 回合列表 = [...new Set(窗口事件.map((e) => e.round))].sort((a, b) => a - b);
  for (const 类型 of 要求.filter((t) => 行为体事件类型.has(t))) {
    for (const 回合 of 回合列表) {
      const 该回合事件 = 窗口事件.filter((e) => e.round === 回合);
      const 该回合行为体 = [...new Set(该回合事件.map((e) => e.actor_id).filter(Boolean))];
      for (const actor of 该回合行为体) {
        if (!该回合事件.some((e) => e.event_type === 类型 && e.actor_id === actor)) {
          缺失.push(`round ${回合}:${actor}:${类型}`);
        }
      }
    }
  }
  if (!缺失.length) return null;
  return {
    rule_id: 'required_event_types',
    description: '模板声明的必要事件类型必须按行为体完整出现在候选窗口内。',
    satisfied: true,
    evidence_event_ids: [],
    observed: { required_event_types: 要求, missing_event_types: 缺失, actor_ids: 行为体 },
    reason: `缺少必要事件类型/行为体事件：${缺失.join('、')}`,
  };
}

function 执行范围(模板, ctx, episode) {
  const 结果 = [];
  for (const 条件 of 模板.scope_conditions || []) {
    结果.push({
      条件,
      ...执行规则(条件.rule, ctx, episode, 条件.params),
    });
  }
  return 结果;
}

function 评估条件(模板, ctx, episode) {
  return (模板.conditions || []).map((条件) => {
    const 执行 = 执行规则(条件.rule, ctx, episode, 条件.params);
    return {
      rule_id: 条件.rule_id,
      description: 条件.description,
      required: Boolean(条件.required),
      weight: Math.max(0, 数值(条件.weight, 1)),
      exclusion: Boolean(条件.exclusion),
      satisfied: 执行.satisfied,
      evidence_event_ids: 执行.evidence_event_ids,
      observed: 执行.observed,
      reason: 执行.reason,
    };
  });
}

function 评估排除(模板, ctx, episode) {
  return (模板.exclusion_conditions || []).map((条件) => ({
    rule_id: 条件.rule_id,
    description: 条件.description,
    ...执行规则(条件.rule, ctx, episode, 条件.params),
  }));
}

function 构建中间状态(模板, ctx, episode, 匹配事件id集合) {
  return (模板.expected_intermediate_states || []).map((状态) => {
    const 候选事件 = 区间事件(ctx, episode)
      .filter((e) => e.event_type === 状态.event_type)
      .sort((a, b) => 数值(a.sequence) - 数值(b.sequence));
    const 命中 = 候选事件.find((e) => 匹配事件id集合.has(e.event_id))
      || (String(状态.id).includes('next') ? 候选事件[候选事件.length - 1] : 候选事件[0])
      || null;
    return {
      id: 状态.id,
      label: 状态.label,
      event_type: 状态.event_type,
      路径: 状态.path,
      event_id: 命中?.event_id || null,
      观察值: 命中 ? 取值(命中, 状态.path) : undefined,
    };
  });
}

function 构建候选(模板, ctx, episode, 条件列表, 排除列表) {
  const 非排除 = 条件列表.filter((c) => !c.exclusion);
  const 必需 = 非排除.filter((c) => c.required);
  const 满足必需 = 必需.filter((c) => c.satisfied);
  const 总权重 = 非排除.reduce((n, c) => n + c.weight, 0);
  const 满足权重 = 非排除.filter((c) => c.satisfied).reduce((n, c) => n + c.weight, 0);
  const 比例 = 总权重 > 0 ? Number((满足权重 / 总权重).toFixed(4)) : 0;

  if (必需.length === 0) return null;
  const 完整 = 满足必需.length === 必需.length;
  if (!完整 && 比例 < 数值(模板.partial_threshold, 0.5)) return null;
  if (排除列表.some((e) => e.satisfied)) return null;

  const 证据 = new Set([episode.anchor_event_id]);
  for (const 条件 of 条件列表) {
    if (!条件.satisfied) continue;
    for (const id of 条件.evidence_event_ids || []) 证据.add(id);
  }
  const 事件索引 = ctx.索引;
  const 匹配事件id = [...证据]
    .filter((id) => 事件索引.has(id))
    .sort((a, b) => 数值(事件索引.get(a).sequence) - 数值(事件索引.get(b).sequence));
  const 匹配事件id集合 = new Set(匹配事件id);
  const 行为体 = [...new Set(匹配事件id.map((id) => 事件索引.get(id)?.actor_id).filter(Boolean))].sort();

  return {
    schema: 机制schema,
    candidate_id: `${ctx.run_id}::${模板.mechanism_id}::${episode.anchor_event_id}`,
    run_id: ctx.run_id,
    scenario_id: ctx.scenario_id,
    model_version: ctx.model_version,
    mechanism_id: 模板.mechanism_id,
    mechanism_name: 模板.mechanism_name,
    template_version: 模板.template_version,
    matcher_version: 匹配器版本,
    match_status: 完整 ? 匹配状态.完整 : 匹配状态.部分,
    rule_satisfaction: 比例,
    rule_satisfaction_meaning: 规则满足比例说明,
    required_satisfied: 满足必需.length,
    required_total: 必需.length,
    matched_event_ids: 匹配事件id,
    anchor_event_id: episode.anchor_event_id,
    round_start: episode.round_start,
    round_end: episode.round_end,
    actor_ids: 行为体,
    conditions: 条件列表,
    failed_conditions: 条件列表.filter((c) => !c.satisfied),
    intermediate_states: 构建中间状态(模板, ctx, episode, 匹配事件id集合),
    alternative_explanations: 模板.alternative_explanations,
    exclusion_conditions: 排除列表,
    does_not_establish: 模板.does_not_establish,
    missing_empirical_evidence: 模板.missing_empirical_evidence,
    researcher: {
      review_status: 'automatically_suggested',
      notes: '',
      theoretical_label: '',
    },
    provenance: {
      template_id: 模板.mechanism_id,
      template_version: 模板.template_version,
      matcher_version: 匹配器版本,
      event_run_id: ctx.run_id,
      generated_by: 'deterministic_rule_matcher',
    },
  };
}

function 锚点事件(ctx, 模板) {
  const 规则 = 锚点规则[模板.anchor_rule];
  if (typeof 规则 !== 'function') return [];
  return ctx.事件.filter((e) => 规则(ctx, e));
}

export function 匹配单个模板(记录, 模板) {
  const ctx = 整理事件链(记录);
  if (!模板?.active || !ctx.事件.length) return { 候选: [], 排除: [] };
  const 空episode = { anchor_round: 0, round_start: 0, round_end: 0, anchor_actor: null };
  const 范围 = 执行范围(模板, ctx, 空episode);
  if (范围.some((r) => !r.satisfied)) return { 候选: [], 排除: [] };

  const 候选 = [];
  const 排除 = [];
  for (const 锚点 of 锚点事件(ctx, 模板)) {
    const 第一回合 = ctx.回合列表[0] ?? 数值(锚点.round);
    const 最后回合 = ctx.回合列表[ctx.回合列表.length - 1] ?? 数值(锚点.round);
    const episode = {
      anchor_event_id: 锚点.event_id,
      anchor_round: 数值(锚点.round),
      anchor_actor: 锚点.actor_id || null,
      round_start: Math.max(第一回合, 数值(锚点.round) - 数值(模板.window?.before, 0)),
      round_end: Math.min(最后回合, 数值(锚点.round) + 数值(模板.window?.after, 0)),
    };
    const 条件列表 = 评估条件(模板, ctx, episode);
    const 完整性问题 = 必要事件排除(模板, ctx, episode);
    const 排除列表 = [...评估排除(模板, ctx, episode), ...(完整性问题 ? [完整性问题] : [])];
    const 候选对象 = 构建候选(模板, ctx, episode, 条件列表, 排除列表);
    if (候选对象) {
      候选.push(候选对象);
    } else if (排除列表.some((e) => e.satisfied)) {
      排除.push({
        schema: 机制schema,
        mechanism_id: 模板.mechanism_id,
        mechanism_name: 模板.mechanism_name,
        anchor_event_id: 锚点.event_id,
        round_start: episode.round_start,
        round_end: episode.round_end,
        match_status: 匹配状态.排除,
        reasons: 排除列表.filter((e) => e.satisfied),
      });
    }
  }

  const 上限 = Math.max(0, 数值(模板.max_candidates, 5));
  return { 候选: 候选.slice(0, 上限), 排除 };
}

export function 提取事件候选机制(记录) {
  const ctx = 整理事件链(记录);
  if (!ctx.事件.length) {
    return {
      schema: 机制schema,
      run_id: ctx.run_id,
      template_version: 模板版本,
      matcher_version: 匹配器版本,
      候选: [],
      排除: [],
      比较: 比较候选机制([]),
      边界声明: [
        '没有事件轨迹时不生成候选；这不等于机制不存在。',
      ],
    };
  }

  const 候选 = [];
  const 排除 = [];
  for (const 模板 of 活动模板()) {
    const 结果 = 匹配单个模板(记录, 模板);
    候选.push(...结果.候选);
    排除.push(...结果.排除);
  }

  候选.sort((a, b) => (
    a.round_start - b.round_start
    || String(a.mechanism_id).localeCompare(String(b.mechanism_id))
    || String(a.anchor_event_id).localeCompare(String(b.anchor_event_id))
  ));

  return {
    schema: 机制schema,
    run_id: ctx.run_id,
    scenario_id: ctx.scenario_id,
    model_version: ctx.model_version,
    template_version: 模板版本,
    matcher_version: 匹配器版本,
    候选,
    排除,
    比较: 比较候选机制(候选),
    边界声明: [
      '候选由确定性规则从模型事件中匹配得到，只表示“事件序列满足模板条件”。',
      '候选不是经验验证的因果机制，也不是现实世界的因果证据。',
      '规则满足比例不是机制为真的概率；研究者必须逐条检查并手动审阅。',
      '模型未实现的机制不会因为文本相似而被自动生成。',
    ],
  };
}

export { 条件规则, 排除规则, 范围规则 };

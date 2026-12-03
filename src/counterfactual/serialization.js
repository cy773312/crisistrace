/**
 * 反事实实验的公开序列化与 Markdown 报告（纯函数）
 *
 * 公开文档保留模型版本、基线标识、干预、前缀校验、指标和解释边界；
 * 不把模型内差值写成现实因果结论。
 */

import { 比较schema, 配对schema, 解释边界 } from './constants.js';

function 数值文本(value, digits = 3) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return 'n/a';
  return Number(value).toFixed(digits);
}

/** 生成与 schemas 对齐的比较文档。 */
export function 序列化比较(比较) {
  if (!比较) return null;
  return {
    schema: 比较schema,
    status: 比较.status,
    comparable: 比较.comparable,
    conditions: 比较.条件 || null,
    prefix_check: 比较.前缀校验 || null,
    metrics: 比较.指标 || null,
    first_divergence: 比较.首个分歧 || null,
    trajectory: 比较.轨迹 || null,
    warnings: 比较.警告 || [],
    interpretation_boundary: 比较.解释边界 || 解释边界,
  };
}

/** 生成与 schemas 对齐的配对汇总文档；默认不嵌入完整示例记录。 */
export function 序列化配对(配对) {
  if (!配对) return null;
  return {
    schema: 配对schema,
    scenario_id: 配对.场景id,
    seed: 配对.种子,
    seed_stride: 配对.种子步长,
    replications: 配对.次数,
    random_stream_mode: 配对.随机流模式,
    pairs: 配对.配对,
    summary: 配对.汇总,
    warnings: 配对.警告 || [],
    interpretation_boundary: 配对.解释边界 || 解释边界,
  };
}

export function 生成比较Markdown(比较, 干预) {
  if (!比较) return '# Counterfactual comparison\n\nNo comparison available.\n';
  const 行 = [];
  行.push('# Counterfactual Comparison (Model-Internal)');
  行.push('');
  行.push(`Status: **${比较.status}**`);
  行.push(`Comparable: **${比较.comparable ? 'yes' : 'no'}**`);
  行.push('');
  if (干预) {
    行.push('## Intervention');
    行.push('');
    行.push(`- ID: ${干预.intervention_id}`);
    行.push(`- Type: ${干预.intervention_type}`);
    行.push(`- Round: ${干预.intervention_round}`);
    行.push(`- Duration: ${干预.intervention_duration ?? 'until end'}`);
    行.push(`- Mode: ${干预.intervention_mode}`);
    行.push(`- Theoretical justification: ${干预.theoretical_justification || 'n/a'}`);
    行.push('');
    for (const 变更 of 干预.changes || []) {
      行.push(`- ${变更.目标.path}: ${变更.original_value} → ${变更.modified_value}`);
    }
    行.push('');
  }
  if (!比较.comparable || !比较.指标) {
    行.push('## Blocked');
    行.push('');
    行.push(比较.说明 || 'Comparison blocked.');
    行.push('');
    for (const 警告 of 比较.警告 || []) 行.push(`- ${警告}`);
    行.push('');
    行.push('> All differences are model-internal. They are not real-world causal effects.');
    return `${行.join('\n')}\n`;
  }

  行.push('## Metrics');
  行.push('');
  行.push('| Metric | Baseline | Branch | Difference |');
  行.push('| --- | ---: | ---: | ---: |');
  const 指标 = 比较.指标;
  行.push(`| Final tension | ${数值文本(指标.最终紧张度.基线)} | ${数值文本(指标.最终紧张度.分支)} | ${数值文本(指标.最终紧张度.差值)} |`);
  行.push(`| Peak tension | ${数值文本(指标.峰值紧张度.基线)} | ${数值文本(指标.峰值紧张度.分支)} | ${数值文本(指标.峰值紧张度.差值)} |`);
  行.push(`| Rounds | ${指标.回合数.基线 ?? 'n/a'} | ${指标.回合数.分支 ?? 'n/a'} | ${指标.回合数.差值} |`);
  行.push(`| Mean aggression | ${数值文本(指标.平均攻击性.基线)} | ${数值文本(指标.平均攻击性.分支)} | ${数值文本(指标.平均攻击性.差值)} |`);
  行.push(`| Escalation-round share | ${数值文本(指标.升级回合比例.基线)} | ${数值文本(指标.升级回合比例.分支)} | ${数值文本(指标.升级回合比例.差值)} |`);
  行.push(`| Action difference share | ${数值文本(指标.行动差异.差异比例)} | — | — |`);
  行.push(`| Outcome | ${指标.结局类型.基线} | ${指标.结局类型.分支} | ${指标.结局类型.是否变化 ? 'changed' : 'unchanged'} |`);
  行.push('');
  行.push('## Trajectory');
  行.push('');
  const 首个 = 比较.首个分歧;
  if (首个) {
    行.push(`First divergence: round ${首个.回合} (${(首个.类型 || []).join(', ')}).`);
    行.push('');
    行.push('> The first divergence is a model-internal computational difference, not a demonstrated real-world causal mechanism.');
  } else {
    行.push('No divergence found in the common rounds.');
  }
  行.push('');
  行.push('## Warnings');
  行.push('');
  for (const 警告 of 比较.警告 || []) 行.push(`- ${警告}`);
  行.push('');
  行.push('## Interpretation boundary');
  行.push('');
  for (const 边界 of 比较.解释边界 || 解释边界) 行.push(`- ${边界}`);
  return `${行.join('\n')}\n`;
}

export function 生成配对Markdown(配对) {
  if (!配对) return '# Paired counterfactual experiment\n\nNo experiment available.\n';
  const 汇总 = 配对.汇总;
  const 行 = [];
  行.push('# Paired Counterfactual Experiment (Model-Internal)');
  行.push('');
  行.push(`- Scenario: ${配对.场景id}`);
  行.push(`- Replications: ${配对.次数}`);
  行.push(`- Base seed: ${配对.种子}`);
  行.push(`- Seed stride: ${配对.种子步长}`);
  行.push(`- Random stream: ${配对.随机流模式}`);
  行.push(`- Comparable pairs: ${汇总.可比较数} / ${汇总.配对数}`);
  行.push('');
  行.push('## Paired differences');
  行.push('');
  行.push('| Quantity | n | Mean | Median | SD | 95% normal interval |');
  行.push('| --- | ---: | ---: | ---: | ---: | --- |');
  for (const [标签, s] of Object.entries(汇总.差值统计 || {})) {
    const 区间 = s.ci95 ? `[${数值文本(s.ci95.下限)}, ${数值文本(s.ci95.上限)}]` : 'n/a';
    行.push(`| ${标签} | ${s.n} | ${数值文本(s.mean)} | ${数值文本(s.median)} | ${数值文本(s.sd)} | ${区间} |`);
  }
  行.push('');
  行.push('## Outcome changes');
  行.push('');
  行.push(`- Changed: ${汇总.结局变化.变化数}`);
  行.push(`- Unchanged: ${汇总.结局变化.未变化数}`);
  行.push(`- Share changed: ${数值文本(汇总.结局变化.比例)}`);
  for (const [转移, 次数] of Object.entries(汇总.结局变化.转换矩阵 || {})) {
    行.push(`- ${转移}: ${次数}`);
  }
  行.push('');
  行.push('## Randomness control');
  行.push('');
  行.push(`- Paired correlation (final tension): ${数值文本(汇总.随机性控制.配对相关性.r)} (n=${汇总.随机性控制.配对相关性.n})`);
  行.push(`- ${汇总.随机性控制.说明}`);
  行.push('');
  行.push('## Interval interpretation');
  行.push('');
  行.push(汇总.区间说明);
  行.push('');
  行.push('## Warnings');
  行.push('');
  for (const 警告 of 配对.警告 || []) 行.push(`- ${警告}`);
  行.push('');
  行.push('## Interpretation boundary');
  行.push('');
  for (const 边界 of 配对.解释边界 || 解释边界) 行.push(`- ${边界}`);
  return `${行.join('\n')}\n`;
}

/**
 * 基准运行（纯函数封装）
 *
 * 基准记录模型版本、场景快照、行为体参数、随机种子、随机流设计、
 * 决策规则、完整事件轨迹和终止条件。基线强制启用完整状态快照，
 * 以便核对干预前状态和动态状态干预的原值。
 */

import { 克隆场景 } from '../logic/scenarios.js';
import { 运行推演 } from '../logic/simulation.js';
import { 规范化随机流模式 } from '../logic/randomStreams.js';
import { 获取模型版本 } from '../logic/modelVersion.js';
import { 基线schema } from './constants.js';
import { 短哈希, 稳定哈希 } from './stable.js';

const 默认种子 = 20261030;

function 规范种子(值) {
  if (值 === undefined || 值 === null || (typeof 值 === 'string' && 值.trim() === '')) {
    return 默认种子;
  }
  const n = Number(值);
  return Number.isFinite(n) ? Math.trunc(n) : 默认种子;
}

/** 对一个回合末状态快照生成稳定指纹。 */
export function 快照指纹(快照) {
  if (!快照) return null;
  return 稳定哈希({
    回合: 快照.回合,
    紧张度: 快照.紧张度,
    上轮动作: 快照.上轮动作,
    行为体: 快照.行为体,
  });
}

/**
 * 运行基准。
 * @param {Object} 场景
 * @param {Object} 选项 与 运行推演 相同，另加 随机流模式
 */
export function 运行基准(场景, 选项 = {}) {
  const 种子 = 规范种子(选项.种子);
  const 随机流模式 = 规范化随机流模式(选项.随机流模式);
  const 场景快照 = 克隆场景(场景);
  const 运行选项 = {
    最大回合: 选项.最大回合,
    温度: 选项.温度,
    学习率: 选项.学习率,
    初始紧张度: 选项.初始紧张度,
    初始合作度: 选项.初始合作度,
    信息模式: 选项.信息模式,
    信念更新模式: 选项.信念更新模式,
    信任模式: 选项.信任模式,
    结局阈值: 选项.结局阈值,
  };
  const 选项摘要 = {
    种子,
    ...运行选项,
    随机流模式,
  };
  const baseline_run_id = `baseline-${场景.id}-${种子}-${短哈希({
    场景: 场景快照,
    选项: 选项摘要,
  })}`;

  const record = 运行推演(场景, {
    ...选项,
    种子,
    随机流模式,
    状态快照: true,
    追踪: true,
    记录id: baseline_run_id,
  });

  const 终止事件 = (record.事件 || []).find((e) => e.event_type === 'Termination');
  const 快照 = record.状态快照 || [];
  const 指纹 = 快照.map((s) => ({
    回合: s.回合,
    指纹: 快照指纹(s),
  }));

  return {
    schema: 基线schema,
    baseline_run_id,
    model_version: 获取模型版本(),
    scenario_id: 场景.id,
    scenario_snapshot: 场景快照,
    seed: 种子,
    random_stream_mode: 随机流模式,
    run_options: 运行选项,
    parameters: record.参数,
    decision_rules: {
      决策规则: 'rule:weighted-score-softmax/v1',
      选择规则: 'softmax + Gumbel-max',
      信念更新: record.参数.信念更新模式,
      信任更新: record.参数.信任模式,
      调度: record.调度,
      随机流: record.随机流,
    },
    initial_state: record.初始状态,
    event_trace: record.事件,
    record,
    state_snapshots: 快照,
    fingerprints: 指纹,
    termination: {
      原因: 终止事件?.observations?.原因 || null,
      回合数: record.回合.length,
      结局: record.结局.标签,
      最终紧张度: record.结局.最终紧张度,
      峰值紧张度: record.结局.峰值紧张度,
    },
    content_hash: 稳定哈希({
      baseline_run_id,
      scenario_snapshot: 场景快照,
      parameters: record.参数,
      event_trace: record.事件,
      outcome: record.结局,
    }),
  };
}

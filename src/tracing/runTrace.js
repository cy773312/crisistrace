/**
 * 运行级溯源封装（纯函数）
 *
 * 把一次推演的参数、种子、模型版本、信息结构与事件列表组织为
 * 可导出的 run trace；不改变记录本身。
 */

import { 模型版本 } from './eventTypes.js';

export function 构建运行追踪(记录) {
  if (!记录) return null;
  const 事件 = Array.isArray(记录.事件) ? 记录.事件 : [];
  return {
    schema: 'crisistrace-trace/v1',
    run_id: 记录.记录id || null,
    scenario_id: 记录.场景id || null,
    scenario_name: 记录.场景名称 || null,
    model_version: 记录.追踪?.模型版本 || 模型版本,
    seed: 记录.种子 ?? null,
    parameters: 记录.参数 || null,
    information_structure: 记录.信息结构 || null,
    scheduler: 记录.调度 || null,
    outcome: 记录.结局
      ? {
          label: 记录.结局.标签,
          final_tension: 记录.结局.最终紧张度,
          peak_tension: 记录.结局.峰值紧张度,
        }
      : null,
    event_count: 事件.length,
    events: 事件,
  };
}

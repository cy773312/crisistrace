/**
 * 事件记录器（纯函数/确定性）
 *
 * event_id 由 run_id + 单调序号组成，不使用墙钟时间，保证同一次运行
 * 在不同机器/时间下得到相同的事件标识。记录器只追加事件，不改变模型状态。
 */

import { 事件类型列表, 溯源类型列表 } from './eventTypes.js';
import { 获取模型版本 } from '../logic/modelVersion.js';

export function 创建追踪器({
  run_id,
  scenario_id,
  model_version = 获取模型版本(),
  enabled = true,
} = {}) {
  const 事件 = [];
  let 序号 = 0;

  function 记录(载荷 = {}) {
    if (!enabled) return null;
    序号 += 1;
    const {
      event_id: _忽略id,
      run_id: _忽略运行,
      scenario_id: _忽略场景,
      model_version: _忽略版本,
      sequence: _忽略序号,
      ...其余
    } = 载荷;
    const 事件对象 = {
      event_id: `${run_id}:${String(序号).padStart(6, '0')}`,
      run_id,
      scenario_id,
      model_version,
      sequence: 序号,
      round: 其余.round ?? null,
      event_type: 其余.event_type,
      provenance_type: 其余.provenance_type,
      ...其余,
    };
    事件.push(事件对象);
    return 事件对象;
  }

  function 全部() {
    return 事件;
  }

  function 统计() {
    const 按类型 = {};
    for (const e of 事件) 按类型[e.event_type] = (按类型[e.event_type] || 0) + 1;
    return {
      事件数: 事件.length,
      回合数: new Set(事件.map((e) => e.round).filter((r) => r !== null)).size,
      按类型,
      未知类型: 事件
        .filter((e) => !事件类型列表.includes(e.event_type))
        .map((e) => e.event_id),
      未知溯源类型: 事件
        .filter((e) => !溯源类型列表.includes(e.provenance_type))
        .map((e) => e.event_id),
    };
  }

  return { 记录, 全部, 统计, enabled: Boolean(enabled) };
}

/** 从一条推演记录生成稳定的 run_id（与 记录id 一致）。 */
export function 生成运行标识(记录id) {
  return String(记录id || 'run-unknown');
}

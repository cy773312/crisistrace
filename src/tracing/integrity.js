/**
 * 轨迹完整性校验（纯函数）
 *
 * 只检查事件记录的结构与一致性，不判断模型规则是否“正确”，
 * 也不把事件关系解释为现实因果。
 */

import {
  事件类型,
  事件类型列表,
  溯源类型列表,
  事件必填字段,
} from './eventTypes.js';

const 近似相等 = (a, b, eps = 1e-6) => Math.abs(Number(a) - Number(b)) <= eps;

/** 统计事件数量、大小与类型分布。 */
export function 轨迹统计(事件列表) {
  const 事件 = 事件列表 || [];
  const 按类型 = {};
  for (const e of 事件) 按类型[e.event_type] = (按类型[e.event_type] || 0) + 1;
  return {
    事件数: 事件.length,
    回合数: new Set(事件.map((e) => e.round).filter((r) => r !== null)).size,
    按类型,
    字节数: JSON.stringify(事件).length,
    运行数: new Set(事件.map((e) => e.run_id)).size,
  };
}

/** 校验轨迹的结构、唯一性、引用与状态连续性。 */
export function 校验轨迹(事件列表, 选项 = {}) {
  const 事件 = Array.isArray(事件列表) ? 事件列表 : [];
  const 错误 = [];
  const 警告 = [];
  const 索引 = new Map();
  const 运行集合 = new Set();

  for (const [序号, e] of 事件.entries()) {
    if (!e || typeof e !== 'object') {
      错误.push(`第 ${序号 + 1} 个事件不是对象`);
      continue;
    }
    for (const 字段 of 事件必填字段) {
      if (e[字段] === undefined || e[字段] === null || e[字段] === '') {
        错误.push(`事件缺少字段 ${字段}：${e.event_id || `#${序号 + 1}`}`);
      }
    }
    if (e.event_id) {
      if (索引.has(e.event_id)) 错误.push(`event_id 重复：${e.event_id}`);
      索引.set(e.event_id, e);
    }
    运行集合.add(e.run_id);
    if (!事件类型列表.includes(e.event_type)) {
      错误.push(`未知 event_type：${e.event_type}（${e.event_id}）`);
    }
    if (!溯源类型列表.includes(e.provenance_type)) {
      错误.push(`未知 provenance_type：${e.provenance_type}（${e.event_id}）`);
    }
  }

  if (运行集合.size > 1) {
    错误.push(`轨迹包含多个 run_id：${[...运行集合].join(', ')}`);
  }
  if (选项.run_id && 运行集合.size === 1 && !运行集合.has(选项.run_id)) {
    错误.push(`轨迹 run_id 与预期不一致：${[...运行集合][0]} ≠ ${选项.run_id}`);
  }

  let 上一序号 = -Infinity;
  for (const e of 事件) {
    if (Number.isFinite(e.sequence)) {
      if (e.sequence <= 上一序号) 错误.push(`事件序号不递增：${e.event_id}`);
      上一序号 = e.sequence;
    }
    for (const id of e.parent_event_ids || []) {
      if (!索引.has(id)) 错误.push(`父事件不存在：${e.event_id} -> ${id}`);
    }
    for (const id of e.related_event_ids || []) {
      if (!索引.has(id)) 错误.push(`关联事件不存在：${e.event_id} -> ${id}`);
    }

    const 前 = e.pre_state;
    const 后 = e.post_state;
    const 变化 = e.state_delta;
    if (前 && 后 && 变化 && typeof 变化 === 'object') {
      for (const [键, 值] of Object.entries(变化)) {
        if (typeof 值 !== 'number') continue;
        if (Number.isFinite(Number(前[键])) && Number.isFinite(Number(后[键]))) {
          if (!近似相等(Number(后[键]) - Number(前[键]), 值)) {
            错误.push(`状态变化不一致：${e.event_id} ${键} ${前[键]} -> ${后[键]}，delta=${值}`);
          }
        }
      }
    }
  }

  // 紧张度连续性：同一 run 的 Environmental 事件，上一 post 应等于下一 pre。
  const 环境 = 事件
    .filter((e) => e.event_type === 事件类型.环境)
    .sort((a, b) => a.sequence - b.sequence);
  for (let i = 1; i < 环境.length; i++) {
    const 前 = 环境[i - 1].post_state?.紧张度;
    const 后 = 环境[i].pre_state?.紧张度;
    if (Number.isFinite(Number(前)) && Number.isFinite(Number(后)) && !近似相等(前, 后)) {
      错误.push(`紧张度不连续：${环境[i - 1].event_id} -> ${环境[i].event_id}`);
    }
  }

  // 关键事件缺失：若提供预期行为体，按回合检查 Observation/Decision/Action。
  if (Array.isArray(选项.预期行为体) && 选项.预期行为体.length) {
    const 回合集合 = [...new Set(事件.map((e) => e.round).filter((r) => r !== null))].sort((a, b) => a - b);
    for (const 回合 of 回合集合) {
      for (const actor of 选项.预期行为体) {
        for (const 类型 of [事件类型.观察, 事件类型.决策, 事件类型.行动]) {
          const 数 = 事件.filter(
            (e) => e.round === 回合 && e.actor_id === actor && e.event_type === 类型,
          ).length;
          if (数 === 0) 错误.push(`第 ${回合} 回合缺少 ${actor} 的 ${类型} 事件`);
          if (数 > 1) 警告.push(`第 ${回合} 回合有 ${数} 个 ${actor} 的 ${类型} 事件`);
        }
      }
    }
  }

  const 干预数 = 事件.filter((e) => e.event_type === 事件类型.干预).length;
  if (选项.预期干预 === true && 干预数 === 0) 错误.push('预期有干预事件，但未找到');
  if (选项.预期干预 === false && 干预数 > 0) 错误.push('未预期干预，但找到干预事件');

  const 终止数 = 事件.filter((e) => e.event_type === 事件类型.终止).length;
  if (事件.length && 终止数 !== 1) 警告.push(`终止事件数量为 ${终止数}（预期 1）`);

  return {
    通过: 错误.length === 0,
    错误,
    警告,
    统计: 轨迹统计(事件),
  };
}

/** 为一次运行生成可读的溯源摘要（不推断因果）。 */
export function 溯源摘要(记录, 事件列表) {
  const 统计 = 轨迹统计(事件列表);
  const 校验 = 校验轨迹(事件列表);
  return {
    run_id: 记录?.记录id || null,
    场景id: 记录?.场景id || null,
    模型版本: 事件列表?.[0]?.model_version || null,
    种子: 记录?.种子 ?? null,
    参数: 记录?.参数 || null,
    信息结构: 记录?.信息结构 || null,
    结局: 记录?.结局?.标签 || null,
    事件统计: 统计,
    完整性: { 通过: 校验.通过, 错误数: 校验.错误.length, 警告数: 校验.警告.length },
  };
}

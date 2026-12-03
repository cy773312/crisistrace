/**
 * 行为体状态（纯函数）
 *
 * 固定属性来自场景配置，动态状态在推演中更新。
 * 本模块只负责状态的建立、读取与结构校验，不做决策或状态转移。
 */

import { 钳制, 最大值, 取整 } from '../logic/rng.js';
import { 信念敌意 } from '../beliefs/betaBelief.js';
import {
  规范化信任更新模式,
  信任更新模式,
} from '../beliefs/trust.js';

export { 信念敌意 };

/** 场景提供、推演中不改变的属性。 */
export const 固定属性 = [
  'id',
  '名称',
  '简称',
  '角色',
  '类型',
  '颜色',
  '能力',
  '决心',
  '风险容忍',
  '初始信任',
  '立场',
  '利益',
];

/** 推演中会改变的运行时状态。 */
export const 动态状态 = ['立场值', '信任', '信念矩阵', '累计效用'];

/** 复制行为体并附加运行时状态。 */
export function 初始化行为体状态(actors) {
  return (Array.isArray(actors) ? actors : []).map((actor) => ({
    ...actor,
    立场值: 钳制(actor.立场, 0, 100),
    信任: 钳制(actor.初始信任),
    信念矩阵: {},
    累计效用: 0,
  }));
}

/** 为每个行为体建立对每个对手的 Beta 先验：alpha=信任证据，beta=敌意证据。 */
export function 初始化信念(状态表, 信任模式 = 信任更新模式.标量) {
  const 粒度 = 规范化信任更新模式(信任模式);
  for (const 自己 of 状态表) {
    自己.信念矩阵 = {};
    if (粒度 === 信任更新模式.dyad) 自己.信任矩阵 = {};
    else delete 自己.信任矩阵;
    const alpha0 = 2 + 钳制(自己.初始信任) * 4;
    const beta0 = 2 + (1 - 钳制(自己.初始信任)) * 4;
    for (const 对手 of 状态表) {
      if (对手.id === 自己.id) continue;
      自己.信念矩阵[对手.id] = { alpha: alpha0, beta: beta0 };
      if (粒度 === 信任更新模式.dyad) {
        自己.信任矩阵[对手.id] = 钳制(自己.信任);
      }
    }
  }
  return 状态表;
}

/** 采集每个行为体当轮结束后的信任与最高对手敌意，供图表与导出使用。 */
export function 采集信念(状态表) {
  return 状态表.map((自己) => {
    const 对手 = 状态表.filter((o) => o.id !== 自己.id);
    const 敌意 = 对手.length
      ? 最大值(对手.map((o) => 信念敌意(自己.信念矩阵?.[o.id])))
      : 0.5;
    return {
      id: 自己.id,
      名称: 自己.名称,
      简称: 自己.简称,
      颜色: 自己.颜色,
      信任: 取整(自己.信任),
      敌意信念: 取整(敌意),
    };
  });
}

/** 构造推演结束时的行为体终态摘要。 */
export function 构建行为体终态(状态表) {
  return 状态表.map((自己) => {
    const 对手 = 状态表.filter((o) => o.id !== 自己.id);
    const 威胁信念 = 对手.length
      ? 取整(最大值(对手.map((o) => 信念敌意(自己.信念矩阵?.[o.id]))))
      : 0.5;
    return {
      id: 自己.id,
      名称: 自己.名称,
      最终信任: 取整(自己.信任),
      最终威胁信念: 威胁信念,
      累计效用: 自己.累计效用,
    };
  });
}

/**
 * 结构校验：只检查场景输入是否具备可计算的最低条件。
 * 不判断行为体参数在理论上是否合理，也不替代场景设计。
 */
export function 验证行为体结构(actor) {
  const 错误 = [];
  if (!actor || typeof actor !== 'object') {
    return ['行为体必须是对象'];
  }
  if (!String(actor.id || '').trim()) 错误.push('行为体缺少 id');
  if (!String(actor.名称 || '').trim()) 错误.push('行为体缺少名称');
  for (const key of ['能力', '决心', '风险容忍', '初始信任']) {
    const 值 = Number(actor[key]);
    if (!Number.isFinite(值) || 值 < 0 || 值 > 1) {
      错误.push(`行为体 ${actor.id || '(无 id)'} 的 ${key} 必须在 [0,1] 内`);
    }
  }
  const 立场 = Number(actor.立场);
  if (!Number.isFinite(立场) || 立场 < 0 || 立场 > 100) {
    错误.push(`行为体 ${actor.id || '(无 id)'} 的 立场 必须在 [0,100] 内`);
  }
  if (!Array.isArray(actor.利益)) {
    错误.push(`行为体 ${actor.id || '(无 id)'} 的 利益 必须是数组`);
  } else {
    for (const [序号, 项] of actor.利益.entries()) {
      const 权重 = Number(项?.权重);
      if (!项 || !String(项.名称 || '').trim()) {
        错误.push(`行为体 ${actor.id || '(无 id)'} 的第 ${序号 + 1} 项利益缺少名称`);
      }
      if (!Number.isFinite(权重) || 权重 < 0 || 权重 > 1) {
        错误.push(`行为体 ${actor.id || '(无 id)'} 的第 ${序号 + 1} 项利益权重必须在 [0,1] 内`);
      }
    }
  }
  return 错误;
}

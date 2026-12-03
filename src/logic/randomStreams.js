/**
 * 随机流设计（确定性）
 *
 * 推演引擎的默认实现是一条共享 xorshift32 流：每个回合、每个行为体的
 * 每次行动抽样依次消耗随机数。只要行为体顺序、行动集大小和决策次数不变，
 * 基线与干预运行在相同决策位置就会得到相同的随机数，这是共同随机数
 * （common random numbers）的一种实现。
 *
 * 但共享流有一个弱点：如果干预改变了随机数调用顺序（例如增加/删除行为体、
 * 改变行动集、改变决策次数），后续决策拿到的随机数会整体错位。为此提供
 * “按行为体 × 回合派生流”模式：每个决策槽位从 (种子, 回合, 行为体id)
 * 派生一条独立流。该模式不改变 softmax + Gumbel-max 的统计形式，
 * 只改变随机数的组织方式。
 *
 * 注意：派生流是确定性工程实现，不是经过统计检验的独立随机流，
 * 也不构成对现实随机过程的测量。
 */

import { 创建随机数 } from './rng.js';
import { 创建随机数V2, 派生流种子V2 } from './rng-v2.js';
import { 获取模型版本, 模型版本V2 } from './modelVersion.js';

export const 随机流模式 = Object.freeze({
  单一共享: 'single_shared',
  行为体回合: 'actor_round',
});

export const 默认随机流模式 = 随机流模式.单一共享;

export function 规范化随机流模式(值) {
  return 值 === 随机流模式.行为体回合
    ? 随机流模式.行为体回合
    : 随机流模式.单一共享;
}

/**
 * 从 (种子, 回合, 行为体id) 派生 32 位流种子。
 * 使用 FNV-1a 加一轮 avalanche，只是稳定的确定性映射，不是密码学哈希。
 */
export function 派生流种子(种子, 回合, 行为体id) {
  const 文本 = `${Math.trunc(Number(种子) || 0)}|${Math.trunc(Number(回合) || 0)}|${String(行为体id ?? '')}`;
  let h = 2166136261;
  for (let i = 0; i < 文本.length; i++) {
    h ^= 文本.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x7feb352d);
  h ^= h >>> 15;
  h = Math.imul(h, 0x846ca68b);
  h ^= h >>> 16;
  return h >>> 0;
}

/**
 * 返回某一决策槽位使用的随机数。
 * single_shared 模式返回 rand: null，调用方继续使用共享流；
 * actor_round 模式返回一条由该槽位派生的独立流。
 */
export function 创建决策随机数({ 种子, 回合, 行为体id, 模式 } = {}) {
  const 规范模式 = 规范化随机流模式(模式);
  const 当前版本 = 获取模型版本();
  if (规范模式 === 随机流模式.单一共享) {
    return {
      模式: 规范模式,
      流id: 当前版本 === 模型版本V2
        ? `shared-v2:${Math.trunc(Number(种子) || 0)}`
        : `shared:${Math.trunc(Number(种子) || 0)}`,
      rand: null,
      流种子: null,
    };
  }
  if (当前版本 === 模型版本V2) {
    const 流种子 = 派生流种子V2({
      masterSeed: 种子,
      domain: 'decision',
      actorId: 行为体id,
      round: 回合,
      streamIndex: 0,
    });
    return {
      模式: 规范模式,
      流id: `actor-round-v2:${Math.trunc(Number(种子) || 0)}:${Math.trunc(Number(回合) || 0)}:${行为体id}`,
      rand: 创建随机数V2(流种子),
      流种子: 流种子.toString(16).padStart(16, '0'),
    };
  }
  const 流种子 = 派生流种子(种子, 回合, 行为体id);
  return {
    模式: 规范模式,
    流id: `actor-round:${Math.trunc(Number(种子) || 0)}:${Math.trunc(Number(回合) || 0)}:${行为体id}`,
    rand: 创建随机数(流种子),
    流种子,
  };
}

export const 随机流说明 = {
  [随机流模式.单一共享]: {
    名称: '单一共享流',
    随机数组织: '所有行为体、所有回合共享同一条流，按决策顺序依次消耗（算法由模型版本决定：v1 xorshift32；v2 xoshiro128**）',
    共同随机数条件: '行为体顺序、行动集大小、决策次数和终止时点不变时，基线与干预在相同决策槽位使用相同随机数',
    弱点: '改变调用顺序会使后续随机数整体错位；不能自动声称配对设计降低噪声',
  },
  [随机流模式.行为体回合]: {
    名称: '行为体 × 回合派生流',
    随机数组织: '每个 (种子, 回合, 行为体id) 槽位从主种子派生一条独立流（算法由模型版本决定）',
    共同随机数条件: '同一决策槽位在基线与干预中始终得到同一组随机数；不受其他行为体或回合调用顺序影响',
    弱点: '派生映射是确定性工程实现，不是统计独立性的证明；改变行为体id或回合编号会改变流',
  },
};

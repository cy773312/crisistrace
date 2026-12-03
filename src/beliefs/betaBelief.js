/**
 * 敌意信念（Beta 形状的启发式更新）
 *
 * 重要边界：这里的 α/β 是分数伪计数，不是严格的 Beta-Bernoulli 共轭
 * 贝叶斯学习。只有当观测 h_a 取 0 或 1 时，更新才退化为标准的
 * Beta-Bernoulli 伪计数；连续攻击性 h_a∈(0,1) 只是按比例分配伪计数，
 * 应描述为“Beta 形状的启发式信念更新”或“分数伪计数/指数平滑”。
 */

import { 钳制 } from '../logic/rng.js';
import { 行动映射 } from '../decision/actionSpace.js';

export const 信念更新模式 = Object.freeze({
  分数伪计数: '分数伪计数',
  严格伯努利: '严格伯努利',
});

export const 默认信念更新模式 = 信念更新模式.分数伪计数;

export function 规范化信念更新模式(值) {
  return 值 === 信念更新模式.严格伯努利
    ? 信念更新模式.严格伯努利
    : 信念更新模式.分数伪计数;
}

export const 信念更新数学说明 = {
  随机变量: '对手敌意倾向的 Beta 形状信念；均值解释为敌意概率的启发式评分',
  参数: 'α 记录合作/非敌意证据，β 记录敌意证据',
  观测: '对手行动攻击性 h_a ∈ [0,1]；己方行动不更新己方信念',
  共轭: false,
  共轭条件: '仅当 h_a ∈ {0,1} 或启用“严格伯努利”二值化时退化为 Beta-Bernoulli 共轭更新',
  连续观测: 'h_a∈(0,1) 的默认模式是分数伪计数/指数平滑，不是严格共轭贝叶斯',
  严格模式: '严格伯努利模式把 h_a≥0.5 视为敌意、h_a<0.5 视为合作；这是二值化建模选择',
  假设: '各对手行动独立；无测量误差；伪计数强度 4 是建模设定',
  公式: '分数：α += (1−h_a)·4·λ；β += h_a·4·λ；严格：一边加 4·λ',
};

/** Beta 后验均值：对手为敌意类型的启发式概率。 */
export function 信念敌意(信念) {
  if (!信念) return 0.5;
  const 总数 = Number(信念.alpha) + Number(信念.beta);
  if (!Number.isFinite(总数) || 总数 <= 0) return 0.5;
  return 钳制(Number(信念.beta) / 总数);
}

/** 对单个 Beta 信念施加一次更新。 */
export function 更新Beta信念(信念, 攻击性, 学习率, 模式 = 默认信念更新模式) {
  if (!信念) return 信念;
  const h = 钳制(攻击性);
  const 强度 = Math.max(0, Number(学习率) || 0) * 4;
  if (规范化信念更新模式(模式) === 信念更新模式.严格伯努利) {
    if (h >= 0.5) 信念.beta += 强度;
    else 信念.alpha += 强度;
    return 信念;
  }
  信念.alpha += (1 - h) * 强度;
  信念.beta += h * 强度;
  return 信念;
}

/** 观测本轮行动后，按行动攻击性更新对所有对手的 Beta 伪计数。 */
export function 更新信念(状态表, 本轮动作, 学习率, 模式 = 默认信念更新模式) {
  for (const 自己 of 状态表) {
    for (const 对手 of 状态表) {
      if (对手.id === 自己.id) continue;
      const 行动 = 行动映射[本轮动作[对手.id]];
      if (!行动) continue;
      const 信念 = 自己.信念矩阵[对手.id];
      if (!信念) continue;
      更新Beta信念(信念, 行动.aggression, 学习率, 模式);
    }
  }
}

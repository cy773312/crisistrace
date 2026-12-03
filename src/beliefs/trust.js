/**
 * 信任更新（Rescorla–Wagner 启发式）
 *
 * 信任是标量广义信任，不是 dyad 信任，也不是贝叶斯后验。
 * 更新规则是最小二乘/预测误差形式的指数平滑；固定点是对手平均合作度。
 */

import { 均值, 钳制, 取整 } from '../logic/rng.js';
import { 行动映射 } from '../decision/actionSpace.js';

export const 信任更新模式 = Object.freeze({
  标量: '标量',
  dyad: 'dyad',
});

export const 默认信任更新模式 = 信任更新模式.标量;

export function 规范化信任更新模式(值) {
  return 值 === 信任更新模式.dyad ? 信任更新模式.dyad : 信任更新模式.标量;
}

export const 信任更新数学说明 = {
  类型: 'Rescorla–Wagner 预测误差',
  对象: '默认是所有对手平均合作度的标量信任；dyad 模式保留逐对手信任',
  共轭: false,
  公式: '标量：T += λ·(平均合作度 − T)；dyad：T_j += λ·(合作度_j − T_j)',
  固定点: '若对手平均合作度恒为 c̄，则 T* = c̄',
  收敛: 'T_t = c̄ + (T_0 − c̄)(1−λ)^t；λ∈(0,1] 时几何收敛',
  假设: '低攻击性被视为合作；学习率固定；标量模式所有对手共享同一信任值',
  dyad: 'dyad 模式逐对手存储/更新信任；评分仍使用其平均值，因为行动是广播的',
};

/** 依据对手平均合作度，在线调整信任（Rescorla–Wagner 规则）。 */
export function 更新信任(状态表, 本轮动作, 学习率, 模式 = 默认信任更新模式) {
  const 粒度 = 规范化信任更新模式(模式);
  for (const 自己 of 状态表) {
    const 对手列表 = 状态表.filter((o) => o.id !== 自己.id);
    if (!对手列表.length) continue;

    if (粒度 === 信任更新模式.dyad) {
      if (!自己.信任矩阵 || typeof 自己.信任矩阵 !== 'object') 自己.信任矩阵 = {};
      for (const 对手 of 对手列表) {
        if (!Number.isFinite(Number(自己.信任矩阵[对手.id]))) {
          自己.信任矩阵[对手.id] = 钳制(自己.信任);
        }
        const 行动 = 行动映射[本轮动作[对手.id]];
        const 合作度 = 行动 ? 1 - 行动.aggression : 0.5;
        自己.信任矩阵[对手.id] = 取整(
          钳制(自己.信任矩阵[对手.id] + 学习率 * (合作度 - 自己.信任矩阵[对手.id])),
        );
      }
      自己.信任 = 取整(均值(Object.values(自己.信任矩阵)));
      continue;
    }

    if (自己.信任矩阵) delete 自己.信任矩阵;
    const 合作度 = 均值(
      对手列表.map((o) => {
        const 行动 = 行动映射[本轮动作[o.id]];
        return 行动 ? 1 - 行动.aggression : 0.5;
      }),
    );
    自己.信任 = 取整(钳制(自己.信任 + 学习率 * (合作度 - 自己.信任)));
  }
}

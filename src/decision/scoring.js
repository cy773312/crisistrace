/**
 * 决策评分（纯函数）
 *
 * 这是一个可分解的加权评分（weighted scoring index），不是公理化期望效用。
 * 六项分别是利益、安全、信誉、合作收益与行动成本、升级风险；
 * 各项先圆整再求和，保证界面上的“六项相加 = 总效用”在显示精度上成立。
 */

import { 钳制, 取整 } from '../logic/rng.js';
import { 解析权重 } from './roleWeights.js';
import { 行动库 } from './actionSpace.js';

export const 效用项顺序 = [
  '利益收益',
  '安全收益',
  '信誉收益',
  '合作收益',
  '行动成本',
  '升级风险',
];

export const 决策规则说明 = {
  类型: '有限理性 · 加权评分 + 概率选择',
  含义: '行为体按六项加权评分评估行动，再按 softmax 概率抽样；不是期望效用最大化',
  非声称: '不是完整理性选择、不是前景理论、不是学习得到的最优策略',
};

/**
 * 计算某一行动的加权效用分解。
 * 返回的每一项都已乘以权重：正值为收益，负值为成本。
 */
export function 计算效用分解(actor, action, 上下文) {
  const 立场 = 钳制(actor.立场值 / 100);
  const 决心 = 钳制(actor.决心);
  const 风险容忍 = 钳制(actor.风险容忍);
  const 信任 = 钳制(actor.信任);
  const 能力 = 钳制(actor.能力);
  const 威胁 = 钳制(上下文.威胁);
  const 对手能力 = 钳制(上下文.平均对手能力);
  const 上轮合作 = 钳制(上下文.上轮合作度);
  const 利益权重和 = (Array.isArray(actor.利益) ? actor.利益 : []).reduce(
    (合计, 项) => 合计 + 钳制(项?.权重 ?? 0, 0, 1),
    0,
  );
  // 利益排序的总体显著度：默认权重和为 1，缩放因子为 1；权重越高，利益收益越突出。
  const 利益显著度 = 钳制(利益权重和, 0.2, 1.5);

  const 利益收益 =
    action.gain *
    (0.35 + 0.65 * 立场) *
    (1 + 0.15 * (1 - 信任)) *
    (0.7 + 0.3 * 利益显著度);
  const 安全收益 = action.aggression * 威胁 * (0.45 + 0.55 * 能力);
  const 信誉收益 = action.aggression * 决心 * 0.7;
  const 合作收益 = (1 - action.aggression) * (0.35 + 0.65 * 上轮合作) * (0.3 + 0.7 * 信任);
  const 行动成本 = action.cost * (1 - 风险容忍) * (0.5 + 0.5 * 对手能力) * (1 + 0.25 * 威胁);
  const 升级风险 = action.aggression ** 2 * (1 - 风险容忍) * 0.9;

  const { 权重, 来源: 权重来源 } = 解析权重(actor);
  const 分解 = {
    利益收益: 权重.利益 * 利益收益,
    安全收益: 权重.安全 * 安全收益,
    信誉收益: 权重.信誉 * 信誉收益,
    合作收益: 权重.合作 * 合作收益,
    行动成本: -(权重.成本 * 行动成本),
    升级风险: -(权重.升级 * 升级风险),
  };

  // 先圆整各项，再求和：保证决策卡里“六项效用相加 = 总效用”在显示精度上严格成立。
  const 圆整 = {};
  for (const [k, v] of Object.entries(分解)) 圆整[k] = 取整(v);
  const 效用 = Object.values(圆整).reduce((a, b) => a + b, 0);
  return { 分解: 圆整, 效用: 取整(效用), 权重, 权重来源 };
}

/** 为行为体生成全部可选行动的效用表。 */
export function 生成效用表(actor, 上下文, 行动列表 = 行动库) {
  return 行动列表.map((action) => {
    const { 分解, 效用, 权重, 权重来源 } = 计算效用分解(actor, action, 上下文);
    return { action, 分解, 效用, 权重, 权重来源 };
  });
}

/** 从效用分解生成可读的决策理由。 */
export function 生成决策理由(分解, 威胁) {
  const 项 = Object.entries(分解);
  const 收益 = 项.filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  const 成本 = 项.filter(([, v]) => v < 0).sort((a, b) => a[1] - b[1]);
  const 威胁度 = `${Math.round(威胁 * 100)}%`;

  const 收益文本 = 收益.slice(0, 2).map(([k, v]) => `${k} ${v >= 0 ? '+' : ''}${v.toFixed(2)}`);
  const 成本文本 = 成本.slice(0, 1).map(([k, v]) => `${k} ${v.toFixed(2)}`);

  if (!收益文本.length) return `感知威胁 ${威胁度}；各项收益均不足以支撑更高强度行动。`;
  return `感知威胁 ${威胁度}；主要动因：${收益文本.join('、')}${成本文本.length ? `；主要约束：${成本文本.join('、')}` : ''}。`;
}

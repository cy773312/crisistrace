/**
 * 多假说贝叶斯的先验/似然敏感性（纯函数）
 *
 * 对每个先验或 P(E|H) 做单因素 ±扰动，重新归一化后观察后验区间。
 * 这是确定性局部敏感性，不是概率分布、不是置信区间，也不是因果稳健性。
 */

import { 计算多假说后验 } from './bayes.js';

function 钳制(x, 最小, 最大) {
  return Math.min(最大, Math.max(最小, x));
}

function 有效假说(列表) {
  return (Array.isArray(列表) ? 列表 : []).filter(
    (h) => h && typeof h === 'object' && h.id,
  );
}

function 后验映射(结果) {
  return 结果?.后验 && typeof 结果.后验 === 'object' ? 结果.后验 : {};
}

function 汇总行(列表, 基线后验, 样本) {
  return 列表.map((h) => {
    const 值 = 样本
      .map((后验) => 后验[h.id])
      .filter((x) => Number.isFinite(x));
    const 基线 = Number.isFinite(基线后验[h.id]) ? 基线后验[h.id] : null;
    const 下限 = 值.length ? Math.min(...值) : null;
    const 上限 = 值.length ? Math.max(...值) : null;
    return {
      id: h.id,
      名称: h.名称 || h.id,
      基线后验: 基线,
      后验下限: 下限,
      后验上限: 上限,
      后验跨度: 下限 === null || 上限 === null ? null : 上限 - 下限,
    };
  });
}

function 先验变体(列表, 目标, 符号, 扰动) {
  const 原值 = Number(目标.先验);
  const 新值 = 钳制(原值 + 符号 * 扰动, 0.001, 0.999);
  const 其他和 = 列表.reduce(
    (和, h) => (h.id === 目标.id ? 和 : 和 + Number(h.先验)),
    0,
  );
  if (!(其他和 > 0)) return null;
  const 缩放 = (1 - 新值) / 其他和;
  return 列表.map((h) => ({
    ...h,
    先验: h.id === 目标.id ? 新值 : Number(h.先验) * 缩放,
  }));
}

function 似然变体(列表, 目标, 符号, 扰动) {
  const 原值 = Number(目标.pEgivenH);
  return 列表.map((h) => ({
    ...h,
    pEgivenH: h.id === 目标.id ? 钳制(原值 + 符号 * 扰动, 0, 1) : Number(h.pEgivenH),
  }));
}

function 运行变体(列表, 变体列表) {
  const 样本 = [];
  const 错误 = [];
  for (const 变体 of 变体列表) {
    if (!变体) continue;
    const 结果 = 计算多假说后验(变体);
    if (结果.错误?.length) {
      错误.push(...结果.错误);
      continue;
    }
    样本.push(后验映射(结果));
  }
  return { 样本, 错误 };
}

export function 先验敏感性(假说列表, { 扰动 = 0.1 } = {}) {
  const 列表 = 有效假说(假说列表);
  const 基线结果 = 计算多假说后验(列表);
  if (基线结果.错误?.length) {
    return { 行: [], 样本数: 0, 扰动, 错误: 基线结果.错误, 错误英: 基线结果.错误英 || 基线结果.错误 };
  }
  const 变体 = [];
  for (const h of 列表) {
    变体.push(先验变体(列表, h, -1, 扰动));
    变体.push(先验变体(列表, h, 1, 扰动));
  }
  const { 样本, 错误 } = 运行变体(列表, 变体);
  const 全部 = [后验映射(基线结果), ...样本];
  return {
    行: 汇总行(列表, 后验映射(基线结果), 全部),
    样本数: 全部.length,
    扰动,
    错误: [...new Set(错误)],
    错误英: [...new Set(错误)],
  };
}

export function 似然敏感性(假说列表, { 扰动 = 0.1 } = {}) {
  const 列表 = 有效假说(假说列表);
  const 基线结果 = 计算多假说后验(列表);
  if (基线结果.错误?.length) {
    return { 行: [], 样本数: 0, 扰动, 错误: 基线结果.错误, 错误英: 基线结果.错误英 || 基线结果.错误 };
  }
  const 变体 = [];
  for (const h of 列表) {
    变体.push(似然变体(列表, h, -1, 扰动));
    变体.push(似然变体(列表, h, 1, 扰动));
  }
  const { 样本, 错误 } = 运行变体(列表, 变体);
  const 全部 = [后验映射(基线结果), ...样本];
  return {
    行: 汇总行(列表, 后验映射(基线结果), 全部),
    样本数: 全部.length,
    扰动,
    错误: [...new Set(错误)],
    错误英: [...new Set(错误)],
  };
}

export function 生成贝叶斯敏感性(假说列表, { 扰动 = 0.1 } = {}) {
  return {
    扰动,
    先验: 先验敏感性(假说列表, { 扰动 }),
    似然: 似然敏感性(假说列表, { 扰动 }),
    说明:
      '单因素局部敏感性：每次只改变一个先验或一个 P(E|H)，重新归一化后记录后验区间。' +
      '区间不是概率分布、不是置信区间，也不是因果稳健性。',
  };
}

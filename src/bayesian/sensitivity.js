/**
 * Phase 3.7 — prior and likelihood sensitivity.
 *
 * One-factor-at-a-time ranges show how much a posterior depends on a single
 * researcher judgment. They are not posterior distributions, credible
 * intervals, confidence intervals, or causal robustness checks.
 */

import { 假说集合模式, 是概率 } from './constants.js';
import { 分类假说集合 } from './hypothesis.js';
import { 执行联合更新 } from './update.js';
import { 计算似然比, 计算成对后验概率 } from './numeric.js';

function 钳制(x, 最小, 最大) {
  return Math.min(最大, Math.max(最小, x));
}

function 网格(下限, 上限, 步数 = 5) {
  const lo = 钳制(Number(下限), 0, 1);
  const hi = 钳制(Number(上限), 0, 1);
  const a = Math.min(lo, hi);
  const b = Math.max(lo, hi);
  const 点 = [a];
  for (let i = 1; i < 步数 - 1; i += 1) 点.push(a + ((b - a) * i) / (步数 - 1));
  点.push(b);
  return [...new Set(点.map((x) => Number(x.toFixed(6))))];
}

function 默认先验范围(值) {
  return [钳制(值 - 0.1, 0.001, 0.999), 钳制(值 + 0.1, 0.001, 0.999)];
}

function 默认似然范围(值) {
  return [钳制(值 - 0.1, 0, 1), 钳制(值 + 0.1, 0, 1)];
}

function 先验变体(列表, 目标id, 新值) {
  const 其他和 = 列表.reduce(
    (s, h) => (h.hypothesis_id === 目标id ? s : s + Number(h.prior_probability)),
    0,
  );
  if (!(其他和 > 0)) return null;
  const 缩放 = (1 - 新值) / 其他和;
  return 列表.map((h) => ({
    ...h,
    prior_probability: h.hypothesis_id === 目标id
      ? 新值
      : Number(h.prior_probability) * 缩放,
  }));
}

function 似然映射(假说, 似然) {
  if (似然 && typeof 似然 === 'object' && !Array.isArray(似然)) {
    return { ...Object.fromEntries(假说.map((h) => [h.hypothesis_id, h.p_e_given_h])), ...似然 };
  }
  return Object.fromEntries(假说.map((h) => [h.hypothesis_id, h.p_e_given_h]));
}

function 后验映射(结果) {
  return 结果?.后验 && typeof 结果.后验 === 'object' ? 结果.后验 : null;
}

function 汇总(假说, 基线, 样本) {
  const 行 = 假说.map((h) => {
    const 值 = 样本
      .map((p) => p?.[h.hypothesis_id])
      .filter((x) => Number.isFinite(x));
    const b = 基线?.[h.hypothesis_id];
    const 下限 = 值.length ? Math.min(...值) : null;
    const 上限 = 值.length ? Math.max(...值) : null;
    return {
      hypothesis_id: h.hypothesis_id,
      hypothesis_statement: h.hypothesis_statement,
      基线后验: Number.isFinite(b) ? b : null,
      后验下限: 下限,
      后验上限: 上限,
      后验跨度: 下限 === null || 上限 === null ? null : 上限 - 下限,
    };
  });
  const 基线排序 = 基线 ? Object.entries(基线).sort((a, b) => b[1] - a[1])[0]?.[0] : null;
  const 翻转 = 样本.filter((p) => {
    if (!p) return false;
    const top = Object.entries(p).sort((a, b) => b[1] - a[1])[0]?.[0];
    return top !== 基线排序;
  }).length;
  const 最大跨度 = Math.max(0, ...行.map((r) => r.后验跨度 ?? 0));
  return {
    行,
    基线最高后验假说: 基线排序,
    排序翻转样本数: 翻转,
    最大后验跨度: 最大跨度,
    高敏感性: 翻转 > 0 || 最大跨度 > 0.2,
  };
}

export function 先验区间敏感性({ 假说 = [], 似然 = null, 范围 = {}, 步数 = 5 } = {}) {
  const 分类 = 分类假说集合(假说);
  if (分类.模式 !== 假说集合模式.归一化联合更新) {
    return {
      行: [],
      样本数: 0,
      错误: ['Prior sensitivity requires a mutually exclusive and exhaustive hypothesis set.'],
      说明: 'No sensitivity range is reported for a blocked or pairwise-only set.',
    };
  }
  const 列表 = 分类.假说;
  const 似然表 = 似然映射(列表, 似然);
  const 基线结果 = 执行联合更新({ 假说: 列表, 似然: 似然表 });
  const 基线 = 后验映射(基线结果);
  if (!基线) {
    return { 行: [], 样本数: 0, 错误: 基线结果.错误, 说明: 基线结果.说明 };
  }
  const 样本 = [基线];
  for (const h of 列表) {
    const r = 范围[h.hypothesis_id] ?? 默认先验范围(Number(h.prior_probability));
    for (const v of 网格(r[0], r[1], 步数)) {
      const 变体 = 先验变体(列表, h.hypothesis_id, v);
      if (!变体) continue;
      const 结果 = 执行联合更新({ 假说: 变体, 似然: 似然表 });
      const 后 = 后验映射(结果);
      if (后) 样本.push(后);
    }
  }
  return {
    ...汇总(列表, 基线, 样本),
    样本数: 样本.length,
    错误: [],
    说明: 'One-factor-at-a-time prior ranges with the other priors renormalized. Not a posterior distribution or confidence interval.',
  };
}

export function 似然区间敏感性({ 假说 = [], 似然 = null, 范围 = {}, 步数 = 5 } = {}) {
  const 分类 = 分类假说集合(假说);
  if (分类.模式 !== 假说集合模式.归一化联合更新) {
    return {
      行: [],
      样本数: 0,
      错误: ['Likelihood sensitivity requires a mutually exclusive and exhaustive hypothesis set.'],
      说明: 'No sensitivity range is reported for a blocked or pairwise-only set.',
    };
  }
  const 列表 = 分类.假说;
  const 似然表 = 似然映射(列表, 似然);
  const 基线结果 = 执行联合更新({ 假说: 列表, 似然: 似然表 });
  const 基线 = 后验映射(基线结果);
  if (!基线) {
    return { 行: [], 样本数: 0, 错误: 基线结果.错误, 说明: 基线结果.说明 };
  }
  const 样本 = [基线];
  for (const h of 列表) {
    const r = 范围[h.hypothesis_id] ?? 默认似然范围(Number(似然表[h.hypothesis_id]));
    for (const v of 网格(r[0], r[1], 步数)) {
      const 变体 = { ...似然表, [h.hypothesis_id]: v };
      const 结果 = 执行联合更新({ 假说: 列表, 似然: 变体 });
      const 后 = 后验映射(结果);
      if (后) 样本.push(后);
    }
  }
  return {
    ...汇总(列表, 基线, 样本),
    样本数: 样本.length,
    错误: [],
    说明: 'One-factor-at-a-time likelihood ranges. Each P(E|H) remains a researcher judgment; the range is not a sampling interval.',
  };
}

/**
 * Pairwise H-versus-¬H sensitivity for one evidence item. Each parameter is
 * varied one at a time; the result is a local posterior range, not a
 * confidence interval.
 */
export function 成对敏感性({
  先验,
  pEgivenH,
  pEgivenNotH,
  先验范围,
  pEgivenH范围,
  pEgivenNotH范围,
  步数 = 5,
} = {}) {
  const 基线 = 计算成对后验概率(Number(先验), 计算似然比(Number(pEgivenH), Number(pEgivenNotH)).似然比);
  if (基线.后验 === null) {
    return { 行: [], 样本数: 0, 错误: [基线.错误], 说明: 'Pairwise sensitivity requires valid P(H), P(E|H), and P(E|¬H).' };
  }
  const 参数 = [
    ['prior', '先验', 先验范围 ?? 默认先验范围(Number(先验))],
    ['p_e_given_h', 'P(E|H)', pEgivenH范围 ?? 默认似然范围(Number(pEgivenH))],
    ['p_e_given_not_h', 'P(E|¬H)', pEgivenNotH范围 ?? 默认似然范围(Number(pEgivenNotH))],
  ];
  const 样本 = [基线.后验];
  const 行 = [];
  for (const [key, label, range] of 参数) {
    const 值列表 = [];
    for (const v of 网格(range[0], range[1], 步数)) {
      const p = key === 'prior' ? v : Number(先验);
      const l1 = key === 'p_e_given_h' ? v : Number(pEgivenH);
      const l0 = key === 'p_e_given_not_h' ? v : Number(pEgivenNotH);
      const lr = 计算似然比(l1, l0);
      if (lr.错误) continue;
      const r = 计算成对后验概率(p, lr.似然比);
      if (r.后验 === null) continue;
      值列表.push(r.后验);
      样本.push(r.后验);
    }
    const 下限 = 值列表.length ? Math.min(...值列表) : null;
    const 上限 = 值列表.length ? Math.max(...值列表) : null;
    行.push({
      parameter: key,
      label,
      基线后验: 基线.后验,
      后验下限: 下限,
      后验上限: 上限,
      后验跨度: 下限 === null || 上限 === null ? null : 上限 - 下限,
    });
  }
  const 最大跨度 = Math.max(0, ...行.map((r) => r.后验跨度 ?? 0));
  return {
    行,
    样本数: 样本.length,
    最大后验跨度: 最大跨度,
    高敏感性: 最大跨度 > 0.2,
    错误: [],
    说明: 'One-factor-at-a-time pairwise sensitivity. It is not a posterior distribution, credible interval, or confidence interval.',
  };
}

export function 生成敏感性摘要(options = {}) {
  return {
    先验: 先验区间敏感性(options),
    似然: 似然区间敏感性(options),
    说明: 'Sensitivity ranges describe dependence on researcher inputs. They do not validate the hypothesis set, the independence assumption, or the likelihood elicitation.',
  };
}

/**
 * 证据与贝叶斯过程追踪（纯函数）
 *
 * 研究者手动输入证据的 P(E|H) 与 P(E|¬H)；系统只做数学计算、
 * 确定性映射与结构性诊断，不解释证据、不判断假说成立。
 */

import { 获取检验类型 } from './vanEvera.js';
import { 计算多假说后验 } from './bayes.js';

function 是概率(值) {
  return typeof 值 === 'number' && Number.isFinite(值) && 值 >= 0 && 值 <= 1;
}

function 是对象(值) {
  return Boolean(值) && typeof 值 === 'object' && !Array.isArray(值);
}

/**
 * 成对似然比 LR = P(E|H) / P(E|¬H)。
 * @returns {{lr:number|null, error:string|null}}
 */
export function 计算似然比(pEgivenH, pEgivenNotH) {
  if (!Number.isFinite(pEgivenH) || !Number.isFinite(pEgivenNotH)) {
    return { lr: null, error: 'P(E|H) and P(E|¬H) must be finite numbers.' };
  }
  if (!是概率(pEgivenH) || !是概率(pEgivenNotH)) {
    return { lr: null, error: 'P(E|H) and P(E|¬H) must be in [0, 1].' };
  }
  if (pEgivenNotH === 0) {
    return pEgivenH === 0
      ? { lr: null, error: 'Both P(E|H) and P(E|¬H) are 0; the likelihood ratio is undefined.' }
      : { lr: Infinity, error: null };
  }
  return { lr: pEgivenH / pEgivenNotH, error: null };
}

/**
 * 后验比值 O(H|E) = O(H) × LR。
 * @returns {{后验比值:number|null, error:string|null}}
 */
export function 计算后验比值(先验比值, 似然比) {
  if (!Number.isFinite(先验比值) || 先验比值 <= 0) {
    return { 后验比值: null, error: 'Prior odds must be a positive finite number.' };
  }
  if (typeof 似然比 !== 'number' || Number.isNaN(似然比) || 似然比 < 0) {
    return { 后验比值: null, error: 'Likelihood ratio must be a non-negative number.' };
  }
  if (似然比 === Infinity) return { 后验比值: Infinity, error: null };
  return { 后验比值: 先验比值 * 似然比, error: null };
}

/**
 * 成对后验概率 P(H|E) = O(H|E) / (1 + O(H|E))。
 * @returns {{后验:number|null, error:string|null}}
 */
export function 计算后验概率(先验, 似然比) {
  if (!Number.isFinite(先验) || 先验 <= 0 || 先验 >= 1) {
    return { 后验: null, error: 'Prior P(H) must be in (0, 1).' };
  }
  if (typeof 似然比 !== 'number' || Number.isNaN(似然比) || 似然比 < 0) {
    return { 后验: null, error: 'Likelihood ratio must be a non-negative number.' };
  }
  if (似然比 === Infinity) return { 后验: 1, error: null };
  const 先验比值 = 先验 / (1 - 先验);
  const 后验比值 = 先验比值 * 似然比;
  if (!Number.isFinite(后验比值)) {
    return { 后验: 后验比值 > 0 ? 1 : 0, error: null };
  }
  return { 后验: 后验比值 / (1 + 后验比值), error: null };
}

/**
 * 顺序贝叶斯更新：后验成为下一条证据的先验。
 *
 * 条件独立假设下的连乘等价于逐步更新；若证据同源，
 * 连乘会高估证据权重，调用方应显示依赖警告。
 *
 * @param {number} 初始先验
 * @param {Array<{pEgivenH:number,pEgivenNotH:number}>} 证据序列
 * @returns {{步骤:Array, 最终后验:number, 错误:string[]}}
 */
export function 顺序更新(初始先验, 证据序列) {
  const 错误 = [];
  const 证据 = Array.isArray(证据序列) ? 证据序列 : [];
  let 当前先验 = 初始先验;
  const 步骤 = [];

  if (!Number.isFinite(初始先验) || 初始先验 <= 0 || 初始先验 >= 1) {
    错误.push('Initial prior P(H) must be in (0, 1).');
    return { 步骤, 最终后验: 初始先验, 错误, 阻断: false };
  }

  const 非经验证据 = 证据.filter((e) => {
    const 来源 = e?.epistemic_source;
    return 来源 !== 'EMPIRICAL_EVIDENCE' ||
      e?.derived_from_simulation === true ||
      e?.derived_from_candidate_mechanism === true;
  });
  if (非经验证据.length > 0) {
    错误.push(
      'At least one evidence item is not explicitly EMPIRICAL_EVIDENCE or is derived from simulation/a candidate mechanism. The evidence-layer posterior is blocked.',
    );
    return { 步骤, 最终后验: null, 错误, 阻断: true };
  }

  for (const e of 证据) {
    const { lr, error } = 计算似然比(e?.pEgivenH, e?.pEgivenNotH);
    if (error) {
      错误.push(error);
      步骤.push({ 先验: 当前先验, lr: null, 原始lr: null, 权重: 1, 后验: null, error });
      continue;
    }
    // 依赖折扣：权重 w 通过 LR^w 实现“证据打折”，不是完整的依赖模型。
    const 权重输入 = e?.依赖权重;
    const 原始权重 = 权重输入 === null || 权重输入 === undefined || 权重输入 === ''
      ? NaN
      : Number(权重输入);
    const 权重 = Number.isFinite(原始权重) ? Math.min(1, Math.max(0, 原始权重)) : 1;
    const 加权lr = 权重 === 1
      ? lr
      : (Number.isFinite(lr)
        ? Math.pow(lr, 权重)
        : (权重 === 0 ? 1 : lr));
    const { 后验, error: 后验错误 } = 计算后验概率(当前先验, 加权lr);
    if (后验错误) {
      错误.push(后验错误);
      步骤.push({ 先验: 当前先验, lr: 加权lr, 原始lr: lr, 权重, 后验: null, error: 后验错误 });
      continue;
    }
    步骤.push({ 先验: 当前先验, lr: 加权lr, 原始lr: lr, 权重, 后验, error: null });
    当前先验 = 后验;
  }

  return { 步骤, 最终后验: 当前先验, 错误, 阻断: false };
}

/**
 * 检测同源/重复证据。只警告，不自动删除或降权。
 * @param {Array<Object>} 证据列表
 * @returns {Array<{键:string, 值:string, ids:string[], 原因:string}>}
 */
export function 检测证据依赖(证据列表) {
  const 列表 = Array.isArray(证据列表) ? 证据列表 : [];
  const 维度 = [
    ['引用', 'identical citation'],
    ['日期', 'identical date'],
    ['依赖组', 'explicit dependency group'],
  ];
  const 结果 = [];
  const 已见 = new Set();

  for (const [字段, 原因] of 维度) {
    const 分组 = new Map();
    for (const e of 列表) {
      const 值 = typeof e?.[字段] === 'string' ? e[字段].trim() : '';
      if (!值) continue;
      const id = String(e?.id ?? '').trim();
      if (!id) continue;
      if (!分组.has(值)) 分组.set(值, []);
      分组.get(值).push(id);
    }
    for (const [值, ids] of 分组) {
      if (ids.length < 2) continue;
      const 键 = `${字段}:${值}`;
      if (已见.has(键)) continue;
      已见.add(键);
      结果.push({ 键, 值, ids: [...new Set(ids)], 原因 });
    }
  }

  return 结果;
}

/**
 * 应用依赖处理策略，把“降权/排除”写成每条证据的 依赖权重。
 * 注意：LR^w 是启发式打折，不是完整的相关证据模型。
 * @param {Array<Object>} 证据列表
 * @param {'none'|'discount'|'keep_first'|'exclude_group'} 策略
 * @param {number} 折扣
 */
export function 应用依赖处理(证据列表, 策略 = 'none', 折扣 = 0.5) {
  const 列表 = Array.isArray(证据列表) ? 证据列表 : [];
  const 合法策略 = ['none', 'discount', 'keep_first', 'exclude_group'];
  const 归一策略 = 合法策略.includes(策略) ? 策略 : 'none';
  const 折扣数 = Number(折扣);
  const 折扣值 = Number.isFinite(折扣数) ? Math.min(1, Math.max(0, 折扣数)) : 0.5;
  const 权重表 = new Map(列表.map((e) => [e.id, 1]));

  const 处理 = [];
  for (const 组 of 检测证据依赖(列表)) {
    const ids = [...new Set(组.ids.filter(Boolean))];
    if (ids.length < 2) continue;
    const 应用 = ids.map((id, 序号) => {
      let 权重 = 1;
      if (归一策略 === 'discount') 权重 = 序号 === 0 ? 1 : 折扣值;
      else if (归一策略 === 'keep_first') 权重 = 序号 === 0 ? 1 : 0;
      else if (归一策略 === 'exclude_group') 权重 = 0;
      const 旧值 = 权重表.get(id) ?? 1;
      权重表.set(id, Math.min(旧值, 权重));
      return { id, 权重 };
    });
    处理.push({ 键: 组.键, 原因: 组.原因, ids, 应用 });
  }

  return {
    证据: 列表.map((e) => ({ ...e, 依赖权重: 权重表.get(e.id) ?? 1 })),
    处理,
    策略: 归一策略,
    折扣: 折扣值,
    说明: 归一策略 === 'none'
      ? 'Dependence weights reset to 1; same-source items are still flagged.'
      : 'Dependence weights applied as LR^w; this is a heuristic discount, not a formal dependence model.',
  };
}

/**
 * 多假说 Bayes 与证据层 Bayes 的对账。
 * 两者回答不同问题：多假说是同一观察下多个 H 的相对后验；
 * 证据层是 H vs ¬H 的成对/顺序后验。差异不自动裁决，交给研究者解释。
 */
export function 生成贝叶斯对账({ 假说 = [], 证据 = [] } = {}) {
  const 假说列表 = Array.isArray(假说) ? 假说 : [];
  const 证据列表 = Array.isArray(证据) ? 证据 : [];
  const 多 = 计算多假说后验(假说列表);

  const 行 = 假说列表.map((h) => {
    const 相关 = 证据列表.filter((e) => e.关联假说id === h.id);
    const 顺序 = 顺序更新(Number(h.先验), 相关);
    const 多后验 = 多.后验[h.id] ?? null;
    const 证据后验 = 相关.length ? 顺序.最终后验 : null;
    const 差异 = 多后验 !== null && 证据后验 !== null ? 证据后验 - 多后验 : null;
    let 状态 = 'no_evidence';
    if (相关.length > 0) {
      if (多后验 === null) 状态 = 'no_joint_posterior';
      else if (顺序.错误.length > 0 || 证据后验 === null) 状态 = 'evidence_blocked';
      else if (差异 !== null && Math.abs(差异) <= 0.01) 状态 = 'consistent';
      else 状态 = 'different';
    }
    return {
      id: h.id,
      名称: h.名称,
      先验: Number(h.先验),
      多假说后验: 多后验,
      证据层后验: 证据后验,
      差异,
      证据数: 相关.length,
      证据错误: 顺序.错误,
      状态,
    };
  });

  return {
    行,
    错误: 多.错误,
    错误英: 多.错误英,
    先验和: 多.先验和,
    说明: 'Multi-hypothesis and evidence-layer posteriors answer different questions; a difference is not automatically an error.',
  };
}

/**
 * 确定性诊断：检查证据层结构完整性，不判断假说是否成立。
 * @returns {Array<{id:string, 类型:string, 严重程度:string, 描述:string, 对象类型:string, 对象id:string}>}
 */
export function 运行证据诊断({ 假说, 证据, 机制 } = {}) {
  const 提示 = [];
  const push = (id, 类型, 严重程度, 描述, 对象类型, 对象id) =>
    提示.push({ id, 类型, 严重程度, 描述, 对象类型, 对象id });

  const 假说列表 = Array.isArray(假说) ? 假说 : [];
  const 证据列表 = Array.isArray(证据) ? 证据 : [];
  const 环节列表 = Array.isArray(机制?.环节) ? 机制.环节 : [];
  const 环节id集 = new Set(环节列表.map((s) => s?.id).filter(Boolean));
  const 假说id集 = new Set(假说列表.map((h) => h?.id).filter(Boolean));

  if (假说列表.length < 2) {
    push('h-竞争不足', '完整性', '中', 'Fewer than two rival hypotheses; comparative inference is limited.', '假说', 'hypotheses');
  }

  let 先验和 = 0;
  for (const h of 假说列表) {
    const 先验 = Number(h?.先验);
    if (!Number.isFinite(先验) || 先验 <= 0 || 先验 >= 1) {
      push(`h-先验-${h?.id}`, '完整性', '高', `Hypothesis "${h?.名称 || h?.id}" has an invalid prior outside (0, 1).`, '假说', h?.id);
    } else {
      先验和 += 先验;
    }
  }
  if (假说列表.length > 0 && Number.isFinite(先验和) && Math.abs(先验和 - 1) > 0.01) {
    push('h-先验和', '一致性', '中', `Priors sum to ${先验和.toFixed(3)}, not 1. Posterior normalization assumes a proper prior distribution.`, '假说', 'hypotheses');
  }

  for (const e of 证据列表) {
    const id = String(e?.id ?? '').trim() || 'unknown';
    if (!是概率(e?.pEgivenH)) {
      push(`e-缺少PH-${id}`, '完整性', '高', `Evidence "${e?.标题 || id}" lacks a valid P(E|H).`, '证据条目', id);
    }
    if (!是概率(e?.pEgivenNotH)) {
      push(`e-缺少PnH-${id}`, '完整性', '高', `Evidence "${e?.标题 || id}" lacks a valid P(E|¬H).`, '证据条目', id);
    }
    if (!e?.关联假说id || !假说id集.has(e.关联假说id)) {
      push(`e-未关联假说-${id}`, '完整性', '中', `Evidence "${e?.标题 || id}" is not linked to a valid hypothesis.`, '证据条目', id);
    }
    if (!e?.关联环节id || !环节id集.has(e.关联环节id)) {
      push(`e-未关联环节-${id}`, '完整性', '中', `Evidence "${e?.标题 || id}" is not linked to a valid mechanism step.`, '证据条目', id);
    }
    if (!String(e?.可观察含义 ?? '').trim()) {
      push(`e-未填写可观察含义-${id}`, '完整性', '中', `Evidence "${e?.标题 || id}" has no observable implication.`, '证据条目', id);
    }
    if (e?.确定性 && e?.独特性) {
      const { 类型, error } = 获取检验类型(e.确定性, e.独特性);
      if (!error && e?.检验类型 && e.检验类型 !== 类型) {
        push(`e-类型不一致-${id}`, '一致性', '中', `Evidence "${e?.标题 || id}" has a test type that does not match its certainty/uniqueness coding.`, '证据条目', id);
      }
    }
    if (['smoking_gun', 'doubly_decisive'].includes(e?.检验类型) && 假说列表.length < 2) {
      push(`e-强检验无竞争-${id}`, '方法边界', '中', `Evidence "${e?.标题 || id}" is coded as a strong test, but no rival hypothesis is defined.`, '证据条目', id);
    }
  }

  for (const h of 假说列表) {
    const 有证据 = 证据列表.some((e) => e?.关联假说id === h?.id);
    if (!有证据) {
      push(`h-无证据-${h?.id}`, '完整性', '中', `Hypothesis "${h?.名称 || h?.id}" has no linked evidence.`, '假说', h?.id);
    }
  }

  for (const 组 of 检测证据依赖(证据列表)) {
    push(
      `e-同源-${组.键}`,
      '方法边界',
      '中',
      `Evidence items ${组.ids.join(', ')} may share a source (${组.原因}). Sequential updating may overstate evidential weight if they are not independent.`,
      '证据条目',
      组.ids.join(','),
    );
  }

  return 提示;
}

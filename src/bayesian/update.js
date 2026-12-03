/**
 * Phase 3.7 — Bayesian update over a hypothesis set.
 *
 * The normalized joint posterior is computed only for mutually exclusive,
 * exhaustive sets. Compatible hypotheses receive pairwise H-versus-¬H updates
 * and no joint posterior. Conditional hypotheses are blocked because the
 * required conditioning model is not specified.
 */

import {
  假说集合模式,
  是概率,
  是对象,
  文本,
} from './constants.js';
import { 分类假说集合 } from './hypothesis.js';
import {
  计算成对后验概率,
  计算似然比,
  对数,
  对数求和指数,
  归一化对数权重,
} from './numeric.js';

function 似然映射(似然, 假说列表) {
  if (Array.isArray(似然)) {
    const m = new Map();
    for (const item of 似然) {
      if (是对象(item)) m.set(文本(item.hypothesis_id), item.p_e_given_h);
    }
    return m;
  }
  if (是对象(似然)) return new Map(Object.entries(似然));
  return new Map(假说列表.map((h) => [h.hypothesis_id, h.p_e_given_h]));
}

function 成对似然映射(似然, 假说列表) {
  if (Array.isArray(似然)) {
    const m = new Map();
    for (const item of 似然) {
      if (是对象(item)) m.set(文本(item.hypothesis_id), item);
    }
    return new Map(假说列表.map((h) => [h.hypothesis_id, m.get(h.hypothesis_id) || {
      p_e_given_h: h.p_e_given_h,
      p_e_given_not_h: h.p_e_given_not_h,
    }]));
  }
  if (是对象(似然)) {
    const m = new Map();
    for (const h of 假说列表) {
      const v = 似然[h.hypothesis_id];
      if (是对象(v)) m.set(h.hypothesis_id, v);
      else m.set(h.hypothesis_id, {
        p_e_given_h: v,
        p_e_given_not_h: h.p_e_given_not_h,
      });
    }
    return m;
  }
  return new Map(假说列表.map((h) => [h.hypothesis_id, {
    p_e_given_h: h.p_e_given_h,
    p_e_given_not_h: h.p_e_given_not_h,
  }]));
}

/**
 * @param {Object} 输入
 * @param {Array} 输入.假说
 * @param {Object|Array} 输入.似然 - {hypothesis_id: P(E|H)} or array of records
 * @returns {Object} mode, posterior, marginal likelihood, errors, warnings
 */
export function 执行联合更新({ 假说 = [], 似然 = null } = {}) {
  const 分类 = 分类假说集合(假说);
  const 列表 = 分类.假说;
  const 错误 = [...分类.错误];
  const 警告 = [...分类.警告];

  if (分类.模式 === 假说集合模式.阻断) {
    return {
      状态: 'blocked',
      模式: 分类.模式,
      假说: 列表,
      后验: null,
      联合后验: null,
      边缘似然: null,
      对数边缘似然: null,
      成对: [],
      错误,
      警告,
      说明: 分类.说明,
    };
  }

  if (分类.模式 === 假说集合模式.成对更新) {
    const 似然表 = 成对似然映射(似然, 列表);
    const 成对 = 列表.map((h) => {
      const l = 似然表.get(h.hypothesis_id) ?? {};
      const { 似然比, 错误: lrError } = 计算似然比(
        Number(l.p_e_given_h),
        Number(l.p_e_given_not_h),
      );
      let 后验 = null;
      let 更新错误 = lrError;
      if (!lrError) {
        const r = 计算成对后验概率(Number(h.prior_probability), 似然比);
        后验 = r.后验;
        更新错误 = r.错误;
      }
      if (更新错误) {
        错误.push(`Pairwise update failed for "${h.hypothesis_id}": ${更新错误}.`);
      }
      return {
        hypothesis_id: h.hypothesis_id,
        先验: Number(h.prior_probability),
        p_e_given_h: Number(l.p_e_given_h),
        p_e_given_not_h: Number(l.p_e_given_not_h),
        似然比: lrError ? null : 似然比,
        后验: 更新错误 ? null : 后验,
        错误: 更新错误 || null,
      };
    });
    return {
      状态: 'pairwise_only',
      模式: 分类.模式,
      假说: 列表,
      后验: null,
      联合后验: null,
      边缘似然: null,
      对数边缘似然: null,
      成对,
      错误: [...new Set(错误)],
      警告: [
        ...new Set([
          ...警告,
          'No joint posterior is computed because the hypotheses are not mutually exclusive and exhaustive. Pairwise posteriors are conditional on each H versus its own negation.',
        ]),
      ],
      说明: 分类.说明,
    };
  }

  if (错误.length > 0) {
    return {
      状态: 'error',
      模式: 分类.模式,
      假说: 列表,
      后验: null,
      联合后验: null,
      边缘似然: null,
      对数边缘似然: null,
      成对: [],
      错误: [...new Set(错误)],
      警告: [...new Set(警告)],
      说明: 分类.说明,
    };
  }

  const 似然表 = 似然映射(似然, 列表);
  const 对数权重 = [];
  let 先验和 = 0;
  for (const h of 列表) {
    const 先验 = Number(h.prior_probability);
    const 原始似然 = 似然表.get(h.hypothesis_id);
    const pE = 原始似然 === null || 原始似然 === undefined || 原始似然 === ''
      ? NaN
      : Number(原始似然);
    if (!是概率(先验)) {
      错误.push(`Hypothesis "${h.hypothesis_id}" has an invalid prior.`);
      continue;
    }
    if (!是概率(pE)) {
      错误.push(`Hypothesis "${h.hypothesis_id}" has an invalid or missing P(E|H).`);
      continue;
    }
    先验和 += 先验;
    if (先验 === 0) {
      警告.push(`Hypothesis "${h.hypothesis_id}" has a zero prior and remains at zero posterior.`);
    }
    对数权重.push(对数(先验) + 对数(pE));
  }

  if (错误.length > 0) {
    return {
      状态: 'error',
      模式: 分类.模式,
      假说: 列表,
      后验: null,
      联合后验: null,
      边缘似然: null,
      对数边缘似然: null,
      成对: [],
      错误: [...new Set(错误)],
      警告: [...new Set(警告)],
      说明: 分类.说明,
    };
  }

  const 归一 = 归一化对数权重(对数权重);
  if (归一.错误.length > 0) {
    return {
      状态: 'error',
      模式: 分类.模式,
      假说: 列表,
      后验: null,
      联合后验: null,
      边缘似然: 0,
      对数边缘似然: null,
      成对: [],
      错误: [...new Set([...错误, ...归一.错误])],
      警告: [...new Set(警告)],
      说明: 分类.说明,
    };
  }

  const 后验 = {};
  列表.forEach((h, i) => {
    后验[h.hypothesis_id] = 归一.概率[i];
  });
  const 对数边缘似然 = 对数求和指数(对数权重);
  const 边缘似然 = Number.isFinite(对数边缘似然) ? Math.exp(对数边缘似然) : 0;
  const 有先验零 = 列表.some((h) => Number(h.prior_probability) === 0);
  if (有先验零) {
    警告.push('At least one hypothesis has a zero prior. The data cannot revive it; this is an assumption, not a finding.');
  }

  return {
    状态: 分类.模式 === 假说集合模式.条件性相对权重 ? 'conditional' : 'ok',
    模式: 分类.模式,
    假说: 列表,
    后验,
    联合后验: 后验,
    边缘似然,
    对数边缘似然,
    成对: [],
    条件于完备性假设: 分类.模式 === 假说集合模式.条件性相对权重,
    错误: [...new Set(错误)],
    警告: [...new Set(警告)],
    说明: 分类.说明,
    先验和,
  };
}

/**
 * Posterior odds between two hypotheses under the same observation:
 * O(H1|E)/O(H2|E) = [P(H1)/P(H2)] × [P(E|H1)/P(E|H2)].
 */
export function 计算后验比值比({ 假说1, 假说2, pEgivenH1, pEgivenH2 }) {
  const p1 = Number(假说1?.prior_probability);
  const p2 = Number(假说2?.prior_probability);
  const l1 = Number(pEgivenH1 ?? 假说1?.p_e_given_h);
  const l2 = Number(pEgivenH2 ?? 假说2?.p_e_given_h);
  if (!是概率(p1) || !是概率(p2) || p1 <= 0 || p1 >= 1 || p2 <= 0 || p2 >= 1) {
    return { 比值: null, 错误: 'Both priors must be strictly between 0 and 1.' };
  }
  if (!是概率(l1) || !是概率(l2)) {
    return { 比值: null, 错误: 'Both P(E|H) values must be in [0, 1].' };
  }
  if (l2 === 0) {
    return l1 === 0
      ? { 比值: null, 错误: 'Both likelihoods are zero; the ratio is undefined.' }
      : { 比值: Infinity, 错误: null };
  }
  return { 比值: (p1 / p2) * (l1 / l2), 错误: null };
}

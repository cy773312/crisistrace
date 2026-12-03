/**
 * Phase 3.7 — Bayes factors.
 *
 * For simple hypotheses, BF10 = P(E|H1) / P(E|H2). For composite hypotheses,
 * the Bayes factor is a ratio of marginal likelihoods and requires a prior
 * distribution over each hypothesis's parameters. This module never treats a
 * Bayes factor as a posterior probability.
 */

import { 是概率 } from './constants.js';

export function 计算贝叶斯因子({ pEgivenH1, pEgivenH2, marginalLikelihood1, marginalLikelihood2 } = {}) {
  const 有边缘 = marginalLikelihood1 !== undefined || marginalLikelihood2 !== undefined;
  const 分子 = 有边缘 ? Number(marginalLikelihood1) : Number(pEgivenH1);
  const 分母 = 有边缘 ? Number(marginalLikelihood2) : Number(pEgivenH2);
  const 检查 = 有边缘
    ? (x) => typeof x === 'number' && Number.isFinite(x) && x >= 0
    : 是概率;
  if (!检查(分子) || !检查(分母)) {
    return {
      贝叶斯因子: null,
      错误: 有边缘
        ? 'Marginal likelihoods must be non-negative finite numbers.'
        : 'P(E|H1) and P(E|H2) must be in [0, 1].',
    };
  }
  if (分母 === 0) {
    return 分子 === 0
      ? { 贝叶斯因子: null, 错误: 'Both likelihoods are zero; BF10 is undefined.' }
      : { 贝叶斯因子: Infinity, 错误: null };
  }
  return { 贝叶斯因子: 分子 / 分母, 错误: null };
}

/**
 * Conventional descriptive bands (Jeffreys 1961; Lee & Wagenmakers 2014).
 * These labels describe relative predictive adequacy. They are not posterior
 * probabilities and do not establish a substantive conclusion.
 */
export function 解释贝叶斯因子(bf) {
  if (typeof bf !== 'number' || Number.isNaN(bf) || bf < 0) {
    return { 方向: 'invalid', 强度: 'invalid', 说明: 'The Bayes factor is not a valid non-negative number.' };
  }
  if (bf === 0) {
    return { 方向: 'favors_H2', 强度: 'decisive', 说明: 'BF10 = 0: the observation is impossible under H1.' };
  }
  if (bf === Infinity) {
    return { 方向: 'favors_H1', 强度: 'decisive', 说明: 'BF10 = ∞: the observation is impossible under H2.' };
  }
  const 方向 = bf > 1 ? 'favors_H1' : bf < 1 ? 'favors_H2' : 'neutral';
  const 比值 = bf >= 1 ? bf : 1 / bf;
  let 强度;
  if (比值 < 1) 强度 = 'neutral';
  else if (比值 < 3) 强度 = 'weak';
  else if (比值 < 10) 强度 = 'moderate';
  else if (比值 < 30) 强度 = 'strong';
  else if (比值 < 100) 强度 = 'very_strong';
  else 强度 = 'extreme';
  return {
    方向,
    强度,
    说明: 'Conventional descriptive band (Jeffreys/Lee–Wagenmakers). It describes relative predictive adequacy, not the posterior probability that a hypothesis is true.',
  };
}

/**
 * Two-model posterior probability from a Bayes factor and prior odds.
 * BF10 = P(E|H1)/P(E|H2); P(H1|E) = BF10·P(H1) / (BF10·P(H1) + P(H2)).
 */
export function 由贝叶斯因子得后验概率({ 贝叶斯因子, 先验1, 先验2 } = {}) {
  const bf = Number(贝叶斯因子);
  const p1 = Number(先验1);
  const p2 = Number(先验2);
  if (Number.isNaN(bf) || bf < 0) {
    return { 后验1: null, 后验2: null, 错误: 'The Bayes factor must be a non-negative number.' };
  }
  if (!是概率(p1) || !是概率(p2) || p1 + p2 <= 0) {
    return { 后验1: null, 后验2: null, 错误: 'Priors must be non-negative probabilities with a positive sum.' };
  }
  if (Math.abs(p1 + p2 - 1) > 1e-6) {
    return { 后验1: null, 后验2: null, 错误: `Priors must sum to 1 for a two-model posterior; current sum is ${(p1 + p2).toFixed(6)}.` };
  }
  if (bf === Infinity) {
    return {
      后验1: p1 > 0 ? 1 : 0,
      后验2: p1 > 0 ? 0 : 1,
      错误: null,
    };
  }
  const 分子 = bf * p1;
  const 分母 = 分子 + p2;
  if (分母 === 0) {
    return { 后验1: null, 后验2: null, 错误: 'The posterior is undefined because both terms are zero.' };
  }
  return { 后验1: 分子 / 分母, 后验2: p2 / 分母, 错误: null };
}

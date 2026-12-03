/**
 * Phase 3.7 — Van Evera tests and Bayesian diagnosticity.
 *
 * The four test labels constrain the *direction* of a likelihood ratio. They
 * do not fix numeric probabilities. Assigning, for example, "hoop test = 0.1"
 * would be an arbitrary invention, so this module returns qualitative
 * constraints only.
 */

import { 检验类型标签 } from '../logic/vanEvera.js';

const 约束表 = {
  straw: {
    观察E: {
      p_e_given_h: 'not_constrained_high',
      p_e_given_not_h: 'not_constrained_low',
      更新方向: 'weak_support',
    },
    观察非E: {
      p_e_given_h: 'not_constrained_low',
      p_e_given_not_h: 'not_constrained_high',
      更新方向: 'weak_against',
    },
    说明: 'Low certainty and low uniqueness. Passing slightly supports; failing slightly weakens. Neither confirms nor eliminates.',
  },
  hoop: {
    观察E: {
      p_e_given_h: 'high',
      p_e_given_not_h: 'not_constrained_low',
      更新方向: 'weak_support',
    },
    观察非E: {
      p_e_given_h: 'low',
      p_e_given_not_h: 'not_constrained_low',
      更新方向: 'strong_against',
    },
    说明: 'High certainty, low uniqueness. The hypothesis predicts E, but rivals may also predict E. Observing E is weak support; observing ¬E eliminates the hypothesis.',
  },
  smoking_gun: {
    观察E: {
      p_e_given_h: 'not_constrained_low',
      p_e_given_not_h: 'low',
      更新方向: 'strong_support',
    },
    观察非E: {
      p_e_given_h: 'not_constrained_high',
      p_e_given_not_h: 'not_constrained_high',
      更新方向: 'weak_against',
    },
    说明: 'Low certainty, high uniqueness. E is a sufficient indicator of H. Observing E strongly supports; observing ¬E does not eliminate.',
  },
  doubly_decisive: {
    观察E: {
      p_e_given_h: 'high',
      p_e_given_not_h: 'low',
      更新方向: 'decisive_support',
    },
    观察非E: {
      p_e_given_h: 'low',
      p_e_given_not_h: 'high',
      更新方向: 'decisive_against',
    },
    说明: 'High certainty and high uniqueness. The test is both necessary and sufficient in the idealized case; it is rare in social science.',
  },
};

/**
 * @param {'straw'|'hoop'|'smoking_gun'|'doubly_decisive'} 类型
 * @param {'pass'|'fail'} 结果
 */
export function 测试类型贝叶斯方向(类型, 结果) {
  const 约束 = 约束表[类型];
  if (!约束) {
    return {
      类型,
      结果,
      可用: false,
      错误: 'Unknown test type.',
      numeric_probability_assigned: false,
    };
  }
  const 键 = 结果 === 'fail' ? '观察非E' : '观察E';
  const 方向 = 约束[键];
  return {
    类型,
    类型标签: 检验类型标签[类型] || 类型,
    结果,
    可用: true,
    观察: 结果 === 'fail' ? 'E absent' : 'E present',
    p_e_given_h_constraint: 方向.p_e_given_h,
    p_e_given_not_h_constraint: 方向.p_e_given_not_h,
    更新方向: 方向.更新方向,
    定性说明: 约束.说明,
    numeric_probability_assigned: false,
    边界: 'The test type constrains the direction of the likelihood ratio. It does not supply P(E|H), P(E|¬H), or a likelihood ratio. The researcher must enter those values and justify them.',
  };
}

/**
 * Summarize a set of coded tests without converting them into numbers.
 */
export function 汇总测试方向(证据列表) {
  const 列表 = Array.isArray(证据列表) ? 证据列表 : [];
  const 行 = [];
  for (const e of 列表) {
    const 类型 = e?.检验类型;
    const 结果 = e?.检验结果 === 'fail'
      ? 'fail'
      : e?.检验结果 === 'pass'
        ? 'pass'
        : null;
    if (!类型 || !结果) continue;
    const 方向 = 测试类型贝叶斯方向(类型, 结果);
    if (方向.可用) 行.push({
      evidence_id: e?.id ?? e?.evidence_id ?? '',
      标题: e?.标题 ?? e?.source_title ?? '',
      ...方向,
    });
  }
  return {
    行,
    说明: 'This summary is qualitative. It does not compute a posterior and does not assign probabilities to test types.',
  };
}

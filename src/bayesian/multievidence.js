/**
 * Phase 3.7 — multiple evidence items.
 *
 * Multiplying P(E_i|H) across items is valid only under conditional
 * independence given H (and given the hypothesis set). If dependence is
 * declared but not modeled, the system refuses to report a joint posterior.
 * A researcher may still request a sequential update explicitly, in which
 * case the independence assumption is recorded on every step.
 */

import {
  假说集合模式,
  独立状态,
  是概率,
  是对象,
  文本,
  数组,
} from './constants.js';
import { 分类假说集合 } from './hypothesis.js';
import { 执行联合更新 } from './update.js';

function 证据似然(证据, 假说列表) {
  const e = 是对象(证据) ? 证据 : {};
  if (是对象(e.likelihood_by_hypothesis)) {
    return new Map(Object.entries(e.likelihood_by_hypothesis).map(([k, v]) => [k, Number(v)]));
  }
  if (Array.isArray(e.associated_hypotheses)) {
    const m = new Map();
    for (const a of e.associated_hypotheses) {
      if (是对象(a) && a.hypothesis_id) m.set(a.hypothesis_id, Number(a.p_e_given_h));
    }
    if (m.size > 0) return m;
  }
  if (e.p_e_given_h !== undefined) {
    return new Map(假说列表.map((h) => [h.hypothesis_id, Number(e.p_e_given_h)]));
  }
  return new Map();
}

function 依赖组键(e) {
  return 文本(e?.dependency_group) || 文本(e?.independence?.group_id);
}

function 稳定JSON(值) {
  if (值 === null || typeof 值 !== 'object') return JSON.stringify(值 ?? null);
  if (Array.isArray(值)) return `[${值.map(稳定JSON).join(',')}]`;
  return `{${Object.keys(值).sort().map((k) => `${JSON.stringify(k)}:${稳定JSON(值[k])}`).join(',')}}`;
}

function 依赖组(证据列表) {
  const 组 = new Map();
  for (const e of 证据列表) {
    const 键 = 依赖组键(e);
    if (!键) continue;
    if (!组.has(键)) 组.set(键, []);
    组.get(键).push(e);
  }
  return 组;
}

/**
 * Audit whether a joint likelihood can be formed.
 * @returns {Object} { ok, blocks, assumptions, warnings }
 */
export function 评估联合似然可行性({ 证据列表 = [], 允许条件独立假设 = false } = {}) {
  const 列表 = Array.isArray(证据列表) ? 证据列表 : [];
  const 阻断 = [];
  const 假定 = [];
  const 警告 = [];

  if (列表.length <= 1) {
    return {
      ok: true,
      阻断: [],
      假定: [],
      警告: 列表.length === 0 ? ['No evidence items supplied.'] : ['A single evidence item does not require a cross-item independence assumption.'],
      说明: 'Conditional independence is an assumption about the data-generating process, not a property the software can verify.',
    };
  }

  for (const e of 列表) {
    const 状态 = e?.independence?.status ?? 独立状态.未知;
    const id = 文本(e?.evidence_id ?? e?.id, 'unnamed evidence');
    if (状态 === 独立状态.依赖未建模) {
      阻断.push(`Evidence "${id}" is declared dependent but no joint likelihood is supplied.`);
    } else if (状态 === 独立状态.已提供联合似然) {
      const 组键 = 依赖组键(e);
      const 组有联合 = 组键 && 列表.some(
        (x) => 依赖组键(x) === 组键 && 是对象(x.joint_likelihood_by_hypothesis),
      );
      if (!是对象(e?.joint_likelihood_by_hypothesis) && !组有联合) {
        阻断.push(`Evidence "${id}" claims a joint likelihood but does not supply one.`);
      }
    } else if (状态 === 独立状态.未知) {
      阻断.push(`Evidence "${id}" has no stated independence status. State whether it is conditionally independent or supply a joint likelihood.`);
    } else if (状态 === 独立状态.假定条件独立) {
      if (!e?.independence?.assumption_recorded) {
        阻断.push(`Evidence "${id}" asserts conditional independence without recording the assumption.`);
      } else if (!允许条件独立假设) {
        阻断.push(`Evidence "${id}" relies on a conditional-independence assumption that the researcher has not acknowledged for this update.`);
      } else {
        假定.push(`Evidence "${id}" is multiplied under the researcher's conditional-independence assumption.`);
      }
    }
  }

  for (const [group_id, 组] of 依赖组(列表)) {
    if (组.length < 2) continue;
    const 联合项 = 组.filter((e) => 是对象(e.joint_likelihood_by_hypothesis))
      .map((e) => e.joint_likelihood_by_hypothesis);
    const 有联合 = 联合项.length > 0;
    if (!有联合) {
      阻断.push(`Dependency group "${group_id}" contains ${组.length} evidence items but no joint likelihood. A product of their likelihoods is not reported as a joint posterior.`);
    } else if (new Set(联合项.map(稳定JSON)).size > 1) {
      阻断.push(`Dependency group "${group_id}" supplies conflicting joint likelihoods. The group must have one researcher-declared joint likelihood, not one per item.`);
    } else {
      假定.push(`Dependency group "${group_id}" uses the researcher-supplied joint likelihood.`);
    }
  }

  if (列表.length === 0) 警告.push('No evidence items supplied.');
  return {
    ok: 阻断.length === 0,
    阻断: [...new Set(阻断)],
    假定: [...new Set(假定)],
    警告,
    说明: 'Conditional independence is an assumption about the data-generating process, not a property the software can verify.',
  };
}

/**
 * Joint likelihood across evidence for each hypothesis.
 * Groups with a supplied joint likelihood use it once; independent items are
 * multiplied only after the feasibility audit passes.
 */
export function 计算联合似然({ 假说 = [], 证据列表 = [], 允许条件独立假设 = false } = {}) {
  const 分类 = 分类假说集合(假说);
  const 列表 = 分类.假说;
  if (分类.模式 === 假说集合模式.阻断) {
    return { ok: false, 联合似然: null, 错误: 分类.错误, 阻断: 分类.错误, 假定: [], 警告: 分类.警告 };
  }
  const 可行性 = 评估联合似然可行性({ 证据列表, 允许条件独立假设 });
  if (!可行性.ok) {
    return {
      ok: false,
      联合似然: null,
      错误: 可行性.阻断,
      阻断: 可行性.阻断,
      假定: 可行性.假定,
      警告: 可行性.警告,
    };
  }

  const 乘积 = new Map(列表.map((h) => [h.hypothesis_id, 1]));
  const 已用组 = new Set();
  for (const e of 证据列表) {
    const 组键 = 依赖组键(e);
    if (组键) {
      if (已用组.has(组键)) continue;
      已用组.add(组键);
      const 组 = 证据列表.filter((x) => 依赖组键(x) === 组键);
      const 联合 = 组.find((x) => 是对象(x.joint_likelihood_by_hypothesis))?.joint_likelihood_by_hypothesis;
      if (联合) {
        for (const h of 列表) {
          const v = Number(联合[h.hypothesis_id]);
          if (!是概率(v)) {
            return {
              ok: false,
              联合似然: null,
              错误: [`Joint likelihood for group "${组键}" is missing or invalid for hypothesis "${h.hypothesis_id}".`],
              阻断: [],
              假定: 可行性.假定,
              警告: 可行性.警告,
            };
          }
          乘积.set(h.hypothesis_id, 乘积.get(h.hypothesis_id) * v);
        }
        continue;
      }
    }
    if (e?.p_e_given_h !== undefined &&
        !是对象(e?.likelihood_by_hypothesis) &&
        !Array.isArray(e?.associated_hypotheses)) {
      return {
        ok: false,
        联合似然: null,
        错误: [`Evidence "${文本(e?.evidence_id ?? e?.id, 'unnamed')}" supplies a scalar P(E|H). A single likelihood cannot stand for every rival; supply a per-hypothesis likelihood.`],
        阻断: [],
        假定: 可行性.假定,
        警告: 可行性.警告,
      };
    }
    const 表 = 证据似然(e, 列表);
    for (const h of 列表) {
      const v = 表.get(h.hypothesis_id);
      if (!是概率(v)) {
        return {
          ok: false,
          联合似然: null,
          错误: [`Evidence "${文本(e?.evidence_id ?? e?.id, 'unnamed')}" has no valid P(E|H) for hypothesis "${h.hypothesis_id}".`],
          阻断: [],
          假定: 可行性.假定,
          警告: 可行性.警告,
        };
      }
      乘积.set(h.hypothesis_id, 乘积.get(h.hypothesis_id) * v);
    }
  }

  return {
    ok: true,
    联合似然: Object.fromEntries(乘积),
    错误: [],
    阻断: [],
    假定: 可行性.假定,
    警告: 可行性.警告,
  };
}

/**
 * Sequential multi-hypothesis updating. Each item is a separate observation;
 * the posterior vector becomes the prior vector for the next item. If the
 * dependence audit fails, only per-item likelihood ratios are returned and
 * the joint posterior is null unless the researcher explicitly allows the
 * recorded independence assumption.
 */
export function 顺序更新多假说({ 假说 = [], 证据列表 = [], 允许条件独立假设 = false } = {}) {
  const 分类 = 分类假说集合(假说);
  let 当前 = 分类.假说.map((h) => ({ ...h }));
  const 步骤 = [];
  const 错误 = [...分类.错误];
  const 警告 = [...分类.警告];
  const 可行性 = 评估联合似然可行性({ 证据列表, 允许条件独立假设 });
  const 阻断 = [...可行性.阻断];
  const 假定 = [...可行性.假定];

  if (分类.模式 === 假说集合模式.阻断) {
    return { 步骤, 最终后验: null, 错误, 阻断, 假定, 警告, 说明: 分类.说明 };
  }

  const 有联合组 = [...依赖组(证据列表).values()].some(
    (组) => 组.length > 1 && 组.some((e) => 是对象(e.joint_likelihood_by_hypothesis)),
  );
  if (有联合组) {
    const 联合 = 计算联合似然({ 假说, 证据列表, 允许条件独立假设 });
    if (!联合.ok) {
      return { 步骤, 最终后验: null, 错误: [...错误, ...联合.错误], 阻断: [...阻断, ...联合.阻断], 假定, 警告, 说明: 联合.说明 };
    }
    const 更新 = 执行联合更新({ 假说, 似然: 联合.联合似然 });
    return {
      步骤: [{
        evidence_id: 'joint_dependency_groups',
        状态: 更新.状态,
        后验: 更新.后验,
        边缘似然: 更新.边缘似然,
        条件于完备性假设: 更新.条件于完备性假设,
        错误: 更新.错误,
      }],
      最终后验: 更新.联合后验,
      错误: [...new Set([...错误, ...更新.错误])],
      阻断,
      假定,
      警告: [...new Set([...警告, ...更新.警告])],
      说明: 'A researcher-supplied joint likelihood is used once for its dependency group; member likelihoods are not multiplied separately.',
    };
  }

  for (const e of 证据列表) {
    if (e?.p_e_given_h !== undefined &&
        !是对象(e?.likelihood_by_hypothesis) &&
        !Array.isArray(e?.associated_hypotheses)) {
      错误.push(`Evidence "${文本(e?.evidence_id ?? e?.id, 'unnamed')}" supplies a scalar P(E|H); a per-hypothesis likelihood is required.`);
      步骤.push({ evidence_id: 文本(e?.evidence_id ?? e?.id), 状态: 'error', 后验: null, 错误: ['scalar_likelihood'] });
      continue;
    }
    const 表 = 证据似然(e, 当前);
    const 似然 = Object.fromEntries(当前.map((h) => [h.hypothesis_id, 表.get(h.hypothesis_id)]));
    const 结果 = 执行联合更新({ 假说: 当前, 似然 });
    if (结果.状态 === 'blocked' || 结果.状态 === 'error') {
      错误.push(...结果.错误);
      步骤.push({
        evidence_id: 文本(e?.evidence_id ?? e?.id),
        状态: 结果.状态,
        后验: null,
        错误: 结果.错误,
      });
      continue;
    }
    if (!可行性.ok) {
      步骤.push({
        evidence_id: 文本(e?.evidence_id ?? e?.id),
        状态: 'blocked_by_dependence',
        后验: null,
        单步后验: 结果.后验,
        错误: 可行性.阻断,
      });
      continue;
    }
    步骤.push({
      evidence_id: 文本(e?.evidence_id ?? e?.id),
      状态: 结果.状态,
      后验: 结果.后验,
      边缘似然: 结果.边缘似然,
      条件于完备性假设: 结果.条件于完备性假设,
      错误: [],
    });
    if (结果.联合后验) {
      当前 = 当前.map((h) => ({ ...h, prior_probability: 结果.联合后验[h.hypothesis_id] }));
    }
  }

  const 有阻断 = 步骤.some((s) => s.状态 === 'blocked_by_dependence' || s.后验 === null);
  return {
    步骤,
    最终后验: 有阻断 ? null : Object.fromEntries(当前.map((h) => [h.hypothesis_id, h.prior_probability])),
    错误: [...new Set(错误)],
    阻断,
    假定,
    警告: [...new Set(警告)],
    说明: 可行性.说明,
  };
}

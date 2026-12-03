/**
 * 候选机制的研究者审阅状态（纯函数）
 *
 * 状态只能由研究者的显式操作改变。系统不会自动把候选标为已确认，
 * “确认为模型内一致”也不表示现实因果机制成立。
 */

export const 审阅状态 = Object.freeze({
  自动建议: 'automatically_suggested',
  已审阅: 'researcher_reviewed',
  已确认: 'researcher_confirmed_model_consistent',
  已拒绝: 'researcher_rejected',
  需要更多证据: 'requires_further_evidence',
});

export const 审阅状态标签 = Object.freeze({
  automatically_suggested: '自动建议',
  researcher_reviewed: '研究者已审阅',
  researcher_confirmed_model_consistent: '研究者确认为模型内一致',
  researcher_rejected: '研究者拒绝',
  requires_further_evidence: '需要更多证据',
});

const 合法状态 = new Set(Object.values(审阅状态));

function 规范条目(条目) {
  if (!条目 || typeof 条目 !== 'object') return null;
  if (!合法状态.has(条目.review_status)) return null;
  return {
    review_status: 条目.review_status,
    notes: typeof 条目.notes === 'string' ? 条目.notes : '',
    theoretical_label: typeof 条目.theoretical_label === 'string' ? 条目.theoretical_label : '',
    reviewed_by: 条目.reviewed_by === 'researcher' ? 'researcher' : 'researcher',
  };
}

export function 规范化机制审阅(审阅) {
  if (!审阅 || typeof 审阅 !== 'object' || Array.isArray(审阅)) return {};
  const 结果 = {};
  for (const [id, 条目] of Object.entries(审阅)) {
    const 规范 = 规范条目(条目);
    if (id && 规范) 结果[id] = 规范;
  }
  return 结果;
}

export function 更新审阅(审阅, candidate_id, status, patch = {}) {
  if (!candidate_id || typeof candidate_id !== 'string') {
    return { ok: false, 原因: '缺少候选 ID' };
  }
  if (!合法状态.has(status)) {
    return { ok: false, 原因: `未知审阅状态：${status}` };
  }
  const 当前表 = 规范化机制审阅(审阅);
  const 当前 = 当前表[candidate_id] || {
    review_status: 审阅状态.自动建议,
    notes: '',
    theoretical_label: '',
    reviewed_by: 'researcher',
  };
  if (
    status === 审阅状态.已确认
    && ![审阅状态.已审阅, 审阅状态.需要更多证据].includes(当前.review_status)
  ) {
    return { ok: false, 原因: '请先将候选标记为“研究者已审阅”，再确认模型内一致' };
  }
  const 下一个 = {
    ...当前,
    review_status: status,
    notes: typeof patch.notes === 'string' ? patch.notes : 当前.notes,
    theoretical_label: typeof patch.theoretical_label === 'string'
      ? patch.theoretical_label
      : 当前.theoretical_label,
    reviewed_by: 'researcher',
  };
  return {
    ok: true,
    审阅: { ...当前表, [candidate_id]: 下一个 },
  };
}

export function 应用机制审阅(候选列表, 审阅) {
  const 表 = 规范化机制审阅(审阅);
  return (Array.isArray(候选列表) ? 候选列表 : []).map((候选) => {
    const 条目 = 表[候选.candidate_id];
    return {
      ...候选,
      researcher: {
        ...(候选.researcher || {}),
        ...(条目 || {}),
        review_status: 条目?.review_status || 候选.researcher?.review_status || 审阅状态.自动建议,
        notes: 条目?.notes ?? 候选.researcher?.notes ?? '',
        theoretical_label: 条目?.theoretical_label ?? 候选.researcher?.theoretical_label ?? '',
      },
    };
  });
}

export function 机制审阅摘要(候选列表) {
  const 列表 = Array.isArray(候选列表) ? 候选列表 : [];
  const 计数 = {
    总计: 列表.length,
    自动建议: 0,
    已审阅: 0,
    已确认: 0,
    已拒绝: 0,
    需要更多证据: 0,
  };
  for (const 候选 of 列表) {
    const 状态 = 候选?.researcher?.review_status || 审阅状态.自动建议;
    if (状态 === 审阅状态.已审阅) 计数.已审阅 += 1;
    else if (状态 === 审阅状态.已确认) 计数.已确认 += 1;
    else if (状态 === 审阅状态.已拒绝) 计数.已拒绝 += 1;
    else if (状态 === 审阅状态.需要更多证据) 计数.需要更多证据 += 1;
    else 计数.自动建议 += 1;
  }
  return 计数;
}

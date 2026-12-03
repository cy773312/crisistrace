import { describe, it, expect } from 'vitest';
import {
  应用机制审阅,
  更新审阅,
  机制审阅摘要,
  审阅状态,
  审阅状态标签,
} from '../../src/mechanisms/index.js';

const 候选 = [
  {
    candidate_id: 'c1',
    mechanism_id: 'MECH-A',
    matched_event_ids: ['e1'],
    researcher: { review_status: 审阅状态.自动建议, notes: '', theoretical_label: '' },
  },
  {
    candidate_id: 'c2',
    mechanism_id: 'MECH-B',
    matched_event_ids: ['e2'],
    researcher: { review_status: 审阅状态.自动建议, notes: '', theoretical_label: '' },
  },
];

describe('机制审阅状态', () => {
  it('候选默认是自动建议，不带研究者确认', () => {
    expect(候选.every((c) => c.researcher.review_status === 审阅状态.自动建议)).toBe(true);
    expect(审阅状态标签[审阅状态.自动建议]).toContain('自动');
  });

  it('研究者可以标记已审阅并写入备注', () => {
    const 结果 = 更新审阅({}, 'c1', 审阅状态.已审阅, { notes: '检查了事件链' });
    expect(结果.ok).toBe(true);
    expect(结果.审阅.c1.review_status).toBe(审阅状态.已审阅);
    expect(结果.审阅.c1.notes).toBe('检查了事件链');
  });

  it('未先审阅不能直接确认模型内一致', () => {
    const 结果 = 更新审阅({}, 'c1', 审阅状态.已确认);
    expect(结果.ok).toBe(false);
    expect(结果.原因).toContain('审阅');
  });

  it('已审阅后可以确认，但确认只表示模型内一致', () => {
    const 第一 = 更新审阅({}, 'c1', 审阅状态.已审阅);
    const 第二 = 更新审阅(第一.审阅, 'c1', 审阅状态.已确认, {
      theoretical_label: 'security dilemma',
    });
    expect(第二.ok).toBe(true);
    expect(第二.审阅.c1.review_status).toBe(审阅状态.已确认);
    expect(第二.审阅.c1.theoretical_label).toBe('security dilemma');
    expect(审阅状态标签[审阅状态.已确认]).toContain('模型内');
  });

  it('拒绝与需要更多证据可以从任意状态进入', () => {
    const 拒绝 = 更新审阅({}, 'c1', 审阅状态.已拒绝, { notes: '不符合案例' });
    expect(拒绝.ok).toBe(true);
    const 更多 = 更新审阅(拒绝.审阅, 'c1', 审阅状态.需要更多证据, { notes: '缺档案' });
    expect(更多.ok).toBe(true);
  });

  it('未知候选或未知状态被拒绝', () => {
    expect(更新审阅({}, '', 审阅状态.已审阅).ok).toBe(false);
    expect(更新审阅({}, 'c1', 'validated').ok).toBe(false);
  });

  it('应用审阅只覆盖研究者字段，不改变匹配事件', () => {
    const 结果 = 更新审阅({}, 'c1', 审阅状态.已审阅, { notes: '备注' });
    const 合并 = 应用机制审阅(候选, 结果.审阅);
    expect(合并[0].researcher.review_status).toBe(审阅状态.已审阅);
    expect(合并[0].researcher.notes).toBe('备注');
    expect(合并[0].matched_event_ids).toEqual(['e1']);
    expect(合并[1].researcher.review_status).toBe(审阅状态.自动建议);
  });

  it('审阅摘要统计各状态数量', () => {
    const 结果 = 更新审阅({}, 'c1', 审阅状态.已审阅);
    const 合并 = 应用机制审阅(候选, 结果.审阅);
    const 摘要 = 机制审阅摘要(合并);
    expect(摘要.总计).toBe(2);
    expect(摘要.已审阅).toBe(1);
    expect(摘要.自动建议).toBe(1);
  });
});

import { describe, it, expect } from 'vitest';
import { 比较候选机制 } from '../../src/mechanisms/index.js';

function 候选(id, mechanism_id, ids, round = 1) {
  return {
    candidate_id: id,
    run_id: 'run-1',
    mechanism_id,
    matched_event_ids: ids,
    round_start: round,
    round_end: round,
  };
}

describe('候选机制比较', () => {
  it('同一运行中事件不重叠的候选标记为共存', () => {
    const 比较 = 比较候选机制([
      候选('c1', 'MECH-A', ['e1', 'e2']),
      候选('c2', 'MECH-B', ['e3', 'e4']),
    ]);
    expect(比较.共存).toHaveLength(1);
    expect(比较.共存[0].a).toBe('c1');
    expect(比较.共存[0].b).toBe('c2');
  });

  it('事件部分重叠且互不包含时标记为重叠', () => {
    const 比较 = 比较候选机制([
      候选('c1', 'MECH-A', ['e1', 'e2', 'e3']),
      候选('c2', 'MECH-B', ['e3', 'e4', 'e5']),
    ]);
    expect(比较.重叠).toHaveLength(1);
    expect(比较.重叠[0].shared_event_ids).toEqual(['e3']);
  });

  it('一个候选的事件集合是另一个的子集时标记为嵌套', () => {
    const 比较 = 比较候选机制([
      候选('c1', 'MECH-A', ['e1', 'e2']),
      候选('c2', 'MECH-B', ['e1', 'e2', 'e3']),
    ]);
    expect(比较.嵌套.some((x) => x.outer === 'c2' && x.inner === 'c1')).toBe(true);
  });

  it('同回合、不同模板且事件重叠时同时标记为重叠与竞争', () => {
    const 比较 = 比较候选机制([
      候选('c1', 'MECH-A', ['e1', 'e2', 'e3'], 2),
      候选('c2', 'MECH-B', ['e2', 'e3', 'e4'], 2),
    ]);
    expect(比较.重叠.some((x) => x.a === 'c1' && x.b === 'c2')).toBe(true);
    expect(比较.竞争.some((x) => x.a === 'c1' && x.b === 'c2')).toBe(true);
  });

  it('同一模板的两条不相交轨迹标记为替代路径，而不是共存', () => {
    const 比较 = 比较候选机制([
      候选('c1', 'MECH-A', ['e1', 'e2'], 1),
      候选('c2', 'MECH-A', ['e3', 'e4'], 3),
    ]);
    expect(比较.替代路径).toHaveLength(1);
    expect(比较.替代路径[0].mechanism_id).toBe('MECH-A');
    expect(比较.共存).toHaveLength(0);
  });

  it('不判断哪条机制更真实，只返回结构关系', () => {
    const 比较 = 比较候选机制([
      候选('c1', 'MECH-A', ['e1', 'e2']),
      候选('c2', 'MECH-B', ['e2', 'e3']),
    ]);
    const 文本 = JSON.stringify(比较);
    expect(文本).not.toContain('更可能');
    expect(文本).not.toContain('正确');
    expect(比较.摘要.候选数).toBe(2);
  });
});

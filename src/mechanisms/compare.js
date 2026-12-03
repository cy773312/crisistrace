/**
 * 候选机制的结构比较（纯函数）
 *
 * 只回答事件集合之间的包含、重叠、分离关系，不判断哪条机制更真实、
 * 更可信或更接近现实。竞争与共存可以同时成立。
 */

function 事件集合(候选) {
  return new Set(Array.isArray(候选?.matched_event_ids) ? 候选.matched_event_ids : []);
}

function 交集(集合A, 列表B) {
  return [...集合A].filter((id) => 列表B.has(id));
}

function 真子集(小, 大) {
  if (小.size >= 大.size) return false;
  for (const id of 小) if (!大.has(id)) return false;
  return true;
}

function 同回合(a, b) {
  return a.round_start === b.round_start && a.round_end === b.round_end;
}

export function 比较候选机制(候选列表) {
  const 列表 = (Array.isArray(候选列表) ? 候选列表 : []).filter((c) => c?.candidate_id);
  const 共存 = [];
  const 重叠 = [];
  const 嵌套 = [];
  const 竞争 = [];

  for (let i = 0; i < 列表.length; i += 1) {
    for (let j = i + 1; j < 列表.length; j += 1) {
      const a = 列表[i];
      const b = 列表[j];
      const 集合A = 事件集合(a);
      const 集合B = 事件集合(b);
      const 共享 = 交集(集合A, 集合B);

      if (共享.length === 0) {
        if (a.mechanism_id !== b.mechanism_id) {
          共存.push({
            a: a.candidate_id,
            b: b.candidate_id,
            原因: '两条候选的事件集合不相交',
          });
        }
        continue;
      }

      if (真子集(集合A, 集合B) || 真子集(集合B, 集合A)) {
        const 外层 = 集合A.size > 集合B.size ? a : b;
        const 内层 = 外层 === a ? b : a;
        嵌套.push({
          outer: 外层.candidate_id,
          inner: 内层.candidate_id,
          shared_event_ids: 共享,
          原因: '一个候选的事件集合真包含另一个',
        });
        continue;
      }

      重叠.push({
        a: a.candidate_id,
        b: b.candidate_id,
        shared_event_ids: 共享,
        原因: '事件集合部分重叠且互不包含',
      });

      if (a.mechanism_id !== b.mechanism_id && 同回合(a, b)) {
        竞争.push({
          a: a.candidate_id,
          b: b.candidate_id,
          shared_event_ids: 共享,
          原因: '同一回合范围内、不同模板的事件集合重叠',
        });
      }
    }
  }

  const 替代路径 = [];
  const 按模板 = new Map();
  for (const 候选 of 列表) {
    if (!按模板.has(候选.mechanism_id)) 按模板.set(候选.mechanism_id, []);
    按模板.get(候选.mechanism_id).push(候选);
  }
  for (const [mechanism_id, 组] of 按模板) {
    if (组.length < 2) continue;
    let 全部不相交 = true;
    for (let i = 0; i < 组.length && 全部不相交; i += 1) {
      for (let j = i + 1; j < 组.length; j += 1) {
        if (交集(事件集合(组[i]), 事件集合(组[j])).length > 0) {
          全部不相交 = false;
          break;
        }
      }
    }
    if (!全部不相交) continue;
    替代路径.push({
      mechanism_id,
      candidates: 组.map((c) => c.candidate_id),
      原因: '同一模板在同一运行中出现多条不相交的事件路径',
    });
  }

  return {
    共存,
    重叠,
    嵌套,
    竞争,
    替代路径,
    摘要: {
      候选数: 列表.length,
      模板数: 按模板.size,
      共存对数: 共存.length,
      重叠对数: 重叠.length,
      嵌套对数: 嵌套.length,
      竞争对数: 竞争.length,
      替代路径组数: 替代路径.length,
    },
  };
}

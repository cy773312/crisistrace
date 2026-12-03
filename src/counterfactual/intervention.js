/**
 * 干预规范化、验证与编译（纯函数）
 *
 * 研究者手动指定干预；模块只检查结构、范围和与基线的对应关系，
 * 不自动选择干预变量，不自动生成理论理由，也不判断干预在现实中是否可行。
 */

import { 内容哈希 } from '../logic/hash.js';
import { 行动库, 行动映射 } from '../decision/actionSpace.js';
import {
  干预schema,
  干预类型,
  干预模式,
  应用阶段,
} from './constants.js';

const 初始行为体变量 = new Set(['决心', '风险容忍', '初始信任', '能力', '立场']);
const 初始场景变量 = new Set(['温度', '学习率', '初始紧张度', '初始合作度', '最大回合']);
const 动态行为体变量 = new Set(['信任', '立场值', '累计效用', '信念矩阵.alpha', '信念矩阵.beta']);
const 动态全局变量 = new Set(['紧张度']);
const 规则变量 = new Set(['温度', '学习率']);

const 变量范围 = {
  决心: [0, 1],
  风险容忍: [0, 1],
  初始信任: [0, 1],
  能力: [0, 1],
  立场: [0, 100],
  温度: [0.05, 1.5],
  学习率: [0, 0.5],
  初始紧张度: [0, 100],
  初始合作度: [0, 1],
  最大回合: [3, 30],
  信任: [0, 1],
  立场值: [0, 100],
  累计效用: [-1e9, 1e9],
  紧张度: [0, 100],
  '信念矩阵.alpha': [1e-6, 1e9],
  '信念矩阵.beta': [1e-6, 1e9],
};

export const 干预变量清单 = Object.freeze({
  [干预类型.初始参数]: {
    行为体: [...初始行为体变量],
    场景: [...初始场景变量],
  },
  [干预类型.动态状态]: {
    行为体: [...动态行为体变量],
    全局: [...动态全局变量],
  },
  [干预类型.行动]: {
    行为体: ['行动'],
  },
  [干预类型.信息]: {
    全局: ['信息模式'],
  },
  [干预类型.规则]: {
    全局: [...规则变量],
  },
});

function 文本(value) {
  return String(value ?? '').trim();
}

function 有限数(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function 规范化目标(目标) {
  if (!目标 || typeof 目标 !== 'object') return { 错误: '缺少干预目标' };
  const actorId = 文本(目标.actor_id) || null;
  const variable = 文本(目标.variable);
  const opponentId = 文本(目标.opponent_id) || null;
  if (!variable) return { 错误: '干预目标缺少 variable' };
  let path = 文本(目标.path);
  if (!path) {
    if (variable === '信念矩阵.alpha' || variable === '信念矩阵.beta') {
      if (!opponentId) return { 错误: `${variable} 需要 opponent_id` };
      path = `信念矩阵.${opponentId}.${variable.split('.')[1]}`;
    } else {
      path = variable;
    }
  }
  return { actor_id: actorId, variable, opponent_id: opponentId, path };
}

function 场景行为体(场景, actorId) {
  return (场景?.行为体 || []).find((a) => a.id === actorId) || null;
}

function 验证目标(类型, 目标, 场景) {
  const 错误 = [];
  if (类型 === 干预类型.初始参数) {
    if (初始场景变量.has(目标.variable)) {
      if (目标.actor_id) 错误.push(`场景参数 ${目标.variable} 不应指定 actor_id`);
    } else if (初始行为体变量.has(目标.variable)) {
      if (!目标.actor_id) 错误.push(`行为体参数 ${目标.variable} 需要 actor_id`);
      else if (!场景行为体(场景, 目标.actor_id)) 错误.push(`行为体不存在：${目标.actor_id}`);
    } else {
      错误.push(`初始参数干预不支持变量：${目标.variable}`);
    }
  } else if (类型 === 干预类型.动态状态) {
    if (动态全局变量.has(目标.variable)) {
      if (目标.actor_id) 错误.push(`全局状态 ${目标.variable} 不应指定 actor_id`);
    } else if (动态行为体变量.has(目标.variable)) {
      if (!目标.actor_id) 错误.push(`状态变量 ${目标.variable} 需要 actor_id`);
      else if (!场景行为体(场景, 目标.actor_id)) 错误.push(`行为体不存在：${目标.actor_id}`);
      if ((目标.variable === '信念矩阵.alpha' || 目标.variable === '信念矩阵.beta') && !目标.opponent_id) {
        错误.push(`${目标.variable} 需要 opponent_id`);
      }
    } else {
      错误.push(`动态状态干预不支持变量：${目标.variable}`);
    }
  } else if (类型 === 干预类型.行动) {
    if (目标.variable !== '行动') 错误.push('行动干预的 variable 必须是“行动”');
    if (!目标.actor_id) 错误.push('行动干预需要 actor_id');
    else if (!场景行为体(场景, 目标.actor_id)) 错误.push(`行为体不存在：${目标.actor_id}`);
  } else if (类型 === 干预类型.信息) {
    if (目标.variable !== '信息模式') 错误.push('信息干预的 variable 必须是“信息模式”');
    if (目标.actor_id) 错误.push('信息干预不指定 actor_id');
  } else if (类型 === 干预类型.规则) {
    if (!规则变量.has(目标.variable)) 错误.push(`规则干预不支持变量：${目标.variable}`);
    if (目标.actor_id) 错误.push('规则干预不指定 actor_id');
  } else {
    错误.push(`未知干预类型：${类型}`);
  }
  return 错误;
}

function 验证修改值(类型, 目标, 值, 场景) {
  const 错误 = [];
  if (类型 === 干预类型.行动) {
    const key = 文本(值);
    const 可用 = Array.isArray(场景?.行动集) && 场景.行动集.length
      ? 场景.行动集
      : 行动库.map((a) => a.key);
    if (!key) 错误.push('行动干预的 modified_value 不能为空');
    else if (!可用.includes(key)) 错误.push(`行动不在场景行动集内：${key}`);
    return 错误;
  }
  if (类型 === 干预类型.信息) {
    if (!['完全信息', '能力不完全信息'].includes(文本(值))) {
      错误.push('信息模式必须是“完全信息”或“能力不完全信息”');
    }
    return 错误;
  }
  const n = 有限数(值);
  if (n === null) return [`${目标.variable} 的 modified_value 必须是有限数`];
  const 范围 = 变量范围[目标.variable];
  if (范围) {
    if (n < 范围[0] || n > 范围[1]) {
      错误.push(`${目标.variable} 必须在 [${范围[0]}, ${范围[1]}] 内，收到 ${n}`);
    }
  }
  if (目标.variable === '最大回合' && !Number.isInteger(n)) {
    错误.push('最大回合必须是整数');
  }
  return 错误;
}

function 新值默认(类型) {
  return 类型 === 干预类型.行动 || 类型 === 干预类型.信息 ? '' : null;
}

function 规范变更(原始, 类型, 场景, 顶层) {
  const 源 = 原始 && typeof 原始 === 'object' ? 原始 : {};
  const 目标源 = 源.target || 源.intervention_target || 顶层.intervention_target;
  const 目标解析 = 规范化目标(目标源);
  if (目标解析.错误) return { 错误: 目标解析.错误 };
  const 目标 = 目标解析;
  const 原始值 = Object.prototype.hasOwnProperty.call(源, 'original_value')
    ? 源.original_value
    : 顶层.original_value;
  const 修改值 = Object.prototype.hasOwnProperty.call(源, 'modified_value')
    ? 源.modified_value
    : 顶层.modified_value;
  return {
    目标,
    original_value: 原始值 === undefined ? null : 原始值,
    modified_value: 修改值 === undefined ? 新值默认(类型) : 修改值,
  };
}

/**
 * 规范化干预对象。缺失字段保留为 null，不自动补造理论理由或原值。
 */
export function 规范化干预(输入 = {}) {
  const 源 = 输入 && typeof 输入 === 'object' ? 输入 : {};
  const 类型 = 文本(源.intervention_type || 源.类型);
  const 错误 = [];
  if (!Object.values(干预类型).includes(类型)) {
    错误.push(`未知 intervention_type：${类型 || '(空)'}`);
  }

  const 原始变更 = Array.isArray(源.changes) && 源.changes.length
    ? 源.changes
    : 源.intervention_target
      ? [{ intervention_target: 源.intervention_target, original_value: 源.original_value, modified_value: 源.modified_value }]
      : [];
  const 场景 = 源.场景 || 源.scenario || null;
  const 变更 = [];
  for (const item of 原始变更) {
    const 结果 = 规范变更(item, 类型, 场景, 源);
    if (结果.错误) 错误.push(结果.错误);
    else 变更.push(结果);
  }
  if (!变更.length) 错误.push('干预至少需要一个 change');

  const 回合原始 = 有限数(源.intervention_round);
  const 回合 = 类型 === 干预类型.初始参数
    ? 1
    : 回合原始 === null
      ? 1
      : Math.trunc(回合原始);
  const 持续原始 = 源.intervention_duration;
  const 持续 = 类型 === 干预类型.初始参数
    ? null
    : 持续原始 === undefined || 持续原始 === null || 持续原始 === '' || 持续原始 === 'entire_run'
      ? null
      : 有限数(持续原始) === null
        ? null
        : Math.max(1, Math.trunc(有限数(持续原始)));
  const 模式 = 类型 === 干预类型.初始参数
    ? 干预模式.一次性
    : 源.intervention_mode === 干预模式.一次性 || 源.intervention_mode === 干预模式.持续
      ? 源.intervention_mode
      : 类型 === 干预类型.动态状态
        ? 干预模式.一次性
        : 干预模式.持续;

  const 规范化 = {
    schema: 干预schema,
    intervention_id: 文本(源.intervention_id),
    baseline_run_id: 文本(源.baseline_run_id) || null,
    intervention_type: 类型,
    application_stage: 类型 === 干预类型.初始参数 ? 应用阶段.推演前 : 应用阶段.回合开始,
    intervention_round: 回合,
    intervention_duration: 持续,
    intervention_mode: 模式,
    changes: 变更,
    affected_variables: 变更.map((c) => ({
      actor_id: c.目标.actor_id,
      variable: c.目标.variable,
      opponent_id: c.目标.opponent_id,
      path: c.目标.path,
    })),
    preserved_conditions: Array.isArray(源.preserved_conditions)
      ? 源.preserved_conditions.map(文本).filter(Boolean)
      : [],
    theoretical_justification: 文本(源.theoretical_justification),
    researcher_note: 文本(源.researcher_note),
    composite: 变更.length > 1,
    source: 'RESEARCHER',
    错误,
  };
  if (!规范化.intervention_id) {
    规范化.intervention_id = `cf-${内容哈希({
      baseline_run_id: 规范化.baseline_run_id,
      intervention_type: 类型,
      intervention_round: 回合,
      intervention_duration: 持续,
      intervention_mode: 模式,
      changes: 变更,
    }).slice(0, 16)}`;
  }
  return 规范化;
}

function 读取快照(基准, 回合) {
  const 快照 = 基准?.record?.状态快照;
  if (!Array.isArray(快照)) return null;
  return 快照.find((s) => s.回合 === 回合) || null;
}

function 读取行为体快照(快照, actorId) {
  return (快照?.行为体 || []).find((a) => a.id === actorId) || null;
}

/**
 * 从基线的可审计状态中读取原值。
 * 返回 { ok, 原值, 来源 } 或 { ok:false, 错误 }。
 */
export function 从基准读取原值(基准, 变更, 类型) {
  const 场景 = 基准?.scenario_snapshot || 基准?.record?.场景快照;
  const 回合 = 类型 === 干预类型.初始参数 ? 1 : 变更._回合;
  const 目标 = 变更.目标;

  if (类型 === 干预类型.初始参数) {
    if (初始场景变量.has(目标.variable)) {
      const 覆盖值 = 基准?.run_options?.[目标.variable];
      const 值 = 覆盖值 !== undefined ? 覆盖值 : 场景?.parameters?.[目标.variable];
      return 值 === undefined
        ? { ok: false, 错误: `基线场景缺少参数：${目标.variable}` }
        : {
            ok: true,
            原值: 值,
            来源: 覆盖值 !== undefined
              ? 'baseline.run_options'
              : 'baseline.scenario.parameters',
          };
    }
    const actor = 场景行为体(场景, 目标.actor_id);
    if (!actor) return { ok: false, 错误: `基线场景缺少行为体：${目标.actor_id}` };
    return actor[目标.variable] === undefined
      ? { ok: false, 错误: `基线行为体缺少参数：${目标.variable}` }
      : { ok: true, 原值: actor[目标.variable], 来源: 'baseline.scenario.actor' };
  }

  if (类型 === 干预类型.行动) {
    const 动作 = 基准?.record?.回合?.[回合 - 1]?.动作?.find((a) => a.行为体id === 目标.actor_id);
    return 动作
      ? { ok: true, 原值: 动作.行动, 来源: 'baseline.round.action' }
      : { ok: false, 错误: `基线第 ${回合} 回合缺少 ${目标.actor_id} 的行动` };
  }

  if (类型 === 干预类型.信息) {
    const 值 = 基准?.record?.参数?.信息模式 || 基准?.record?.信息结构?.模式;
    return 值
      ? { ok: true, 原值: 值, 来源: 'baseline.parameters.information_mode' }
      : { ok: false, 错误: '基线缺少信息模式' };
  }

  if (类型 === 干预类型.规则) {
    const 值 = 基准?.record?.参数?.[目标.variable];
    return 值 === undefined
      ? { ok: false, 错误: `基线缺少规则参数：${目标.variable}` }
      : { ok: true, 原值: 值, 来源: 'baseline.parameters' };
  }

  // DYNAMIC_STATE：需要干预回合开始前的完整状态快照。
  const 快照 = 读取快照(基准, 回合 - 1);
  if (!快照) {
    return { ok: false, 错误: `基线缺少第 ${回合 - 1} 回合末的完整状态快照；请以“状态快照”模式运行基线` };
  }
  if (目标.variable === '紧张度') {
    return { ok: true, 原值: 快照.紧张度, 来源: 'baseline.snapshot.tension' };
  }
  const actor = 读取行为体快照(快照, 目标.actor_id);
  if (!actor) return { ok: false, 错误: `基线快照缺少行为体：${目标.actor_id}` };
  if (目标.variable === '信念矩阵.alpha' || 目标.variable === '信念矩阵.beta') {
    const 子字段 = 目标.variable.split('.')[1];
    const 值 = actor.信念矩阵?.[目标.opponent_id]?.[子字段];
    return 值 === undefined
      ? { ok: false, 错误: `基线快照缺少信念：${目标.actor_id} -> ${目标.opponent_id}.${子字段}` }
      : { ok: true, 原值: 值, 来源: 'baseline.snapshot.belief' };
  }
  return actor[目标.variable] === undefined
    ? { ok: false, 错误: `基线快照缺少状态：${目标.variable}` }
    : { ok: true, 原值: actor[目标.variable], 来源: 'baseline.snapshot.state' };
}

function 值相同(a, b) {
  if (typeof a === 'number' || typeof b === 'number') {
    const x = Number(a);
    const y = Number(b);
    if (Number.isFinite(x) && Number.isFinite(y)) return Math.abs(x - y) <= 1e-9;
  }
  return String(a) === String(b);
}

/**
 * 验证并补齐干预。上下文可包含 { 场景, 基准 }。
 * 返回 { ok, errors, warnings, intervention }。
 */
export function 验证干预(输入, 上下文 = {}) {
  const 场景 = 上下文.场景 || 上下文.基准?.scenario_snapshot || 输入?.场景 || null;
  const 基准 = 上下文.基准 || null;
  const 干预 = 规范化干预({ ...输入, 场景 });
  if (!干预.baseline_run_id && 基准?.baseline_run_id) {
    干预.baseline_run_id = 基准.baseline_run_id;
  }
  const 错误 = [...干预.错误];
  const 警告 = [];

  if (!场景) 错误.push('缺少场景，无法验证干预目标');
  if (干预.intervention_type === 干预类型.初始参数) {
    if (有限数(输入?.intervention_round) !== null && Math.trunc(有限数(输入.intervention_round)) !== 1) {
      错误.push('初始参数干预的 intervention_round 必须为 1');
    }
  } else {
    const 回合 = 有限数(输入?.intervention_round);
    if (回合 === null || 回合 < 1 || !Number.isInteger(回合)) {
      错误.push('intervention_round 必须是大于等于 1 的整数');
    }
    if (基准?.record?.回合?.length && 回合 > 基准.record.回合.length) {
      错误.push(`intervention_round 超出基线长度：${回合} > ${基准.record.回合.length}`);
    }
  }
  if (!干预.theoretical_justification) {
    错误.push('必须填写 theoretical_justification：干预的理论理由由研究者手动输入');
  }
  const 原始持续 = 输入?.intervention_duration;
  if (原始持续 !== undefined && 原始持续 !== null && 原始持续 !== ''
    && 原始持续 !== 'entire_run') {
    const n = 有限数(原始持续);
    if (n === null || n < 1 || !Number.isInteger(n)) {
      错误.push('intervention_duration 必须是正整数、null 或 entire_run');
    }
  }

  const 类型集合 = new Set(干预.changes.map((c) => c.目标.variable));
  if (类型集合.size !== 干预.changes.length) {
    警告.push('同一干预中重复了同一个目标变量；请确认这是有意的重复设置');
  }

  for (const 变更 of 干预.changes) {
    const 目标错误 = 验证目标(干预.intervention_type, 变更.目标, 场景);
    错误.push(...目标错误);
    const 值错误 = 验证修改值(干预.intervention_type, 变更.目标, 变更.modified_value, 场景);
    错误.push(...值错误);
    变更._回合 = 干预.intervention_round;

    if (基准) {
      const 读取 = 从基准读取原值(基准, 变更, 干预.intervention_type);
      if (!读取.ok) {
        错误.push(读取.错误);
      } else {
        变更.original_value_source = 读取.来源;
        if (变更.original_value === null || 变更.original_value === undefined) {
          变更.original_value = 读取.原值;
          警告.push(`${变更.目标.path} 的 original_value 已从基线补全`);
        } else if (!值相同(变更.original_value, 读取.原值)) {
          错误.push(
            `${变更.目标.path} 的 original_value=${变更.original_value} 与基线值 ${读取.原值} 不一致`,
          );
        }
        变更._基线原值 = 读取.原值;
      }
    }

    if (值相同(变更.original_value, 变更.modified_value)) {
      警告.push(`${变更.目标.path} 的 modified_value 等于原值；这是无变化干预`);
    }

    if (干预.intervention_type === 干预类型.行动 && 基准) {
      const 动作 = 基准?.record?.回合?.[干预.intervention_round - 1]?.动作
        ?.find((a) => a.行为体id === 变更.目标.actor_id);
      if (动作 && Number(动作.选择概率) < 0.1) {
        警告.push(
          `被强制行动在原基线中的选择概率约为 ${动作.选择概率}；这是低概率路径干预，结果对随机性可能更敏感`,
        );
      }
    }

    const 范围 = 变量范围[变更.目标.variable];
    if (范围 && typeof 变更.modified_value === 'number') {
      const 跨度 = 范围[1] - 范围[0];
      const 边缘 = Math.min(
        Math.abs(变更.modified_value - 范围[0]),
        Math.abs(变更.modified_value - 范围[1]),
      );
      if (跨度 > 0 && 边缘 / 跨度 <= 0.02) {
        警告.push(`${变更.目标.path}=${变更.modified_value} 接近取值边界；解释时应视为极端反事实`);
      }
    }
  }

  if (干预.composite) {
    警告.push('这是多变量复合干预；不能把结果归因于其中某一个变量，也不能与单变量干预直接合并');
  }
  if (干预.intervention_type === 干预类型.初始参数
    && 干预.changes.some((c) => c.目标.variable === '最大回合')) {
    警告.push('修改最大回合会改变运行长度；跨长度比较必须截断到共同回合');
  }
  if (干预.intervention_duration !== null && 干预.intervention_duration > 1) {
    警告.push(`干预持续 ${干预.intervention_duration} 回合；持续模式只固定目标变量，其他变量仍按模型演化`);
  }

  // 去掉内部辅助字段，保留可序列化的原值。
  const 输出 = {
    ...干预,
    changes: 干预.changes.map((c) => {
      const { _回合, _基线原值, ...其余 } = c;
      return 其余;
    }),
  };
  return { ok: 错误.length === 0, errors: 错误, warnings: 警告, intervention: 输出 };
}

/**
 * 把初始参数干预写入场景副本。只修改研究者明确列出的参数。
 */
export function 应用初始参数修改(场景, 干预) {
  if (干预?.intervention_type !== 干预类型.初始参数) {
    return { ok: false, 错误: '不是初始参数干预', 场景: null, 修改: [] };
  }
  const 副本 = JSON.parse(JSON.stringify(场景));
  副本.parameters = { ...(副本.parameters || {}) };
  const 修改 = [];
  for (const 变更 of 干预.changes) {
    const 目标 = 变更.目标;
    if (初始场景变量.has(目标.variable)) {
      副本.parameters[目标.variable] = 目标.variable === '最大回合'
        ? Math.trunc(Number(变更.modified_value))
        : Number(变更.modified_value);
      修改.push({
        路径: `parameters.${目标.variable}`,
        原值: 变更.original_value,
        新值: 副本.parameters[目标.variable],
      });
    } else if (初始行为体变量.has(目标.variable)) {
      const actor = 副本.行为体?.find((a) => a.id === 目标.actor_id);
      if (!actor) return { ok: false, 错误: `行为体不存在：${目标.actor_id}`, 场景: 副本, 修改 };
      actor[目标.variable] = Number(变更.modified_value);
      修改.push({
        路径: `行为体.${目标.actor_id}.${目标.variable}`,
        原值: 变更.original_value,
        新值: actor[目标.variable],
      });
    }
  }
  return { ok: true, 场景: 副本, 修改 };
}

/** 把规范化干预编译为推演引擎的扩展干预结构。 */
export function 编译引擎干预(干预) {
  const 基础 = {
    回合: 干预.intervention_round,
    持续: 干预.intervention_duration ?? undefined,
    模式: 干预.intervention_mode,
    说明: 干预.theoretical_justification,
  };
  if (干预.intervention_type === 干预类型.行动) {
    const 变更 = 干预.changes.find((c) => c.目标.variable === '行动');
    return {
      ok: Boolean(变更),
      错误: 变更 ? null : '行动干预缺少行动变更',
      干预: 变更
        ? {
            ...基础,
            类型: 'ACTION',
            行为体id: 变更.目标.actor_id,
            行动: String(变更.modified_value),
          }
        : null,
    };
  }
  if (干预.intervention_type === 干预类型.动态状态) {
    return {
      ok: true,
      错误: null,
      干预: {
        ...基础,
        类型: 'DYNAMIC_STATE',
        状态修改: 干预.changes.map((c) => ({
          actorId: c.目标.actor_id,
          path: c.目标.path,
          value: Number(c.modified_value),
        })),
      },
    };
  }
  if (干预.intervention_type === 干预类型.信息) {
    const 变更 = 干预.changes.find((c) => c.目标.variable === '信息模式');
    return 变更
      ? {
          ok: true,
          错误: null,
          干预: {
            ...基础,
            类型: 'INFORMATION',
            参数覆盖: { 信息模式: String(变更.modified_value) },
          },
        }
      : { ok: false, 错误: '信息干预缺少信息模式变更', 干预: null };
  }
  if (干预.intervention_type === 干预类型.规则) {
    const 参数覆盖 = {};
    for (const 变更 of 干预.changes) {
      if (变更.目标.variable === '温度') 参数覆盖.温度 = Number(变更.modified_value);
      if (变更.目标.variable === '学习率') 参数覆盖.学习率 = Number(变更.modified_value);
    }
    return {
      ok: true,
      错误: null,
      干预: { ...基础, 类型: 'RULE', 参数覆盖 },
    };
  }
  return {
    ok: true,
    错误: null,
    干预: {
      ...基础,
      类型: 'INITIAL_PARAMETER',
      原始值: 干预.changes.map((c) => ({
        actor_id: c.目标.actor_id,
        variable: c.目标.variable,
        value: c.original_value,
      })),
      修改值: 干预.changes.map((c) => ({
        actor_id: c.目标.actor_id,
        variable: c.目标.variable,
        value: c.modified_value,
      })),
    },
  };
}

/** 生成与 schemas/intervention.schema.json 对齐的公开文档。 */
export function 序列化干预(干预) {
  const 变更 = (干预.changes || []).map((c) => ({
    target: {
      actor_id: c.目标.actor_id,
      variable: c.目标.variable,
      opponent_id: c.目标.opponent_id,
      path: c.目标.path,
    },
    original_value: c.original_value,
    modified_value: c.modified_value,
    original_value_source: c.original_value_source || null,
  }));
  const 单变更 = 变更.length === 1 ? 变更[0] : null;
  return {
    schema: 干预schema,
    intervention_id: 干预.intervention_id,
    baseline_run_id: 干预.baseline_run_id,
    intervention_type: 干预.intervention_type,
    application_stage: 干预.application_stage,
    intervention_round: 干预.intervention_round,
    intervention_duration: 干预.intervention_duration,
    intervention_mode: 干预.intervention_mode,
    intervention_target: 单变更 ? 单变更.target : null,
    original_value: 单变更 ? 单变更.original_value : null,
    modified_value: 单变更 ? 单变更.modified_value : null,
    changes: 变更,
    affected_variables: 干预.affected_variables || 变更.map((c) => c.target),
    preserved_conditions: 干预.preserved_conditions || [],
    theoretical_justification: 干预.theoretical_justification,
    researcher_note: 干预.researcher_note || '',
    composite: Boolean(干预.composite),
    source: 'RESEARCHER',
  };
}

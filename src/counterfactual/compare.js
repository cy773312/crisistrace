/**
 * 基线与分支的比较（纯函数）
 *
 * 只报告模型内可核查的差异：结局、紧张度、行动、信念、候选机制和终止条件。
 * 不把首个差异解释为现实世界的充分因果机制，也不把差值解释为因果效应。
 */

import { 模型版本 } from '../tracing/eventTypes.js';
import { 提取事件候选机制 } from '../mechanisms/index.js';
import { 稳定哈希 } from './stable.js';
import {
  比较schema,
  比较状态,
  比较状态说明,
  解释边界,
} from './constants.js';

function 数值(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function 均值(values) {
  const 有效 = values.map(数值).filter((v) => v !== null);
  if (!有效.length) return null;
  return 有效.reduce((a, b) => a + b, 0) / 有效.length;
}

function 记录(对象) {
  if (!对象) return null;
  // A branch envelope can exist without a run record (for example when the
  // intervention was blocked). Treat that as a missing record instead of
  // comparing against the envelope, which has no rounds or parameters.
  if (Object.prototype.hasOwnProperty.call(对象, 'record')) {
    return 对象.record || null;
  }
  return 对象;
}

function 终止原因(record) {
  const 事件 = (record?.事件 || []).find((e) => e.event_type === 'Termination');
  return 事件?.observations?.原因 || null;
}

function 平均攻击性(record) {
  return 均值((record?.回合 || []).map((t) => t?.攻击性?.平均));
}

function 升级回合比例(record) {
  const 回合 = record?.回合 || [];
  if (!回合.length) return null;
  const 数 = 回合.filter((t) => Number(t?.攻击性?.最高) >= 0.62 && Number(t?.攻击性?.平均) >= 0.5).length;
  return 数 / 回合.length;
}

function 行动差异(基准, 分支) {
  const 共同 = Math.min(基准?.回合?.length || 0, 分支?.回合?.length || 0);
  let 总数 = 0;
  let 差异数 = 0;
  const 明细 = [];
  for (let i = 0; i < 共同; i += 1) {
    const 基线回合 = 基准.回合[i];
    const 分支回合 = 分支.回合[i];
    const 分支动作 = new Map((分支回合.动作 || []).map((a) => [a.行为体id, a.行动]));
    for (const 基线动作 of 基线回合.动作 || []) {
      总数 += 1;
      const 分支行动 = 分支动作.get(基线动作.行为体id);
      if (分支行动 !== 基线动作.行动) {
        差异数 += 1;
        明细.push({
          回合: 基线回合.回合,
          行为体id: 基线动作.行为体id,
          基线: 基线动作.行动,
          分支: 分支行动 ?? null,
        });
      }
    }
  }
  return {
    总决策数: 总数,
    差异数,
    差异比例: 总数 ? 差异数 / 总数 : null,
    明细: 明细.slice(0, 40),
  };
}

function 终态映射(record) {
  return new Map((record?.行为体终态 || []).map((a) => [a.id, a]));
}

function 平均绝对差(基准, 分支, 字段) {
  const 基线 = 终态映射(基准);
  const 分支映射 = 终态映射(分支);
  const 差值 = [];
  for (const [id, a] of 基线) {
    const b = 分支映射.get(id);
    if (!b) continue;
    const x = 数值(a[字段]);
    const y = 数值(b[字段]);
    if (x !== null && y !== null) 差值.push(Math.abs(y - x));
  }
  return 差值.length ? 差值.reduce((p, q) => p + q, 0) / 差值.length : null;
}

function 信念差(基线回合, 分支回合) {
  const 基线 = new Map((基线回合?.信念 || []).map((b) => [b.id, b]));
  const 分支 = new Map((分支回合?.信念 || []).map((b) => [b.id, b]));
  const 差异 = [];
  for (const [id, a] of 基线) {
    const b = 分支.get(id);
    if (!b) continue;
    if (Math.abs(Number(b.信任) - Number(a.信任)) > 1e-9
      || Math.abs(Number(b.敌意信念) - Number(a.敌意信念)) > 1e-9) {
      差异.push({
        行为体id: id,
        基线信任: a.信任,
        分支信任: b.信任,
        基线敌意信念: a.敌意信念,
        分支敌意信念: b.敌意信念,
      });
    }
  }
  return 差异;
}

/** 找出基线与分支的首个模型内差异。 */
export function 首个分歧(基准输入, 分支输入) {
  const 基准 = 记录(基准输入);
  const 分支 = 记录(分支输入);
  if (!基准?.回合?.length || !分支?.回合?.length) return null;
  const 共同 = Math.min(基准.回合.length, 分支.回合.length);
  for (let i = 0; i < 共同; i += 1) {
    const a = 基准.回合[i];
    const b = 分支.回合[i];
    const 动作差异 = [];
    const 分支动作 = new Map((b.动作 || []).map((x) => [x.行为体id, x.行动]));
    for (const 动作 of a.动作 || []) {
      const 分支行动 = 分支动作.get(动作.行为体id);
      if (分支行动 !== 动作.行动) {
        动作差异.push({ 行为体id: 动作.行为体id, 基线: 动作.行动, 分支: 分支行动 ?? null });
      }
    }
    const 紧张度差 = Math.abs(Number(b.紧张度) - Number(a.紧张度));
    const 信念差异 = 信念差(a, b);
    if (动作差异.length || 紧张度差 > 1e-9 || 信念差异.length) {
      return {
        回合: a.回合,
        类型: [
          ...(动作差异.length ? ['action'] : []),
          ...(紧张度差 > 1e-9 ? ['tension'] : []),
          ...(信念差异.length ? ['belief'] : []),
        ],
        行动差异: 动作差异,
        紧张度: { 基线: a.紧张度, 分支: b.紧张度, 差值: Number(b.紧张度) - Number(a.紧张度) },
        信念差异: 信念差异.slice(0, 10),
        说明: '这是模型内的首个可观察差异，不是现实世界的充分因果机制。',
      };
    }
  }
  if (基准.回合.length !== 分支.回合.length) {
    return {
      回合: 共同 + 1,
      类型: ['termination'],
      行动差异: [],
      紧张度: null,
      信念差异: [],
      说明: '共同回合内没有差异；差异来自运行长度或终止条件。',
    };
  }
  return null;
}

/** 逐回合对照表。 */
export function 轨迹对照(基准输入, 分支输入) {
  const 基准 = 记录(基准输入);
  const 分支 = 记录(分支输入);
  if (!基准?.回合?.length || !分支?.回合?.length) return [];
  const 共同 = Math.min(基准.回合.length, 分支.回合.length);
  const 表 = [];
  for (let i = 0; i < 共同; i += 1) {
    const a = 基准.回合[i];
    const b = 分支.回合[i];
    const 分支动作 = new Map((b.动作 || []).map((x) => [x.行为体id, x.行动]));
    const 动作差异 = [];
    for (const 动作 of a.动作 || []) {
      const 分支行动 = 分支动作.get(动作.行为体id);
      if (分支行动 !== 动作.行动) {
        动作差异.push({ 行为体id: 动作.行为体id, 基线: 动作.行动, 分支: 分支行动 ?? null });
      }
    }
    表.push({
      回合: a.回合,
      基线紧张度: a.紧张度,
      分支紧张度: b.紧张度,
      紧张度差: Number(b.紧张度) - Number(a.紧张度),
      动作差异,
      信念差异数: 信念差(a, b).length,
    });
  }
  return 表;
}

function 候选摘要(record) {
  try {
    const 结果 = 提取事件候选机制(record);
    const 按模板 = {};
    for (const 候选 of 结果.候选 || []) {
      按模板[候选.mechanism_id] = (按模板[候选.mechanism_id] || 0) + 1;
    }
    return { 总数: (结果.候选 || []).length, 按模板 };
  } catch {
    return { 总数: null, 按模板: {} };
  }
}

function 候选机制比较(基准, 分支) {
  const a = 候选摘要(基准);
  const b = 候选摘要(分支);
  const 基线模板 = new Set(Object.keys(a.按模板));
  const 分支模板 = new Set(Object.keys(b.按模板));
  return {
    基线候选数: a.总数,
    分支候选数: b.总数,
    基线按模板: a.按模板,
    分支按模板: b.按模板,
    仅基线出现: [...基线模板].filter((x) => !分支模板.has(x)),
    仅分支出现: [...分支模板].filter((x) => !基线模板.has(x)),
    说明: '候选机制由确定性规则从事件轨迹匹配；数量或模板变化不是机制真伪的证据。',
  };
}

function 条件检查(基准输入, 分支输入, 基准, 分支) {
  const 场景id一致 = (基准?.场景id || null) === (分支?.场景id || null);
  const 初始参数干预 = 分支输入?.intervention?.intervention_type === 'INITIAL_PARAMETER';
  // 初始参数干预会有意改变场景；其他干预必须共享同一场景快照。
  const 基准场景 = 基准?.scenario_snapshot || 基准?.场景快照 || null;
  const 分支场景 = 分支?.scenario_snapshot || 分支?.场景快照 || null;
  const 场景内容一致 = 初始参数干预
    ? true
    : !基准场景 || !分支场景
      ? true
      : 稳定哈希(基准场景) === 稳定哈希(分支场景);
  const 场景一致 = 场景id一致 && 场景内容一致;
  const 种子一致 = 数值(基准?.种子) === 数值(分支?.种子);
  const 模型版本一致 = (基准?.追踪?.模型版本 || 模型版本) === (分支?.追踪?.模型版本 || 模型版本);
  const 基线标识一致 = !分支输入?.baseline_run_id
    || !基准输入?.baseline_run_id
    || 分支输入.baseline_run_id === 基准输入.baseline_run_id;
  const 随机流一致 = (基准?.参数?.随机流模式 || 'single_shared')
    === (分支?.参数?.随机流模式 || 'single_shared');
  const 参数键 = [
    '最大回合', '温度', '学习率', '初始紧张度', '初始合作度',
    '信息模式', '信念更新模式', '信任模式',
  ];
  const 基础参数一致 = 初始参数干预
    ? true
    : 参数键.every((键) => 基准?.参数?.[键] === 分支?.参数?.[键]);
  return {
    场景一致,
    场景id一致,
    场景内容一致,
    种子一致,
    模型版本一致,
    基线标识一致,
    随机流一致,
    基础参数一致,
    全部一致: 场景一致 && 种子一致 && 模型版本一致 && 基线标识一致
      && 随机流一致 && 基础参数一致,
  };
}

/**
 * 比较基线与分支。
 * @param {Object} 基准输入 运行基准 的返回值或原始记录
 * @param {Object} 分支输入 运行分支 的返回值或原始记录
 */
export function 比较运行(基准输入, 分支输入) {
  const 基准 = 记录(基准输入);
  const 分支 = 记录(分支输入);
  if (!基准 || !分支) {
    return {
      schema: 比较schema,
      status: 比较状态.缺少记录,
      说明: 比较状态说明[比较状态.缺少记录],
      comparable: false,
      指标: null,
      轨迹: null,
      首个分歧: null,
      警告: ['缺少基线或分支记录'],
      解释边界,
    };
  }

  const 条件 = 条件检查(基准输入, 分支输入, 基准, 分支);
  const 前缀 = 分支输入?.prefix_check || null;
  const 前缀一致 = 前缀 ? 前缀.一致 !== false : true;
  const 分支可比较 = 分支输入?.comparable !== false;
  const 可比较 = 条件.全部一致 && 前缀一致 && 分支可比较;

  let status = 比较状态.可比较;
  if (!条件.全部一致) status = 比较状态.条件不满足;
  else if (!前缀一致 || !分支可比较) status = 比较状态.前缀不一致;

  const 警告 = [];
  if (!可比较) {
    警告.push('基线或分支不满足配对比较条件；不报告差值，避免把不可比轨迹解释为干预效应。');
  } else {
    警告.push('单次配对只是一个随机路径；差值不是现实因果效应。');
    if (分支.回合?.length !== 基准.回合?.length) {
      警告.push('两次运行长度不同；差值只使用共同回合和各自终态，解释时必须说明截断。');
    }
    if (分支输入?.intervention?.composite) {
      警告.push('这是多变量复合干预；不能把差值归因于其中某一个变量。');
    }
  }

  const 指标 = 可比较
    ? {
        最终紧张度: {
          基线: 基准.结局?.最终紧张度 ?? null,
          分支: 分支.结局?.最终紧张度 ?? null,
          差值: 数值(分支.结局?.最终紧张度) !== null && 数值(基准.结局?.最终紧张度) !== null
            ? Number(分支.结局.最终紧张度) - Number(基准.结局.最终紧张度)
            : null,
        },
        峰值紧张度: {
          基线: 基准.结局?.峰值紧张度 ?? null,
          分支: 分支.结局?.峰值紧张度 ?? null,
          差值: 数值(分支.结局?.峰值紧张度) !== null && 数值(基准.结局?.峰值紧张度) !== null
            ? Number(分支.结局.峰值紧张度) - Number(基准.结局.峰值紧张度)
            : null,
        },
        回合数: {
          基线: 基准.回合?.length ?? null,
          分支: 分支.回合?.length ?? null,
          差值: (分支.回合?.length ?? 0) - (基准.回合?.length ?? 0),
        },
        平均攻击性: {
          基线: 平均攻击性(基准),
          分支: 平均攻击性(分支),
          差值: 平均攻击性(分支) !== null && 平均攻击性(基准) !== null
            ? 平均攻击性(分支) - 平均攻击性(基准)
            : null,
        },
        升级回合比例: {
          基线: 升级回合比例(基准),
          分支: 升级回合比例(分支),
          差值: 升级回合比例(分支) !== null && 升级回合比例(基准) !== null
            ? 升级回合比例(分支) - 升级回合比例(基准)
            : null,
        },
        行动差异: 行动差异(基准, 分支),
        最终信任平均绝对差: 平均绝对差(基准, 分支, '最终信任'),
        最终威胁信念平均绝对差: 平均绝对差(基准, 分支, '最终威胁信念'),
        结局类型: {
          基线: 基准.结局?.标签 || null,
          分支: 分支.结局?.标签 || null,
          是否变化: (基准.结局?.标签 || null) !== (分支.结局?.标签 || null),
        },
        终止原因: {
          基线: 终止原因(基准),
          分支: 终止原因(分支),
          是否变化: 终止原因(基准) !== 终止原因(分支),
        },
        候选机制: 候选机制比较(基准, 分支),
      }
    : null;

  return {
    schema: 比较schema,
    status,
    说明: 比较状态说明[status],
    comparable: 可比较,
    条件,
    前缀校验: 前缀,
    指标,
    轨迹: 可比较 ? 轨迹对照(基准, 分支) : null,
    首个分歧: 可比较 ? 首个分歧(基准, 分支) : null,
    警告,
    解释边界,
  };
}

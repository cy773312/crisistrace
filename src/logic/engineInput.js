/**
 * Direct engine-entry validation (pure functions).
 *
 * The UI and import paths normalise scenario data before it reaches the
 * simulation engine. Direct API callers do not necessarily do that. This
 * module makes the boundary explicit:
 *
 *   - `reject` (default): invalid input raises `EngineInputError`; nothing is
 *     silently converted into a research-meaningful number.
 *   - `normalize`: legacy behaviour, where missing or non-finite run options
 *     fall back to scenario values/defaults and numeric strings are coerced.
 *
 * The engine still clamps values internally as part of the frozen model. That
 * internal clamp is documented in FINAL_MODEL_SPECIFICATION.md; it is not a
 * substitute for input validation.
 */

import { 行动库 } from '../decision/actionSpace.js';
import { 信息模式 } from '../information/structure.js';
import { 信念更新模式 } from '../beliefs/betaBelief.js';
import { 信任更新模式 } from '../beliefs/trust.js';
import { 随机流模式 } from './randomStreams.js';
import { 默认结局阈值 } from '../dynamics/outcome.js';

export class EngineInputError extends Error {
  constructor(errors, warnings = []) {
    super(`Invalid engine input: ${errors[0] || 'unknown error'}`);
    this.name = 'EngineInputError';
    this.code = 'ENGINE_INPUT_INVALID';
    this.errors = [...errors];
    this.warnings = [...warnings];
  }
}

const 角色集合 = ['现状维护者', '修正主义者', '盟友', '调解者'];
const 行动键集合 = new Set(行动库.map((a) => a.key));
const 信息模式集合 = new Set(Object.values(信息模式));
const 信念模式集合 = new Set(Object.values(信念更新模式));
const 信任模式集合 = new Set(Object.values(信任更新模式));
const 随机流集合 = new Set(Object.values(随机流模式));
const 结局阈值键 = Object.keys(默认结局阈值);
const 允许选项 = new Set([
  '种子',
  '最大回合',
  '温度',
  '学习率',
  '初始紧张度',
  '初始合作度',
  '信息模式',
  '信念更新模式',
  '信任模式',
  '结局阈值',
  '随机流模式',
  '状态快照',
  '追踪',
  '干预',
  '扩展干预',
  '记录id',
  '输入策略',
]);

function 是对象(值) {
  return Boolean(值) && typeof 值 === 'object' && !Array.isArray(值);
}

function 是空(值) {
  return 值 === undefined || 值 === null || (typeof 值 === 'string' && 值.trim() === '');
}

/** Accept a finite number or a numeric string; reject NaN/Infinity/other types. */
function 数值(值) {
  if (typeof 值 === 'number') return Number.isFinite(值) ? 值 : null;
  if (typeof 值 === 'string' && 值.trim() !== '') {
    const n = Number(值);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function 检查范围(errors, 路径, 值, 最小, 最大) {
  const n = 数值(值);
  if (n === null) {
    errors.push(`${路径} must be a finite number, received ${String(值)}.`);
    return null;
  }
  if (n < 最小 || n > 最大) {
    errors.push(`${路径} must be in [${最小}, ${最大}], received ${n}.`);
  }
  return n;
}

function 检查整数(errors, 路径, 值, 最小, 最大) {
  const n = 检查范围(errors, 路径, 值, 最小, 最大);
  if (n !== null && !Number.isInteger(n)) {
    errors.push(`${路径} must be an integer, received ${n}.`);
  }
  return n;
}

function 检查枚举(errors, 路径, 值, 集合) {
  if (!集合.has(值)) {
    errors.push(`${路径} must be one of ${[...集合].join(', ')}, received ${String(值)}.`);
  }
}

function 检查行为体(errors, warnings, actor, 序号, seenIds) {
  const 路径 = `scenario.行为体[${序号}]`;
  if (!是对象(actor)) {
    errors.push(`${路径} must be an object.`);
    return;
  }
  const id = typeof actor.id === 'string' ? actor.id.trim() : '';
  if (!id) errors.push(`${路径}.id must be a non-empty string.`);
  else if (seenIds.has(id)) errors.push(`${路径}.id duplicates "${id}".`);
  else seenIds.add(id);

  if (typeof actor.名称 !== 'string' || !actor.名称.trim()) {
    errors.push(`${路径}.名称 must be a non-empty string.`);
  }
  if (actor.角色 !== undefined && !角色集合.includes(actor.角色)) {
    errors.push(`${路径}.角色 must be one of ${角色集合.join(', ')}.`);
  }
  for (const 键 of ['能力', '决心', '风险容忍', '初始信任']) {
    检查范围(errors, `${路径}.${键}`, actor[键], 0, 1);
  }
  检查范围(errors, `${路径}.立场`, actor.立场, 0, 100);

  if (!Array.isArray(actor.利益)) {
    errors.push(`${路径}.利益 must be an array.`);
  } else {
    for (const [利益序号, 项] of actor.利益.entries()) {
      const 项路径 = `${路径}.利益[${利益序号}]`;
      if (!是对象(项)) {
        errors.push(`${项路径} must be an object.`);
        continue;
      }
      if (typeof 项.名称 !== 'string' || !项.名称.trim()) {
        errors.push(`${项路径}.名称 must be a non-empty string.`);
      }
      检查范围(errors, `${项路径}.权重`, 项.权重, 0, 1);
    }
  }
  if (actor.初始信任 !== undefined && Number(actor.初始信任) < 0) {
    warnings.push(`${路径}.初始信任 is clamped to 0 by the model.`);
  }
}

function 检查场景(errors, warnings, 场景) {
  if (!是对象(场景)) {
    errors.push('scenario must be an object.');
    return;
  }
  if (typeof 场景.id !== 'string' || !场景.id.trim()) {
    errors.push('scenario.id must be a non-empty string.');
  }
  if (typeof 场景.name !== 'string' || !场景.name.trim()) {
    warnings.push('scenario.name is empty; the run record will carry an empty scenario name.');
  }
  if (!Array.isArray(场景.行为体)) {
    errors.push('scenario.行为体 must be an array.');
    return;
  }
  if (场景.行为体.length < 2 || 场景.行为体.length > 5) {
    errors.push('scenario.行为体 must contain 2–5 actors.');
  }
  const seenIds = new Set();
  for (const [序号, actor] of 场景.行为体.entries()) {
    检查行为体(errors, warnings, actor, 序号, seenIds);
  }

  if (场景.行动集 !== undefined) {
    if (!Array.isArray(场景.行动集)) {
      errors.push('scenario.行动集 must be an array when present.');
    } else {
      if (场景.行动集.length < 2 || 场景.行动集.length > 行动库.length) {
        errors.push(`scenario.行动集 must contain 2–${行动库.length} actions.`);
      }
      const 未知 = 场景.行动集.filter((key) => !行动键集合.has(key));
      if (未知.length) errors.push(`scenario.行动集 contains unknown actions: ${未知.join(', ')}.`);
      if (new Set(场景.行动集).size !== 场景.行动集.length) {
        errors.push('scenario.行动集 contains duplicate actions.');
      }
    }
  }

  const p = 场景.parameters;
  if (p !== undefined) {
    if (!是对象(p)) {
      errors.push('scenario.parameters must be an object when present.');
    } else {
      if (p.最大回合 !== undefined) 检查整数(errors, 'scenario.parameters.最大回合', p.最大回合, 3, 30);
      if (p.温度 !== undefined) 检查范围(errors, 'scenario.parameters.温度', p.温度, 0.05, 1.5);
      if (p.学习率 !== undefined) 检查范围(errors, 'scenario.parameters.学习率', p.学习率, 0, 0.5);
      if (p.初始紧张度 !== undefined) 检查范围(errors, 'scenario.parameters.初始紧张度', p.初始紧张度, 0, 100);
      if (p.初始合作度 !== undefined) 检查范围(errors, 'scenario.parameters.初始合作度', p.初始合作度, 0, 1);
      if (p.信息模式 !== undefined) 检查枚举(errors, 'scenario.parameters.信息模式', p.信息模式, 信息模式集合);
      if (p.信念更新模式 !== undefined) 检查枚举(errors, 'scenario.parameters.信念更新模式', p.信念更新模式, 信念模式集合);
      if (p.信任模式 !== undefined) 检查枚举(errors, 'scenario.parameters.信任模式', p.信任模式, 信任模式集合);
      if (p.随机流模式 !== undefined) 检查枚举(errors, 'scenario.parameters.随机流模式', p.随机流模式, 随机流集合);
      if (p.结局阈值 !== undefined) {
        if (!是对象(p.结局阈值)) {
          errors.push('scenario.parameters.结局阈值 must be an object when present.');
        } else {
          for (const [键, 值] of Object.entries(p.结局阈值)) {
            if (!结局阈值键.includes(键)) warnings.push(`Unknown scenario outcome threshold "${键}" is ignored.`);
            else 检查范围(errors, `scenario.parameters.结局阈值.${键}`, 值, -1e9, 1e9);
          }
        }
      }
    }
  }
  if (场景.每回合天数 !== undefined) {
    检查整数(errors, 'scenario.每回合天数', 场景.每回合天数, 1, 366);
  }
}

function 检查选项(errors, warnings, 选项, 场景) {
  if (选项 === undefined) return;
  if (!是对象(选项)) {
    errors.push('options must be an object when present.');
    return;
  }
  for (const 键 of Object.keys(选项)) {
    if (!允许选项.has(键)) warnings.push(`Unknown option "${键}" is ignored by the engine.`);
  }

  const 最大回合 = 选项.最大回合 !== undefined && !是空(选项.最大回合)
    ? 检查整数(errors, 'options.最大回合', 选项.最大回合, 3, 30)
    : null;
  if (选项.温度 !== undefined && !是空(选项.温度)) 检查范围(errors, 'options.温度', 选项.温度, 0.05, 1.5);
  if (选项.学习率 !== undefined && !是空(选项.学习率)) 检查范围(errors, 'options.学习率', 选项.学习率, 0, 0.5);
  if (选项.初始紧张度 !== undefined && !是空(选项.初始紧张度)) 检查范围(errors, 'options.初始紧张度', 选项.初始紧张度, 0, 100);
  if (选项.初始合作度 !== undefined && !是空(选项.初始合作度)) 检查范围(errors, 'options.初始合作度', 选项.初始合作度, 0, 1);
  if (选项.种子 !== undefined && !是空(选项.种子)) {
    const n = 数值(选项.种子);
    if (n === null) errors.push(`options.种子 must be a finite number, received ${String(选项.种子)}.`);
    else if (!Number.isInteger(n)) warnings.push('options.种子 is truncated to an integer by the engine.');
  }
  if (选项.信息模式 !== undefined) 检查枚举(errors, 'options.信息模式', 选项.信息模式, 信息模式集合);
  if (选项.信念更新模式 !== undefined) 检查枚举(errors, 'options.信念更新模式', 选项.信念更新模式, 信念模式集合);
  if (选项.信任模式 !== undefined) 检查枚举(errors, 'options.信任模式', 选项.信任模式, 信任模式集合);
  if (选项.随机流模式 !== undefined) 检查枚举(errors, 'options.随机流模式', 选项.随机流模式, 随机流集合);
  if (选项.状态快照 !== undefined && typeof 选项.状态快照 !== 'boolean') {
    errors.push('options.状态快照 must be a boolean.');
  }
  if (选项.追踪 !== undefined && typeof 选项.追踪 !== 'boolean') {
    errors.push('options.追踪 must be a boolean.');
  }
  if (选项.记录id !== undefined && typeof 选项.记录id !== 'string') {
    errors.push('options.记录id must be a string.');
  }
  if (选项.输入策略 !== undefined && !['reject', 'normalize'].includes(选项.输入策略)) {
    errors.push('options.输入策略 must be "reject" or "normalize".');
  }

  if (选项.结局阈值 !== undefined) {
    if (!是对象(选项.结局阈值)) {
      errors.push('options.结局阈值 must be an object.');
    } else {
      for (const [键, 值] of Object.entries(选项.结局阈值)) {
        if (!结局阈值键.includes(键)) warnings.push(`Unknown outcome threshold "${键}" is ignored.`);
        else 检查范围(errors, `options.结局阈值.${键}`, 值, -1e9, 1e9);
      }
    }
  }

  const 行为体ids = new Set((场景?.行为体 || []).map((a) => a?.id));
  const 可用行动 = Array.isArray(场景?.行动集) && 场景.行动集.length
    ? 场景.行动集
    : [...行动键集合];
  const 上限 = 最大回合
    ?? 数值(选项.最大回合)
    ?? 数值(场景?.parameters?.最大回合)
    ?? 10;

  if (选项.干预 !== undefined && 选项.干预 !== null) {
    const 干预 = 选项.干预;
    if (!是对象(干预)) {
      errors.push('options.干预 must be an object.');
    } else {
      const 回合 = 数值(干预.回合);
      if (回合 === null || !Number.isInteger(回合) || 回合 < 1 || 回合 > 上限) {
        errors.push(`options.干预.回合 must be an integer in [1, ${上限}].`);
      }
      if (!行为体ids.has(干预.行为体id)) errors.push(`options.干预.行为体id "${干预.行为体id}" is not an actor.`);
      if (!可用行动.includes(干预.行动)) errors.push(`options.干预.行动 "${干预.行动}" is not in the scenario action set.`);
    }
  }

  if (选项.扩展干预 !== undefined && 选项.扩展干预 !== null) {
    const 干预 = 选项.扩展干预;
    if (!是对象(干预)) {
      errors.push('options.扩展干预 must be an object.');
      return;
    }
    const 类型 = 干预.类型;
    if (!['ACTION', 'DYNAMIC_STATE', 'INFORMATION', 'RULE', 'INITIAL_PARAMETER'].includes(类型)) {
      errors.push(`options.扩展干预.类型 "${类型}" is not supported.`);
    }
    if (类型 !== 'INITIAL_PARAMETER' && 干预.回合 !== undefined) {
      const 回合 = 数值(干预.回合);
      if (回合 === null || !Number.isInteger(回合) || 回合 < 1 || 回合 > 上限) {
        errors.push(`options.扩展干预.回合 must be an integer in [1, ${上限}].`);
      }
    }
    if (干预.模式 !== undefined && !['one_shot', 'sustained'].includes(干预.模式)) {
      errors.push('options.扩展干预.模式 must be "one_shot" or "sustained".');
    }
    if (类型 === 'ACTION') {
      if (!行为体ids.has(干预.行为体id)) errors.push(`options.扩展干预.行为体id "${干预.行为体id}" is not an actor.`);
      if (!可用行动.includes(干预.行动)) errors.push(`options.扩展干预.行动 "${干预.行动}" is not in the scenario action set.`);
    }
    if (类型 === 'DYNAMIC_STATE') {
      if (!Array.isArray(干预.状态修改) || 干预.状态修改.length === 0) {
        errors.push('options.扩展干预.状态修改 must be a non-empty array for DYNAMIC_STATE.');
      } else {
        for (const [序号, 修改] of 干预.状态修改.entries()) {
          if (!是对象(修改) || typeof 修改.path !== 'string' || !修改.path.trim()) {
            errors.push(`options.扩展干预.状态修改[${序号}].path must be a non-empty string.`);
          }
          if (数值(修改?.value) === null) {
            errors.push(`options.扩展干预.状态修改[${序号}].value must be finite.`);
          }
          if (修改?.actorId !== undefined && 修改.actorId !== null && !行为体ids.has(修改.actorId)) {
            errors.push(`options.扩展干预.状态修改[${序号}].actorId "${修改.actorId}" is not an actor.`);
          }
        }
      }
    }
    if (类型 === 'INFORMATION' && !信息模式集合.has(干预.参数覆盖?.信息模式)) {
      errors.push('options.扩展干预.参数覆盖.信息模式 must be a valid information mode.');
    }
    if (类型 === 'RULE') {
      const 温度 = 干预.参数覆盖?.温度;
      const 学习率 = 干预.参数覆盖?.学习率;
      if (温度 === undefined && 学习率 === undefined) {
        errors.push('options.扩展干预.参数覆盖 must set 温度 or 学习率 for RULE.');
      }
      if (温度 !== undefined) 检查范围(errors, 'options.扩展干预.参数覆盖.温度', 温度, 0.05, 1.5);
      if (学习率 !== undefined) 检查范围(errors, 'options.扩展干预.参数覆盖.学习率', 学习率, 0, 0.5);
    }
  }
}

/**
 * Validate the direct engine entry point.
 * @returns {{ok:boolean, errors:string[], warnings:string[]}}
 */
export function 验证引擎输入(场景, 选项 = {}) {
  const errors = [];
  const warnings = [];
  检查场景(errors, warnings, 场景);
  检查选项(errors, warnings, 选项, 场景);
  return { ok: errors.length === 0, errors, warnings };
}

/** Throw `EngineInputError` when validation fails. */
export function 断言引擎输入(场景, 选项 = {}) {
  const 结果 = 验证引擎输入(场景, 选项);
  if (!结果.ok) throw new EngineInputError(结果.errors, 结果.warnings);
  return 结果;
}

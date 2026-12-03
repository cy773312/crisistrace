/**
 * 参数抽样设计（纯函数）
 *
 * 设计显式记录：哪些参数固定、哪些有分布、分布参数、边界、
 * 独立/联合声明、抽样策略。没有显式声明时，不默认所有参数独立。
 */

import { 钳制, 取整 } from '../logic/rng.js';
import { 创建模型随机数 } from '../logic/rngFactory.js';
import { 内容哈希 } from '../logic/hash.js';
import {
  参数分布类型,
  抽样策略,
  独立性声明,
  抽样设计schema,
} from './constants.js';
import {
  按分布抽样,
  截断正态抽样,
  正态CDF,
  正态分位数,
} from './distributions.js';
import { Beta分位数 } from './beta.js';
import { 校验相关矩阵, 高斯Copula抽样 } from './copula.js';

const 默认行为体参数 = [
  { name: '决心', lower: 0, upper: 1 },
  { name: '风险容忍', lower: 0, upper: 1 },
  { name: '初始信任', lower: 0, upper: 1 },
  { name: '能力', lower: 0, upper: 1 },
  { name: '立场', lower: 0, upper: 100 },
];

const 默认场景参数 = [
  { name: '温度', lower: 0.05, upper: 1.5 },
  { name: '学习率', lower: 0, upper: 0.5 },
  { name: '初始紧张度', lower: 0, upper: 100 },
  { name: '初始合作度', lower: 0, upper: 1 },
];

function 文本(v) {
  return String(v ?? '').trim();
}

function 有限数(v) {
  if (v === null || v === undefined) return null;
  if (typeof v === 'boolean' || typeof v === 'symbol' || typeof v === 'object') return null;
  if (typeof v === 'string' && v.trim() === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function 参数键(值) {
  return `${值.scope === 'scenario' ? 'scenario' : 'actor'}:${值.actor_id || ''}:${值.name}`;
}

/** 返回指定参数在当前场景中的值。 */
export function 读取参数值(场景, 参数) {
  if (参数.scope === 'scenario') return 场景?.parameters?.[参数.name];
  const actor = (场景?.行为体 || []).find((a) => a.id === 参数.actor_id);
  return actor?.[参数.name];
}

/** 默认参数清单（全部行为体的五个参数）。 */
export function 默认参数清单(场景) {
  return (场景?.行为体 || []).flatMap((actor) => 默认行为体参数.map((p) => ({
    actor_id: actor.id,
    scope: 'actor',
    name: p.name,
    lower: p.lower,
    upper: p.upper,
  })));
}

/** 场景级参数清单。 */
export function 场景参数清单() {
  return 默认场景参数.map((p) => ({
    actor_id: null,
    scope: 'scenario',
    name: p.name,
    lower: p.lower,
    upper: p.upper,
  }));
}

function 规范参数(参数, 场景) {
  const 源 = 参数 && typeof 参数 === 'object' ? 参数 : {};
  const scope = 源.scope === 'scenario' ? 'scenario' : 'actor';
  const actorId = scope === 'actor' ? 文本(源.actor_id) : null;
  const name = 文本(源.name);
  const 定义 = (scope === 'scenario' ? 默认场景参数 : 默认行为体参数).find((p) => p.name === name);
  const 下界默认 = 定义?.lower ?? (name === '立场' ? 0 : 0);
  const 上界默认 = 定义?.upper ?? (name === '立场' ? 100 : 1);
  const lower = 源.lower === -Infinity ? -Infinity : (有限数(源.lower) ?? 下界默认);
  const upper = 源.upper === Infinity ? Infinity : (有限数(源.upper) ?? 上界默认);
  const 当前值 = 有限数(读取参数值(场景, { scope, actor_id: actorId, name }));
  const 分布 = Object.values(参数分布类型).includes(源.distribution)
    ? 源.distribution
    : 参数分布类型.固定;
  const 有Fixed = Object.prototype.hasOwnProperty.call(源, 'fixed_value');
  const 有Mean = Object.prototype.hasOwnProperty.call(源, 'mean');
  return {
    actor_id: actorId,
    scope,
    name,
    distribution: 分布,
    lower,
    upper,
    fixed_value: 有Fixed ? 有限数(源.fixed_value) : 当前值,
    mean: 有Mean ? 有限数(源.mean) : 当前值,
    sd: 有限数(源.sd),
    alpha: 有限数(源.alpha),
    beta: 有限数(源.beta),
  };
}

function 规范联合分布(联合, 设计参数) {
  if (!联合 || typeof 联合 !== 'object') return null;
  const 类型 = 文本(联合.type);
  if (类型 !== 'discrete') return { 错误: `不支持的联合分布类型：${类型 || '(空)'}` };
  const 情景 = (Array.isArray(联合.scenarios) ? 联合.scenarios : []).map((s, i) => {
    const values = (Array.isArray(s?.values) ? s.values : []).map((v) => ({
      actor_id: v?.scope === 'scenario' ? null : 文本(v?.actor_id),
      scope: v?.scope === 'scenario' ? 'scenario' : 'actor',
      name: 文本(v?.name),
      value: 有限数(v?.value),
    }));
    return {
      scenario_id: 文本(s?.scenario_id) || `joint-${i + 1}`,
      label: 文本(s?.label) || `Joint scenario ${i + 1}`,
      weight: 有限数(s?.weight),
      values,
    };
  });
  const 错误 = [];
  if (!情景.length) 错误.push('联合分布至少需要一个离散情景');
  const 权重和 = 情景.reduce((a, b) => a + (b.weight ?? 0), 0);
  if (情景.length && Math.abs(权重和 - 1) > 1e-6) {
    错误.push(`联合情景权重之和必须为 1，当前为 ${权重和}`);
  }
  for (const s of 情景) {
    if (s.weight === null || s.weight < 0) {
      错误.push(`联合情景 ${s.scenario_id} 的 weight 必须是 >= 0 的有限数`);
    }
    for (const v of s.values) {
      if (v.value === null) {
        错误.push(`联合情景 ${s.scenario_id} 的 ${参数键(v)} 缺少有限数值`);
      }
    }
    const 键集合 = new Set(s.values.map((v) => 参数键(v)));
    for (const p of 设计参数) {
      if (!键集合.has(参数键(p))) {
        错误.push(`联合情景 ${s.scenario_id} 缺少参数 ${参数键(p)}`);
      }
    }
  }
  return {
    type: 'discrete',
    scenarios: 情景,
    错误,
  };
}

/**
 * 规范化抽样设计。缺失字段保留为 null；不自动把所有参数设为独立。
 */
export function 规范化设计(输入 = {}, 场景 = null) {
  const 源 = 输入 && typeof 输入 === 'object' ? 输入 : {};
  const 有参数字段 = Object.prototype.hasOwnProperty.call(源, 'parameters');
  const 参数源 = 有参数字段
    ? (Array.isArray(源.parameters) ? 源.parameters : [])
    : 默认参数清单(场景);
  const parameters = 参数源.map((p) => 规范参数(p, 场景));
  const 联合 = 规范联合分布(源.joint_distribution, parameters);
  const 相关源 = 源.correlation
    || (源.correlation_matrix
      ? {
          matrix: 源.correlation_matrix,
          labels: 源.correlation_labels,
          rationale: 源.correlation_rationale,
        }
      : null);
  const correlation = 相关源
    ? {
        matrix: Array.isArray(相关源.matrix) ? 相关源.matrix : [],
        labels: Array.isArray(相关源.labels) ? 相关源.labels.map(文本) : [],
        rationale: 文本(相关源.rationale),
      }
    : null;
  const 独立声明 = Object.values(独立性声明).includes(源.independence_assumption)
    ? 源.independence_assumption
    : (correlation ? 独立性声明.高斯Copula : null);
  const 策略 = Object.values(抽样策略).includes(源.sampling_strategy)
    ? 源.sampling_strategy
    : 抽样策略.独立随机;
  const 设计 = {
    schema: 抽样设计schema,
    design_id: 文本(源.design_id),
    description: 文本(源.description),
    sampling_strategy: 策略,
    independence_assumption: 独立声明,
    independence_rationale: 文本(源.independence_rationale),
    parameters,
    joint_distribution: 联合?.type === 'discrete' ? 联合 : null,
    correlation,
  };
  if (!设计.design_id) {
    设计.design_id = `design-${内容哈希({
      parameters,
      sampling_strategy: 策略,
      independence_assumption: 独立声明,
      joint_distribution: 设计.joint_distribution,
      correlation: 设计.correlation,
    }).slice(0, 16)}`;
  }
  return 设计;
}

/** 验证抽样设计；独立声明不足时阻断。 */
export function 验证设计(输入, 场景) {
  const 设计 = 规范化设计(输入, 场景);
  const 错误 = [];
  const 警告 = [];
  const 非固定 = 设计.parameters.filter((p) => p.distribution !== 参数分布类型.固定);
  if (!设计.parameters.length) 错误.push('抽样设计至少需要一个参数');
  const 已知行为体参数 = new Set(默认行为体参数.map((p) => p.name));
  const 已知场景参数 = new Set(默认场景参数.map((p) => p.name));
  const 已见键 = new Set();

  for (const p of 设计.parameters) {
    if (!p.name) 错误.push('参数缺少 name');
    if (p.scope === 'actor' && !p.actor_id) 错误.push(`行为体参数 ${p.name} 缺少 actor_id`);
    if (p.name && p.scope === 'actor' && !已知行为体参数.has(p.name)) {
      错误.push(`未知行为体参数：${p.name}`);
    }
    if (p.name && p.scope === 'scenario' && !已知场景参数.has(p.name)) {
      错误.push(`未知场景参数：${p.name}`);
    }
    const key = 参数键(p);
    if (已见键.has(key)) 错误.push(`重复的参数键：${key}`);
    已见键.add(key);
    if (p.distribution === 参数分布类型.离散联合) {
      错误.push(`${key} 不能使用 discrete_joint 作为单参数分布；请使用 joint_distribution`);
    }
    if (!(p.upper > p.lower)) 错误.push(`${参数键(p)} 的 upper 必须大于 lower`);
    if (p.distribution === 参数分布类型.固定) {
      if (p.fixed_value === null) 错误.push(`${参数键(p)} 缺少 fixed_value`);
      if (p.fixed_value !== null && (p.fixed_value < p.lower || p.fixed_value > p.upper)) {
        错误.push(`${参数键(p)} 的 fixed_value 超出边界`);
      }
    }
    if (p.distribution === 参数分布类型.均匀
      && (!(p.upper > p.lower) || !Number.isFinite(p.lower) || !Number.isFinite(p.upper))) {
      错误.push(`${参数键(p)} 的均匀分布需要有限边界`);
    }
    if (p.distribution === 参数分布类型.截断正态) {
      if (p.mean === null) 错误.push(`${参数键(p)} 的截断正态缺少 mean`);
      if (p.sd === null || p.sd <= 0) 错误.push(`${参数键(p)} 的截断正态需要 sd > 0`);
      if (p.mean !== null && (p.mean < p.lower || p.mean > p.upper)) {
        错误.push(`${参数键(p)} 的截断正态 mean 必须在边界内`);
      }
    }
    if (p.distribution === 参数分布类型.Beta) {
      if (p.alpha === null || p.alpha <= 0) 错误.push(`${参数键(p)} 的 Beta 需要 alpha > 0`);
      if (p.beta === null || p.beta <= 0) 错误.push(`${参数键(p)} 的 Beta 需要 beta > 0`);
      if (p.lower !== 0 || p.upper !== 1) {
        警告.push(`${参数键(p)} 的 Beta 被线性缩放到 [${p.lower}, ${p.upper}]，不是截断 Beta`);
      }
    }
  }

  const 联合验证 = 规范联合分布(输入?.joint_distribution, 设计.parameters);
  if (联合验证?.错误?.length) 错误.push(...联合验证.错误);
  if (设计.joint_distribution) {
    for (const s of 设计.joint_distribution.scenarios) {
      for (const v of s.values) {
        const p = 设计.parameters.find((x) => 参数键(x) === 参数键(v));
        if (p && v.value !== null && (v.value < p.lower || v.value > p.upper)) {
          错误.push(`联合情景 ${s.scenario_id} 的 ${参数键(v)} 超出边界`);
        }
      }
    }
  }

  if (设计.correlation) {
    if (设计.joint_distribution) {
      错误.push('correlation 与 joint_distribution 不能同时使用');
    }
    const 键 = 非固定.map((p) => 参数键(p));
    if (设计.correlation.labels.length && 设计.correlation.labels.length !== 键.length) {
      错误.push('correlation.labels 数量必须等于非固定参数数量');
    }
    const 标签 = 设计.correlation.labels.length ? 设计.correlation.labels : 键;
    const 校验 = 校验相关矩阵(设计.correlation.matrix, 标签);
    if (!校验.ok) 错误.push(...校验.errors);
    if (非固定.some((p) => !['uniform', 'truncated_normal', 'beta'].includes(p.distribution))) {
      错误.push('相关 Copula 只支持 continuous 边缘：uniform / truncated_normal / beta');
    }
    if (!设计.correlation.rationale) {
      错误.push('correlation 需要 rationale：研究者必须说明相关结构的依据');
    }
    if (设计.independence_assumption !== 独立性声明.高斯Copula) {
      错误.push('correlation 需要 independence_assumption=gaussian_copula');
    }
    if (设计.sampling_strategy === 抽样策略.拉丁超立方) {
      错误.push('当前版本不支持 LHS + 相关 Copula；请使用独立随机抽样');
    }
  }

  if (!设计.joint_distribution && !设计.correlation && 非固定.length > 1) {
    if (设计.independence_assumption !== 独立性声明.显式独立) {
      错误.push(
        '多个非固定参数必须显式声明 independence_assumption=assumed_independent，或提供 joint_distribution；不得默认独立',
      );
    } else if (!设计.independence_rationale) {
      错误.push('显式独立声明需要 independence_rationale');
    }
  }
  if (设计.sampling_strategy === 抽样策略.拉丁超立方 && 设计.joint_distribution) {
    错误.push('离散联合分布不支持拉丁超立方抽样');
  }
  return { ok: 错误.length === 0, errors: 错误, warnings: 警告, design: 设计 };
}

/** 应用一组参数值到场景副本。 */
export function 应用参数值(场景, 值列表) {
  const 副本 = JSON.parse(JSON.stringify(场景));
  副本.parameters = { ...(副本.parameters || {}) };
  const 错误 = [];
  for (const 值 of 值列表 || []) {
    const n = 有限数(值.value);
    if (n === null) {
      错误.push(`参数值不是有限数：${参数键(值)}`);
      continue;
    }
    if (值.scope === 'scenario') {
      副本.parameters[值.name] = 取整(n, 6);
    } else {
      const actor = (副本.行为体 || []).find((a) => a.id === 值.actor_id);
      if (!actor) {
        错误.push(`行为体不存在：${值.actor_id}`);
        continue;
      }
      actor[值.name] = 取整(n, 6);
    }
  }
  return { ok: 错误.length === 0, errors: 错误, 场景: 副本 };
}

/** 单个连续参数的逆 CDF，用于 Copula 边缘。 */
function 参数边缘PPF(p, u) {
  const 保护 = Math.min(Math.max(u, 1e-15), 1 - 1e-15);
  if (p.distribution === 参数分布类型.均匀) {
    return p.lower + (p.upper - p.lower) * 保护;
  }
  if (p.distribution === 参数分布类型.截断正态) {
    const a = Number.isFinite(p.lower) ? (p.lower - p.mean) / p.sd : -Infinity;
    const b = Number.isFinite(p.upper) ? (p.upper - p.mean) / p.sd : Infinity;
    const pa = 正态CDF(a);
    const pb = 正态CDF(b);
    const q = pa + 保护 * (pb - pa);
    return 钳制(
      p.mean + p.sd * 正态分位数(Math.min(Math.max(q, 1e-15), 1 - 1e-15)),
      p.lower,
      p.upper,
    );
  }
  if (p.distribution === 参数分布类型.Beta) {
    return p.lower + (p.upper - p.lower) * Beta分位数(保护, p.alpha, p.beta);
  }
  return p.fixed_value;
}

/**
 * 按高斯 Copula 抽取一组参数（含固定参数）。
 * 相关矩阵的维数等于非固定参数数量；固定参数不参与相关结构。
 */
export function 相关结构抽样(设计, rand) {
  const 非固定 = 设计.parameters.filter((p) => p.distribution !== 参数分布类型.固定);
  const marginals = 非固定.map((p) => ({
    name: 参数键(p),
    ppf: (u) => 参数边缘PPF(p, u),
  }));
  const 结果 = 高斯Copula抽样(rand, marginals, 设计.correlation.matrix);
  if (!结果.ok) return { ok: false, errors: 结果.errors, values: [] };
  const 映射 = new Map(结果.values.map((v) => [v.name, v.value]));
  const values = 设计.parameters.map((p) => ({
    actor_id: p.actor_id,
    scope: p.scope,
    name: p.name,
    value: p.distribution === 参数分布类型.固定
      ? p.fixed_value
      : 映射.get(参数键(p)),
  }));
  return { ok: true, errors: [], values };
}

function 逆变换抽样(rand, p, u) {
  if (p.distribution === 参数分布类型.固定) return p.fixed_value;
  if (p.distribution === 参数分布类型.均匀) {
    return p.lower + (p.upper - p.lower) * Math.min(Math.max(u, 0), 1 - Number.EPSILON);
  }
  if (p.distribution === 参数分布类型.截断正态) {
    const a = Number.isFinite(p.lower) ? (p.lower - p.mean) / p.sd : -Infinity;
    const b = Number.isFinite(p.upper) ? (p.upper - p.mean) / p.sd : Infinity;
    const pa = 正态CDF(a);
    const pb = 正态CDF(b);
    const q = pa + u * (pb - pa);
    return 钳制(p.mean + p.sd * 正态分位数(Math.min(Math.max(q, 1e-15), 1 - 1e-15)), p.lower, p.upper);
  }
  if (p.distribution === 参数分布类型.Beta) {
    const b = Beta分位数(Math.min(Math.max(u, 1e-15), 1 - 1e-15), p.alpha, p.beta);
    return p.lower + (p.upper - p.lower) * b;
  }
  return 按分布抽样(rand, p);
}

function 拉丁超立方(设计, n, rand) {
  const 行 = Array.from({ length: n }, () => []);
  const 警告 = [];
  for (const p of 设计.parameters) {
    const 层 = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i -= 1) {
      const j = Math.floor(rand() * (i + 1));
      [层[i], 层[j]] = [层[j], 层[i]];
    }
    for (let i = 0; i < n; i += 1) {
      const u = (层[i] + rand()) / n;
      const 值 = 逆变换抽样(rand, p, u);
      行[i].push({
        actor_id: p.actor_id,
        scope: p.scope,
        name: p.name,
        value: 值,
      });
    }
    if (p.distribution === 参数分布类型.Beta) {
      警告.push(`${参数键(p)} 的 LHS 使用独立随机 Beta 抽样，不是分层逆变换`);
    }
  }
  return { rows: 行, warnings: 警告 };
}

/**
 * 创建参数采样器。返回 { 下一组, 全部, 策略, 警告 }。
 * 随机模式逐次抽样；LHS 预先构造矩阵；联合分布按权重抽取情景。
 */
export function 创建参数采样器(设计, n, 种子) {
  const rand = 创建模型随机数(种子, 'parameter');
  const 警告 = [];
  let 已抽 = 0;
  let 矩阵 = null;

  if (设计.joint_distribution) {
    const 情景 = 设计.joint_distribution.scenarios;
    const 权重 = 情景.map((s) => s.weight);
    return {
      策略: 设计.sampling_strategy,
      警告,
      下一组() {
        let 累计 = 0;
        const u = rand();
        let 选中 = 情景.length - 1;
        const 总和 = 权重.reduce((a, b) => a + b, 0);
        for (let i = 0; i < 情景.length; i += 1) {
          累计 += 权重[i] / 总和;
          if (u < 累计) { 选中 = i; break; }
        }
        已抽 += 1;
        return {
          scenario_id: 情景[选中].scenario_id,
          label: 情景[选中].label,
          values: 情景[选中].values.map((v) => ({ ...v })),
        };
      },
      全部() {
        const 列表 = [];
        while (已抽 < n) 列表.push(this.下一组());
        return 列表;
      },
    };
  }

  if (设计.correlation) {
    return {
      策略: 设计.sampling_strategy,
      警告,
      下一组() {
        const 结果 = 相关结构抽样(设计, rand);
        已抽 += 1;
        return { values: 结果.values, errors: 结果.errors };
      },
      全部() {
        const 列表 = [];
        while (已抽 < n) 列表.push(this.下一组());
        return 列表;
      },
    };
  }

  if (设计.sampling_strategy === 抽样策略.拉丁超立方) {
    const 结果 = 拉丁超立方(设计, n, rand);
    矩阵 = 结果.rows;
    警告.push(...结果.warnings);
  }

  return {
    策略: 设计.sampling_strategy,
    警告,
    下一组() {
      if (矩阵) {
        const row = 矩阵[已抽] || 矩阵[矩阵.length - 1];
        已抽 += 1;
        return { values: row.map((v) => ({ ...v })) };
      }
      const values = 设计.parameters.map((p) => ({
        actor_id: p.actor_id,
        scope: p.scope,
        name: p.name,
        value: 按分布抽样(rand, p),
      }));
      已抽 += 1;
      return { values };
    },
    全部() {
      const 列表 = [];
      while (已抽 < n) 列表.push(this.下一组());
      return 列表;
    },
  };
}

/** 固定设计：所有参数固定在场景当前值。 */
export function 构建固定设计(场景, 参数列表 = null, 描述 = 'All parameters fixed at scenario values.') {
  const 参数源 = (参数列表 || 默认参数清单(场景)).map((p) => {
    const 规范 = 规范参数({ ...p, distribution: 参数分布类型.固定 }, 场景);
    return { ...规范, fixed_value: 读取参数值(场景, 规范), distribution: 参数分布类型.固定 };
  });
  return 规范化设计({
    description: 描述,
    sampling_strategy: 抽样策略.独立随机,
    parameters: 参数源,
  }, 场景);
}

/** 均匀设计：指定参数在 [lower, upper] 上独立均匀。 */
export function 构建均匀设计(场景, 参数列表 = null, 选项 = {}) {
  const 参数源 = (参数列表 || 默认参数清单(场景)).map((p) => {
    const scope = p.scope === 'scenario' ? 'scenario' : 'actor';
    const 定义 = (scope === 'scenario' ? 默认场景参数 : 默认行为体参数)
      .find((x) => x.name === p.name);
    return {
      ...p,
      scope,
      distribution: 参数分布类型.均匀,
      lower: p.lower ?? 定义?.lower ?? 0,
      upper: p.upper ?? 定义?.upper ?? 1,
      fixed_value: 读取参数值(场景, p),
    };
  });
  return 规范化设计({
    description: 选项.description || 'Independent uniform parameter uncertainty.',
    sampling_strategy: 选项.sampling_strategy || 抽样策略.独立随机,
    independence_assumption: 选项.independence_assumption || 独立性声明.显式独立,
    independence_rationale: 选项.independence_rationale || 'Researcher-declared independence; see documentation.',
    parameters: 参数源,
  }, 场景);
}

/**
 * 截断正态设计：每个参数给 mean/sd 与边界。
 * 参数列表项可包含 mean、sd；缺省 mean 取当前值，sd 必须显式给出。
 */
export function 构建截断正态设计(场景, 参数列表, 选项 = {}) {
  const 参数源 = 参数列表.map((p) => {
    const 当前 = 读取参数值(场景, p);
    return {
      ...p,
      distribution: 参数分布类型.截断正态,
      mean: 有限数(p.mean) ?? 有限数(当前),
      sd: 有限数(p.sd),
      fixed_value: 当前,
    };
  });
  return 规范化设计({
    description: 选项.description || 'Independent truncated-normal parameter uncertainty.',
    sampling_strategy: 选项.sampling_strategy || 抽样策略.独立随机,
    independence_assumption: 选项.independence_assumption || 独立性声明.显式独立,
    independence_rationale: 选项.independence_rationale || 'Researcher-declared independence; see documentation.',
    parameters: 参数源,
  }, 场景);
}

/**
 * 旧版抖动到截断正态设计的近似映射。
 * 旧实现：正态抽样后硬截断，会在边界产生点质量；新设计不是逐位等价。
 */
export function 构建Legacy抖动设计(场景, 抖动) {
  const 幅度 = 钳制(抖动, 0, 0.4);
  const 参数列表 = 默认参数清单(场景).map((p) => ({
    ...p,
    distribution: 参数分布类型.截断正态,
    mean: 读取参数值(场景, p),
    sd: p.name === '能力' ? 幅度 * 0.5 : p.name === '立场' ? 幅度 * 30 : 幅度,
  }));
  return 规范化设计({
    description:
      'Approximation of the legacy jitter implementation using truncated normals. Not bit-identical to the legacy clamp-after-normal draw.',
    sampling_strategy: 抽样策略.独立随机,
    independence_assumption: 独立性声明.显式独立,
    independence_rationale:
      'Legacy implementation drew each actor parameter independently; this is an explicit approximation, not a theoretical claim.',
    parameters: 参数列表,
  }, 场景);
}

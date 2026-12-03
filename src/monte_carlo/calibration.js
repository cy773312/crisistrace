/**
 * 经验校准框架（纯函数）
 *
 * 研究者在配置中显式提供经验目标（summary statistics 及其不确定性），
 * 以及有界的参数空间；本模块只在给定模型、损失函数、边界和评价预算内
 * 搜索能匹配这些目标的参数值。
 *
 * 关键边界：
 * - 目标必须由研究者提供，模块不会自动生成目标。
 * - 校准不是因果识别；匹配目标不证明因果机制。
 * - 合成模型的参数恢复只验证软件行为，不是经验验证。
 * - 搜索是随机 / 坐标下降的有限预算搜索，不保证全局最优。
 *
 * 当前实现只接受点值目标（value + tolerance）。目标不确定性通过容差表示，
 * 不做概率化后验推断。
 */

import { 钳制 } from '../logic/rng.js';
import { 创建模型随机数 } from '../logic/rngFactory.js';
import {
  规范基础种子,
  模拟种子步长,
  参数种子步长,
} from './seeds.js';

export const 校准schema = 'crisistrace-calibration/v1';

export const 校准方法 = Object.freeze({
  随机搜索: 'random_search',
  坐标搜索: 'coordinate_search',
  两者: 'both',
});

export const 校准解释边界 = Object.freeze([
  '经验目标必须由研究者显式提供；本模块不会自动生成、推断或补全目标。',
  '校准是在给定模型、损失函数、容差和参数边界内匹配汇总统计量，不是因果识别。',
  '合成模型上的参数恢复只说明软件在此设定下可运行，不构成经验验证。',
  '参数估计条件于模型结构、目标权重、容差与边界；更换任一项都可能改变结果。',
  '随机搜索与有界坐标下降不保证全局最优。',
  '目标容差表示研究者可接受的不确定性范围，不是目标本身的概率分布。',
]);

const 默认预算 = 2000;
const 默认种子 = 20261030;
const 默认重复种子数 = 1;
const 默认目标容差 = 0.05;
const 默认参数容差 = 0.02;
const 历史行上限 = 200;
const 相对误差分母下限 = 1e-9;
const 边界判定容差 = 1e-6;
const 最小损失改进 = 1e-15;

const 目标提示 = 'Targets are empirical inputs supplied by the researcher; the system does not generate or infer targets.';
const 因果提示 = 'Calibration is not causal identification; matching target values does not establish a causal mechanism.';
const 合成提示 = 'Synthetic model recovery is not empirical validation.';

function 有限数值(值) {
  if (值 === null || 值 === undefined || typeof 值 === 'boolean') return null;
  if (typeof 值 === 'string' && 值.trim() === '') return null;
  const n = Number(值);
  return Number.isFinite(n) ? n : null;
}

function 取正整数(值, 默认值, 名称, errors) {
  if (值 === undefined || 值 === null) return 默认值;
  const n = 有限数值(值);
  if (n === null || !Number.isInteger(n) || n <= 0) {
    errors.push(`${名称} must be a positive integer`);
    return 默认值;
  }
  return n;
}

function 取非负容差(值, 默认值, 名称, errors) {
  if (值 === undefined || 值 === null) return 默认值;
  const n = 有限数值(值);
  if (n === null || n < 0) {
    errors.push(`${名称} must be a finite non-negative number`);
    return 默认值;
  }
  return n;
}

function 取正容差(值, 默认值, 名称, errors) {
  if (值 === undefined || 值 === null) return 默认值;
  const n = 有限数值(值);
  if (n === null || n <= 0) {
    errors.push(`${名称} must be a finite positive number`);
    return 默认值;
  }
  return n;
}

function 验证参数(parameters, errors) {
  if (!Array.isArray(parameters) || parameters.length === 0) {
    errors.push('at least one parameter with finite bounds is required');
    return [];
  }
  const 结果 = [];
  const 键集合 = new Set();
  parameters.forEach((p, i) => {
    if (!p || typeof p !== 'object') {
      errors.push(`parameter ${i} must be an object`);
      return;
    }
    const key = typeof p.key === 'string' ? p.key.trim() : '';
    if (!key) {
      errors.push(`parameter ${i} is missing a non-empty key`);
      return;
    }
    if (键集合.has(key)) errors.push(`duplicate parameter key: ${key}`);
    键集合.add(key);
    const lower = 有限数值(p.lower);
    const upper = 有限数值(p.upper);
    if (lower === null || upper === null) {
      errors.push(`parameter "${key}" requires finite lower and upper bounds`);
      return;
    }
    if (!(lower < upper)) {
      errors.push(`parameter "${key}" requires lower < upper`);
      return;
    }
    let initial = null;
    if (p.initial !== undefined && p.initial !== null) {
      initial = 有限数值(p.initial);
      if (initial === null) {
        errors.push(`parameter "${key}" has a non-finite initial value`);
      } else if (initial < lower || initial > upper) {
        errors.push(`parameter "${key}" initial value is outside [lower, upper]`);
      }
    }
    结果.push({
      key,
      label: typeof p.label === 'string' && p.label.trim() ? p.label.trim() : key,
      lower,
      upper,
      initial,
    });
  });
  return 结果;
}

function 验证目标(targets, 全局容差, errors) {
  if (!Array.isArray(targets) || targets.length === 0) {
    errors.push('empirical targets must be supplied by the researcher; the system does not generate targets automatically');
    return [];
  }
  const 结果 = [];
  const 名称集合 = new Set();
  targets.forEach((t, i) => {
    if (!t || typeof t !== 'object') {
      errors.push(`target ${i} must be an object`);
      return;
    }
    const name = typeof t.name === 'string' ? t.name.trim() : '';
    if (!name) {
      errors.push(`target ${i} is missing a non-empty name`);
      return;
    }
    if (名称集合.has(name)) errors.push(`duplicate target name: ${name}`);
    名称集合.add(name);
    const value = 有限数值(t.value);
    if (value === null) {
      errors.push(`target "${name}" requires a finite value`);
      return;
    }
    let weight = 1;
    if (t.weight !== undefined && t.weight !== null) {
      const w = 有限数值(t.weight);
      if (w === null || w <= 0) {
        errors.push(`target "${name}" weight must be a finite positive number`);
      } else {
        weight = w;
      }
    }
    let tolerance = 全局容差;
    if (t.tolerance !== undefined && t.tolerance !== null) {
      const tol = 有限数值(t.tolerance);
      if (tol === null || tol < 0) {
        errors.push(`target "${name}" tolerance must be a finite non-negative number`);
      } else {
        tolerance = tol;
      }
    }
    结果.push({
      name,
      value,
      weight,
      tolerance,
      source: 'researcher_supplied',
    });
  });
  return 结果;
}

function 提取指标(输出) {
  if (!输出 || typeof 输出 !== 'object') return null;
  if (输出.metrics && typeof 输出.metrics === 'object') return 输出.metrics;
  return 输出;
}

function 压缩历史(rows, 上限) {
  if (rows.length <= 上限) return rows;
  const 索引 = new Set();
  const 基础数量 = Math.max(1, 上限 - 1);
  for (let i = 0; i < 基础数量; i += 1) {
    索引.add(Math.round((i * (rows.length - 1)) / Math.max(基础数量 - 1, 1)));
  }
  let 最佳索引 = 0;
  rows.forEach((r, i) => {
    if (r.loss === null) return;
    if (rows[最佳索引].loss === null || r.loss < rows[最佳索引].loss) 最佳索引 = i;
  });
  索引.add(最佳索引);
  return [...索引].sort((a, b) => a - b).map((i) => rows[i]);
}

function 去重警告(列表) {
  const 集合 = new Set();
  const 结果 = [];
  for (const w of 列表) {
    if (!w || 集合.has(w)) continue;
    集合.add(w);
    结果.push(w);
  }
  return 结果;
}

/**
 * 运行一次经验校准。
 *
 * @param {Object} 配置
 * @param {Array<{key:string,label?:string,lower:number,upper:number,initial?:number}>} 配置.parameters
 * @param {(values: Array<{key:string,value:number}>, seed:number) => (Object|{metrics:Object})} 配置.simulate
 * @param {Array<{name:string,value:number,weight?:number,tolerance?:number}>} 配置.targets
 * @param {'random_search'|'coordinate_search'|'both'} [配置.method]
 * @param {number} [配置.budget]
 * @param {number} [配置.seed]
 * @param {number} [配置.seedsPerCandidate]
 * @param {number} [配置.targetTolerance]
 * @param {number} [配置.parameterTolerance]
 * @returns {Object}
 */
export function 运行校准(配置 = {}) {
  const warnings = [目标提示, 因果提示, 合成提示];
  const errors = [];

  if (!配置 || typeof 配置 !== 'object' || Array.isArray(配置)) {
    return {
      ok: false,
      schema: 校准schema,
      errors: ['configuration must be an object'],
      warnings,
      boundary: [...校准解释边界],
    };
  }

  const 全局目标容差 = 取非负容差(配置.targetTolerance, 默认目标容差, 'targetTolerance', errors);
  const 参数容差 = 取正容差(配置.parameterTolerance, 默认参数容差, 'parameterTolerance', errors);
  const 总预算 = 取正整数(配置.budget, 默认预算, 'budget', errors);
  const 重复种子数 = 取正整数(配置.seedsPerCandidate, 默认重复种子数, 'seedsPerCandidate', errors);

  let 种子输入 = 默认种子;
  if (配置.seed !== undefined && 配置.seed !== null) {
    const n = 有限数值(配置.seed);
    if (n === null || !Number.isInteger(n)) {
      errors.push('seed must be a finite integer');
    } else {
      种子输入 = n;
    }
  }

  const 方法 = 配置.method === undefined || 配置.method === null
    ? 校准方法.两者
    : 配置.method;
  if (!Object.values(校准方法).includes(方法)) {
    errors.push(`method must be one of: ${Object.values(校准方法).join(', ')}`);
  }

  const 参数表 = 验证参数(配置.parameters, errors);
  const 目标表 = 验证目标(配置.targets, 全局目标容差, errors);

  if (typeof 配置.simulate !== 'function') {
    errors.push('simulate must be a function');
  }

  if (errors.length) {
    return {
      ok: false,
      schema: 校准schema,
      errors,
      warnings,
      boundary: [...校准解释边界],
    };
  }

  const 基础种子 = 规范基础种子(种子输入);
  const 状态 = {
    已用: 0,
    历史: [],
    最佳: null,
    警告: [],
  };

  function 记录警告(文本) {
    状态.警告.push(文本);
  }

  function 实际值(归一化向量) {
    return 参数表.map((p, i) => ({
      key: p.key,
      value: p.lower + 归一化向量[i] * (p.upper - p.lower),
    }));
  }

  function 评估候选(归一化向量) {
    if (状态.已用 >= 总预算) return null;
    const 评估序号 = 状态.已用;
    状态.已用 += 1;

    const 值 = 实际值(归一化向量);
    const 种子列表 = [];
    for (let k = 0; k < 重复种子数; k += 1) {
      种子列表.push(基础种子 + 评估序号 * 模拟种子步长 + k * 参数种子步长);
    }

    const 每次指标 = [];
    let 有效 = true;
    for (const 单种子 of 种子列表) {
      let 输出;
      try {
        输出 = 配置.simulate(值.map((v) => ({ ...v })), 单种子);
      } catch (error) {
        有效 = false;
        记录警告(`simulate threw for seed ${单种子}: ${error && error.message ? error.message : String(error)}`);
        break;
      }
      const 指标 = 提取指标(输出);
      if (!指标 || typeof 指标 !== 'object') {
        有效 = false;
        记录警告('simulate did not return an object of metrics');
        break;
      }
      每次指标.push(指标);
    }

    let 平均指标 = {};
    if (有效 && 每次指标.length === 种子列表.length) {
      const 指标名 = new Set();
      每次指标.forEach((m) => Object.keys(m).forEach((k) => 指标名.add(k)));
      for (const name of 指标名) {
        const 数值 = 每次指标.map((m) => 有限数值(m[name]));
        if (数值.some((v) => v === null)) {
          有效 = false;
          记录警告(`simulate returned a missing or non-finite metric: ${name}`);
          break;
        }
        平均指标[name] = 数值.reduce((a, b) => a + b, 0) / 数值.length;
      }
      if (!有效) 平均指标 = {};
    } else {
      有效 = false;
    }

    const residuals = 目标表.map((t) => {
      const sim = 有效 ? 平均指标[t.name] : null;
      if (!Number.isFinite(sim)) {
        return {
          name: t.name,
          target: t.value,
          simulated: null,
          relative_error: null,
          squared_error: null,
          weight: t.weight,
          tolerance: t.tolerance,
          within_tolerance: false,
        };
      }
      // 零目标不能使用 1e-9 作为相对误差分母，否则任何有限误差都远超容差。
      const 分母 = Math.max(
        Math.abs(t.value),
        Math.abs(Number(t.tolerance) || 0),
        相对误差分母下限,
      );
      const 相对误差 = (sim - t.value) / 分母;
      return {
        name: t.name,
        target: t.value,
        simulated: sim,
        relative_error: 相对误差,
        squared_error: 相对误差 * 相对误差,
        weight: t.weight,
        tolerance: t.tolerance,
        within_tolerance: Math.abs(相对误差) <= t.tolerance,
      };
    });

    if (有效 && residuals.some((r) => r.simulated === null)) {
      有效 = false;
      记录警告('one or more empirical targets are missing from simulate output');
    }

    const loss = 有效
      ? residuals.reduce((acc, r) => acc + r.weight * r.squared_error, 0)
      : null;

    const 结果 = {
      values: 值,
      normalized: 归一化向量.slice(),
      metrics: 平均指标,
      loss,
      residuals,
      seeds: 种子列表,
      iteration: 状态.已用,
    };

    if (loss !== null && (状态.最佳 === null || loss < 状态.最佳.loss)) {
      状态.最佳 = 结果;
    }

    状态.历史.push({
      iteration: 结果.iteration,
      loss,
      bestLoss: 状态.最佳 ? 状态.最佳.loss : null,
      values: 值,
      metrics: 平均指标,
      seeds: 种子列表,
    });

    return 结果;
  }

  function 生成拉丁超立方(维度数, 样本数, rand) {
    const 行 = Array.from({ length: 样本数 }, () => new Array(维度数));
    for (let j = 0; j < 维度数; j += 1) {
      const 层 = Array.from({ length: 样本数 }, (_, i) => i);
      for (let i = 样本数 - 1; i > 0; i -= 1) {
        const k = Math.floor(rand() * (i + 1));
        const 临时 = 层[i];
        层[i] = 层[k];
        层[k] = 临时;
      }
      for (let i = 0; i < 样本数; i += 1) {
        行[i][j] = 钳制((层[i] + rand()) / 样本数, 0, 1);
      }
    }
    return 行;
  }

  function 运行随机搜索(预算数) {
    const 可用 = Math.max(0, Math.min(预算数, 总预算 - 状态.已用));
    if (可用 <= 0) return;
    const rand = 创建模型随机数(基础种子 + 2000003, 'calibration');
    const 点集 = 生成拉丁超立方(参数表.length, 可用, rand);
    for (const 点 of 点集) {
      if (状态.已用 >= 总预算) break;
      if (!评估候选(点)) break;
    }
  }

  function 运行坐标搜索(起始向量) {
    let 当前向量 = 起始向量
      ? 起始向量.slice()
      : 参数表.map((p) => (p.initial !== null
        ? (p.initial - p.lower) / (p.upper - p.lower)
        : 0.5));
    let 当前结果 = 评估候选(当前向量);
    if (!当前结果) return;

    const 已满足容差 = () => 当前结果.loss !== null
      && 当前结果.residuals.every((r) => r.within_tolerance);

    let 步长 = 0.25;
    while (状态.已用 < 总预算 && 步长 >= 参数容差 && !已满足容差()) {
      let 本轮改进 = false;
      for (let j = 0; j < 参数表.length && 状态.已用 < 总预算; j += 1) {
        // 有界线搜索：沿单个坐标反复走，直到两个方向都不再改进。
        let 坐标改进 = true;
        while (坐标改进 && 状态.已用 < 总预算) {
          坐标改进 = false;
          for (const 方向 of [1, -1]) {
            if (状态.已用 >= 总预算) break;
            const 试 = 当前向量.slice();
            试[j] = 钳制(试[j] + 方向 * 步长, 0, 1);
            if (Math.abs(试[j] - 当前向量[j]) < 1e-12) continue;
            const 结果 = 评估候选(试);
            if (!结果) break;
            if (结果.loss !== null
              && (当前结果.loss === null || 结果.loss < 当前结果.loss - 最小损失改进)) {
              当前向量 = 结果.normalized.slice();
              当前结果 = 结果;
              坐标改进 = true;
              本轮改进 = true;
              break;
            }
          }
        }
        if (已满足容差()) break;
      }
      if (!本轮改进) 步长 *= 0.5;
    }
  }

  if (方法 === 校准方法.随机搜索) {
    运行随机搜索(总预算);
  } else if (方法 === 校准方法.坐标搜索) {
    运行坐标搜索(null);
  } else {
    const 随机预算 = Math.floor(总预算 / 2);
    if (随机预算 > 0) 运行随机搜索(随机预算);
    运行坐标搜索(状态.最佳 ? 状态.最佳.normalized : null);
  }

  if (!状态.最佳) {
    return {
      ok: false,
      schema: 校准schema,
      errors: ['no candidate produced finite metrics; calibration cannot report a best point'],
      warnings: 去重警告([...warnings, ...状态.警告]),
      boundary: [...校准解释边界],
    };
  }

  const 最佳 = 状态.最佳;
  const 结果警告 = [...warnings, ...状态.警告];

  if (目标表.length < 3) {
    结果警告.push('Fewer than three empirical targets were supplied; the calibration is weakly constrained.');
  }

  const 有限损失 = 状态.历史.map((r) => r.loss).filter((v) => v !== null);
  if (有限损失.length >= 2) {
    const 最小 = Math.min(...有限损失);
    const 最大 = Math.max(...有限损失);
    if (最大 > 0 && (最大 - 最小) / Math.max(最大, 相对误差分母下限) < 1e-6) {
      结果警告.push('Loss surface is flat or nearly flat across evaluated candidates; the parameters are weakly identified.');
    }
  }

  for (const v of 最佳.values) {
    const p = 参数表.find((x) => x.key === v.key);
    if (!p) continue;
    const 归一化 = (v.value - p.lower) / (p.upper - p.lower);
    if (归一化 <= 边界判定容差) {
      结果警告.push(`Parameter "${p.key}" is at its lower bound; the estimate may be boundary-constrained.`);
    } else if (归一化 >= 1 - 边界判定容差) {
      结果警告.push(`Parameter "${p.key}" is at its upper bound; the estimate may be boundary-constrained.`);
    }
  }

  if (最佳.residuals.some((r) => !r.within_tolerance)) {
    结果警告.push('The best candidate did not satisfy all target tolerances within the evaluation budget.');
  }

  if (状态.已用 >= 总预算) {
    结果警告.push('Evaluation budget was exhausted before convergence.');
  }

  return {
    ok: true,
    schema: 校准schema,
    status: 'COMPLETED',
    method: 方法,
    budget: 总预算,
    usedEvaluations: 状态.已用,
    seed: 基础种子,
    seedsPerCandidate: 重复种子数,
    best: {
      values: 最佳.values,
      metrics: 最佳.metrics,
      loss: 最佳.loss,
      residuals: 最佳.residuals,
      seeds: 最佳.seeds,
      iteration: 最佳.iteration,
    },
    history: 压缩历史(状态.历史, 历史行上限),
    targets: 目标表,
    warnings: 去重警告(结果警告),
    boundary: [...校准解释边界],
  };
}

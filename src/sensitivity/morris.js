/**
 * Morris 筛选（纯函数）
 *
 * 用 r 条轨迹、每条 k+1 次模型运行，计算每个参数的基本效应（EE）。
 * 每条轨迹内所有评估共用同一模拟种子（共同随机数），以降低模型内部
 * 随机性对 EE 的污染。Morris 是筛选，不是方差分解。
 */

import { 钳制, 取整 } from '../logic/rng.js';
import { 创建模型随机数 } from '../logic/rngFactory.js';
import { 运行推演 } from '../logic/simulation.js';
import { 莫里斯schema, 解释边界 } from '../monte_carlo/constants.js';
import {
  验证设计,
  应用参数值,
} from '../monte_carlo/design.js';
import {
  正态CDF,
  正态分位数,
} from '../monte_carlo/distributions.js';
import { 规范基础种子, 参数种子 } from '../monte_carlo/seeds.js';
import { 描述统计 } from '../monte_carlo/statistics.js';

const 指标名 = {
  final_tension: '最终紧张度',
  peak_tension: '峰值紧张度',
  escalation: '冲突升级指示（0/1）',
};

function 取单次指标(记录, 指标) {
  if (指标 === 'escalation') return 记录?.结局?.标签 === '冲突升级' ? 1 : 0;
  if (指标 === 'peak_tension') return Number(记录?.结局?.峰值紧张度);
  return Number(记录?.结局?.最终紧张度);
}

/** 把概率空间归一值映射到声明分布的实际值。 */
function 归一值到实际值(p, u) {
  if (p.distribution === 'fixed') return p.fixed_value;
  if (p.distribution === 'uniform') {
    return p.lower + u * (p.upper - p.lower);
  }
  if (p.distribution === 'truncated_normal') {
    const a = Number.isFinite(p.lower) ? (p.lower - p.mean) / p.sd : -Infinity;
    const b = Number.isFinite(p.upper) ? (p.upper - p.mean) / p.sd : Infinity;
    const pa = 正态CDF(a);
    const pb = 正态CDF(b);
    const q = pa + u * (pb - pa);
    return 钳制(
      p.mean + p.sd * 正态分位数(Math.min(Math.max(q, 1e-15), 1 - 1e-15)),
      p.lower,
      p.upper,
    );
  }
  return p.fixed_value;
}

function 评估(场景, 全部参数, 归一值, 指标, 模型选项, 模拟种子) {
  let j = 0;
  const 值 = 全部参数.map((p) => {
    if (p.distribution === 'fixed') {
      return { actor_id: p.actor_id, scope: p.scope, name: p.name, value: p.fixed_value };
    }
    const u = 归一值[j];
    j += 1;
    return {
      actor_id: p.actor_id,
      scope: p.scope,
      name: p.name,
      value: 归一值到实际值(p, u),
    };
  });
  const 应用 = 应用参数值(场景, 值);
  if (!应用.ok) return { ok: false, errors: 应用.errors };
  const 记录 = 运行推演(应用.场景, {
    ...模型选项,
    种子: 模拟种子,
    追踪: false,
  });
  return {
    ok: true,
    值,
    指标值: 取单次指标(记录, 指标),
    结局: 记录.结局.标签,
  };
}

/**
 * 运行 Morris 筛选。
 * @param {Object} 场景
 * @param {Object} 设计输入 抽样设计；非固定参数必须有有限边界
 * @param {Object} 选项 { 轨迹数, 水平数, delta, 指标, 种子, ...模型选项 }
 */
export function 运行Morris筛选(场景, 设计输入, 选项 = {}) {
  const 验证 = 验证设计(设计输入, 场景);
  if (!验证.ok) {
    return {
      ok: false,
      schema: 莫里斯schema,
      errors: 验证.errors,
      warnings: 验证.warnings,
      summary: [],
      boundary: 解释边界,
    };
  }
  const 设计 = 验证.design;
  if (设计.joint_distribution || 设计.correlation) {
    return {
      ok: false,
      schema: 莫里斯schema,
      errors: ['Morris 筛选要求输入参数独立；联合分布或相关结构设计不适用。'],
      warnings: [],
      summary: [],
      boundary: 解释边界,
    };
  }
  const 全部参数 = 设计.parameters;
  const 参数列表 = 全部参数.filter((p) => p.distribution !== 'fixed');
  if (!参数列表.length) {
    return {
      ok: false,
      schema: 莫里斯schema,
      errors: ['没有非固定参数；Morris 筛选没有可分析对象。'],
      warnings: [],
      summary: [],
      boundary: 解释边界,
    };
  }
  const 不支持的分布 = 参数列表.filter(
    (p) => !['uniform', 'truncated_normal'].includes(p.distribution),
  );
  if (不支持的分布.length) {
    return {
      ok: false,
      schema: 莫里斯schema,
      errors: [
        `Morris 当前只支持 uniform / truncated_normal 的逆变换；不支持：${不支持的分布.map((p) => `${p.name}:${p.distribution}`).join(', ')}。`,
      ],
      warnings: [],
      summary: [],
      boundary: 解释边界,
    };
  }
  for (const p of 参数列表) {
    if (!(p.upper > p.lower) || !Number.isFinite(p.lower) || !Number.isFinite(p.upper)) {
      return {
        ok: false,
        schema: 莫里斯schema,
        errors: [`参数 ${p.name} 需要有限边界；Morris 在概率空间工作。`],
        warnings: [],
        summary: [],
        boundary: 解释边界,
      };
    }
  }
  const 轨迹数 = Math.max(3, Math.min(50, Math.round(Number(选项.轨迹数) || 10)));
  const 水平数 = Math.max(2, Math.min(10, Math.round(Number(选项.水平数) || 4)));
  const 网格步长 = 1 / (水平数 - 1);
  const delta原始 = Number.isFinite(Number(选项.delta))
    ? Math.min(1, Math.max(网格步长, Number(选项.delta)))
    : 水平数 / (2 * (水平数 - 1));
  const delta = Math.min(1, Math.max(网格步长, Math.round(delta原始 / 网格步长) * 网格步长));
  const delta量化警告 = Math.abs(delta - delta原始) > 1e-9
    ? [`delta 已量化到 ${水平数} 水平网格：${delta原始} → ${delta}`]
    : [];
  const 指标 = 指标名[选项.指标] ? 选项.指标 : 'final_tension';
  const 基础种子 = 规范基础种子(选项.种子);
  const 模型选项 = {
    最大回合: 选项.最大回合,
    温度: 选项.温度,
    学习率: 选项.学习率,
    初始紧张度: 选项.初始紧张度,
    初始合作度: 选项.初始合作度,
    信息模式: 选项.信息模式,
    信念更新模式: 选项.信念更新模式,
    信任模式: 选项.信任模式,
    结局阈值: 选项.结局阈值,
  };
  for (const p of 全部参数) {
    if (p.scope === 'scenario') delete 模型选项[p.name];
  }
  const k = 参数列表.length;
  const 轨迹 = [];
  const EE = 参数列表.map(() => []);

  for (let t = 0; t < 轨迹数; t += 1) {
    const rand = 创建模型随机数(参数种子(基础种子, t), 'sensitivity');
    const 模拟种子 = 基础种子 + t * 7919;
    const 方向 = [];
    const 基准 = [];
    for (let j = 0; j < k; j += 1) {
      const dir = rand() < 0.5 ? -1 : 1;
      方向.push(dir);
      if (dir > 0) {
        const 最大层 = Math.floor((1 - delta) / 网格步长 + 1e-9);
        const 层 = Math.floor(rand() * (最大层 + 1));
        基准.push(钳制(层 * 网格步长, 0, 1));
      } else {
        const 最小层 = Math.ceil(delta / 网格步长 - 1e-9);
        const 最大层 = 水平数 - 1;
        const 层 = 最小层 + Math.floor(rand() * (最大层 - 最小层 + 1));
        基准.push(钳制(层 * 网格步长, 0, 1));
      }
    }
    const 顺序 = Array.from({ length: k }, (_, i) => i);
    for (let i = k - 1; i > 0; i -= 1) {
      const j = Math.floor(rand() * (i + 1));
      [顺序[i], 顺序[j]] = [顺序[j], 顺序[i]];
    }

    let x = [...基准];
    let 当前 = 评估(场景, 全部参数, x, 指标, 模型选项, 模拟种子);
    if (!当前.ok) {
      return {
        ok: false,
        schema: 莫里斯schema,
        errors: 当前.errors,
        warnings: [],
        summary: [],
        boundary: 解释边界,
      };
    }
    const 步骤 = [{
      step: 0,
      parameter: null,
      normalized_value: [...x],
      actual_values: 当前.值,
      metric: 当前.指标值,
      outcome: 当前.结局,
    }];
    for (const j of 顺序) {
      const 下一步 = [...x];
      下一步[j] = 钳制(
        Math.round((x[j] + 方向[j] * delta) / 网格步长) * 网格步长,
        0,
        1,
      );
      const 下一个 = 评估(场景, 全部参数, 下一步, 指标, 模型选项, 模拟种子);
      if (!下一个.ok) {
        return {
          ok: false,
          schema: 莫里斯schema,
          errors: 下一个.errors,
          warnings: [],
          summary: [],
          boundary: 解释边界,
        };
      }
      const ee = 方向[j] * (下一个.指标值 - 当前.指标值) / delta;
      EE[j].push(ee);
      步骤.push({
        step: 步骤.length,
        parameter: `${参数列表[j].scope === 'scenario' ? 'scenario' : 'actor'}:${参数列表[j].actor_id || ''}:${参数列表[j].name}`,
        direction: 方向[j],
        normalized_value: [...下一步],
        actual_values: 下一个.值,
        metric: 下一个.指标值,
        elementary_effect: ee,
        outcome: 下一个.结局,
      });
      x = 下一步;
      当前 = 下一个;
    }
    轨迹.push({ trajectory: t + 1, simulation_seed: 模拟种子, steps: 步骤 });
  }

  const summary = 参数列表.map((p, j) => {
    const ee = EE[j];
    const 统计 = 描述统计(ee);
    const 有效EE = ee.filter((v) => Number.isFinite(v));
    const muStar = 有效EE.length
      ? 有效EE.reduce((a, b) => a + Math.abs(b), 0) / 有效EE.length
      : null;
    return {
      key: `${p.scope === 'scenario' ? 'scenario' : 'actor'}:${p.actor_id || ''}:${p.name}`,
      actor_id: p.actor_id,
      scope: p.scope,
      name: p.name,
      n: 统计.n,
      mu: 统计.mean,
      mu_star: muStar,
      sigma: 统计.sd,
      min: 统计.min,
      max: 统计.max,
      elementary_effects: ee.map((v) => 取整(v, 6)),
    };
  }).sort((a, b) => (b.mu_star ?? 0) - (a.mu_star ?? 0));
  summary.forEach((r, i) => { r.rank = i + 1; });

  return {
    ok: true,
    schema: 莫里斯schema,
    design: 设计,
    k,
    trajectories: 轨迹数,
    levels: 水平数,
    delta,
    input_space: 'probability',
    metric: 指标,
    metric_label: 指标名[指标],
    cost: 轨迹数 * (k + 1),
    trajectory_details: 轨迹,
    summary,
    warnings: [
      ...验证.warnings,
      ...delta量化警告,
      'Morris 在概率空间工作：归一化步长通过声明分布的逆 CDF 映射到实际值；mu_star 是“每单位概率”的筛选指标，不是原始参数单位的斜率。',
      '固定参数按其 fixed_value 应用；只有非固定参数参与基本效应计算。',
      'Morris 是筛选，不是方差分解；mu_star 不是 Sobol 主效应指数。',
      '每条轨迹内所有评估共用同一模拟种子；这降低模型内部随机性，但不消除它。',
      ...(指标 === 'escalation'
        ? ['二值结局的基本效应是 0/1 差异除以 delta；解释时应谨慎。']
        : []),
      ...(设计.sampling_strategy === 'lhs'
        ? ['Morris 使用自己的轨迹设计，忽略抽样设计中的 LHS 设置。']
        : []),
      ...(轨迹数 < 5 ? ['轨迹数少于 5；sigma 对非线性/交互的诊断不稳定。'] : []),
      ...(参数列表.some((p) => p.distribution === 'truncated_normal')
        ? ['存在截断正态参数；Morris 的概率空间步长在原始参数单位上不是等距的。']
        : []),
    ],
    boundary: 解释边界,
  };
}

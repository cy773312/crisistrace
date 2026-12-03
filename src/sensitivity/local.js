/**
 * 单因素局部敏感性（纯函数）
 *
 * 基准和每个变体都使用固定参数设计，并共用同一组模拟种子。
 * 只改变一个参数的一个方向；其他参数固定在基准值。
 * 这是局部、单因素分析，不是全局变量重要性。
 */

import { 钳制, 取整 } from '../logic/rng.js';
import {
  局部敏感性schema,
  指标类型,
  指标说明,
  解释边界,
} from '../monte_carlo/constants.js';
import {
  规范化设计,
  默认参数清单,
  读取参数值,
  验证设计,
} from '../monte_carlo/design.js';
import { 运行参数蒙特卡洛 } from '../monte_carlo/run.js';
import { 规范基础种子 } from '../monte_carlo/seeds.js';
import { 描述统计 } from '../monte_carlo/statistics.js';

function 键(p) {
  return `${p.scope === 'scenario' ? 'scenario' : 'actor'}:${p.actor_id || ''}:${p.name}`;
}

function 取指标(统计, 指标) {
  if (!统计) return null;
  if (指标 === 指标类型.模拟升级频率) return 统计.模拟升级频率?.proportion ?? null;
  if (指标 === 指标类型.平均最终紧张度) return 统计.最终紧张度?.mean ?? null;
  if (指标 === 指标类型.平均峰值紧张度) return 统计.峰值紧张度?.mean ?? null;
  if (指标 === 指标类型.平均回合数) return 统计.回合数?.mean ?? null;
  if (指标 === 指标类型.中位最终紧张度) return 统计.中位最终紧张度?.median ?? null;
  return null;
}

function 单次指标(模拟, 指标) {
  if (!模拟) return null;
  if (指标 === 指标类型.模拟升级频率) return 模拟.结局 === '冲突升级' ? 1 : 0;
  if (指标 === 指标类型.平均最终紧张度) return 模拟.最终紧张度;
  if (指标 === 指标类型.平均峰值紧张度) return 模拟.峰值紧张度;
  if (指标 === 指标类型.平均回合数) return 模拟.回合数;
  if (指标 === 指标类型.中位最终紧张度) return 模拟.最终紧张度;
  return null;
}

function 配对差统计(基准运行, 变体运行, 指标) {
  const 基准 = 基准运行?.simulations || [];
  const 变体 = 变体运行?.simulations || [];
  const n = Math.min(基准.length, 变体.length);
  const 差值 = [];
  for (let i = 0; i < n; i += 1) {
    const a = 单次指标(基准[i], 指标);
    const b = 单次指标(变体[i], 指标);
    if (Number.isFinite(a) && Number.isFinite(b)) 差值.push(b - a);
  }
  return 描述统计(差值);
}

/**
 * 运行局部敏感性。
 * @param {Object} 场景
 * @param {Object} 选项 {
 *   参数列表, 扰动幅度: { mode: 'range_fraction'|'absolute', value },
 *   指标, 次数, 种子, bootstrap_iterations
 * }
 */
export function 运行局部敏感性(场景, 选项 = {}) {
  const 参数列表 = (Array.isArray(选项.参数列表) && 选项.参数列表.length
    ? 选项.参数列表
    : 默认参数清单(场景)).map((p, i) => ({
    ...p,
    key: 键(p) || `p-${i}`,
  }));
  const 幅度 = 选项.扰动幅度 || { mode: 'range_fraction', value: 0.1 };
  const 指标 = Object.values(指标类型).includes(选项.指标)
    ? 选项.指标
    : 指标类型.平均最终紧张度;
  const 次数 = Math.max(10, Math.min(5000, Math.round(Number(选项.次数) || 100)));
  const 种子 = 规范基础种子(选项.种子);

  const 基准参数 = 参数列表.map((p) => ({
    ...p,
    distribution: 'fixed',
    fixed_value: 读取参数值(场景, p),
  }));
  const 基准验证 = 验证设计({ parameters: 基准参数 }, 场景);
  if (!基准验证.ok) {
    return {
      ok: false,
      schema: 局部敏感性schema,
      errors: 基准验证.errors,
      warnings: 基准验证.warnings,
      rows: [],
      boundary: 解释边界,
    };
  }
  const 基准运行 = 运行参数蒙特卡洛(场景, 基准验证.design, {
    次数,
    种子,
    保留轨迹: false,
    bootstrap_iterations: 选项.bootstrap_iterations,
  });
  const 基准值 = 取指标(基准运行.statistics, 指标);

  const rows = [];
  const 警告 = [];
  for (const p of 参数列表) {
    const 当前 = 读取参数值(场景, p);
    const 下界 = p.lower;
    const 上界 = p.upper;
    if (!Number.isFinite(当前) || !(上界 > 下界)) {
      警告.push(`${p.name} 缺少有效边界，跳过`);
      continue;
    }
    const 步长 = 幅度.mode === 'absolute'
      ? Number(幅度.value)
      : Number(幅度.value) * (上界 - 下界);
    if (!Number.isFinite(步长) || 步长 <= 0) {
      警告.push(`${p.name} 的扰动幅度无效，跳过`);
      continue;
    }
    for (const 方向 of [1, -1]) {
      const 目标 = 钳制(当前 + 方向 * 步长, 下界, 上界);
      const 实际变化 = 目标 - 当前;
      if (Math.abs(实际变化) < 1e-12) {
        警告.push(`${p.name} 在${方向 > 0 ? '上' : '下'}边界，实际变化为 0，跳过`);
        continue;
      }
      const 变体参数 = 基准参数.map((x) => (
        x.key === p.key ? { ...x, fixed_value: 目标 } : { ...x }
      ));
      const 变体验证 = 验证设计({ parameters: 变体参数 }, 场景);
      if (!变体验证.ok) {
        警告.push(`${p.name} 的变体设计无效：${变体验证.errors.join('; ')}`);
        continue;
      }
      const 变体运行 = 运行参数蒙特卡洛(场景, 变体验证.design, {
        次数,
        种子,
        保留轨迹: false,
      });
      const 变体值 = 取指标(变体运行.statistics, 指标);
      const 配对 = 配对差统计(基准运行, 变体运行, 指标);
      const 中位指标 = 指标 === 指标类型.中位最终紧张度;
      const 变化 = 基准值 !== null && 变体值 !== null
        ? (中位指标 ? 变体值 - 基准值 : (配对.mean ?? (变体值 - 基准值)))
        : null;
      const 标准化变化 = 实际变化 / (上界 - 下界);
      const 标准化效应 = 变化 !== null && Math.abs(标准化变化) > 1e-12
        ? 变化 / 标准化变化
        : null;
      let 标准化效应区间 = null;
      if (!中位指标 && 标准化效应 !== null && 配对.mean_ci95 && Math.abs(标准化变化) > 1e-12) {
        const a = 配对.mean_ci95.下限 / 标准化变化;
        const b = 配对.mean_ci95.上限 / 标准化变化;
        标准化效应区间 = { 下限: Math.min(a, b), 上限: Math.max(a, b) };
      }
      rows.push({
        key: p.key,
        actor_id: p.actor_id,
        scope: p.scope,
        name: p.name,
        baseline_value: 当前,
        lower: 下界,
        upper: 上界,
        perturbed_value: 取整(目标, 6),
        actual_delta: 取整(实际变化, 6),
        standardized_delta: 取整(标准化变化, 6),
        metric: 指标,
        baseline_metric: 基准值,
        variant_metric: 变体值,
        metric_delta: 变化,
        metric_delta_source: 中位指标 ? 'headline_median_difference' : 'paired_mean_difference',
        paired_difference: {
          n: 配对.n,
          mean: 配对.mean,
          sd: 配对.sd,
          standard_error: 配对.standard_error,
          ci95: 配对.mean_ci95,
        },
        standardized_effect: 标准化效应,
        standardized_effect_ci95: 标准化效应区间,
        direction: 方向,
      });
    }
  }

  rows.sort((a, b) => {
    const ax = Math.abs(a.standardized_effect ?? 0);
    const bx = Math.abs(b.standardized_effect ?? 0);
    return bx - ax;
  });
  rows.forEach((r, i) => { r.rank = i + 1; });

  return {
    ok: Boolean(基准运行.ok && rows.length),
    schema: 局部敏感性schema,
    指标,
    指标说明: 指标说明[指标],
    基准: {
      metric: 基准值,
      次数,
      种子,
      design_id: 基准验证.design.design_id,
    },
    扰动幅度: 幅度,
    rows,
    warnings: [
      ...警告,
      ...(基准运行.warnings || []),
      '这是局部、单因素分析；排名依赖基准值、扰动幅度和参数尺度，不是全局变量重要性。',
      '标准化的“每单位范围效应”只用于同尺度比较，不是方差贡献。',
    ],
    boundary: 解释边界,
  };
}

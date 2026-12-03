/**
 * 多次配对实验（纯函数）
 *
 * 对每个重复使用同一随机种子运行基线和分支，形成配对差值。
 * 报告的是模型内差值分布；区间只描述指定种子安排下的重复变异，
 * 不是现实因果效应的置信区间。配对相关性用于检查共同随机数是否真的
 * 让两次运行共享随机输入，但不证明方差一定下降。
 */

import { 规范化随机流模式 } from '../logic/randomStreams.js';
import { 配对schema, 解释边界 } from './constants.js';
import { t临界值95 } from '../monte_carlo/statistics.js';
import { 运行基准 } from './baseline.js';
import { 运行分支 } from './branch.js';
import { 比较运行 } from './compare.js';

const 默认种子 = 20261030;
const 默认重复 = 20;
const 默认步长 = 104729;

function 有限数(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function 规范种子(值) {
  if (值 === undefined || 值 === null || (typeof 值 === 'string' && 值.trim() === '')) {
    return 默认种子;
  }
  return Math.trunc(有限数(值, 默认种子));
}

function 统计(values) {
  const 有效 = values.filter((v) => Number.isFinite(v));
  const n = 有效.length;
  if (!n) {
    return { n: 0, mean: null, median: null, sd: null, min: null, max: null, q25: null, q75: null, ci95: null };
  }
  const 排序 = [...有效].sort((a, b) => a - b);
  const mean = 有效.reduce((a, b) => a + b, 0) / n;
  const variance = n > 1
    ? 有效.reduce((acc, x) => acc + (x - mean) ** 2, 0) / (n - 1)
    : null;
  const sd = variance === null ? null : Math.sqrt(variance);
  const 分位 = (p) => {
    if (n === 1) return 排序[0];
    const 位置 = (n - 1) * p;
    const 低 = Math.floor(位置);
    const 高 = Math.ceil(位置);
    const 权重 = 位置 - 低;
    return 排序[低] * (1 - 权重) + 排序[高] * 权重;
  };
  return {
    n,
    mean,
    median: 分位(0.5),
    sd,
    min: 排序[0],
    max: 排序[n - 1],
    q25: 分位(0.25),
    q75: 分位(0.75),
    ci95: n > 1 && sd !== null
      ? (() => {
          const t = t临界值95(n - 1) ?? 1.96;
          return { 下限: mean - t * sd / Math.sqrt(n), 上限: mean + t * sd / Math.sqrt(n) };
        })()
      : null,
  };
}

function 相关(xs, ys) {
  const 对 = xs.map((x, i) => [x, ys[i]]).filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y));
  const n = 对.length;
  if (n < 2) return { r: null, n };
  const mx = 对.reduce((a, [x]) => a + x, 0) / n;
  const my = 对.reduce((a, [, y]) => a + y, 0) / n;
  let 分子 = 0;
  let 分母x = 0;
  let 分母y = 0;
  for (const [x, y] of 对) {
    分子 += (x - mx) * (y - my);
    分母x += (x - mx) ** 2;
    分母y += (y - my) ** 2;
  }
  if (分母x === 0 || 分母y === 0) return { r: null, n };
  return { r: 分子 / Math.sqrt(分母x * 分母y), n };
}

function 差值(指标, key) {
  if (!指标) return null;
  if (key === '行动差异比例') return 指标.行动差异?.差异比例 ?? null;
  if (key === '最终信任平均绝对差') return 指标.最终信任平均绝对差 ?? null;
  if (key === '最终威胁信念平均绝对差') return 指标.最终威胁信念平均绝对差 ?? null;
  const 项 = 指标[key];
  return 项 && typeof 项 === 'object' ? 项.差值 ?? null : null;
}

function 汇总配对(pairs) {
  const 可比较 = pairs.filter((p) => p.comparable && p.指标);
  const 键 = [
    ['最终紧张度', '最终紧张度差值'],
    ['峰值紧张度', '峰值紧张度差值'],
    ['回合数', '回合数差值'],
    ['平均攻击性', '平均攻击性差值'],
    ['升级回合比例', '升级回合比例差值'],
    ['行动差异比例', '行动差异比例'],
    ['最终信任平均绝对差', '最终信任平均绝对差'],
    ['最终威胁信念平均绝对差', '最终威胁信念平均绝对差'],
  ];
  const 差值统计 = {};
  for (const [key, 标签] of 键) {
    差值统计[标签] = 统计(可比较.map((p) => 差值(p.指标, key)));
  }

  const 结局变化 = { 变化数: 0, 未变化数: 0, 比例: null, 转换矩阵: {} };
  for (const p of 可比较) {
    const 结局 = p.指标?.结局类型;
    if (!结局) continue;
    const 变化 = Boolean(结局.是否变化);
    if (变化) 结局变化.变化数 += 1;
    else 结局变化.未变化数 += 1;
    const 键名 = `${结局.基线} -> ${结局.分支}`;
    结局变化.转换矩阵[键名] = (结局.转换矩阵?.[键名] || 0) + 1;
  }
  const 结局总数 = 结局变化.变化数 + 结局变化.未变化数;
  结局变化.比例 = 结局总数 ? 结局变化.变化数 / 结局总数 : null;

  const 基线紧张度 = 可比较.map((p) => p.指标?.最终紧张度?.基线 ?? null);
  const 分支紧张度 = 可比较.map((p) => p.指标?.最终紧张度?.分支 ?? null);
  const 配对相关 = 相关(基线紧张度, 分支紧张度);

  return {
    配对数: pairs.length,
    可比较数: 可比较.length,
    阻断数: pairs.length - 可比较.length,
    差值统计,
    结局变化,
    随机性控制: {
      配对相关性: 配对相关,
      说明: '正相关表示基线与分支在相同种子下共享随机输入；这是共同随机数的实现检查，不证明方差必然下降。',
    },
    区间说明:
      'ci95 是均值差的 t 近似区间：mean ± t_{0.975,n−1}·s/√n（n<30 时使用 t 临界值，大样本近似 1.96）。它描述的是指定种子安排下模型内重复的变异，假设重复之间可交换；它不是现实世界因果效应的置信区间，也不是对历史反事实的抽样。',
  };
}

/**
 * 运行多次配对实验。
 * @param {Object} 场景
 * @param {Object} 干预模板 不含 baseline_run_id 或含占位值；每次由基线补全
 * @param {Object} 选项 { 次数, 种子, 种子步长, 随机流模式, 保留示例 }
 */
export function 运行配对实验(场景, 干预模板, 选项 = {}) {
  const 次数 = Math.max(2, Math.min(200, Math.round(有限数(选项.次数, 默认重复))));
  const 基础种子 = 规范种子(选项.种子);
  const 步长 = Math.max(1, Math.trunc(有限数(选项.种子步长, 默认步长)));
  const 随机流模式 = 规范化随机流模式(选项.随机流模式);
  const 保留示例 = 选项.保留示例 !== false;

  const pairs = [];
  let 示例 = null;

  for (let i = 0; i < 次数; i += 1) {
    const 种子 = 基础种子 + i * 步长;
    const 基线 = 运行基准(场景, {
      ...选项,
      种子,
      随机流模式,
    });
    const 干预 = {
      ...干预模板,
      baseline_run_id: 基线.baseline_run_id,
    };
    const 干预回合 = Number(干预.intervention_round);
    if (干预.intervention_type !== 'INITIAL_PARAMETER'
      && Number.isFinite(干预回合)
      && 干预回合 > 基线.record.回合.length) {
      pairs.push({
        序号: i + 1,
        种子,
        baseline_run_id: 基线.baseline_run_id,
        branch_run_id: null,
        status: 'baseline_too_short',
        comparable: false,
        指标: null,
        首个分歧: null,
        警告: [`基线在第 ${基线.record.回合.length} 回合结束，早于干预回合 ${干预回合}`],
      });
      continue;
    }

    const 分支 = 运行分支(场景, 基线, 干预, { 随机流模式 });
    const 比较 = 比较运行(基线, 分支);
    pairs.push({
      序号: i + 1,
      种子,
      baseline_run_id: 基线.baseline_run_id,
      branch_run_id: 分支.branch_run_id,
      status: 比较.status,
      comparable: 比较.comparable,
      指标: 比较.指标,
      首个分歧: 比较.首个分歧,
      警告: [...(分支.warnings || []), ...(比较.警告 || [])],
    });
    if (保留示例 && i === 0) {
      示例 = { 基线, 分支, 比较 };
    }
  }

  const 汇总 = 汇总配对(pairs);
  const 警告 = [];
  if (汇总.阻断数 > 0) {
    警告.push(`${汇总.阻断数} 次配对被阻断；汇总只使用可比较的 ${汇总.可比较数} 次。`);
  }
  if (汇总.可比较数 < 10) {
    警告.push('可比较重复少于 10 次；区间和均值对个别路径敏感。');
  }
  if (汇总.可比较数 < 2) {
    警告.push('可比较重复少于 2 次；没有足够的重复估计区间。');
  }

  return {
    schema: 配对schema,
    场景id: 场景.id,
    种子: 基础种子,
    种子步长: 步长,
    次数,
    随机流模式,
    配对: pairs,
    汇总,
    示例,
    警告,
    解释边界,
  };
}

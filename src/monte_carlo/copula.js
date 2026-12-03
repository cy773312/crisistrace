/**
 * 高斯 Copula 抽样（确定性，显式随机数输入）
 *
 * 使用 Cholesky 分解把相关矩阵转换为下三角因子，先生成相关标准正态
 * 向量 z ~ N(0, Σ)，再经 u_i = Φ(z_i) 得到联合均匀变量，最后通过
 * 各边缘分布的分位数函数 ppf 映射为实际变量。
 *
 * 相关矩阵必须对称、对角为 1、元素在 [-1,1] 且正定。所有随机性都来自
 * 外部 rand()，因此同一 rand 流可完全复现。
 */

import { 正态 } from '../logic/rng.js';
import { 正态CDF } from './distributions.js';

const 对称容差 = 1e-9;
const 对角容差 = 1e-9;
const 边界容差 = 1e-9;
const 均匀保护 = 1e-12;

/** 生成 n×n 单位矩阵。 */
function 单位矩阵(n) {
  const 矩阵 = [];
  for (let i = 0; i < n; i += 1) {
    const 行 = new Array(n).fill(0);
    行[i] = 1;
    矩阵.push(行);
  }
  return 矩阵;
}

/**
 * Cholesky 分解：返回下三角 L，使 L·Lᵀ = matrix。
 * 失败时返回 {ok:false, L:null, errors}。
 */
export function Cholesky(matrix) {
  const 错误 = [];
  if (!Array.isArray(matrix) || matrix.length === 0) {
    return { ok: false, L: null, errors: ['相关矩阵必须是非空二维数组'] };
  }
  const n = matrix.length;
  const L = [];
  for (let i = 0; i < n; i += 1) {
    if (!Array.isArray(matrix[i]) || matrix[i].length !== n) {
      return { ok: false, L: null, errors: [`相关矩阵不是 ${n}×${n} 方阵`] };
    }
    L.push(new Array(n).fill(0));
  }

  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j <= i; j += 1) {
      let 累加 = Number(matrix[i][j]);
      if (!Number.isFinite(累加)) {
        return { ok: false, L: null, errors: [`相关矩阵第 ${i + 1} 行第 ${j + 1} 列不是有限数`] };
      }
      for (let k = 0; k < j; k += 1) {
        累加 -= L[i][k] * L[j][k];
      }
      if (i === j) {
        if (!(累加 > 0) || !Number.isFinite(累加)) {
          return {
            ok: false,
            L: null,
            errors: [`相关矩阵不是正定矩阵：第 ${i + 1} 个主元为 ${累加}`],
          };
        }
        L[i][j] = Math.sqrt(累加);
      } else {
        if (!(L[j][j] > 0) || !Number.isFinite(L[j][j])) {
          return { ok: false, L: null, errors: ['相关矩阵不是正定矩阵'] };
        }
        L[i][j] = 累加 / L[j][j];
      }
    }
  }
  return { ok: true, L, errors: 错误 };
}

/**
 * 校验相关矩阵。
 * labels 可选，用于维度一致性检查并让错误信息更易读。
 * 成功返回 {ok:true, errors:[], cholesky:L}。
 */
export function 校验相关矩阵(matrix, labels) {
  const 错误 = [];
  if (!Array.isArray(matrix) || matrix.length === 0) {
    return { ok: false, errors: ['相关矩阵必须是非空二维数组'], cholesky: null };
  }
  const n = matrix.length;
  if (labels !== undefined && labels !== null) {
    if (!Array.isArray(labels) || labels.length !== n) {
      错误.push('标签数量与相关矩阵维数不一致');
    }
  }
  for (let i = 0; i < n; i += 1) {
    if (!Array.isArray(matrix[i]) || matrix[i].length !== n) {
      错误.push(`相关矩阵第 ${i + 1} 行长度不是 ${n}`);
      continue;
    }
    for (let j = 0; j < n; j += 1) {
      const 值 = Number(matrix[i][j]);
      if (!Number.isFinite(值)) {
        错误.push(`相关矩阵第 ${i + 1} 行第 ${j + 1} 列不是有限数`);
        continue;
      }
      if (i === j) {
        if (Math.abs(值 - 1) > 对角容差) {
          错误.push(`相关矩阵对角元素应为 1：第 ${i + 1} 行为 ${值}`);
        }
      } else {
        if (Math.abs(值) > 1 + 边界容差) {
          错误.push(`相关系数超出 [-1,1]：第 ${i + 1} 行第 ${j + 1} 列为 ${值}`);
        }
        const 对称值 = Number(matrix[j]?.[i]);
        if (!Number.isFinite(对称值) || Math.abs(值 - 对称值) > 对称容差) {
          错误.push(`相关矩阵不对称：第 ${i + 1} 行第 ${j + 1} 列`);
        }
      }
    }
  }
  if (错误.length > 0) {
    return { ok: false, errors: 错误, cholesky: null };
  }
  const 分解 = Cholesky(matrix);
  if (!分解.ok) {
    return { ok: false, errors: 分解.errors, cholesky: null };
  }
  return { ok: true, errors: [], cholesky: 分解.L };
}

/**
 * 由标签和成对相关系数构建对称相关矩阵。
 * pairs 支持 {from, to, r}（from/to 可为标签或索引）。
 */
export function 构建相关矩阵(labels, pairs = []) {
  const 标签 = Array.isArray(labels) ? labels : [];
  const n = 标签.length;
  if (n === 0) return [];
  const 矩阵 = 单位矩阵(n);

  const 解析索引 = (引用) => {
    if (typeof 引用 === 'number' && Number.isInteger(引用)) return 引用;
    return 标签.indexOf(引用);
  };

  for (const 对 of pairs || []) {
    const i = 解析索引(对?.from ?? 对?.i);
    const j = 解析索引(对?.to ?? 对?.j);
    if (i < 0 || j < 0 || i >= n || j >= n) continue;
    const r = Number(对?.r);
    if (!Number.isFinite(r)) continue;
    const 值 = Math.min(1, Math.max(-1, r));
    矩阵[i][j] = 值;
    矩阵[j][i] = 值;
  }
  return 矩阵;
}

/** 统一的失败结果。 */
function 失败(errors) {
  return { ok: false, errors, values: [], uniforms: [] };
}

/**
 * 高斯 Copula 抽样。
 * @param {() => number} rand 均匀随机数发生器，输出 [0,1)
 * @param {Array<{name: string, ppf: (u:number)=>number, cdf?: Function}>} marginals
 * @param {number[][]} correlation k×k 相关矩阵
 * @returns {{ok:boolean, errors:string[], values:Array<{name:string, value:number}>, uniforms:number[]}}
 */
export function 高斯Copula抽样(rand, marginals, correlation) {
  if (typeof rand !== 'function') return 失败(['rand 必须是函数']);
  if (!Array.isArray(marginals) || marginals.length === 0) {
    return 失败(['边缘分布列表必须是非空数组']);
  }
  const k = marginals.length;
  const 错误 = [];
  for (let i = 0; i < k; i += 1) {
    const 边缘 = marginals[i];
    if (!边缘 || typeof 边缘 !== 'object') {
      错误.push(`第 ${i + 1} 个边缘分布不是对象`);
      continue;
    }
    if (typeof 边缘.ppf !== 'function') {
      错误.push(`第 ${i + 1} 个边缘分布缺少 ppf 函数`);
    }
  }
  if (!Array.isArray(correlation) || correlation.length !== k) {
    错误.push(`相关矩阵维数应与边缘分布数量 ${k} 一致`);
  }
  if (错误.length > 0) return 失败(错误);

  const 校验 = 校验相关矩阵(correlation, marginals.map((m) => m?.name));
  if (!校验.ok) return 失败(校验.errors);
  const L = 校验.cholesky;

  // k 个独立标准正态；正态() 使用 Box–Muller，每个消费两个均匀数。
  const 独立正态 = new Array(k);
  for (let i = 0; i < k; i += 1) {
    独立正态[i] = 正态(rand);
    if (!Number.isFinite(独立正态[i])) {
      return 失败([`第 ${i + 1} 个标准正态抽样不是有限数`]);
    }
  }

  // z = L · y ~ N(0, Σ)。
  const 相关正态 = new Array(k).fill(0);
  for (let i = 0; i < k; i += 1) {
    for (let j = 0; j <= i; j += 1) {
      相关正态[i] += L[i][j] * 独立正态[j];
    }
    if (!Number.isFinite(相关正态[i])) {
      return 失败([`第 ${i + 1} 个相关正态抽样不是有限数`]);
    }
  }

  // u_i = Φ(z_i)，并做极小保护避免 ppf 在 0/1 处返回无穷。
  const uniforms = 相关正态.map((z) => {
    const u = 正态CDF(z);
    return Math.min(Math.max(u, 均匀保护), 1 - 均匀保护);
  });

  const values = [];
  for (let i = 0; i < k; i += 1) {
    const 边缘 = marginals[i];
    let 值;
    try {
      值 = 边缘.ppf(uniforms[i]);
    } catch (异常) {
      return 失败([`第 ${i + 1} 个边缘分布 ppf 抛错：${异常?.message ?? 异常}`]);
    }
    if (!Number.isFinite(值)) {
      return 失败([`第 ${i + 1} 个边缘分布 ppf 返回非有限值`]);
    }
    values.push({ name: 边缘.name, value: 值 });
  }

  return { ok: true, errors: [], values, uniforms };
}

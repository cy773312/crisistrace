/**
 * 贝叶斯比较（纯函数）
 *
 * 复用了过程追踪工作台的似然比与证据权重算法，并扩展为
 * “多个竞争性解释在同一观察下的后验比较”。
 *
 * 所有先验与 P(E|H) 均由研究者手动输入；系统只做数学计算。
 */

/**
 * 两个解释之间的似然比 LR = P(E|H₁)/P(E|H₂)。
 * @returns {{lr:number|null, error:string|null}}
 */
export function 计算似然比(pEgivenH1, pEgivenH2) {
  if (typeof pEgivenH1 !== 'number' || typeof pEgivenH2 !== 'number' ||
      !Number.isFinite(pEgivenH1) || !Number.isFinite(pEgivenH2))
    return { lr: null, error: '概率值必须为有限数字' };
  if (pEgivenH1 < 0 || pEgivenH1 > 1 || pEgivenH2 < 0 || pEgivenH2 > 1)
    return { lr: null, error: 'P(E|H) 必须在 [0, 1] 区间' };
  if (pEgivenH2 === 0) {
    return pEgivenH1 === 0
      ? { lr: null, error: '两者均为 0，似然比无定义' }
      : { lr: Infinity, error: null };
  }
  return { lr: pEgivenH1 / pEgivenH2, error: null };
}

/**
 * 证据权重 WOE = 10·log₁₀(LR)，单位为分贝。
 * @returns {{woe:number|null, 强度:string, error:string|null}}
 */
export function 计算证据权重(似然比) {
  if (typeof 似然比 !== 'number' || Number.isNaN(似然比))
    return { woe: null, 强度: '无效', error: '似然比必须为有效数字' };
  if (似然比 < 0) return { woe: null, 强度: '无效', error: '似然比必须为非负数' };
  if (似然比 === 0) return { woe: -Infinity, 强度: '决定性反对', error: null };
  if (!Number.isFinite(似然比)) return { woe: Infinity, 强度: '决定性支持', error: null };

  const woe = 10 * Math.log10(似然比);
  let 强度;
  if (Math.abs(woe) < 3) 强度 = '中立';
  else if (Math.abs(woe) < 5) 强度 = '微弱';
  else if (Math.abs(woe) < 10) 强度 = '中等';
  else if (Math.abs(woe) < 20) 强度 = '强';
  else if (Math.abs(woe) < 30) 强度 = '很强';
  else 强度 = '决定性';
  if (woe < 0) 强度 = '反向' + 强度;
  return { woe, 强度, error: null };
}

/**
 * 多假说归一化后验：P(Hᵢ|E) ∝ P(Hᵢ)·P(E|Hᵢ)。
 * @param {Array<{id:string, 名称:string, 先验:number, pEgivenH:number}>} 假说列表
 */
export function 计算多假说后验(假说列表) {
  const 错误 = [];
  const 错误英 = [];
  const 列表 = Array.isArray(假说列表) ? 假说列表 : [];
  const 先验和容差 = 1e-6;
  const id集 = new Set();
  for (const h of 列表) {
    const id = String(h?.id ?? '').trim();
    if (!id) {
      错误.push('Each explanation must have a non-empty id.');
      错误英.push('Each explanation must have a non-empty id.');
    } else if (id集.has(id)) {
      错误.push(`Duplicate explanation id "${id}"; posteriors cannot be matched to rows.`);
      错误英.push(`Duplicate explanation id "${id}"; posteriors cannot be matched to rows.`);
    }
    id集.add(id);
  }
  let 归一化常数 = 0;
  let 先验和 = 0;

  for (const h of 列表) {
    const 先验 = Number(h.先验);
    const 似然 = Number(h.pEgivenH);
    if (!(先验 > 0 && 先验 < 1)) { 错误.push(`解释“${h.名称 || h.id}”的先验概率必须在 (0,1) 区间`); 错误英.push(`Explanation “${h.名称 || h.id}” must have a prior in (0,1)`); }
    else 先验和 += 先验;
    if (!(似然 >= 0 && 似然 <= 1)) { 错误.push(`解释“${h.名称 || h.id}”的 P(E|H) 必须在 [0,1] 区间`); 错误英.push(`Explanation “${h.名称 || h.id}” must have P(E|H) in [0,1]`); }
    if (先验 > 0 && 似然 >= 0) 归一化常数 += 先验 * 似然;
  }

  if (列表.length > 0 && Number.isFinite(先验和) && Math.abs(先验和 - 1) > 先验和容差) {
    错误.push(`竞争性解释的先验概率之和必须为 1；当前为 ${先验和.toFixed(6)}。`);
    错误英.push(`Rival priors must sum to 1; current sum is ${先验和.toFixed(6)}.`);
  }

  if (错误.length > 0) {
    return { 后验: {}, 归一化常数: null, 错误, 错误英, 先验和 };
  }
  if (归一化常数 <= 0) {
    return { 后验: {}, 归一化常数: 0, 错误: ['归一化常数为 0：所有解释下该观察的概率均为 0'], 错误英: ['Normalization constant is zero: the observation has probability zero under every explanation'], 先验和 };
  }

  const 后验 = {};
  for (const h of 列表) {
    后验[h.id] = (Number(h.先验) * Number(h.pEgivenH)) / 归一化常数;
  }
  return { 后验, 归一化常数, 错误: [], 错误英: [], 先验和 };
}

/**
 * 以第一个解释为参照，计算其余解释的相对似然比与证据权重。
 * 仅用于展示证据相对支持哪一方，不代替后验比较。
 */
export function 计算相对证据(假说列表) {
  const 列表 = Array.isArray(假说列表) ? 假说列表 : [];
  if (列表.length < 2) return { 相对: {}, 错误: ['至少需要两个解释才能计算相对似然比'] };

  const 参照 = 列表[0];
  const 相对 = {};
  const 错误 = [];
  for (const h of 列表) {
    if (h.id === 参照.id) {
      相对[h.id] = { lr: 1, woe: 0, 强度: '参照' };
      continue;
    }
    const { lr, error } = 计算似然比(Number(h.pEgivenH), Number(参照.pEgivenH));
    if (error) {
      错误.push(`${h.名称}: ${error}`);
      相对[h.id] = { lr: null, woe: null, 强度: '无效' };
      continue;
    }
    const { woe, 强度 } = 计算证据权重(lr);
    相对[h.id] = { lr, woe, 强度 };
  }
  return { 相对, 错误 };
}

/** 生成用于表格展示的完整对照数据。 */
export function 生成贝叶斯对照表(假说列表) {
  const 列表 = Array.isArray(假说列表) ? 假说列表 : [];
  const { 后验, 错误, 错误英, 先验和 } = 计算多假说后验(列表);
  const { 相对 } = 计算相对证据(列表);
  return {
    错误,
    错误英,
    先验和,
    行: 列表.map((h) => ({
      ...h,
      后验: 后验[h.id] ?? null,
      相对似然比: 相对[h.id]?.lr ?? null,
      证据强度: 相对[h.id]?.强度 ?? '—',
    })),
  };
}

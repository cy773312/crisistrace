/**
 * Van Evera 四类证据检验 —— 纯查表映射
 *
 * 研究者手动判断“确定性”和“独特性”，系统只做确定性映射，
 * 不推断证据含义，不判断假说是否成立。
 *
 * 依据：Van Evera (1997); Collier (2011); Beach & Pedersen (2019).
 */

export const 检验类型标签 = {
  straw: 'Straw-in-the-Wind',
  hoop: 'Hoop Test',
  smoking_gun: 'Smoking Gun',
  doubly_decisive: 'Doubly Decisive',
};

export const 检验类型顺序 = ['straw', 'hoop', 'smoking_gun', 'doubly_decisive'];

const 查找表 = {
  weak: {
    weak: 'straw',
    strong: 'smoking_gun',
  },
  strong: {
    weak: 'hoop',
    strong: 'doubly_decisive',
  },
};

/**
 * 根据研究者给出的确定性与独特性返回检验类型。
 * @param {'weak'|'strong'} 确定性
 * @param {'weak'|'strong'} 独特性
 * @returns {{类型:string|null, error:string|null}}
 */
export function 获取检验类型(确定性, 独特性) {
  if (!['weak', 'strong'].includes(确定性) || !['weak', 'strong'].includes(独特性)) {
    return { 类型: null, error: 'Certainty and uniqueness must each be "weak" or "strong".' };
  }
  return { 类型: 查找表[确定性][独特性], error: null };
}

const 推断表 = {
  straw: {
    pass: {
      对假说: 'Slightly supports the focal hypothesis; does not confirm it.',
      对竞争假说: 'Slightly weakens the rival hypothesis.',
    },
    fail: {
      对假说: 'Slightly weakens the focal hypothesis; does not eliminate it.',
      对竞争假说: 'Slightly strengthens the rival hypothesis.',
    },
  },
  hoop: {
    pass: {
      对假说: 'The focal hypothesis survives the hoop test; it is not confirmed.',
      对竞争假说: 'Passing a hoop test does not by itself weaken a rival; it only shows that the focal hypothesis survives a necessary condition.',
    },
    fail: {
      对假说: 'If the coding is accepted, the failed hoop test eliminates the focal hypothesis.',
      对竞争假说: 'A failed hoop test is consistent with a rival, but does not by itself establish it.',
    },
  },
  smoking_gun: {
    pass: {
      对假说: 'If the coding is accepted, the passed smoking-gun test strongly supports the focal hypothesis.',
      对竞争假说: 'A passed smoking-gun test is inconsistent with a rival that did not predict E.',
    },
    fail: {
      对假说: 'A failed smoking-gun test does not eliminate the focal hypothesis.',
      对竞争假说: 'The rival hypothesis remains possible.',
    },
  },
  doubly_decisive: {
    pass: {
      对假说: 'If the coding is accepted, the doubly decisive test would decisively support the focal hypothesis and exclude the coded rivals.',
      对竞争假说: 'If the coding is accepted, the coded rival is excluded.',
    },
    fail: {
      对假说: 'If the coding is accepted, the failed doubly decisive test eliminates the focal hypothesis.',
      对竞争假说: 'A failed doubly decisive test is consistent with the rival, but does not by itself establish it.',
    },
  },
};

const 未知推断 = {
  对假说: 'No deterministic inference is available for this test type.',
  对竞争假说: 'No deterministic inference is available for this test type.',
};

/**
 * 返回研究者编码的检验结果对假说/竞争假说的定性含义。
 * 这是 Van Evera 逻辑的确定性汇总，不是系统对现实的判断。
 */
export function 获取检验推断(类型, 检验结果) {
  return 推断表[类型]?.[检验结果] || 未知推断;
}

/**
 * 根据研究者已编码的检验计数生成总体定性摘要。
 * @param {Object<string,{pass:number,fail:number}>} 计数
 * @returns {string|null}
 */
export function 生成VanEvera推断(计数) {
  const c = 计数 || {};
  const 通过 = (t) => Number(c[t]?.pass) || 0;
  const 未通过 = (t) => Number(c[t]?.fail) || 0;
  const 总计 = (t) => 通过(t) + 未通过(t);

  const parts = [];

  if (未通过('hoop') > 0) {
    parts.push(
      `Hoop test failed ${未通过('hoop')}/${总计('hoop')} → if the coding is accepted, the focal hypothesis is eliminated.`,
    );
  } else if (通过('hoop') > 0) {
    parts.push(
      `Hoop test passed ${通过('hoop')}/${总计('hoop')} → the focal hypothesis survives, but is not confirmed.`,
    );
  }

  if (通过('smoking_gun') > 0) {
    parts.push(
      `Smoking-gun evidence passed ${通过('smoking_gun')}/${总计('smoking_gun')} → if the coding is accepted, strong support.`,
    );
  }

  if (通过('doubly_decisive') > 0) {
    parts.push(
      `Doubly decisive test passed ${通过('doubly_decisive')}/${总计('doubly_decisive')} → if the coding is accepted, decisive support and exclusion of the coded rivals.`,
    );
  }
  if (未通过('doubly_decisive') > 0) {
    parts.push(
      `Doubly decisive test failed ${未通过('doubly_decisive')}/${总计('doubly_decisive')} → if the coding is accepted, decisive elimination.`,
    );
  }

  if (通过('straw') > 0 && parts.length === 0) {
    parts.push(
      `Straw-in-the-wind evidence passed ${通过('straw')}/${总计('straw')} → slight support only.`,
    );
  }

  if (parts.length === 0) return null;

  const hasConfirm = 通过('smoking_gun') > 0 || 通过('doubly_decisive') > 0;
  const hasEliminated = 未通过('hoop') > 0 || 未通过('doubly_decisive') > 0;

  let overall;
  if (hasConfirm && !hasEliminated) {
    overall = 'Overall, if the codings are accepted, the coded tests would strongly support the focal hypothesis; the software does not independently confirm it.';
  } else if (hasEliminated) {
    overall = 'Overall, if the codings are accepted, the coded tests would eliminate or severely weaken the focal hypothesis.';
  } else {
    overall = 'Overall, the focal hypothesis survives the coded tests; this is not confirmation.';
  }

  return `Van Evera inference: ${parts.join(' ')} ${overall}`;
}

/** 统计证据列表中的检验类型与结果，供汇总使用。 */
export function 统计检验结果(证据列表) {
  const 计数 = {
    straw: { pass: 0, fail: 0 },
    hoop: { pass: 0, fail: 0 },
    smoking_gun: { pass: 0, fail: 0 },
    doubly_decisive: { pass: 0, fail: 0 },
  };
  for (const e of Array.isArray(证据列表) ? 证据列表 : []) {
    const 类型 = e?.检验类型;
    const 结果 = e?.检验结果;
    if (计数[类型] && (结果 === 'pass' || 结果 === 'fail')) {
      计数[类型][结果] += 1;
    }
  }
  return 计数;
}

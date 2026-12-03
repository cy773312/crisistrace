/**
 * 从推演日志中提取“候选机制链”并运行确定性诊断。
 *
 * 重要边界：提取结果只是对推演日志的结构化整理，不是对真实因果关系的证明。
 * 所有环节默认标记为“候选”，必须由研究者逐条确认后才能进入正式解释。
 */

import { 均值, 最大值, 取整 } from './rng.js';
import { 行动英, 结局英, 英文决策理由 } from '../i18n/en.js';

/** 找出对紧张度轨迹影响最大的回合，并保证升级峰值与转折点都被纳入。 */
function 选取关键回合(回合列表, 数量 = 3) {
  const 评分 = (回合列表 || []).map((t) => ({
    t,
    得分:
      Math.abs(t?.紧张度变化 ?? 0) +
      30 * (t?.攻击性?.最高 ?? 0) +
      12 * (t?.互动?.length ?? 0),
  }));
  if (!评分.length) return [];

  const 必选 = new Set();
  const 最大变化 = [...评分].sort(
    (a, b) => Math.abs(b.t?.紧张度变化 ?? 0) - Math.abs(a.t?.紧张度变化 ?? 0),
  )[0];
  const 最大攻击 = [...评分].sort(
    (a, b) => (b.t?.攻击性?.最高 ?? 0) - (a.t?.攻击性?.最高 ?? 0),
  )[0];
  if (最大变化) 必选.add(最大变化.t.回合);
  if (最大攻击) 必选.add(最大攻击.t.回合);

  const 结果 = 评分
    .filter((x) => 必选.has(x.t.回合))
    .map((x) => x.t)
    .slice(0, 数量);

  for (const x of [...评分].sort((a, b) => b.得分 - a.得分)) {
    if (结果.length >= 数量) break;
    if (!结果.some((t) => t.回合 === x.t.回合)) 结果.push(x.t);
  }
  return 结果.sort((a, b) => a.回合 - b.回合);
}

/** 识别整段推演中最突出的互动机制标签。 */
export function 识别机制标签(记录) {
  const 回合列表 = 记录?.回合 || [];
  if (!回合列表.length) return ['Not identified'];

  const 事件 = 回合列表.flatMap((t) => (t?.互动 || []).map((e) => e?.类型));
  const 计数 = (类型) => 事件.filter((x) => x === 类型).length;
  const 共振 = 计数('共振升级');
  const 斡旋 = 计数('第三方斡旋');
  const 克制 = 计数('共同克制');
  const 同步降级 = 计数('同步降级');
  const 攻击序列 = 回合列表.map((t) => t?.攻击性?.平均 ?? 0);
  const 首 = 均值(攻击序列.slice(0, 2));
  const 尾 = 均值(攻击序列.slice(-2));
  const 趋势 = 尾 - 首;
  const 首紧张 = 回合列表[0].紧张度;
  const 末紧张 = 回合列表[回合列表.length - 1].紧张度;
  const 初始紧张 = 记录?.结局?.初始紧张度 ?? 首紧张;
  const 峰值 = 记录?.结局?.峰值紧张度 ?? 首紧张;
  const 净降级 = 末紧张 < 初始紧张 - 5 || 峰值 - 末紧张 > 15;

  const 标签 = [];
  // 只使用轨迹中的可观察特征，不读取最终结局标签，避免从结局反向构造机制。
  if (共振 >= 2 || 趋势 > 0.12) {
    标签.push('Repeated mutual escalation');
  }
  if (斡旋 >= 1 && 趋势 <= 0.02) 标签.push('Mediator-associated de-escalation');
  if (克制 >= 2 && 趋势 <= 0.05) 标签.push('Joint restraint');
  if ((同步降级 >= 1 || 斡旋 >= 1 || 克制 >= 1) && 净降级) {
    标签.push('De-escalation pattern');
  }

  const 威胁上升 = (记录?.行为体终态 || []).some((终态) => {
    const 初始 = (记录?.初始状态 || []).find((a) => a.id === 终态?.id);
    if (!初始) return false;
    const 初始敌意 = 0.75 - 0.5 * 初始.初始信任;
    return (终态?.最终威胁信念 ?? 0) - 初始敌意 > 0.12;
  });
  if (威胁上升) 标签.push('Increasing hostility belief');

  if (记录?.干预) 标签.push('Researcher intervention');
  if (!标签.length) 标签.push('Limited interaction');
  return [...new Set(标签)];
}

/**
 * 从推演记录生成候选机制链。
 * @returns {{版本:string, 记录id:string, 机制标签:string[], 环节:Array, 说明:string}}
 */
export function 提取候选机制(记录, 场景) {
  const 回合列表 = 记录?.回合 || [];
  const 环节 = [];

  const 初始条件 = (场景?.initialConditions || []).join('；') || '（场景未填写初始条件）';
  环节.push({
    id: 'm-init',
    类型: '初始条件',
    类型英: 'Initial conditions',
    标题: '初始条件与行为体配置',
    标题英: 'Initial conditions and actor configuration',
    描述: `${初始条件}。共 ${场景?.行为体?.length || 0} 个行为体进入推演。`,
    描述英: `${初始条件}. ${场景?.行为体?.length || 0} actors entered the simulation.`,
    锚点: ['init'],
    确认: false,
  });

  const 关键回合 = 选取关键回合(回合列表, 3);
  for (const t of 关键回合) {
    const 主导 = [...(t?.动作 || [])].sort((a, b) => b.攻击性 - a.攻击性)[0];
    if (!主导) continue;
    const 变化 = t?.紧张度变化 ?? 0;
    const 方向 = 变化 >= 0 ? '上升' : '下降';
    环节.push({
      id: `m-turn-${t.回合}`,
      类型: '关键决策',
      类型英: 'Key decision',
      标题: `第 ${t.回合} 回合 · ${主导.名称}「${主导.行动标签}」${主导.干预 ? '（研究者强制）' : ''}`,
      标题英: `Round ${t.回合} · ${主导.名称} “${行动英(主导.行动)}”${主导.干预 ? ' (researcher-forced)' : ''}`,
      描述: `${主导.理由}${主导.干预 ? ' 该行动由研究者强制，用于反事实对照。' : ''} 本轮紧张度${方向} ${Math.abs(变化).toFixed(1)}，达到 ${t.紧张度}。`,
      描述英: `${英文决策理由(主导.分解, 主导.感知威胁)}${主导.干预 ? ' The action was forced by the researcher for counterfactual comparison.' : ''} Tension ${变化 >= 0 ? 'rose' : 'fell'} by ${Math.abs(变化).toFixed(1)} to ${t.紧张度}.`,
      锚点: [`turn-${t.回合}`, `turn-${t.回合}-${主导.行为体id}`],
      确认: false,
    });
  }

  const 机制标签 = 识别机制标签(记录);
  const 事件 = 回合列表.flatMap((t) =>
    (t?.互动 || []).map((e) => ({ ...e, 回合: t.回合 })),
  );
  const 共振 = 事件.filter((e) => e.类型 === '共振升级').length;
  const 斡旋 = 事件.filter((e) => e.类型 === '第三方斡旋').length;
  const 克制 = 事件.filter((e) => e.类型 === '共同克制').length;
  const 同步降级 = 事件.filter((e) => e.类型 === '同步降级').length;
  const 首紧张 = 回合列表[0]?.紧张度 ?? 0;
  const 末紧张 = 回合列表[回合列表.length - 1]?.紧张度 ?? 0;
  const 首攻击 = 均值(回合列表.slice(0, 2).map((t) => t?.攻击性?.平均 ?? 0));
  const 末攻击 = 均值(回合列表.slice(-2).map((t) => t?.攻击性?.平均 ?? 0));

  环节.push({
    id: 'm-interaction',
    类型: '互动机制',
    类型英: 'Interaction mechanism',
    标题: `互动模式：${机制标签.join(' / ')}`,
    标题英: `Interaction pattern: ${机制标签.join(' / ')}`,
    描述:
      `推演中出现 ${共振} 次共振升级、${斡旋} 次第三方斡旋、${克制} 次共同克制、` +
      `${同步降级} 次同步降级；平均行动强度由 ${首攻击.toFixed(2)} 变为 ${末攻击.toFixed(2)}，` +
      `紧张度由 ${首紧张} 变为 ${末紧张}。`,
    描述英:
      `The run contains ${共振} resonant escalations, ${斡旋} third-party mediations, ${克制} joint restraints, ` +
      `and ${同步降级} synchronized de-escalations. Mean action intensity changed from ${首攻击.toFixed(2)} to ${末攻击.toFixed(2)}; ` +
      `tension changed from ${首紧张} to ${末紧张}.`,
    锚点: [...new Set(事件.slice(0, 4).map((e) => `turn-${e.回合}`))],
    确认: false,
  });

  环节.push({
    id: 'm-outcome',
    类型: '结果',
    类型英: 'Outcome',
    标题: `结果：${记录?.结局?.标签 || '未判定'}`,
    标题英: `Outcome: ${记录?.结局?.标签 ? 结局英(记录.结局.标签) : 'Not classified'}`,
    描述:
      `${记录?.结局?.说明 || ''} 最终紧张度 ${记录?.结局?.最终紧张度 ?? '—'}，` +
      `峰值 ${记录?.结局?.峰值紧张度 ?? '—'}，关键转折在第 ${记录?.结局?.转折回合 ?? '—'} 回合。`,
    描述英:
      `Final tension ${记录?.结局?.最终紧张度 ?? '—'}, peak ${记录?.结局?.峰值紧张度 ?? '—'}, ` +
      `with the key turning point at round ${记录?.结局?.转折回合 ?? '—'}.`,
    锚点: ['outcome'],
    确认: false,
  });

  return {
    版本: '候选机制链',
    记录id: 记录?.记录id || '',
    机制标签,
    理论标签: [],
    环节,
    说明:
      '本机制链由推演日志规则性提取，呈现建模假设下事件如何连接。' +
      '每个环节先标为候选，研究者确认或改写后成为正式解释。',
    说明英:
      'This chain is extracted by deterministic rules from the simulation log and shows how events connect under the modeling assumptions. ' +
      'Every step starts as a candidate; only researcher confirmation or rewriting turns it into a formal interpretation.',
  };
}

/** 统计机制链确认进度。 */
export function 机制确认进度(机制) {
  const 环节 = 机制?.环节 || [];
  const 已确认 = 环节.filter((s) => s.确认).length;
  return { 已确认, 总数: 环节.length, 完成: 环节.length > 0 && 已确认 === 环节.length };
}

/**
 * 确定性诊断：只检查结构完整性与一致性，不判断机制是否成立。
 * @returns {Array<{id,类型,严重程度,描述,对象类型,对象id}>}
 */
export function 运行诊断({ 场景, 记录, 机制, 贝叶斯 } = {}) {
  const 提示 = [];
  const push = (id, 类型, 严重程度, 描述, 对象类型, 对象id) =>
    提示.push({ id, 类型, 严重程度, 描述, 对象类型, 对象id });

  if (!场景) {
    push('d-scenario', '完整性', '高', 'No conflict scenario selected', '场景', 'scenario');
    return 提示;
  }

  if (!场景.行为体 || 场景.行为体.length < 2)
    push('d-actors', '完整性', '高', 'Fewer than two actors; multi-agent interaction cannot be formed', '场景', 场景.id);
  if (!场景.question) push('d-question', '完整性', '中', 'Scenario has no research question', '场景', 场景.id);
  if (!场景.outcomeVariable) push('d-outcome-var', '完整性', '中', 'Scenario has no outcome variable', '场景', 场景.id);

  if (!记录) {
    push('d-nosim', '完整性', '高', 'No simulation has been run; mechanism chain and outcome have no basis', '推演', 'record');
  } else {
    if ((记录.回合 || []).length < 3)
      push('d-short', '完整性', '中', 'Fewer than three rounds; the evidential basis for the mechanism chain is weak', '推演', 记录.记录id);

    if (记录.结局?.标签 === '冲突升级' && 记录.结局?.最终紧张度 < 55)
      push('d-outcome-consistency', '一致性', '中', 'Outcome is “conflict escalation” but final tension is low; review the classification thresholds', '推演', 记录.记录id);

    if (场景.historical && 记录.结局?.标签 !== 场景.historical.outcome) {
      push(
        'd-history',
        '对照',
        '低',
        `Simulation outcome (${结局英(记录.结局?.标签)}) differs from the historical comparison (${结局英(场景.historical.outcome)}); this is normal in counterfactual work, but the parameter assumptions should be stated`,
        '推演',
        记录.记录id,
      );
    }
  }

  if (!机制) {
    push('d-nomechanism', '完整性', '高', 'Mechanism chain not extracted yet', '机制', 'mechanism');
  } else {
    const 环节 = 机制.环节 || [];
    const 未确认 = 环节.filter((s) => !s.确认).length;
    if (未确认 > 0)
      push('d-unconfirmed', '方法边界', '中', `${未确认} mechanism-chain steps remain unconfirmed by the researcher`, '机制', 'mechanism');
    for (const 步 of 环节) {
      if (!步.锚点 || 步.锚点.length === 0)
        push(`d-anchor-${步.id}`, '完整性', '中', `Mechanism step “${步.标题英 || 步.标题}” has no traceable anchor`, '机制环节', 步.id);
    }
    if (!环节.some((s) => s.类型 === '结果'))
      push('d-no-outcome-step', '完整性', '中', 'Mechanism chain has no outcome step', '机制', 'mechanism');
    if (!环节.some((s) => s.类型 === '互动机制'))
      push('d-no-interaction', '完整性', '中', 'Mechanism chain has no interaction-mechanism step', '机制', 'mechanism');
  }

  const 假说 = 贝叶斯?.假说 || [];
  if (假说.length < 2) {
    push('d-bayes-hyp', '完整性', '中', 'Fewer than two rival explanations; Bayesian comparison is not possible', '贝叶斯计算', 'bayes');
  } else {
    for (const h of 假说) {
      if (!(h.先验 > 0 && h.先验 < 1))
        push(`d-bayes-prior-${h.id}`, '完整性', '高', `Explanation “${h.名称}” has an invalid prior`, '贝叶斯计算', h.id);
      if (!(h.pEgivenH >= 0 && h.pEgivenH <= 1))
        push(`d-bayes-lik-${h.id}`, '完整性', '高', `Explanation “${h.名称}” lacks a valid P(E|H)`, '贝叶斯计算', h.id);
    }
  }

  return 提示;
}

export function 诊断摘要(提示列表) {
  const 列表 = 提示列表 || [];
  const 严重程度 = { 高: 0, 中: 0, 低: 0 };
  const 类型 = {};
  for (const d of 列表) {
    严重程度[d.严重程度] = (严重程度[d.严重程度] || 0) + 1;
    类型[d.类型] = (类型[d.类型] || 0) + 1;
  }
  return { 总计: 列表.length, 严重程度, 类型 };
}

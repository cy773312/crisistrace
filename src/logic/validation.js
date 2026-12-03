/**
 * 输入规范化与校验（纯函数）
 *
 * 目的：让 UI 在编辑过程中可以容忍空字符串、NaN 和越界数字，
 * 同时在“运行推演 / 导入记录 / 恢复会话”之前给出确定的校验结果。
 *
 * 规范化不会替研究者做学术判断，只保证数值与结构可用。
 */

import { 行动库 } from './agentModel.js';
import { 规范化信息模式 } from '../information/structure.js';
import { 规范化信念更新模式 } from '../beliefs/betaBelief.js';
import { 规范化信任更新模式 } from '../beliefs/trust.js';
import { 规范化结局阈值 } from '../dynamics/outcome.js';
import { 获取检验类型 } from './vanEvera.js';
import { 规范化机制审阅 as 规范机制审阅 } from '../mechanisms/review.js';

const 角色集合 = ['现状维护者', '修正主义者', '盟友', '调解者'];
const 行动键集合 = new Set(行动库.map((a) => a.key));
const 颜色池 = ['#5B8DEF', '#E0677A', '#E3B45C', '#6FB3A8', '#A78BFA', '#F08C5A', '#7ED0A0'];

export function 安全数值(值, 默认值, 最小 = -Infinity, 最大 = Infinity) {
  if (值 === '' || 值 === null || 值 === undefined) return 默认值;
  if (typeof 值 === 'string' && 值.trim() === '') return 默认值;
  const n = typeof 值 === 'number' ? 值 : Number(值);
  if (!Number.isFinite(n)) return 默认值;
  return Math.min(最大, Math.max(最小, n));
}

export function 安全整数(值, 默认值, 最小, 最大) {
  return Math.round(安全数值(值, 默认值, 最小, 最大));
}

export function 文本(值, 默认值 = '') {
  if (typeof 值 === 'string') return 值;
  if (值 === null || 值 === undefined) return 默认值;
  return String(值);
}

function 颜色(值, 序号) {
  return /^#[0-9a-f]{6}$/i.test(文本(值)) ? 值 : 颜色池[序号 % 颜色池.length];
}

function 规范化利益列表(列表) {
  if (!Array.isArray(列表)) return [];
  return 列表
    .filter((x) => x && typeof x === 'object')
    .map((x) => ({
      ...x,
      名称: 文本(x.名称, '未命名利益'),
      权重: 安全数值(x.权重, 0.2, 0, 1),
    }));
}

export function 规范化行为体(行为体, 序号 = 0) {
  const a = 行为体 && typeof 行为体 === 'object' ? 行为体 : {};
  return {
    ...a,
    id: 文本(a.id) || `actor-${序号 + 1}`,
    名称: 文本(a.名称),
    简称: 文本(a.简称),
    角色: 角色集合.includes(a.角色) ? a.角色 : '现状维护者',
    颜色: 颜色(a.颜色, 序号),
    能力: 安全数值(a.能力, 0.6, 0, 1),
    决心: 安全数值(a.决心, 0.65, 0, 1),
    风险容忍: 安全数值(a.风险容忍, 0.4, 0, 1),
    初始信任: 安全数值(a.初始信任, 0.4, 0, 1),
    立场: 安全数值(a.立场, 60, 0, 100),
    利益: 规范化利益列表(a.利益),
  };
}

export function 规范化场景(场景) {
  const s = 场景 && typeof 场景 === 'object' ? 场景 : {};
  const 行为体 = Array.isArray(s.行为体) ? s.行为体.map(规范化行为体) : [];
  const p = s.parameters && typeof s.parameters === 'object' ? s.parameters : {};
  const 名称 = 文本(s.name);
  const 历史 = s.historical && typeof s.historical === 'object'
    ? {
        ...s.historical,
        keyEvents: Array.isArray(s.historical.keyEvents) ? s.historical.keyEvents.map((x) => 文本(x)) : [],
        references: Array.isArray(s.historical.references) ? s.historical.references.map((x) => 文本(x)) : [],
      }
    : null;

  return {
    ...s,
    id: 文本(s.id) || 'custom-scene',
    name: 名称,
    shortName: 文本(s.shortName) || 名称 || '未命名场景',
    era: 文本(s.era, '自定义'),
    tag: 文本(s.tag, '自定义'),
    background: 文本(s.background),
    question: 文本(s.question),
    outcomeVariable: 文本(s.outcomeVariable),
    时间段: 文本(s.时间段),
    时间起点: 文本(s.时间起点),
    每回合天数: 安全整数(s.每回合天数, 1, 1, 30),
    行动集: Array.isArray(s.行动集)
      ? [...new Set(s.行动集.filter((x) => typeof x === 'string'))]
      : undefined,
    initialConditions: Array.isArray(s.initialConditions)
      ? s.initialConditions.map((x) => 文本(x))
      : [],
    行为体,
    parameters: {
      最大回合: 安全整数(p.最大回合, 10, 3, 30),
      温度: 安全数值(p.温度, 0.3, 0.05, 1.5),
      学习率: 安全数值(p.学习率, 0.12, 0, 0.5),
      初始紧张度: 安全数值(p.初始紧张度, 30, 0, 100),
      初始合作度: 安全数值(p.初始合作度, 0.4, 0, 1),
      信息模式: 规范化信息模式(p.信息模式),
      信念更新模式: 规范化信念更新模式(p.信念更新模式),
      信任模式: 规范化信任更新模式(p.信任模式),
      结局阈值: 规范化结局阈值(p.结局阈值),
    },
    historical: 历史,
  };
}

export function 验证场景(场景) {
  const 错误 = [];
  if (!场景 || typeof 场景 !== 'object') {
    return { 有效: false, 错误: ['场景数据缺失'] };
  }
  if (!文本(场景.name).trim()) 错误.push('场景名称不能为空');

  const 行为体 = Array.isArray(场景.行为体) ? 场景.行为体 : [];
  if (行为体.length < 2) 错误.push('至少需要两个行为体才能构成多主体互动');
  if (行为体.length > 5) 错误.push('当前冻结版本最多支持 5 个行为体');
  if (!行为体.every(是对象)) 错误.push('行为体列表包含无效项');

  const 已见id = new Set();
  for (const [序号, a] of 行为体.entries()) {
    if (!是对象(a)) {
      错误.push(`第 ${序号 + 1} 个行为体格式无效`);
      continue;
    }
    const 名称 = 文本(a.名称).trim();
    if (!名称) 错误.push(`第 ${序号 + 1} 个行为体的名称不能为空`);
    const id = 文本(a.id).trim();
    if (!id) 错误.push(`行为体“${名称 || 序号 + 1}”缺少 id`);
    else if (已见id.has(id)) 错误.push(`行为体 id 重复：${id}`);
    else 已见id.add(id);
  }

  if (Array.isArray(场景.行动集) && 场景.行动集.length > 0) {
    if (场景.行动集.length < 2) 错误.push('至少保留两类行动');
    const 未知 = 场景.行动集.filter((key) => !行动键集合.has(key));
    if (未知.length) 错误.push(`未知行动：${未知.join('、')}`);
  }

  const p = 场景.parameters || {};
  if (!Number.isFinite(Number(p.最大回合)) || Number(p.最大回合) < 3 || Number(p.最大回合) > 30)
    错误.push('最大回合必须是 3–30 之间的整数');
  if (!Number.isFinite(Number(p.温度)) || Number(p.温度) < 0.05 || Number(p.温度) > 1.5)
    错误.push('决策温度必须在 0.05–1.5 之间');
  if (!Number.isFinite(Number(p.学习率)) || Number(p.学习率) < 0 || Number(p.学习率) > 0.5)
    错误.push('学习率必须在 0–0.5 之间');

  return { 有效: 错误.length === 0, 错误 };
}

function 是对象(值) {
  return Boolean(值) && typeof 值 === 'object' && !Array.isArray(值);
}

function 是有限数(值) {
  return typeof 值 === 'number' && Number.isFinite(值);
}

export function 验证记录(记录) {
  const 错误 = [];
  if (!记录 || typeof 记录 !== 'object') return { 有效: false, 错误: ['推演记录缺失'] };

  if (!是有限数(记录.种子)) 错误.push('推演记录缺少有效的随机种子');
  if (!是对象(记录.参数)) {
    错误.push('推演记录缺少推演参数');
  } else {
    for (const 键 of ['最大回合', '温度', '学习率', '初始紧张度', '初始合作度']) {
      if (!是有限数(记录.参数[键])) 错误.push(`推演参数“${键}”无效`);
    }
  }

  if (!Array.isArray(记录.初始状态) || 记录.初始状态.length === 0 ||
      !记录.初始状态.every(是对象))
    错误.push('推演记录缺少行为体初始状态');
  else {
    for (const [序号, a] of 记录.初始状态.entries()) {
      if (!文本(a.id).trim() || !文本(a.名称).trim())
        错误.push(`初始状态第 ${序号 + 1} 个行为体缺少 id 或名称`);
      if (!是有限数(a.初始信任)) 错误.push(`初始状态第 ${序号 + 1} 个行为体缺少初始信任`);
    }
  }

  if (!Array.isArray(记录.行为体终态) || 记录.行为体终态.length === 0 ||
      !记录.行为体终态.every(是对象))
    错误.push('推演记录缺少行为体终态');
  else {
    for (const [序号, a] of 记录.行为体终态.entries()) {
      if (!文本(a.id).trim()) 错误.push(`行为体终态第 ${序号 + 1} 项缺少 id`);
    }
  }

  if (!Array.isArray(记录.回合) || 记录.回合.length === 0)
    错误.push('推演记录没有回合数据');
  else {
    for (const [序号, 回合] of 记录.回合.entries()) {
      const 位置 = `第 ${序号 + 1} 回合`;
      if (!是对象(回合)) {
        错误.push(`${位置}格式无效`);
        continue;
      }
      if (!是有限数(回合.回合)) 错误.push(`${位置}缺少回合序号`);
      if (!是有限数(回合.紧张度)) 错误.push(`${位置}缺少有效的紧张度`);
      if (!是有限数(回合.紧张度变化)) 错误.push(`${位置}缺少紧张度变化`);
      if (!是对象(回合.攻击性) ||
          !是有限数(回合.攻击性.平均) ||
          !是有限数(回合.攻击性.最高))
        错误.push(`${位置}缺少攻击性统计`);
      if (!Array.isArray(回合.互动) ||
          !回合.互动.every((e) => 是对象(e) && 文本(e.类型).trim()))
        错误.push(`${位置}缺少互动事件列表`);
      if (!Array.isArray(回合.动作) || 回合.动作.length === 0) {
        错误.push(`${位置}没有行为体行动`);
        continue;
      }
      for (const [动作序号, 动作] of 回合.动作.entries()) {
        const 动作位置 = `${位置}第 ${动作序号 + 1} 个行动`;
        if (!是对象(动作)) {
          错误.push(`${动作位置}格式无效`);
          continue;
        }
        if (!文本(动作.行为体id).trim()) 错误.push(`${动作位置}缺少行为体 id`);
        if (!文本(动作.名称).trim()) 错误.push(`${动作位置}缺少行为体名称`);
        if (!文本(动作.行动标签).trim()) 错误.push(`${动作位置}缺少行动标签`);
        if (!是有限数(动作.攻击性)) 错误.push(`${动作位置}缺少攻击性`);
        if (!是有限数(动作.选择概率)) 错误.push(`${动作位置}缺少选择概率`);
        if (!是有限数(动作.感知威胁)) 错误.push(`${动作位置}缺少感知威胁`);
        if (!是有限数(动作.效用)) 错误.push(`${动作位置}缺少效用`);
        if (!文本(动作.理由).trim()) 错误.push(`${动作位置}缺少决策理由`);
        if (!是对象(动作.分解) ||
            !Object.values(动作.分解).every((v) => 是有限数(v)))
          错误.push(`${动作位置}的效用分解无效`);
        if (!Array.isArray(动作.候选效用) || 动作.候选效用.length === 0 ||
            !动作.候选效用.every(
              (c) => 是对象(c) &&
                Boolean(文本(c.行动).trim()) &&
                Boolean(文本(c.标签).trim()) &&
                是有限数(c.效用) &&
                是有限数(c.概率),
            ))
          错误.push(`${动作位置}的候选效用列表无效`);
      }
    }
  }

  if (!是对象(记录.结局) || !文本(记录.结局.标签).trim()) {
    错误.push('推演记录缺少结局标签');
  } else {
    for (const 键 of ['最终紧张度', '峰值紧张度', '初始紧张度']) {
      if (!是有限数(记录.结局[键])) 错误.push(`结局缺少有效的${键}`);
    }
    if (!是有限数(记录.结局.转折回合)) 错误.push('结局缺少有效的转折回合');
  }

  if (记录.干预 !== undefined && 记录.干预 !== null) {
    if (!是对象(记录.干预)) {
      错误.push('反事实干预字段格式无效');
    } else {
      if (!是有限数(记录.干预.回合)) 错误.push('反事实干预缺少有效回合');
      if (!文本(记录.干预.行为体id).trim()) 错误.push('反事实干预缺少行为体 id');
      if (!文本(记录.干预.行动).trim()) 错误.push('反事实干预缺少行动');
    }
  }
  return { 有效: 错误.length === 0, 错误 };
}

export function 验证蒙特卡洛(蒙特卡洛) {
  if (!是对象(蒙特卡洛)) return { 有效: false, 错误: ['稳健性结果缺失'] };
  const 错误 = [];
  for (const 键 of ['次数', '抖动', '种子', '升级概率', '平均最终紧张度', '平均峰值紧张度', '平均回合数']) {
    if (!是有限数(蒙特卡洛[键])) 错误.push(`稳健性结果缺少有效的${键}`);
  }
  if (是有限数(蒙特卡洛.次数) && 蒙特卡洛.次数 <= 0) 错误.push('稳健性运行次数必须为正');
  if (是有限数(蒙特卡洛.抖动) && (蒙特卡洛.抖动 < 0 || 蒙特卡洛.抖动 > 0.4))
    错误.push('稳健性扰动幅度必须在 0–0.4');
  if (是有限数(蒙特卡洛.升级概率) && (蒙特卡洛.升级概率 < 0 || 蒙特卡洛.升级概率 > 1))
    错误.push('稳健性升级概率必须在 0–1');
  if (!Array.isArray(蒙特卡洛.结局分布) || 蒙特卡洛.结局分布.length === 0) {
    错误.push('稳健性结果缺少结局分布');
  } else if (!蒙特卡洛.结局分布.every(
    (d) => 是对象(d) && 文本(d.标签).trim() && 是有限数(d.次数) && 是有限数(d.占比) &&
      d.次数 >= 0 && d.占比 >= 0 && d.占比 <= 1,
  )) {
    错误.push('稳健性结局分布格式无效');
  }
  if (蒙特卡洛.轨迹示例 !== undefined && !Array.isArray(蒙特卡洛.轨迹示例))
    错误.push('稳健性轨迹示例格式无效');
  return { 有效: 错误.length === 0, 错误 };
}

export function 验证敏感性(敏感性) {
  if (!是对象(敏感性)) return { 有效: false, 错误: ['敏感性结果缺失'] };
  const 错误 = [];
  if (!是有限数(敏感性.次数) || 敏感性.次数 <= 0 ||
      !是有限数(敏感性.基线升级概率) ||
      敏感性.基线升级概率 < 0 || 敏感性.基线升级概率 > 1)
    错误.push('敏感性结果缺少有效的次数或基线');
  if (!Array.isArray(敏感性.结果) || 敏感性.结果.length === 0)
    错误.push('敏感性结果缺少结果列表');
  else if (!敏感性.结果.every(
    (r) => 是对象(r) && 文本(r.行为体).trim() && 文本(r.属性).trim() &&
      是有限数(r.升级概率) && r.升级概率 >= 0 && r.升级概率 <= 1 &&
      是有限数(r.变化量),
  )) {
    错误.push('敏感性结果格式无效');
  }
  return { 有效: 错误.length === 0, 错误 };
}

export function 规范化证据列表(列表) {
  if (!Array.isArray(列表)) return [];
  return 列表
    .filter((e) => e && typeof e === 'object' && !Array.isArray(e))
    .map((e, 序号) => {
      const 确定性 = e.确定性 === 'strong' ? 'strong' : 'weak';
      const 独特性 = e.独特性 === 'strong' ? 'strong' : 'weak';
      const 推导类型 = 获取检验类型(确定性, 独特性).类型 || '';
      const 有限概率 = (v) => {
        if (v === '' || v === null || v === undefined) return null;
        const n = Number(v);
        return Number.isFinite(n) ? n : null;
      };
      const 可靠性 = ['high', 'medium', 'low', 'unassessed'].includes(e.证据可靠性)
        ? e.证据可靠性
        : 'unassessed';
      const 相关性 = ['high', 'medium', 'low', 'unassessed'].includes(e.相关性)
        ? e.相关性
        : 'unassessed';
      const 公开权限 = ['public', 'quoted_fair_use', 'restricted_not_exported', 'unknown'].includes(e.公开权限)
        ? e.公开权限
        : 'unknown';
      const 独立状态 = ['assumed_conditionally_independent', 'dependent_unmodeled', 'joint_likelihood_supplied', 'unknown'].includes(e.独立状态)
        ? e.独立状态
        : 'unknown';
      const 主观程度 = ['low', 'medium', 'high', 'unstated'].includes(e.主观程度)
        ? e.主观程度
        : 'unstated';
      return {
        ...e,
        id: 文本(e.id) || `e-${序号 + 1}`,
        标题: 文本(e.标题),
        来源类型: 文本(e.来源类型, 'other'),
        引用: 文本(e.引用),
        日期: 文本(e.日期),
        作者或机构: 文本(e.作者或机构),
        页码: 文本(e.页码),
        来源链接: 文本(e.来源链接),
        原文摘录: 文本(e.原文摘录),
        研究者解释: 文本(e.研究者解释),
        证据可靠性: 可靠性,
        相关性,
        公开权限,
        摘要: 文本(e.摘要),
        关联假说id: 文本(e.关联假说id),
        关联环节id: 文本(e.关联环节id),
        可观察含义: 文本(e.可观察含义),
        确定性,
        独特性,
        检验类型: 文本(e.检验类型) || 推导类型,
        检验结果: ['pass', 'fail'].includes(e.检验结果) ? e.检验结果 : '',
        pEgivenH: 有限概率(e.pEgivenH),
        pEgivenNotH: 有限概率(e.pEgivenNotH),
        似然判断依据: 文本(e.似然判断依据),
        理论解释: 文本(e.理论解释),
        史料支持: 文本(e.史料支持),
        主观程度,
        不确定性范围: Array.isArray(e.不确定性范围) && e.不确定性范围.length === 2
          ? e.不确定性范围.map(Number).filter(Number.isFinite)
          : null,
        可替代取值: Array.isArray(e.可替代取值)
          ? e.可替代取值.map(Number).filter(Number.isFinite)
          : [],
        依赖组: 文本(e.依赖组),
        独立状态,
        独立说明: 文本(e.独立说明),
        依赖权重: (() => {
          const raw = e.依赖权重;
          if (raw === null || raw === undefined || raw === '') return 1;
          const n = Number(raw);
          return Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 1;
        })(),
        笔记: 文本(e.笔记),
        epistemic_source: 文本(e.epistemic_source),
        derived_from_simulation: e.derived_from_simulation === true,
        derived_from_candidate_mechanism: e.derived_from_candidate_mechanism === true,
      };
    });
}

export function 规范化贝叶斯(贝叶斯) {
  const b = 贝叶斯 && typeof 贝叶斯 === 'object' ? 贝叶斯 : {};
  const 假说 = Array.isArray(b.假说)
    ? b.假说
        .filter((h) => h && typeof h === 'object')
        .map((h, 序号) => ({
          ...h,
          id: 文本(h.id) || `h-${序号 + 1}`,
          名称: 文本(h.名称, `解释 ${序号 + 1}`),
          先验: h.先验 === '' || h.先验 === null || h.先验 === undefined
            ? null
            : (Number.isFinite(Number(h.先验)) ? Number(h.先验) : null),
          pEgivenH: h.pEgivenH === '' || h.pEgivenH === null || h.pEgivenH === undefined
            ? null
            : (Number.isFinite(Number(h.pEgivenH)) ? Number(h.pEgivenH) : null),
        }))
    : [];
  const 关系原始 = b.假说关系 && typeof b.假说关系 === 'object' ? b.假说关系 : null;
  const 假说关系 = 关系原始
    ? {
        relation: ['mutually_exclusive', 'compatible', 'conditional', 'unspecified'].includes(关系原始.relation)
          ? 关系原始.relation
          : 'unspecified',
        exhaustive: 关系原始.exhaustive === true ? true : 关系原始.exhaustive === false ? false : null,
        assumption_acknowledged: 关系原始.assumption_acknowledged === true,
        conditional_on: Array.isArray(关系原始.conditional_on) ? 关系原始.conditional_on.map(文本) : [],
        notes: 文本(关系原始.notes),
      }
    : null;
  return {
    观察: 文本(b.观察),
    观察来源: ['researcher', 'simulation_demo'].includes(b.观察来源)
      ? b.观察来源
      : 'researcher',
    假说,
    ...(假说关系 ? { 假说关系 } : {}),
  };
}

export function 规范化机制审阅(审阅) {
  return 规范机制审阅(审阅);
}

export function 规范化机制(机制) {
  if (!机制 || typeof 机制 !== 'object' || !Array.isArray(机制.环节)) return null;
  const 环节 = 机制.环节
    .filter((s) => s && typeof s === 'object')
    .map((s, 序号) => ({
      ...s,
      id: 文本(s.id) || `m-${序号 + 1}`,
      类型: 文本(s.类型, '关键决策'),
      标题: 文本(s.标题, `环节 ${序号 + 1}`),
      描述: 文本(s.描述),
      锚点: Array.isArray(s.锚点) ? s.锚点.map((x) => 文本(x)) : [],
      确认: s.确认 === true,
    }));
  if (!环节.length) return null;
  return {
    版本: 文本(机制.版本, '候选机制链'),
    记录id: 文本(机制.记录id),
    机制标签: Array.isArray(机制.机制标签) ? 机制.机制标签.map((x) => 文本(x)) : [],
    理论标签: Array.isArray(机制.理论标签) ? 机制.理论标签.map((x) => 文本(x)) : [],
    环节,
    说明: 文本(机制.说明),
  };
}

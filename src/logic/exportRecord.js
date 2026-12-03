/**
 * 可复现研究记录导出
 *
 * JSON 保留完整推演与机制数据；Markdown 用于阅读与提交；
 * CSV 便于把决策日志导入表格软件复核。
 */

import { 生成贝叶斯对照表 } from './bayes.js';
import { 机制确认进度 } from './mechanism.js';
import { 顺序更新, 计算似然比, 检测证据依赖, 生成贝叶斯对账 } from './evidence.js';
import { 统计检验结果, 生成VanEvera推断, 检验类型标签 } from './vanEvera.js';
import { 运行工作区贝叶斯审计 } from '../bayesian/adapters.js';
import { 轨迹统计 } from '../tracing/integrity.js';
import { 内容哈希 } from './hash.js';
import { 应用版本, 构建commit, 构建时间 } from '../version.js';
import {
  提取事件候选机制,
  应用机制审阅,
  模板版本,
  匹配器版本,
  匹配状态标签,
  审阅状态标签,
} from '../mechanisms/index.js';

export const 方法边界声明 = [
  '本记录由多主体推演生成，结果是建模假设下的一种可能轨迹，不是对真实历史或现实冲突的预测。',
  '行为体参数（能力、决心、风险容忍、信任、立场）是研究者的显式建模假设，不代表对真实决策者的最终判断。',
  '候选机制链由推演日志规则性提取，必须经研究者逐条确认或改写，不能自动视为因果证明。',
  '事件级候选机制由确定性模板匹配得到；规则满足比例不是机制为真的概率，候选未经经验验证。',
  '贝叶斯比较中的先验概率与 P(E|H) 均由研究者手动输入，系统只执行归一化计算。',
  '证据层中的 P(E|H) 与 P(E|¬H) 均由研究者手动输入；¬H 指焦点假说之外的所有替代解释。',
  '顺序贝叶斯更新假设证据条件独立；同源证据可提示，并由研究者选择 LR^w 降权或排除；这是启发式处理，不是完整依赖模型。',
  'Van Evera 检验类型由研究者判断的确定性与独特性查表得到；系统只汇总编码结果，不裁决假说成立。',
  '反事实轨迹由研究者强制某一回合的行动后重跑，仅用于条件比较，不是对现实结果的预测。',
  '系统不调用任何云端模型即可完成全部核心功能；可选 API 增强默认关闭，且不参与学术判断。',
];

/** 汇总一次可导出的完整研究记录。 */
export function 构建导出记录({
  场景,
  记录,
  机制,
  贝叶斯,
  证据 = [],
  蒙特卡洛,
  敏感性,
  诊断提示 = [],
  诊断摘要 = null,
  机制审阅 = {},
  元数据 = {},
} = {}) {
  const 事件机制 = 记录?.事件?.length ? 提取事件候选机制(记录) : null;
  const 事件候选 = 事件机制 ? 应用机制审阅(事件机制.候选, 机制审阅) : [];
  const 严格贝叶斯 = 贝叶斯 ? 运行工作区贝叶斯审计({ 贝叶斯, 证据 }) : null;
  const 贝叶斯对照 = 贝叶斯 ? 生成贝叶斯对照表(贝叶斯.假说) : null;
  if (贝叶斯对照 && 严格贝叶斯?.分类.模式 !== 'normalized_joint') {
    贝叶斯对照.行 = 贝叶斯对照.行.map((h) => ({ ...h, 后验: null }));
  }
  return {
    schema: 'crisistrace-record/v1',
    导出时间: new Date().toISOString(),
    元数据: {
      产品: 'CrisisTrace 危机推演台',
      版本: 应用版本,
      commit: 构建commit,
      构建时间: 构建时间,
      内容哈希算法: 'SHA-256',
      内容哈希: 内容哈希(记录 || null),
      ...元数据,
    },
    // 完整保留场景字段（含 shortName、tag 与自定义字段），保证导出/导入可逆。
    场景: 场景 ? JSON.parse(JSON.stringify(场景)) : null,
    推演: 记录 || null,
    机制: 机制
      ? { ...机制, 确认进度: 机制确认进度(机制) }
      : null,
    机制审阅,
    事件候选机制: 事件机制
      ? {
          schema: 事件机制.schema,
          run_id: 事件机制.run_id,
          template_version: 模板版本,
          matcher_version: 匹配器版本,
          候选: 事件候选,
          排除: 事件机制.排除,
          比较: 事件机制.比较,
          边界声明: 事件机制.边界声明,
        }
      : null,
    贝叶斯: 贝叶斯
      ? {
          观察: 贝叶斯.观察,
          观察来源: 贝叶斯.观察来源 || 'researcher',
          假说: 贝叶斯.假说,
          假说关系: 贝叶斯.假说关系 || null,
          对照: 贝叶斯对照,
          对账: 生成贝叶斯对账({ 假说: 贝叶斯.假说, 证据 }),
          严格审计: 严格贝叶斯
            ? {
                模式: 严格贝叶斯.分类.模式,
                说明: 严格贝叶斯.分类.说明,
                后验: 严格贝叶斯.更新?.后验 || null,
                成对: 严格贝叶斯.更新?.成对 || [],
                错误: 严格贝叶斯.错误,
                警告: 严格贝叶斯.警告,
                来源审计: 严格贝叶斯.来源审计.map((a) => ({
                  evidence_id: a.证据.evidence_id,
                  错误: a.错误,
                  警告: a.警告,
                })),
                隔离错误: 严格贝叶斯.隔离审计.错误,
                依赖阻断: 严格贝叶斯.联合似然可行性.阻断,
              }
            : null,
        }
      : null,
    证据: (Array.isArray(证据) ? 证据 : []).map((e) =>
      e?.公开权限 === 'restricted_not_exported'
        ? {
            ...e,
            原文摘录: '[redacted: restricted source]',
            摘要: '[redacted: restricted source]',
            研究者解释: '[redacted: restricted source]',
            笔记: '[redacted: restricted source]',
          }
        : e,
    ),
    蒙特卡洛: 蒙特卡洛 || null,
    敏感性: 敏感性 || null,
    诊断: { 提示: 诊断提示, 摘要: 诊断摘要 },
    方法边界: 方法边界声明,
  };
}

export function 导出JSON(数据) {
  return JSON.stringify(数据, null, 2);
}

function Markdown单元格(值) {
  const s = String(值 ?? '');
  return s.replace(/\|/g, '\\|').replace(/\n/g, ' ');
}

function CSV单元格(值) {
  let s = String(值 ?? '');
  // 防止表格软件把以公式符号开头的文本当作公式执行。
  if (typeof 值 === 'string' && /^[=+\-@]/.test(s) && !/^[-+]?\d+(\.\d+)?$/.test(s)) {
    s = `'${s}`;
  }
  if (/[",\r\n]/.test(s)) s = `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function 导出CSV(记录) {
  const 行 = [
    ['回合', '时间', '紧张度', '紧张度变化', '行为体', '行动', '攻击性', '选择概率', '效用', '感知威胁', '干预'],
  ];
  for (const 回合 of 记录?.回合 || []) {
    for (const 动作 of 回合.动作) {
      行.push([
        回合.回合,
        回合.时间 || '—',
        回合.紧张度,
        回合.紧张度变化,
        动作.名称,
        动作.行动标签,
        动作.攻击性,
        动作.选择概率,
        动作.效用,
        动作.感知威胁,
        动作.干预 ? '研究者强制' : '',
      ]);
    }
  }
  return '﻿' + 行.map((r) => r.map(CSV单元格).join(',')).join('\n');
}

function 表格(表头, 行) {
  return [
    `| ${表头.map(Markdown单元格).join(' | ')} |`,
    `| ${表头.map(() => '---').join(' | ')} |`,
    ...行.map((r) => `| ${r.map(Markdown单元格).join(' | ')} |`),
  ].join('\n');
}

export function 导出Markdown(数据) {
  const { 场景, 推演, 机制, 事件候选机制, 贝叶斯, 蒙特卡洛, 敏感性, 诊断 } = 数据;
  const out = [];

  out.push(`# ${场景?.name || '冲突推演记录'} — 可复现研究记录`);
  out.push('');
  out.push(`> 生成时间：${数据.导出时间}　产品：${数据.元数据?.产品}（${数据.元数据?.版本}）`);
  out.push(`> 构建 commit：${数据.元数据?.commit || '—'}　构建时间：${数据.元数据?.构建时间 || '—'}`);
  out.push(`> 内容哈希（SHA-256）：${数据.元数据?.内容哈希 || '—'}`);
  out.push('');

  out.push('## 一、研究设计');
  out.push('');
  out.push(`- **研究问题**：${场景?.question || '—'}`);
  out.push(`- **结果变量**：${场景?.outcomeVariable || '—'}`);
  out.push(`- **时间段**：${场景?.时间段 || '—'}`);
  out.push(`- **时间刻度**：${推演?.结局?.时间起点 || 场景?.时间起点 || 'T+0'} 起，每回合 ${推演?.结局?.每回合天数 || 场景?.每回合天数 || 1} 天`);
  out.push(`- **场景类型**：${场景?.era || '—'}`);
  out.push('');
  out.push(`**背景**：${场景?.background || '—'}`);
  out.push('');
  out.push('**初始条件**：');
  for (const c of 场景?.initialConditions || []) out.push(`- ${c}`);
  out.push('');

  out.push('## 二、行为体与建模假设');
  out.push('');
  out.push(
    表格(
      ['行为体', '角色', '能力', '决心', '风险容忍', '初始信任', '立场'],
      (推演?.初始状态 || 场景?.行为体 || []).map((a) => [
        a.名称,
        a.角色,
        a.能力,
        a.决心,
        a.风险容忍,
        a.初始信任,
        a.立场,
      ]),
    ),
  );
  out.push('');
  out.push('> 上述参数是研究者输入的建模假设，不是对真实决策者的测量。');
  out.push('');

  out.push('## 三、推演参数与复现');
  out.push('');
  out.push(`- **随机种子**：${推演?.种子 ?? '—'}`);
  out.push(`- **最大回合**：${推演?.参数?.最大回合 ?? '—'}`);
  out.push(`- **决策温度 τ**：${推演?.参数?.温度 ?? '—'}`);
  out.push(`- **信念/信任学习率**：${推演?.参数?.学习率 ?? '—'}`);
  out.push(`- **初始紧张度**：${推演?.参数?.初始紧张度 ?? '—'}`);
  out.push(`- **初始合作度**：${推演?.参数?.初始合作度 ?? '—'}`);
  out.push('');
  if (推演?.干预) {
    out.push(
      `- **反事实干预**：第 ${推演.干预.回合} 回合，研究者强制 ${推演.干预.行为体id} 执行「${推演.干预.行动标签}」`,
    );
    out.push('');
  }
  out.push('使用相同场景、参数与种子可获得完全相同的记录。');
  out.push('');

  out.push('## 四、推演轨迹');
  out.push('');
  out.push(
    表格(
      ['回合', '时间', '紧张度', '变化', '平均攻击性', '最高攻击性', '互动事件'],
      (推演?.回合 || []).map((t) => [
        t.回合,
        t.时间 || '—',
        t.紧张度,
        t.紧张度变化,
        t.攻击性.平均,
        t.攻击性.最高,
        t.互动.map((e) => e.类型).join('、') || '—',
      ]),
    ),
  );
  out.push('');
  out.push(
    `**结局判定**：${推演?.结局?.标签 || '—'}。${推演?.结局?.说明 || ''} ` +
      `最终紧张度 ${推演?.结局?.最终紧张度 ?? '—'}，峰值 ${推演?.结局?.峰值紧张度 ?? '—'}，` +
      `关键转折第 ${推演?.结局?.转折回合 ?? '—'} 回合。`,
  );
  out.push('');
  out.push(
    '> 结局标签是固定阈值下的描述性分区，不是预测、均衡状态或历史结局；' +
      '标签名称不等同于行动强度“持续上升”或“相互让步”的完整语义。',
  );
  out.push('');

  out.push('## 五、关键决策日志');
  out.push('');
  for (const t of 推演?.回合 || []) {
    const 主导 = [...(t.动作 || [])].sort((a, b) => b.攻击性 - a.攻击性)[0];
    if (!主导) continue;
    out.push(
      `- **第 ${t.回合} 回合${t.时间 ? `（${t.时间}）` : ''}**：${t.动作
        .map((m) => `${m.名称}「${m.行动标签}」${m.干预 ? '（研究者强制）' : ''}`)
        .join('；')}。主导行为体：${主导.名称}。${主导.理由}`,
    );
  }
  out.push('');

  const 转折 = (推演?.回合 || []).find((t) => t.回合 === 推演?.结局?.转折回合)
    || (推演?.回合 || [])[0];
  if (转折?.互动矩阵?.length) {
    out.push('## 五之二、互动矩阵（转折回合）');
    out.push('');
    out.push(
      表格(
        ['来源', '对象', '来源行动', '攻击性', '对象对来源威胁信念', '对象信任'],
        转折.互动矩阵.map((row) => [
          row.来源名称 || row.来源,
          row.对象名称 || row.对象,
          row.来源行动标签 || row.来源行动,
          row.来源攻击性,
          row.对象对来源威胁信念,
          row.对象信任,
        ]),
      ),
    );
    out.push('');
    out.push('> 互动矩阵记录决策时的逐对手信念/信任快照，不参与计算；不是因果识别。');
    out.push('');
  }

  if (推演?.事件?.length) {
    const 统计 = 轨迹统计(推演.事件);
    out.push('## 五之三、事件追踪摘要');
    out.push('');
    out.push(`- **事件数**：${统计.事件数}`);
    out.push(`- **回合数**：${统计.回合数}`);
    out.push(`- **模型版本**：${推演.事件[0]?.model_version || '—'}`);
    out.push('');
    out.push(
      表格(
        ['事件类型', '数量'],
        Object.entries(统计.按类型).sort((a, b) => a[0].localeCompare(b[0])),
      ),
    );
    out.push('');
    out.push('> 事件关系是计算/时间/数据/规则依赖，不是现实因果；完整事件在 JSON 中。');
    out.push('');
  }

  out.push('## 六、候选机制链');
  out.push('');
  out.push(`**自动描述标签**：${(机制?.机制标签 || []).join('、') || '—'}`);
  out.push(`**研究者理论标签**：${(机制?.理论标签 || []).join('、') || '—'}`);
  out.push('');
  out.push(`**确认进度**：${机制?.确认进度?.已确认 ?? 0} / ${机制?.确认进度?.总数 ?? 0}`);
  out.push('');
  for (const 步 of 机制?.环节 || []) {
    out.push(`### ${步.标题}${步.确认 ? '（研究者已确认）' : '（候选）'}`);
    out.push('');
    out.push(步.描述);
    out.push('');
    out.push(`锚点：${(步.锚点 || []).join('、') || '—'}`);
    out.push('');
  }
  out.push(`> ${机制?.说明 || ''}`);
  out.push('');

  if (事件候选机制) {
    out.push('## 六之三、事件级候选机制');
    out.push('');
    out.push(
      `模板版本：${事件候选机制.template_version || '—'}；匹配器版本：${事件候选机制.matcher_version || '—'}；` +
        `候选 ${事件候选机制.候选?.length || 0} 条；排除 ${事件候选机制.排除?.length || 0} 条。`,
    );
    out.push('');
    if (事件候选机制.候选?.length) {
      out.push(
        表格(
          ['候选', '机制模板', '匹配状态', '规则满足比例', '必要条件', '事件数', '研究者审阅'],
          事件候选机制.候选.map((c) => [
            c.candidate_id,
            c.mechanism_name,
            匹配状态标签[c.match_status] || c.match_status,
            c.rule_satisfaction,
            `${c.required_satisfied}/${c.required_total}`,
            c.matched_event_ids?.length || 0,
            审阅状态标签[c.researcher?.review_status] || c.researcher?.review_status || '—',
          ]),
        ),
      );
      out.push('');
      for (const c of 事件候选机制.候选) {
        out.push(`### ${c.mechanism_name}（${c.candidate_id}）`);
        out.push('');
        out.push(`- 匹配状态：${匹配状态标签[c.match_status] || c.match_status}`);
        out.push(`- 规则满足比例：${c.rule_satisfaction}（${c.rule_satisfaction_meaning}）`);
        out.push(`- 证据事件：${(c.matched_event_ids || []).join('、') || '—'}`);
        out.push(`- 研究者审阅：${审阅状态标签[c.researcher?.review_status] || c.researcher?.review_status || '—'}`);
        if (c.failed_conditions?.length) {
          out.push(`- 未满足条件：${c.failed_conditions.map((x) => `${x.rule_id}（${x.reason || '未满足'}）`).join('；')}`);
        }
        if (c.does_not_establish?.length) {
          out.push(`- 不能证明：${c.does_not_establish.join('；')}`);
        }
        out.push('');
      }
    } else {
      out.push('本次轨迹未匹配到活动模板。未匹配不等于机制不存在，也不等于机制被证伪。');
      out.push('');
    }
    if (事件候选机制.排除?.length) {
      out.push('**排除记录**：');
      for (const e of 事件候选机制.排除) {
        out.push(`- ${e.mechanism_name}（${e.anchor_event_id}）：${e.reasons.map((r) => r.reason).join('；')}`);
      }
      out.push('');
    }
    out.push(
      '> 事件级候选由确定性规则匹配得到，只表示事件序列满足模板条件。' +
        '规则满足比例不是机制为真的概率；候选未经经验验证，不能写成现实因果结论。',
    );
    out.push('');
  }

  const 证据列表 = Array.isArray(数据.证据) ? 数据.证据 : [];
  const 假说名称 = (id) => 贝叶斯?.假说?.find((h) => h.id === id)?.名称 || id || '—';
  if (证据列表.length > 0) {
    out.push('## 六之二、证据与贝叶斯过程追踪');
    out.push('');
    out.push(
      表格(
        ['证据', '关联假说', 'Van Evera 类型', '结果', 'P(E|H)', 'P(E|¬H)', '权重', 'LR', '加权 LR'],
        证据列表.map((e) => {
          const lr = 计算似然比(Number(e.pEgivenH), Number(e.pEgivenNotH));
          const 权重 = Number.isFinite(Number(e.依赖权重)) ? Math.min(1, Math.max(0, Number(e.依赖权重))) : 1;
          const 加权 = lr.lr === null
            ? null
            : Number.isFinite(lr.lr)
              ? Math.pow(lr.lr, 权重)
              : (权重 === 0 ? 1 : lr.lr);
          return [
            e.标题 || '—',
            假说名称(e.关联假说id),
            检验类型标签[e.检验类型] || '—',
            e.检验结果 === 'pass' ? '通过' : '未通过',
            e.pEgivenH,
            e.pEgivenNotH,
            权重,
            lr.lr === null ? '—' : Number.isFinite(lr.lr) ? lr.lr.toFixed(3) : '∞',
            加权 === null ? '—' : Number.isFinite(加权) ? 加权.toFixed(3) : '∞',
          ];
        }),
      ),
    );
    out.push('');

    const 假说列表 = 贝叶斯?.假说 || [];
    if (假说列表.length > 0) {
      out.push('### 顺序贝叶斯更新（假设条件独立）');
      out.push('');
      for (const h of 假说列表) {
        const 相关 = 证据列表.filter((e) => e.关联假说id === h.id);
        if (!相关.length) continue;
        const 更新 = 顺序更新(Number(h.先验), 相关);
        const 后验文本 = 更新.最终后验 === null
          ? 'blocked by evidence audit'
          : 更新.最终后验.toFixed(3);
        out.push(
          `- **${h.名称}**：先验 ${Number(h.先验).toFixed(3)} → 最终后验 ${后验文本}（${相关.length} 条证据）`,
        );
      }
      out.push('');

      const 对账 = 生成贝叶斯对账({ 假说: 假说列表, 证据: 证据列表 });
      if (对账.行.some((r) => r.状态 !== 'no_evidence')) {
        const 状态中文 = {
          consistent: '一致',
          different: '不同',
          no_evidence: '无证据层估计',
          no_joint_posterior: '无有效联合后验',
          evidence_blocked: '证据层被阻断',
          error: '证据层错误',
        };
        out.push('### 多假说—证据层对账');
        out.push('');
        out.push(
          表格(
            ['解释', '多假说后验', '证据层后验', '差异', '状态', '证据数'],
            对账.行.map((r) => [
              r.名称,
              r.多假说后验 === null ? '—' : `${(r.多假说后验 * 100).toFixed(1)}%`,
              r.证据层后验 === null ? '—' : `${(r.证据层后验 * 100).toFixed(1)}%`,
              r.差异 === null ? '—' : `${(r.差异 * 100).toFixed(1)} pp`,
              状态中文[r.状态] || r.状态,
              r.证据数,
            ]),
          ),
        );
        out.push('');
        out.push('> 多假说后验与证据层后验回答不同问题；差异不自动裁决，由研究者解释。');
        out.push('');
      }
    }

    const 计数 = 统计检验结果(证据列表);
    const 摘要 = 生成VanEvera推断(计数);
    if (摘要) {
      out.push('### Van Evera 汇总');
      out.push('');
      out.push(摘要);
      out.push('');
    }

    const 依赖 = 检测证据依赖(证据列表);
    if (依赖.length > 0) {
      out.push('### 证据依赖提示');
      out.push('');
      for (const g of 依赖) {
        out.push(`- ${g.键}：${g.ids.join('、')}（${g.原因}）`);
      }
      out.push('');
    }

    out.push('> P(E|H) 与 P(E|¬H) 由研究者输入；¬H 指焦点假说之外的所有替代解释。顺序更新假设条件独立；同源证据可按研究者选择的权重（LR^w）或排除策略处理。');
    out.push('');
  }

  if (贝叶斯) {
    out.push('## 七、贝叶斯比较');
    out.push('');
    out.push(`**观察**：${贝叶斯.观察 || '—'}`);
    out.push('');
    if (贝叶斯.假说关系) {
      const 关系 = 贝叶斯.假说关系;
      out.push(`**假说关系**：${关系.relation || 'unspecified'}；完备性：${关系.exhaustive === true ? '已声明完备' : 关系.exhaustive === false ? '明确不完备' : '未声明'}；研究者已确认完备性假设：${关系.assumption_acknowledged === true ? '是' : '否'}。`);
      out.push('');
    }
    out.push(
      表格(
        ['竞争性解释', '先验 P(H)', 'P(E|H)', '相对似然比', '证据强度', '后验 P(H|E)'],
        (贝叶斯.对照?.行 || []).map((h) => [
          h.名称,
          h.先验,
          h.pEgivenH,
          h.相对似然比 === null ? '—' : Number(h.相对似然比).toFixed(3),
          h.证据强度,
          h.后验 === null ? '—' : `${(h.后验 * 100).toFixed(1)}%`,
        ]),
      ),
    );
    out.push('');
    out.push('> 先验与 P(E|H) 由研究者手动输入；相对似然比以第一个解释为参照。');
    out.push('');
  }

  if (蒙特卡洛) {
    out.push('## 八、蒙特卡洛稳健性检验');
    out.push('');
    out.push(
      `- 运行次数：${蒙特卡洛.次数}；参数扰动幅度：±${蒙特卡洛.抖动}；随机种子：${蒙特卡洛.种子}`,
    );
    const 升级区间 = 蒙特卡洛.升级频率置信区间;
    const 未降级区间 = 蒙特卡洛.未降级频率置信区间;
    out.push(
      `- 模型内升级频率：${(蒙特卡洛.升级概率 * 100).toFixed(1)}%` +
        (升级区间?.下限 !== null && 升级区间
          ? `（95% CI ${(升级区间.下限 * 100).toFixed(1)}–${(升级区间.上限 * 100).toFixed(1)}%）`
          : ''),
    );
    out.push(
      `- 未降级频率（升级或持续对抗）：${((蒙特卡洛.未降级概率 ?? 蒙特卡洛.升级概率) * 100).toFixed(1)}%` +
        (未降级区间?.下限 !== null && 未降级区间
          ? `（95% CI ${(未降级区间.下限 * 100).toFixed(1)}–${(未降级区间.上限 * 100).toFixed(1)}%）`
          : ''),
    );
    out.push(`- 平均最终紧张度：${蒙特卡洛.平均最终紧张度}；平均峰值：${蒙特卡洛.平均峰值紧张度}`);
    out.push('');
    out.push(
      表格(
        ['结局', '次数', '占比'],
        (蒙特卡洛.结局分布 || []).map((d) => [d.标签, d.次数, `${(d.占比 * 100).toFixed(1)}%`]),
      ),
    );
    out.push('');
  }

  if (敏感性) {
    out.push('### 敏感性分析（升级概率变化）');
    out.push('');
    out.push(
      表格(
        ['行为体', '属性', '变化', '模型内升级频率', '相对基线变化'],
        (敏感性.结果 || []).map((r) => [r.行为体, r.属性, r.变化, r.升级概率, r.变化量]),
      ),
    );
    out.push('');
  }

  out.push('## 九、确定性诊断');
  out.push('');
  if (!诊断?.提示?.length) {
    out.push('未发现结构性提示。');
  } else {
    out.push(
      表格(
        ['严重程度', '类型', '提示'],
        诊断.提示.map((d) => [d.严重程度, d.类型, d.描述]),
      ),
    );
  }
  out.push('');

  out.push('## 十、方法边界声明');
  out.push('');
  for (const line of 数据.方法边界 || 方法边界声明) out.push(`- ${line}`);
  out.push('');

  return out.join('\n');
}

/** 浏览器端触发文件下载。 */
export function 触发下载(文件名, 内容, mime = 'text/plain;charset=utf-8') {
  if (typeof document === 'undefined' || typeof Blob === 'undefined') return false;
  const blob = new Blob([内容], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 文件名;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

import { 场景库, 克隆场景 } from '../../src/logic/scenarios.js';
import { 规范化场景 } from '../../src/logic/validation.js';
import { 运行推演 } from '../../src/logic/simulation.js';
import { 提取候选机制 } from '../../src/logic/mechanism.js';

export function 古巴场景() {
  const 原始 = 场景库.find((s) => s.id === 'cuban-1962') || 场景库[0];
  return 规范化场景(克隆场景(原始));
}

export function 运行示例(种子 = 22) {
  const 场景 = 古巴场景();
  const 记录 = 运行推演(场景, { 种子 });
  return { 场景, 记录 };
}

export function 机制示例(场景, 记录) {
  return 提取候选机制(记录, 场景);
}

export function 贝叶斯示例() {
  return {
    观察: 'The crisis ended in a negotiated settlement.',
    观察来源: 'researcher',
    假说: [
      { id: 'h1', 名称: 'Deterrence worked', 先验: 0.5, pEgivenH: 0.7 },
      { id: 'h2', 名称: 'Mutual restraint', 先验: 0.5, pEgivenH: 0.3 },
    ],
    假说关系: {
      relation: 'mutually_exclusive',
      exhaustive: true,
      assumption_acknowledged: true,
      conditional_on: [],
      notes: 'Test fixture: researcher declares the set exhaustive.',
    },
  };
}

export function 证据示例() {
  return [
    {
      id: 'e-1',
      标题: 'Archival cable on the withdrawal offer',
      来源类型: 'archival',
      引用: 'USNA, Record Group 59, Box 42',
      日期: '1962-10-28',
      作者或机构: 'US Department of State',
      页码: '12',
      原文摘录: 'The offer was transmitted through the channel.',
      研究者解释: 'The cable records an offer, not its causal effect.',
      证据可靠性: 'high',
      相关性: 'high',
      公开权限: 'public',
      摘要: 'An archival record of the offer.',
      关联假说id: 'h1',
      关联环节id: 'm-init',
      可观察含义: 'A documented offer should appear in the archive.',
      确定性: 'strong',
      独特性: 'weak',
      检验类型: 'hoop',
      检验结果: 'pass',
      pEgivenH: 0.7,
      pEgivenNotH: 0.4,
      似然判断依据: 'Researcher judgment based on the archival record.',
      主观程度: 'medium',
      依赖组: 'us-archive',
      独立状态: 'assumed_conditionally_independent',
      独立说明: 'Only one item in this group.',
      依赖权重: 1,
      笔记: 'Manual coding.',
      epistemic_source: 'EMPIRICAL_EVIDENCE',
      derived_from_simulation: false,
      derived_from_candidate_mechanism: false,
    },
  ];
}

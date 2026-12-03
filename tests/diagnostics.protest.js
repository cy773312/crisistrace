import { describe, it, expect } from 'vitest';
import { 按id获取场景, 克隆场景 } from '../src/logic/scenarios.js';
import { 运行推演 } from '../src/logic/simulation.js';
import { 提取候选机制, 运行诊断, 诊断摘要 } from '../src/logic/mechanism.js';

const 贝叶斯 = {
  观察: '危机降级',
  假说: [
    { id: 'h1', 名称: '威慑奏效', 先验: 0.5, pEgivenH: 0.6 },
    { id: 'h2', 名称: '相互克制', 先验: 0.5, pEgivenH: 0.4 },
  ],
};

describe('确定性诊断', () => {
  it('没有场景时给出高严重程度提示', () => {
    const 提示 = 运行诊断({});
    expect(提示.some((d) => d.严重程度 === '高')).toBe(true);
  });

  it('未运行推演时提示缺少依据', () => {
    const 提示 = 运行诊断({ 场景: 按id获取场景('cuban-1962'), 贝叶斯 });
    expect(提示.some((d) => d.id === 'd-nosim')).toBe(true);
  });

  it('机制链未确认时提示方法边界', () => {
    const 场景 = 按id获取场景('cuban-1962');
    const 记录 = 运行推演(场景, { 种子: 22 });
    const 机制 = 提取候选机制(记录, 场景);
    const 提示 = 运行诊断({ 场景, 记录, 机制, 贝叶斯 });
    expect(提示.some((d) => d.id === 'd-unconfirmed')).toBe(true);
  });

  it('全部确认后不再提示未确认', () => {
    const 场景 = 按id获取场景('cuban-1962');
    const 记录 = 运行推演(场景, { 种子: 22 });
    const 机制 = 提取候选机制(记录, 场景);
    机制.环节.forEach((s) => { s.确认 = true; });
    const 提示 = 运行诊断({ 场景, 记录, 机制, 贝叶斯 });
    expect(提示.some((d) => d.id === 'd-unconfirmed')).toBe(false);
  });

  it('推演结局与历史对照不同时给出低严重程度说明', () => {
    const 场景 = 克隆场景(按id获取场景('cuban-1962'));
    场景.historical.outcome = '冲突升级';
    const 记录 = 运行推演(场景, { 种子: 22 });
    const 机制 = 提取候选机制(记录, 场景);
    const 提示 = 运行诊断({ 场景, 记录, 机制, 贝叶斯 });
    expect(提示.some((d) => d.id === 'd-history')).toBe(true);
  });

  it('竞争性解释少于两个时提示', () => {
    const 场景 = 按id获取场景('cuban-1962');
    const 记录 = 运行推演(场景, { 种子: 22 });
    const 机制 = 提取候选机制(记录, 场景);
    const 提示 = 运行诊断({ 场景, 记录, 机制, 贝叶斯: { 假说: [贝叶斯.假说[0]] } });
    expect(提示.some((d) => d.id === 'd-bayes-hyp')).toBe(true);
  });

  it('诊断摘要按严重程度统计', () => {
    const 摘要 = 诊断摘要([
      { 严重程度: '高', 类型: '完整性' },
      { 严重程度: '中', 类型: '方法边界' },
      { 严重程度: '中', 类型: '完整性' },
    ]);
    expect(摘要.总计).toBe(3);
    expect(摘要.严重程度.中).toBe(2);
    expect(摘要.类型.完整性).toBe(2);
  });
});

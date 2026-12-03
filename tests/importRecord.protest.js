import { describe, it, expect } from 'vitest';
import { 按id获取场景 } from '../src/logic/scenarios.js';
import { 运行推演 } from '../src/logic/simulation.js';
import { 提取候选机制 } from '../src/logic/mechanism.js';
import { 构建导出记录, 导出JSON } from '../src/logic/exportRecord.js';
import { 解析导入记录, 最大导入字符数 } from '../src/logic/importRecord.js';
import { 导出英文JSON } from '../src/logic/exportRecordEnglish.js';

function 构建文本() {
  const 场景 = 按id获取场景('cuban-1962');
  const 记录 = 运行推演(场景, { 种子: 22 });
  const 机制 = 提取候选机制(记录, 场景);
  机制.环节[0].确认 = true;
  const 贝叶斯 = {
    观察: '危机降级',
    假说: [
      { id: 'h1', 名称: '威慑奏效', 先验: 0.5, pEgivenH: 0.7 },
      { id: 'h2', 名称: '相互克制', 先验: 0.5, pEgivenH: 0.3 },
    ],
  };
  const 证据 = [
    {
      id: 'e1',
      标题: 'EXCOMM transcript',
      引用: 'FRUS 1962, doc. 1',
      日期: '1962-10-16',
      关联假说id: 'h1',
      关联环节id: 机制.环节[0].id,
      可观察含义: 'A blockade was considered before an air strike.',
      确定性: 'strong',
      独特性: 'weak',
      检验类型: 'hoop',
      检验结果: 'pass',
      pEgivenH: 0.8,
      pEgivenNotH: 0.4,
    },
  ];
  const 数据 = 构建导出记录({ 场景, 记录, 机制, 贝叶斯, 证据 });
  return 导出JSON(数据);
}

describe('导入导出的研究记录', () => {
  it('完整往返并保留种子、机制确认状态与贝叶斯输入', () => {
    const r = 解析导入记录(构建文本());
    expect(r.ok).toBe(true);
    expect(r.状态.场景.行为体).toHaveLength(3);
    expect(r.状态.记录.种子).toBe(22);
    expect(r.状态.记录.结局.标签).toBe('妥协降级');
    expect(r.状态.机制.环节.length).toBeGreaterThan(0);
    expect(r.状态.机制.环节[0].确认).toBe(true);
    expect(r.状态.贝叶斯.假说).toHaveLength(2);
    expect(r.状态.证据).toHaveLength(1);
    expect(r.状态.证据[0].标题).toBe('EXCOMM transcript');
    expect(r.状态.证据[0].pEgivenNotH).toBe(0.4);
    expect(r.状态.种子).toBe('22');
  });

  it('拒绝空文件、坏 JSON 与错误 schema', () => {
    expect(解析导入记录('').ok).toBe(false);
    expect(解析导入记录('{bad').ok).toBe(false);
    expect(解析导入记录(JSON.stringify({ schema: 'other' })).ok).toBe(false);
  });

  it('拒绝缺少场景或推演记录的记录', () => {
    const 数据 = JSON.parse(构建文本());
    delete 数据.场景;
    expect(解析导入记录(JSON.stringify(数据)).ok).toBe(false);

    const 数据2 = JSON.parse(构建文本());
    delete 数据2.推演.回合;
    const r = 解析导入记录(JSON.stringify(数据2));
    expect(r.ok).toBe(false);
    expect(r.error).toContain('推演记录');
  });

  it('拒绝场景与推演记录不匹配的文件', () => {
    const 数据 = JSON.parse(构建文本());
    数据.推演.场景id = 'july-1914';
    const r = 解析导入记录(JSON.stringify(数据));
    expect(r.ok).toBe(false);
    expect(r.error).toContain('不匹配');
  });

  it('拒绝超过字符上限的文件', () => {
    const r = 解析导入记录('x'.repeat(最大导入字符数 + 1));
    expect(r.ok).toBe(false);
    expect(r.error).toContain('过大');
  });

  it('导入结果不修改原始 JSON 结构', () => {
    const 原文 = 构建文本();
    const 解析 = JSON.parse(原文);
    解析导入记录(原文);
    expect(JSON.parse(原文)).toEqual(解析);
  });

  it('拒绝 null 嵌套元素与缺失的可复现字段', () => {
    const 变更 = [
      (x) => { x.推演.初始状态 = [null]; },
      (x) => { x.推演.回合[0].互动 = [null]; },
      (x) => { x.推演.行为体终态 = [null]; },
      (x) => { delete x.推演.种子; },
      (x) => { delete x.推演.结局.峰值紧张度; },
      (x) => { x.蒙特卡洛 = { 结局分布: [null], 次数: 10 }; },
    ];
    for (const 修改 of 变更) {
      const 数据 = JSON.parse(构建文本());
      修改(数据);
      expect(解析导入记录(JSON.stringify(数据)).ok).toBe(false);
    }
  });

  it('场景元数据（shortName、tag）可往返', () => {
    const 数据 = JSON.parse(构建文本());
    数据.场景.shortName = '自定义简称';
    数据.场景.tag = '自定义标签';
    const r = 解析导入记录(JSON.stringify(数据));
    expect(r.ok).toBe(true);
    expect(r.状态.场景.shortName).toBe('自定义简称');
    expect(r.状态.场景.tag).toBe('自定义标签');
  });

  it('英文展示 JSON 不是可导入的 canonical 记录', () => {
    const 数据 = JSON.parse(构建文本());
    const r = 解析导入记录(导出英文JSON(数据));
    expect(r.ok).toBe(false);
    expect(r.error).toContain('crisistrace-record/v1');
  });
});

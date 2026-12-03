import { describe, it, expect } from 'vitest';
import {
  信息模式,
  默认信息模式,
  规范化信息模式,
  观察对手能力,
  信息模式说明,
  行为体可见信息,
} from '../../src/information/structure.js';
import { 计算上下文 } from '../../src/decision/context.js';
import { 初始化行为体状态, 初始化信念 } from '../../src/agents/actorState.js';
import { 运行推演 } from '../../src/logic/simulation.js';
import { 规范化场景 } from '../../src/logic/validation.js';
import { 创建空白场景, 克隆场景 } from '../../src/logic/scenarios.js';

function 行为体(覆盖 = {}) {
  return {
    id: 'a',
    名称: '甲',
    简称: '甲',
    角色: '现状维护者',
    颜色: '#000',
    能力: 0.7,
    决心: 0.7,
    风险容忍: 0.4,
    初始信任: 0.4,
    立场: 60,
    利益: [{ 名称: '安全', 权重: 1 }],
    ...覆盖,
  };
}

function 两名() {
  return 初始化信念(
    初始化行为体状态([
      行为体(),
      行为体({ id: 'b', 名称: '乙', 能力: 0.8 }),
    ]),
  );
}

describe('信息结构 · 模式与可见性', () => {
  it('默认完全信息，未知值回退到完全信息', () => {
    expect(默认信息模式).toBe(信息模式.完全信息);
    expect(规范化信息模式('能力不完全信息')).toBe(信息模式.能力不完全信息);
    expect(规范化信息模式('不存在')).toBe(信息模式.完全信息);
    expect(规范化信息模式(undefined)).toBe(信息模式.完全信息);
    expect(信息模式说明[信息模式.完全信息]).toContain('对手能力');
  });

  it('完全信息读取真实能力，不完全信息使用中性估计 0.5', () => {
    expect(观察对手能力({ 能力: 0.8 }, 信息模式.完全信息)).toBe(0.8);
    expect(观察对手能力({ 能力: 0.8 }, 信息模式.能力不完全信息)).toBe(0.5);
    expect(观察对手能力({ 能力: 1.4 }, 信息模式.完全信息)).toBe(1);
    expect(观察对手能力({ 能力: -0.2 }, 信息模式.完全信息)).toBe(0);
  });

  it('可见性审计明确列出隐藏属性', () => {
    expect(行为体可见信息.可见.join('；')).toContain('对手能力（完全信息模式）');
    expect(行为体可见信息.不可见.join('；')).toContain('对手决心');
    expect(行为体可见信息.不可见.join('；')).toContain('对手真实能力（不完全信息模式）');
  });

  it('场景规范化保留合法信息模式，未知值回退完全信息', () => {
    const 合法 = 规范化场景({ name: 'x', parameters: { 信息模式: '能力不完全信息' } });
    expect(合法.parameters.信息模式).toBe(信息模式.能力不完全信息);
    const 非法 = 规范化场景({ name: 'x', parameters: { 信息模式: '未知模式' } });
    expect(非法.parameters.信息模式).toBe(信息模式.完全信息);
  });
});

describe('信息结构 · 上下文与信息泄漏', () => {
  it('上下文按模式给出不同的对手能力观察', () => {
    const 状态 = 两名();
    const 完整 = 计算上下文(状态[0], 状态, null, 0.4, 信息模式.完全信息);
    const 不完全 = 计算上下文(状态[0], 状态, null, 0.4, 信息模式.能力不完全信息);
    expect(完整.对手能力.b).toBe(0.8);
    expect(完整.平均对手能力).toBe(0.8);
    expect(完整.信息模式).toBe(信息模式.完全信息);
    expect(不完全.对手能力.b).toBe(0.5);
    expect(不完全.平均对手能力).toBe(0.5);
    expect(不完全.信息模式).toBe(信息模式.能力不完全信息);
  });

  it('改变对手的决心/风险容忍/立场/利益不会改变己方上下文', () => {
    const 基准 = 两名();
    const 变更 = 两名();
    变更[1] = {
      ...变更[1],
      决心: 0.95,
      风险容忍: 0.9,
      立场值: 95,
      利益: [{ 名称: '其他', 权重: 0.2 }],
    };
    const a = 计算上下文(基准[0], 基准, null, 0.4);
    const b = 计算上下文(变更[0], 变更, null, 0.4);
    expect(b.对手威胁).toEqual(a.对手威胁);
    expect(b.对手能力).toEqual(a.对手能力);
    expect(b.上轮对手合作).toEqual(a.上轮对手合作);
    expect(b.威胁).toBe(a.威胁);
    expect(b.平均对手能力).toBe(a.平均对手能力);
  });

  it('推演记录写入信息模式，且行动上下文使用该模式', () => {
    const 场景 = 克隆场景(创建空白场景());
    场景.行为体[1].能力 = 0.9;
    const 完整 = 运行推演(场景, { 种子: 3, 信息模式: 信息模式.完全信息 });
    const 不完全 = 运行推演(场景, { 种子: 3, 信息模式: 信息模式.能力不完全信息 });
    expect(完整.参数.信息模式).toBe(信息模式.完全信息);
    expect(完整.信息结构.模式).toBe(信息模式.完全信息);
    expect(完整.回合[0].动作[0].上下文.对手能力[场景.行为体[1].id]).toBe(0.9);
    expect(不完全.参数.信息模式).toBe(信息模式.能力不完全信息);
    expect(不完全.信息结构.说明).toContain('中性估计');
    expect(不完全.回合[0].动作[0].上下文.对手能力[场景.行为体[1].id]).toBe(0.5);
  });
});

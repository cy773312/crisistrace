import { describe, it, expect } from 'vitest';
import { 运行推演 } from '../../src/logic/simulation.js';
import { 按id获取场景, 创建空白场景, 克隆场景 } from '../../src/logic/scenarios.js';
import { 行动库 } from '../../src/decision/actionSpace.js';

function 单行为体场景() {
  const 场景 = 创建空白场景();
  场景.id = 'single-actor';
  场景.name = '单行为体测试';
  场景.行为体 = [场景.行为体[0]];
  场景.行为体[0].id = 'solo';
  场景.行为体[0].名称 = '独';
  场景.行为体[0].初始信任 = 0.4;
  场景.行动集 = ['negotiate', 'concede'];
  场景.parameters = { 最大回合: 3, 温度: 0.3, 学习率: 0.2, 初始紧张度: 20, 初始合作度: 0.4 };
  return 场景;
}

function 双行为体场景() {
  const 场景 = 创建空白场景();
  场景.id = 'dyad-test';
  场景.name = '双行为体测试';
  场景.行为体[0].id = 'a';
  场景.行为体[0].名称 = '甲';
  场景.行为体[0].能力 = 0.8;
  场景.行为体[1].id = 'b';
  场景.行为体[1].名称 = '乙';
  场景.行为体[1].能力 = 0.4;
  场景.行动集 = ['concede', 'negotiate', 'signal', 'limited', 'full'];
  场景.parameters = { 最大回合: 4, 温度: 0.4, 学习率: 0.2, 初始紧张度: 30, 初始合作度: 0.4 };
  return 场景;
}

describe('多智能体引擎 · 单行为体', () => {
  it('单行为体可运行，且没有对手时威胁中性、信任不变', () => {
    const 记录 = 运行推演(单行为体场景(), { 种子: 5, 输入策略: 'normalize' });
    expect(记录.回合).toHaveLength(3);
    expect(记录.初始状态).toHaveLength(1);
    for (const 回合 of 记录.回合) {
      expect(回合.动作).toHaveLength(1);
      expect(回合.动作[0].上下文.威胁).toBe(0.5);
      expect(回合.动作[0].上下文.对手威胁).toEqual({});
      expect(回合.互动矩阵).toEqual([]);
    }
    expect(记录.行为体终态[0].最终信任).toBeCloseTo(0.4, 10);
    expect(记录.行为体终态[0].最终威胁信念).toBe(0.5);
  });
});

describe('多智能体引擎 · 双行为体互动', () => {
  it('记录每回合的有序互动矩阵与调度信息', () => {
    const 记录 = 运行推演(双行为体场景(), { 种子: 9 });
    expect(记录.调度).toMatchObject({
      模式: '同步',
      行为体数: 2,
      顺序: ['甲', '乙'],
    });
    for (const 回合 of 记录.回合) {
      expect(回合.互动矩阵).toHaveLength(2);
      for (const row of 回合.互动矩阵) {
        expect(row.来源).not.toBe(row.对象);
        expect(row.对象对来源威胁信念).toBeGreaterThanOrEqual(0);
        expect(row.对象对来源威胁信念).toBeLessThanOrEqual(1);
        expect(row.对象信任).toBeGreaterThanOrEqual(0);
        expect(row.对象信任).toBeLessThanOrEqual(1);
      }
    }
  });

  it('每个行动都带可追溯的决策上下文、类别与目标', () => {
    const 记录 = 运行推演(双行为体场景(), { 种子: 9 });
    for (const 动作 of 记录.回合[0].动作) {
      expect(动作.决策类型).toContain('有限理性');
      expect(动作.行动类别).toBeTruthy();
      expect(动作.目标对象).toBeTruthy();
      expect(动作.上下文.对手威胁).toBeTypeOf('object');
      expect(动作.上下文.对手能力).toBeTypeOf('object');
      expect(动作.上下文.上轮对手合作).toBeTypeOf('object');
    }
  });

  it('行为体参数不同时，各自看到的对手能力不同', () => {
    const 记录 = 运行推演(双行为体场景(), { 种子: 9 });
    const a = 记录.回合[0].动作.find((x) => x.行为体id === 'a');
    const b = 记录.回合[0].动作.find((x) => x.行为体id === 'b');
    expect(a.上下文.对手能力.b).toBeCloseTo(0.4, 10);
    expect(b.上下文.对手能力.a).toBeCloseTo(0.8, 10);
  });
});

describe('多智能体引擎 · 异质性与极端参数', () => {
  it('能力、决心、风险容忍与立场在初始状态中保持可区分', () => {
    const 场景 = 双行为体场景();
    场景.行为体[0] = { ...场景.行为体[0], 能力: 0.9, 决心: 0.8, 风险容忍: 0.2, 立场: 80 };
    场景.行为体[1] = { ...场景.行为体[1], 能力: 0.3, 决心: 0.5, 风险容忍: 0.7, 立场: 55 };
    const 记录 = 运行推演(场景, { 种子: 3 });
    expect(记录.初始状态[0]).toMatchObject({ 能力: 0.9, 决心: 0.8, 风险容忍: 0.2, 立场: 80 });
    expect(记录.初始状态[1]).toMatchObject({ 能力: 0.3, 决心: 0.5, 风险容忍: 0.7, 立场: 55 });
  });

  it('极端温度与学习率下所有数值仍有限且状态有界', () => {
    const 场景 = 双行为体场景();
    for (const 选项 of [
      { 温度: 0.05, 学习率: 0 },
      { 温度: 1.5, 学习率: 0.5 },
      { 初始紧张度: 0, 学习率: 0 },
      { 初始紧张度: 100, 学习率: 0.5 },
    ]) {
      const 记录 = 运行推演(场景, { 种子: 11, ...选项 });
      expect(记录.回合.length).toBeGreaterThan(0);
      expect(记录.回合.length).toBeLessThanOrEqual(4);
      for (const 回合 of 记录.回合) {
        expect(Number.isFinite(回合.紧张度)).toBe(true);
        expect(回合.紧张度).toBeGreaterThanOrEqual(0);
        expect(回合.紧张度).toBeLessThanOrEqual(100);
        for (const 动作 of 回合.动作) {
          expect(Number.isFinite(动作.效用)).toBe(true);
          expect(Number.isFinite(动作.选择概率)).toBe(true);
          expect(动作.选择概率).toBeGreaterThanOrEqual(0);
          expect(动作.选择概率).toBeLessThanOrEqual(1);
        }
      }
    }
  });

  it('危机失控时在回合 3 之后提前终止', () => {
    const 场景 = 按id获取场景('july-1914');
    const 记录 = 运行推演(场景, { 种子: 1, 初始紧张度: 100, 最大回合: 10 });
    expect(记录.回合).toHaveLength(3);
    expect(记录.回合[2].紧张度).toBeGreaterThanOrEqual(96);
  });
});

describe('多智能体引擎 · 行动约束与复现', () => {
  it('场景行动集限制候选行动，干预不可用行动会被忽略', () => {
    const 场景 = 单行为体场景();
    for (let 种子 = 1; 种子 <= 10; 种子++) {
      const 记录 = 运行推演(场景, {
        种子,
        输入策略: 'normalize',
        干预: { 回合: 2, 行为体id: 'solo', 行动: 'full' },
      });
      expect(记录.干预).toBeNull();
      for (const 回合 of 记录.回合) {
        for (const 动作 of 回合.动作) {
          expect(['negotiate', 'concede']).toContain(动作.行动);
          expect(动作.候选效用).toHaveLength(2);
        }
      }
    }
  });

  it('相同种子完全一致，不同种子可以不同', () => {
    const 场景 = 双行为体场景();
    const a = 运行推演(场景, { 种子: 22 });
    const b = 运行推演(场景, { 种子: 22 });
    const c = 运行推演(场景, { 种子: 7 });
    expect(a).toEqual(b);
    expect(a.回合.map((t) => t.紧张度)).not.toEqual(c.回合.map((t) => t.紧张度));
  });

  it('古巴导弹危机 seed 22 的数值保持基线', () => {
    const 记录 = 运行推演(按id获取场景('cuban-1962'), { 种子: 22 });
    expect(记录.结局.标签).toBe('妥协降级');
    expect(记录.结局.最终紧张度).toBeCloseTo(26.8, 10);
    expect(记录.结局.峰值紧张度).toBeCloseTo(88.11, 10);
    expect(记录.回合).toHaveLength(10);
  });
});

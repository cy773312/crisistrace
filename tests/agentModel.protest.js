import { describe, it, expect } from 'vitest';
import {
  初始化行为体状态,
  初始化信念,
  信念敌意,
  更新信念,
  更新信任,
  计算效用分解,
  生成效用表,
  选择行动,
  行动库,
} from '../src/logic/agentModel.js';
import { 创建随机数, softmax } from '../src/logic/rng.js';

function 两名行为体(覆盖 = {}) {
  const 基础 = {
    id: 'a', 名称: '甲', 简称: '甲', 角色: '现状维护者', 颜色: '#000',
    能力: 0.7, 决心: 0.7, 风险容忍: 0.4, 初始信任: 0.4, 立场: 60, 利益: [],
  };
  return 初始化信念(
    初始化行为体状态([
      { ...基础, ...覆盖 },
      { ...基础, id: 'b', 名称: '乙', 简称: '乙', ...(覆盖.对方 || {}) },
    ]),
  );
}

const 上下文 = { 威胁: 0.6, 平均对手能力: 0.7, 上轮合作度: 0.3 };

describe('智能体模型 · 贝叶斯信念', () => {
  it('观察到升级行动会提高对手敌意信念', () => {
    const states = 两名行为体();
    const 之前 = 信念敌意(states[0].信念矩阵.b);
    更新信念(states, { a: 'signal', b: 'full' }, 0.2);
    const 之后 = 信念敌意(states[0].信念矩阵.b);
    expect(之后).toBeGreaterThan(之前);
  });

  it('观察到合作行动会降低对手敌意信念', () => {
    const states = 两名行为体();
    const 之前 = 信念敌意(states[0].信念矩阵.b);
    更新信念(states, { a: 'signal', b: 'concede' }, 0.2);
    const 之后 = 信念敌意(states[0].信念矩阵.b);
    expect(之后).toBeLessThan(之前);
  });

  it('信念矩阵对每个对手都有 Beta 参数', () => {
    const states = 两名行为体();
    const b = states[0].信念矩阵.b;
    expect(b.alpha).toBeGreaterThan(0);
    expect(b.beta).toBeGreaterThan(0);
  });
});

describe('智能体模型 · 信任学习', () => {
  it('对手合作时信任上升', () => {
    const states = 两名行为体();
    更新信任(states, { a: 'signal', b: 'concede' }, 0.2);
    expect(states[0].信任).toBeGreaterThan(0.4);
  });

  it('对手升级时信任下降', () => {
    const states = 两名行为体();
    更新信任(states, { a: 'signal', b: 'full' }, 0.2);
    expect(states[0].信任).toBeLessThan(0.4);
  });
});

describe('智能体模型 · 行动选择', () => {
  it('softmax 概率之和为 1', () => {
    const p = softmax([0.1, 0.5, 0.9, 1.2], 0.3);
    expect(p.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 6);
  });

  it('相同种子产生相同行动选择', () => {
    const states = 两名行为体();
    const 表 = 生成效用表(states[0], 上下文);
    const a = 选择行动(表, 0.3, 创建随机数(42));
    const b = 选择行动(表, 0.3, 创建随机数(42));
    expect(a).toEqual(b);
  });

  it('效用分解的四位小数之和严格等于总效用', () => {
    const states = 两名行为体();
    for (const action of 行动库) {
      const { 分解, 效用 } = 计算效用分解(states[0], action, 上下文);
      const 合计 = Object.values(分解).reduce((a, b) => a + b, 0);
      // 决策卡按四位小数展示每一项；这里的相等必须能被评委当场逐项加出来。
      expect(Number(合计.toFixed(4))).toBe(效用);
    }
  });

  it('利益权重总和会影响利益收益', () => {
    const 低显著 = 两名行为体({ 利益: [{ 名称: '安全', 权重: 0.2 }] })[0];
    const 高显著 = 两名行为体({
      利益: [
        { 名称: '安全', 权重: 1 },
        { 名称: '经济', 权重: 0.5 },
      ],
    })[0];
    const 行动 = 行动库.find((a) => a.key === 'signal');
    const 低 = 计算效用分解(低显著, 行动, 上下文).分解.利益收益;
    const 高 = 计算效用分解(高显著, 行动, 上下文).分解.利益收益;
    expect(高).toBeGreaterThan(低);
  });

  it('角色权重随效用分解返回，供界面显示实际公式', () => {
    const 调解者 = 两名行为体({ 角色: '调解者' })[0];
    const { 权重, 分解, 效用 } = 计算效用分解(
      调解者,
      行动库.find((a) => a.key === 'negotiate'),
      上下文,
    );
    expect(权重.安全).toBe(0.25);
    expect(权重.合作).toBe(1.9);
    expect(权重.升级).toBe(1.7);
    expect(Number(Object.values(分解).reduce((a, b) => a + b, 0).toFixed(4))).toBe(效用);
  });

  it('调解者相对普通行为体更偏好磋商而非全面升级', () => {
    const 普通 = 两名行为体()[0];
    const 调解者 = 两名行为体({ 角色: '调解者' })[0];
    const 普通差值 =
      计算效用分解(普通, 行动库.find((a) => a.key === 'negotiate'), 上下文).效用 -
      计算效用分解(普通, 行动库.find((a) => a.key === 'full'), 上下文).效用;
    const 调解差值 =
      计算效用分解(调解者, 行动库.find((a) => a.key === 'negotiate'), 上下文).效用 -
      计算效用分解(调解者, 行动库.find((a) => a.key === 'full'), 上下文).效用;
    expect(调解差值).toBeGreaterThan(普通差值);
  });
});

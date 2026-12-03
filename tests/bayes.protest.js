import { describe, it, expect } from 'vitest';
import {
  计算似然比,
  计算证据权重,
  计算多假说后验,
  计算相对证据,
  生成贝叶斯对照表,
} from '../src/logic/bayes.js';

const 假说 = [
  { id: 'h1', 名称: '威慑奏效', 先验: 0.4, pEgivenH: 0.7 },
  { id: 'h2', 名称: '相互克制', 先验: 0.35, pEgivenH: 0.4 },
  { id: 'h3', 名称: '误判升级', 先验: 0.25, pEgivenH: 0.2 },
];

describe('贝叶斯比较', () => {
  it('后验概率归一化为 1', () => {
    const { 后验, 错误 } = 计算多假说后验(假说);
    expect(错误).toEqual([]);
    const 合计 = Object.values(后验).reduce((a, b) => a + b, 0);
    expect(合计).toBeCloseTo(1, 10);
  });

  it('后验与先验×似然成正比', () => {
    const { 后验 } = 计算多假说后验(假说);
    const a = 后验.h1 / 后验.h3;
    const b = (0.4 * 0.7) / (0.25 * 0.2);
    expect(a).toBeCloseTo(b, 8);
  });

  it('先验和不等于 1 时返回错误，而不是静默归一化', () => {
    const 结果 = 计算多假说后验([
      { id: 'a', 名称: 'A', 先验: 0.7, pEgivenH: 0.5 },
      { id: 'b', 名称: 'B', 先验: 0.7, pEgivenH: 0.5 },
    ]);
    expect(结果.错误.some((e) => e.includes('先验概率之和'))).toBe(true);
    expect(结果.后验).toEqual({});
  });

  it('重复解释 id 返回错误而不是折叠后验', () => {
    const 结果 = 计算多假说后验([
      { id: 'h1', 名称: 'First', 先验: 0.5, pEgivenH: 0.9 },
      { id: 'h1', 名称: 'Second', 先验: 0.5, pEgivenH: 0.1 },
    ]);
    expect(结果.错误.some((e) => e.includes('Duplicate'))).toBe(true);
    expect(结果.后验).toEqual({});
  });

  it('无效先验或似然返回错误', () => {
    const r1 = 计算多假说后验([{ id: 'x', 名称: 'X', 先验: 0, pEgivenH: 0.5 }]);
    expect(r1.错误.length).toBeGreaterThan(0);
    const r2 = 计算多假说后验([{ id: 'x', 名称: 'X', 先验: 0.5, pEgivenH: 1.4 }]);
    expect(r2.错误.length).toBeGreaterThan(0);
  });

  it('似然比与证据权重数值正确', () => {
    const { lr } = 计算似然比(0.8, 0.2);
    expect(lr).toBeCloseTo(4);
    const { woe, 强度 } = 计算证据权重(4);
    expect(woe).toBeCloseTo(6.0206, 3);
    expect(强度).toBe('中等');
  });

  it('零分母的似然比为无穷大或未定义', () => {
    expect(计算似然比(0.5, 0).lr).toBe(Infinity);
    expect(计算似然比(0, 0).lr).toBeNull();
  });

  it('相对证据以第一个解释为参照', () => {
    const { 相对 } = 计算相对证据(假说);
    expect(相对.h1.lr).toBe(1);
    expect(相对.h2.lr).toBeCloseTo(0.4 / 0.7, 6);
  });

  it('对照表包含后验与证据强度', () => {
    const 表 = 生成贝叶斯对照表(假说);
    expect(表.错误).toEqual([]);
    expect(表.行).toHaveLength(3);
    for (const 行 of 表.行) expect(行.后验).toBeGreaterThan(0);
  });

  it('NaN 不会被当作“决定性支持”', () => {
    expect(计算似然比(NaN, 0.5).lr).toBeNull();
    expect(计算似然比(0.5, NaN).lr).toBeNull();
    expect(计算证据权重(NaN).woe).toBeNull();
    expect(计算证据权重(NaN).强度).toBe('无效');
    const 表 = 生成贝叶斯对照表([
      { id: 'a', 名称: 'A', 先验: 0.5, pEgivenH: NaN },
      { id: 'b', 名称: 'B', 先验: 0.5, pEgivenH: 0.5 },
    ]);
    expect(表.行[1].证据强度).toBe('无效');
    expect(表.错误.length).toBeGreaterThan(0);
  });
});

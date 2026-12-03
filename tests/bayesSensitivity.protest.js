import { describe, it, expect } from 'vitest';
import {
  先验敏感性,
  似然敏感性,
  生成贝叶斯敏感性,
} from '../src/logic/bayesSensitivity.js';

const 假说 = [
  { id: 'h1', 名称: '威慑奏效', 先验: 0.5, pEgivenH: 0.8 },
  { id: 'h2', 名称: '相互克制', 先验: 0.5, pEgivenH: 0.4 },
];

describe('贝叶斯先验敏感性', () => {
  it('后验区间包含基线，且样本数为 1+2n', () => {
    const 结果 = 先验敏感性(假说, { 扰动: 0.1 });
    expect(结果.错误).toEqual([]);
    expect(结果.样本数).toBe(5);
    const h1 = 结果.行.find((r) => r.id === 'h1');
    expect(h1.后验下限).toBeLessThanOrEqual(h1.基线后验);
    expect(h1.后验上限).toBeGreaterThanOrEqual(h1.基线后验);
    expect(h1.后验跨度).toBeGreaterThan(0);
  });

  it('先验扰动后仍保持先验和为 1', () => {
    // 通过公开 API 的区间间接检查：结果不应出现先验和错误。
    const 结果 = 先验敏感性(假说, { 扰动: 0.2 });
    expect(结果.错误).toEqual([]);
  });

  it('无效先验和返回错误而不是伪造区间', () => {
    const 结果 = 先验敏感性([
      { id: 'h1', 名称: 'A', 先验: 0.7, pEgivenH: 0.5 },
      { id: 'h2', 名称: 'B', 先验: 0.7, pEgivenH: 0.5 },
    ]);
    expect(结果.行).toEqual([]);
    expect(结果.错误.join(' ')).toContain('先验');
  });
});

describe('贝叶斯似然敏感性', () => {
  it('后验区间包含基线，且似然扰动改变后验', () => {
    const 结果 = 似然敏感性(假说, { 扰动: 0.1 });
    expect(结果.错误).toEqual([]);
    expect(结果.样本数).toBe(5);
    const h1 = 结果.行.find((r) => r.id === 'h1');
    expect(h1.后验下限).toBeLessThanOrEqual(h1.基线后验);
    expect(h1.后验上限).toBeGreaterThanOrEqual(h1.基线后验);
    expect(h1.后验跨度).toBeGreaterThan(0);
  });

  it('扰动被钳制在 [0,1]，不产生无效概率', () => {
    const 结果 = 似然敏感性([
      { id: 'h1', 名称: 'A', 先验: 0.5, pEgivenH: 0.0 },
      { id: 'h2', 名称: 'B', 先验: 0.5, pEgivenH: 1.0 },
    ], { 扰动: 0.5 });
    expect(结果.错误).toEqual([]);
    expect(结果.行.every((r) => r.后验下限 >= 0 && r.后验上限 <= 1)).toBe(true);
  });
});

describe('贝叶斯敏感性汇总', () => {
  it('同时返回先验与似然敏感性，并带边界说明', () => {
    const 结果 = 生成贝叶斯敏感性(假说, { 扰动: 0.1 });
    expect(结果.先验.行).toHaveLength(2);
    expect(结果.似然.行).toHaveLength(2);
    expect(结果.说明).toContain('不是概率分布');
    expect(结果.说明).toContain('不是因果稳健性');
  });

  it('同一输入结果确定', () => {
    expect(生成贝叶斯敏感性(假说)).toEqual(生成贝叶斯敏感性(假说));
  });
});

import { describe, it, expect } from 'vitest';
import { 按id获取场景, 克隆场景 } from '../src/logic/scenarios.js';
import { 运行蒙特卡洛, 敏感性分析 } from '../src/logic/simulation.js';
import { 威尔逊区间 } from '../src/logic/statistics.js';

describe('蒙特卡洛', () => {
  it('结局分布次数之和等于运行次数', () => {
    const mc = 运行蒙特卡洛(按id获取场景('cuban-1962'), { 次数: 60, 种子: 5 });
    const 合计 = mc.结局分布.reduce((a, d) => a + d.次数, 0);
    expect(合计).toBe(60);
  });

  it('占比之和约为 1', () => {
    const mc = 运行蒙特卡洛(按id获取场景('july-1914'), { 次数: 60, 种子: 5 });
    const 合计 = mc.结局分布.reduce((a, d) => a + d.占比, 0);
    expect(合计).toBeCloseTo(1, 3);
  });

  it('相同种子结果可复现', () => {
    const 场景 = 按id获取场景('us-japan-semiconductor-1986');
    const a = 运行蒙特卡洛(场景, { 次数: 40, 种子: 9 });
    const b = 运行蒙特卡洛(场景, { 次数: 40, 种子: 9 });
    expect(a).toEqual(b);
  });

  it('升级概率在 [0,1] 内', () => {
    const mc = 运行蒙特卡洛(按id获取场景('july-1914'), { 次数: 40, 种子: 3 });
    expect(mc.升级概率).toBeGreaterThanOrEqual(0);
    expect(mc.升级概率).toBeLessThanOrEqual(1);
  });

  it('升级概率只统计冲突升级，未降级概率单列持续对抗', () => {
    const mc = 运行蒙特卡洛(按id获取场景('us-japan-semiconductor-1986'), { 次数: 100, 种子: 20261030 });
    const 升级 = mc.结局分布.find((d) => d.标签 === '冲突升级')?.次数 || 0;
    const 对抗 = mc.结局分布.find((d) => d.标签 === '持续对抗')?.次数 || 0;
    expect(mc.升级概率).toBeCloseTo(升级 / mc.次数, 4);
    expect(mc.未降级概率).toBeCloseTo((升级 + 对抗) / mc.次数, 4);
    expect(mc.未降级概率).toBeGreaterThanOrEqual(mc.升级概率);
  });

  it('NaN 次数回退到默认值而不是产生空结果', () => {
    const mc = 运行蒙特卡洛(按id获取场景('cuban-1962'), { 次数: NaN, 抖动: NaN, 种子: '' });
    expect(mc.次数).toBe(200);
    expect(mc.抖动).toBeCloseTo(0.1);
    expect(Number.isFinite(mc.升级概率)).toBe(true);
    expect(mc.结局分布.length).toBeGreaterThan(0);
  });

  it('不会修改传入的场景', () => {
    const 场景 = 按id获取场景('cuban-1962');
    const 快照 = JSON.stringify(场景);
    运行蒙特卡洛(场景, { 次数: 10, 种子: 1 });
    expect(JSON.stringify(场景)).toBe(快照);
  });

  it('模型内升级频率带 Wilson 95% 置信区间', () => {
    const mc = 运行蒙特卡洛(按id获取场景('cuban-1962'), { 次数: 200, 种子: 22 });
    const ci = mc.升级频率置信区间;
    expect(ci.错误).toBeNull();
    expect(ci.下限).toBeGreaterThanOrEqual(0);
    expect(ci.上限).toBeLessThanOrEqual(1);
    expect(ci.下限).toBeLessThanOrEqual(mc.升级概率 + 1e-9);
    expect(ci.上限).toBeGreaterThanOrEqual(mc.升级概率 - 1e-9);
    expect(mc.升级次数).toBe(Math.round(mc.升级概率 * mc.次数));
  });

  it('Wilson 区间对 20/200 给出合理的 95% 区间', () => {
    const ci = 威尔逊区间(20, 200);
    expect(ci.下限).toBeCloseTo(0.066, 2);
    expect(ci.上限).toBeCloseTo(0.146, 2);
  });

  it('Wilson 区间拒绝非法输入', () => {
    expect(威尔逊区间(1, 0).错误).toBeTruthy();
    expect(威尔逊区间(5, 2).错误).toBeTruthy();
  });
});

describe('敏感性分析', () => {
  it('按影响绝对值降序返回结果', () => {
    const 结果 = 敏感性分析(克隆场景(按id获取场景('us-japan-semiconductor-1986')), { 次数: 20, 种子: 2 });
    expect(结果.结果.length).toBeGreaterThan(0);
    for (let i = 1; i < 结果.结果.length; i++) {
      expect(Math.abs(结果.结果[i - 1].变化量)).toBeGreaterThanOrEqual(
        Math.abs(结果.结果[i].变化量) - 1e-9,
      );
    }
  });
});

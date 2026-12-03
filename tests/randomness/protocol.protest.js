import { describe, it, expect } from 'vitest';
import { 按id获取场景, 克隆场景 } from '../../src/logic/scenarios.js';
import { 运行推演 } from '../../src/logic/simulation.js';
import { 派生流种子, 创建决策随机数 } from '../../src/logic/randomStreams.js';
import {
  构建固定设计,
  运行参数蒙特卡洛,
} from '../../src/monte_carlo/index.js';
import { 参数种子, 模拟种子 } from '../../src/monte_carlo/seeds.js';

function 按行为体动作(记录) {
  return 记录.回合.map((回合) => Object.fromEntries(
    回合.动作.map((动作) => [动作.行为体id, 动作.行动]),
  ));
}

describe('随机流协议 · actor_round 行为', () => {
  it('actor_round 下行为体顺序不影响每个行为体的行动与紧张度', () => {
    const 正序 = 克隆场景(按id获取场景('cuban-1962'));
    const 逆序 = 克隆场景(正序);
    逆序.行为体 = [...逆序.行为体].reverse();
    const a = 运行推演(正序, { 种子: 22, 随机流模式: 'actor_round' });
    const b = 运行推演(逆序, { 种子: 22, 随机流模式: 'actor_round' });
    expect(按行为体动作(a)).toEqual(按行为体动作(b));
    expect(a.回合.map((t) => t.紧张度)).toEqual(b.回合.map((t) => t.紧张度));
  });

  it('single_shared 下行为体顺序可能改变轨迹，因此不是顺序不变接口', () => {
    const 正序 = 克隆场景(按id获取场景('cuban-1962'));
    const 逆序 = 克隆场景(正序);
    逆序.行为体 = [...逆序.行为体].reverse();
    let 观察到差异 = false;
    for (let 种子 = 1; 种子 <= 10; 种子 += 1) {
      const a = 运行推演(正序, { 种子, 随机流模式: 'single_shared' });
      const b = 运行推演(逆序, { 种子, 随机流模式: 'single_shared' });
      if (JSON.stringify(a.回合.map((t) => t.紧张度)) !== JSON.stringify(b.回合.map((t) => t.紧张度))) {
        观察到差异 = true;
        break;
      }
    }
    expect(观察到差异).toBe(true);
  });

  it('actor_round 的流种子由 (种子, 回合, 行为体id) 稳定派生', () => {
    expect(派生流种子(22, 3, 'us')).toBe(派生流种子(22, 3, 'us'));
    expect(派生流种子(22, 3, 'us')).not.toBe(派生流种子(22, 3, 'ussr'));
    expect(派生流种子(22, 3, 'us')).not.toBe(派生流种子(23, 3, 'us'));
    const 流 = 创建决策随机数({ 种子: 22, 回合: 3, 行为体id: 'us', 模式: 'actor_round' });
    expect(流.rand).toBeTypeOf('function');
    expect(流.流id).toContain('actor-round:22:3:us');
  });

  it('actor_round 下无干预分支与基线逐位一致', () => {
    const 场景 = 按id获取场景('cuban-1962');
    const 基线 = 运行推演(场景, { 种子: 22, 随机流模式: 'actor_round' });
    const 重跑 = 运行推演(场景, { 种子: 22, 随机流模式: 'actor_round' });
    expect(重跑.回合).toEqual(基线.回合);
    expect(重跑.事件).toEqual(基线.事件);
  });
});

describe('蒙特卡洛种子协议', () => {
  it('参数流与模拟流使用不同偏移', () => {
    expect(参数种子(20261030, 0)).not.toBe(模拟种子(20261030, 0));
  });

  it('默认 200 次重复没有可检出的种子碰撞', () => {
    const 场景 = 按id获取场景('cuban-1962');
    const 结果 = 运行参数蒙特卡洛(场景, 构建固定设计(场景), {
      次数: 200,
      种子: 20261030,
      保留轨迹: false,
    });
    expect(结果.ok).toBe(true);
    expect(结果.warnings.join(' ')).not.toMatch(/Seed-domain collision/);
  });

  it('5000 次重复报告种子域碰撞，而不是宣称完全不相交', () => {
    const 场景 = 按id获取场景('cuban-1962');
    const 结果 = 运行参数蒙特卡洛(场景, 构建固定设计(场景), {
      次数: 5000,
      种子: 20261030,
      保留轨迹: false,
    });
    expect(结果.ok).toBe(true);
    expect(结果.warnings.join(' ')).toMatch(/Seed-domain collision/);
  });
});

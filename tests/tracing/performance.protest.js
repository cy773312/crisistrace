import { describe, it, expect } from 'vitest';
import { 运行推演 } from '../../src/logic/simulation.js';
import { 按id获取场景 } from '../../src/logic/scenarios.js';

describe('事件追踪 · 数据大小与行为一致性', () => {
  it('开启追踪不改变数值轨迹，事件体积在合理范围', () => {
    const 场景 = 按id获取场景('cuban-1962');
    const 开启 = 运行推演(场景, { 种子: 22 });
    const 关闭 = 运行推演(场景, { 种子: 22, 追踪: false });
    expect(关闭.回合).toEqual(开启.回合);
    expect(关闭.结局).toEqual(开启.结局);
    expect(开启.事件.length).toBeGreaterThan(100);
    expect(开启.事件.length).toBeLessThan(500);
    expect(JSON.stringify(开启.事件).length).toBeLessThan(500_000);
  });

  it('事件中不保存整段场景快照，避免重复冗余', () => {
    const 记录 = 运行推演(按id获取场景('cuban-1962'), { 种子: 22 });
    for (const e of 记录.事件) {
      expect(e.scenario_snapshot).toBeUndefined();
      expect(e.场景快照).toBeUndefined();
    }
  });
});

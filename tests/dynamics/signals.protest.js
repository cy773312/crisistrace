import { describe, it, expect } from 'vitest';
import { 解释信号, 信号解释说明 } from '../../src/beliefs/signals.js';
import { 行动映射 } from '../../src/decision/actionSpace.js';

describe('战略信号 · 观察与解释', () => {
  it('行动本身可观察，意图不可观察', () => {
    const 信号 = 解释信号(行动映射.signal);
    expect(信号.行动).toBe('signal');
    expect(信号.行动标签).toBe('信号展示');
    expect(信号.观察攻击性).toBe(0.34);
    expect(信号.意图).toBe('不可观察');
    expect(信号.解释).toContain('不能直接观察意图');
  });

  it('确定性观察偏差可高估或低估攻击性，并被钳制', () => {
    expect(解释信号(行动映射.signal, { 观察偏差: 0.2 }).观察攻击性).toBeCloseTo(0.54, 10);
    expect(解释信号(行动映射.signal, { 观察偏差: -0.2 }).观察攻击性).toBeCloseTo(0.14, 10);
    expect(解释信号(行动映射.full, { 观察偏差: 0.5 }).观察攻击性).toBe(1);
    expect(解释信号(行动映射.concede, { 观察偏差: -0.5 }).观察攻击性).toBe(0);
  });

  it('没有行动时返回空解释', () => {
    const 信号 = 解释信号(null);
    expect(信号.行动).toBeNull();
    expect(信号.观察攻击性).toBe(0);
    expect(信号.意图).toBe('不可观察');
  });

  it('明确列出未建模的私下信号与信号成本', () => {
    expect(信号解释说明.未建模).toContain('私下信号');
    expect(信号解释说明.未建模).toContain('信号成本');
    expect(信号解释说明.误判).toContain('不使用随机噪声');
  });
});

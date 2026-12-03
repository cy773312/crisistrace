import { describe, it, expect } from 'vitest';
import {
  同步调度,
  行动顺序,
  构建调度信息,
} from '../../src/agents/scheduler.js';
import {
  初始化行为体状态,
  初始化信念,
  信念敌意,
} from '../../src/agents/actorState.js';
import { 更新信念, 更新信任 } from '../../src/interaction/beliefUpdate.js';
import { 运行推演 } from '../../src/logic/simulation.js';
import { 按id获取场景, 克隆场景 } from '../../src/logic/scenarios.js';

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

function 三人状态() {
  return 初始化信念(
    初始化行为体状态([
      行为体(),
      行为体({ id: 'b', 名称: '乙' }),
      行为体({ id: 'c', 名称: '丙' }),
    ]),
  );
}

function 深拷贝(x) {
  return JSON.parse(JSON.stringify(x));
}

describe('更新调度 · 同步语义', () => {
  it('调度元数据明确声明同步决策与回合末统一更新', () => {
    expect(同步调度.模式).toBe('同步');
    expect(同步调度.行动顺序).toBe('列表顺序');
    expect(同步调度.状态更新).toBe('回合末统一');
    expect(同步调度.说明).toContain('同一回合');
  });

  it('行动顺序返回副本，不修改输入状态表', () => {
    const states = 三人状态();
    const 顺序 = 行动顺序(states);
    expect(顺序.map((s) => s.id)).toEqual(['a', 'b', 'c']);
    顺序.reverse();
    expect(states.map((s) => s.id)).toEqual(['a', 'b', 'c']);
  });

  it('构建调度信息报告行为体数与顺序', () => {
    const info = 构建调度信息(三人状态());
    expect(info).toMatchObject({
      模式: '同步',
      行为体数: 3,
      顺序: ['甲', '乙', '丙'],
    });
  });
});

describe('更新调度 · 遍历顺序不改变更新结果', () => {
  it('信念更新在行为体顺序反转后结果一致', () => {
    const 正序 = 三人状态();
    const 逆序 = 深拷贝(正序).reverse();
    const 动作 = { a: 'full', b: 'concede', c: 'signal' };
    更新信念(正序, 动作, 0.3);
    更新信念(逆序, 动作, 0.3);
    const 正 = Object.fromEntries(
      正序.map((s) => [s.id, Object.fromEntries(
        Object.entries(s.信念矩阵).map(([id, b]) => [id, 信念敌意(b)]),
      )]),
    );
    const 逆 = Object.fromEntries(
      逆序.map((s) => [s.id, Object.fromEntries(
        Object.entries(s.信念矩阵).map(([id, b]) => [id, 信念敌意(b)]),
      )]),
    );
    expect(逆).toEqual(正);
  });

  it('信任更新在行为体顺序反转后结果一致', () => {
    const 正序 = 三人状态();
    const 逆序 = 深拷贝(正序).reverse();
    const 动作 = { a: 'full', b: 'concede', c: 'signal' };
    更新信任(正序, 动作, 0.3);
    更新信任(逆序, 动作, 0.3);
    const 正 = Object.fromEntries(正序.map((s) => [s.id, s.信任]));
    const 逆 = Object.fromEntries(逆序.map((s) => [s.id, s.信任]));
    expect(逆).toEqual(正);
  });
});

describe('更新调度 · 回合边界', () => {
  it('第一回合使用场景初始合作度，后续回合使用上一回合行动', () => {
    const 场景 = 克隆场景(按id获取场景('cuban-1962'));
    const 记录 = 运行推演(场景, { 种子: 22 });
    for (const 动作 of 记录.回合[0].动作) {
      expect(动作.上下文.上轮合作度).toBeCloseTo(0.35, 10);
    }
    const 第一回合 = 记录.回合[0].动作;
    const 第二回合 = 记录.回合[1].动作;
    for (const 当前 of 第二回合) {
      for (const 对手 of 第一回合) {
        if (对手.行为体id === 当前.行为体id) continue;
        expect(当前.上下文.上轮对手合作[对手.行为体id]).toBeCloseTo(
          1 - 对手.攻击性,
          10,
        );
      }
    }
  });

  it('记录中的行动顺序与场景行为体顺序一致', () => {
    const 场景 = 克隆场景(按id获取场景('cuban-1962'));
    场景.行为体.reverse();
    const 记录 = 运行推演(场景, { 种子: 22 });
    expect(记录.回合[0].动作.map((a) => a.行为体id)).toEqual(['cuba', 'ussr', 'us']);
  });
});

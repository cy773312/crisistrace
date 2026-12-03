import { describe, it, expect } from 'vitest';
import { 按id获取场景 } from '../src/logic/scenarios.js';
import { 运行推演 } from '../src/logic/simulation.js';
import { 提取候选机制, 识别机制标签, 机制确认进度 } from '../src/logic/mechanism.js';

function 生成() {
  const 场景 = 按id获取场景('cuban-1962');
  const 记录 = 运行推演(场景, { 种子: 22 });
  return { 场景, 记录, 机制: 提取候选机制(记录, 场景) };
}

describe('机制链提取', () => {
  it('包含初始条件、关键决策、互动机制与结果环节', () => {
    const { 机制 } = 生成();
    const 类型 = 机制.环节.map((s) => s.类型);
    expect(类型).toContain('初始条件');
    expect(类型).toContain('关键决策');
    expect(类型).toContain('互动机制');
    expect(类型).toContain('结果');
  });

  it('每个环节都有可追溯锚点', () => {
    const { 机制 } = 生成();
    for (const 步 of 机制.环节) {
      expect(步.锚点.length).toBeGreaterThan(0);
    }
  });

  it('所有环节默认是候选状态，不自动视为已确认', () => {
    const { 机制 } = 生成();
    expect(机制.环节.every((s) => s.确认 === false)).toBe(true);
    const 进度 = 机制确认进度(机制);
    expect(进度.已确认).toBe(0);
    expect(进度.完成).toBe(false);
  });

  it('研究者确认全部环节后进度完成', () => {
    const { 机制 } = 生成();
    机制.环节.forEach((s) => { s.确认 = true; });
    expect(机制确认进度(机制).完成).toBe(true);
  });
});

describe('机制标签', () => {
  it('七月危机识别出升级类机制', () => {
    const 场景 = 按id获取场景('july-1914');
    const 记录 = 运行推演(场景, { 种子: 20261030 });
    const 标签 = 识别机制标签(记录);
    expect(标签).toContain('Repeated mutual escalation');
  });

  it('古巴危机种子 22 的机制标签非空', () => {
    const { 记录 } = 生成();
    expect(识别机制标签(记录).length).toBeGreaterThan(0);
  });

  it('升级标签只依据轨迹特征，不读取最终结局标签', () => {
    const 回合 = [
      { 回合: 1, 紧张度: 30, 攻击性: { 平均: 0.1 }, 互动: [], 动作: [] },
      { 回合: 2, 紧张度: 40, 攻击性: { 平均: 0.2 }, 互动: [], 动作: [] },
      { 回合: 3, 紧张度: 50, 攻击性: { 平均: 0.4 }, 互动: [], 动作: [] },
      { 回合: 4, 紧张度: 60, 攻击性: { 平均: 0.5 }, 互动: [], 动作: [] },
    ];
    const 基础 = {
      回合: 回合,
      结局: { 标签: '僵持', 初始紧张度: 30, 峰值紧张度: 60 },
      行为体终态: [],
    };
    const 标签 = 识别机制标签(基础);
    expect(标签).toContain('Repeated mutual escalation');
    expect(识别机制标签({ ...基础, 结局: { ...基础.结局, 标签: '冲突升级' } }))
      .toEqual(标签);
  });

  it('古巴危机种子 22 同时识别出升级与降级机制', () => {
    const { 记录 } = 生成();
    const 标签 = 识别机制标签(记录);
    expect(标签).toContain('Repeated mutual escalation');
    expect(标签).toContain('De-escalation pattern');
  });
});

describe('关键回合选取', () => {
  it('机制链覆盖紧张度最大转折回合', () => {
    const { 记录, 机制 } = 生成();
    const 转折 = 记录.结局.转折回合;
    const 覆盖 = 机制.环节.some((s) => s.锚点.includes(`turn-${转折}`));
    expect(覆盖).toBe(true);
  });

  it('null 记录不会让机制提取抛错', () => {
    expect(() => 识别机制标签(null)).not.toThrow();
    expect(识别机制标签(null)).toEqual(['Not identified']);
    expect(() => 提取候选机制(null, null)).not.toThrow();
    expect(提取候选机制(null, null).环节.length).toBeGreaterThan(0);
  });
});

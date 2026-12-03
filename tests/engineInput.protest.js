import { describe, it, expect } from 'vitest';
import { 按id获取场景, 克隆场景 } from '../src/logic/scenarios.js';
import { 运行推演 } from '../src/logic/simulation.js';
import {
  验证引擎输入,
  EngineInputError,
} from '../src/logic/engineInput.js';

function 古巴() {
  return 按id获取场景('cuban-1962');
}

describe('引擎入口校验 · 输入拒绝与显式规范化', () => {
  it('合法预设通过严格校验，且严格模式与规范化模式结果一致', () => {
    const 场景 = 古巴();
    expect(验证引擎输入(场景, { 种子: 22 }).ok).toBe(true);
    const 严格 = 运行推演(场景, { 种子: 22 });
    const 规范化 = 运行推演(场景, { 种子: 22, 输入策略: 'normalize' });
    expect(严格.回合).toEqual(规范化.回合);
    expect(严格.结局).toEqual(规范化.结局);
  });

  it('每回合天数 45 的预设不被误判为非法', () => {
    const 场景 = 按id获取场景('us-japan-semiconductor-1986');
    expect(场景.每回合天数).toBe(45);
    expect(验证引擎输入(场景, { 种子: 20261030 }).ok).toBe(true);
    expect(运行推演(场景, { 种子: 20261030 }).结局.标签).toBe('妥协降级');
  });

  it('NaN、Infinity 和越界数值被拒绝，而不是静默替换', () => {
    const 场景 = 古巴();
    const 结果 = 验证引擎输入(场景, {
      种子: 22,
      最大回合: NaN,
      温度: Infinity,
      学习率: -1,
    });
    expect(结果.ok).toBe(false);
    expect(结果.errors.join(' ')).toMatch(/最大回合/);
    expect(结果.errors.join(' ')).toMatch(/温度/);
    expect(结果.errors.join(' ')).toMatch(/学习率/);
  });

  it('非法输入在默认入口抛出 EngineInputError', () => {
    expect(() => 运行推演(古巴(), { 种子: 22, 温度: NaN })).toThrow(EngineInputError);
    try {
      运行推演(古巴(), { 种子: 22, 温度: 9 });
    } catch (错误) {
      expect(错误.code).toBe('ENGINE_INPUT_INVALID');
      expect(错误.errors[0]).toMatch(/温度/);
    }
  });

  it('旧行为只在显式 normalize 策略下保留', () => {
    const 记录 = 运行推演(古巴(), {
      种子: '',
      最大回合: NaN,
      温度: NaN,
      学习率: NaN,
      输入策略: 'normalize',
    });
    expect(记录.回合.length).toBe(10);
    expect(记录.参数.最大回合).toBe(10);
    expect(记录.参数.温度).toBeCloseTo(0.3);
  });

  it('行为体数值缺失、越界或类型错误被拒绝', () => {
    const 场景 = 克隆场景(古巴());
    场景.行为体[0].能力 = 'high';
    场景.行为体[1].决心 = 1.4;
    delete 场景.行为体[2].初始信任;
    const 结果 = 验证引擎输入(场景, { 种子: 22 });
    expect(结果.ok).toBe(false);
    expect(结果.errors.join(' ')).toMatch(/能力/);
    expect(结果.errors.join(' ')).toMatch(/决心/);
    expect(结果.errors.join(' ')).toMatch(/初始信任/);
  });

  it('行为体数量超出冻结范围被拒绝', () => {
    const 场景 = 克隆场景(古巴());
    场景.行为体 = [场景.行为体[0]];
    const 结果 = 验证引擎输入(场景, { 种子: 22 });
    expect(结果.ok).toBe(false);
    expect(结果.errors.join(' ')).toMatch(/2–5/);
  });

  it('行动集包含未知或重复行动被拒绝', () => {
    const 场景 = 克隆场景(古巴());
    场景.行动集 = ['negotiate', 'negotiate', 'not-an-action'];
    const 结果 = 验证引擎输入(场景, { 种子: 22 });
    expect(结果.ok).toBe(false);
    expect(结果.errors.join(' ')).toMatch(/duplicate/);
    expect(结果.errors.join(' ')).toMatch(/unknown/);
  });

  it('无效干预在严格模式下被拒绝，而不是静默忽略', () => {
    const 场景 = 古巴();
    const 结果 = 验证引擎输入(场景, {
      种子: 22,
      干预: { 回合: 99, 行为体id: 'nobody', 行动: 'sanction' },
    });
    expect(结果.ok).toBe(false);
    expect(结果.errors.join(' ')).toMatch(/回合/);
    expect(结果.errors.join(' ')).toMatch(/行为体id/);
    expect(结果.errors.join(' ')).toMatch(/行动/);
    expect(() => 运行推演(场景, {
      种子: 22,
      干预: { 回合: 5, 行为体id: 'ussr', 行动: 'sanction' },
    })).toThrow(EngineInputError);
  });

  it('数值字符串选项被接受并记录为规范化提示', () => {
    const 结果 = 验证引擎输入(古巴(), { 种子: '22', 温度: '0.3' });
    expect(结果.ok).toBe(true);
    expect(运行推演(古巴(), { 种子: '22' }).种子).toBe(22);
  });

  it('null/非对象选项被拒绝而不是抛出普通 TypeError', () => {
    expect(() => 运行推演(古巴(), null)).toThrow(EngineInputError);
    expect(() => 运行推演(古巴(), [])).toThrow(EngineInputError);
    expect(验证引擎输入(古巴(), null).ok).toBe(false);
  });

  it('非有限结局阈值被拒绝', () => {
    const 场景 = 克隆场景(古巴());
    场景.parameters.结局阈值 = { 冲突升级最终紧张度: NaN };
    const 结果 = 验证引擎输入(场景, { 种子: 22 });
    expect(结果.ok).toBe(false);
    expect(结果.errors.join(' ')).toMatch(/结局阈值/);
  });

  it('未知选项产生警告而不是静默通过', () => {
    const 结果 = 验证引擎输入(古巴(), { 种子: 22, 最大轮次: 5 });
    expect(结果.ok).toBe(true);
    expect(结果.warnings.join(' ')).toMatch(/最大轮次/);
  });
});

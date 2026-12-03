import { describe, it, expect } from 'vitest';
import {
  攻击性统计,
  计算紧张度,
  紧张度规则说明,
} from '../../src/dynamics/tension.js';
import {
  是否提前终止,
  终止规则说明,
} from '../../src/dynamics/termination.js';
import {
  判定结局,
  结局标签,
  结局判定说明,
  默认结局阈值,
  规范化结局阈值,
} from '../../src/dynamics/outcome.js';
import { 运行推演 } from '../../src/logic/simulation.js';
import { 按id获取场景, 创建空白场景, 克隆场景 } from '../../src/logic/scenarios.js';
import { 计算效用分解 } from '../../src/decision/scoring.js';
import { 行动映射 } from '../../src/decision/actionSpace.js';
import { 初始化行为体状态 } from '../../src/agents/actorState.js';
import { 信息模式 } from '../../src/information/structure.js';

function 回合(紧张度, 平均, 动作) {
  return { 紧张度, 攻击性: { 平均 }, 动作 };
}

describe('危机动态 · 紧张度', () => {
  it('攻击性统计与紧张度公式保持基线', () => {
    expect(攻击性统计([{ 攻击性: 0.2 }, { 攻击性: 0.8 }])).toEqual({
      平均: 0.5,
      最高: 0.8,
      最低: 0.2,
    });
    expect(计算紧张度(30, { 平均: 0.5, 最高: 0.8 })).toBeCloseTo(54.08, 2);
    expect(计算紧张度(30, { 平均: 0.1, 最高: 0.2 })).toBeCloseTo(16.03, 2);
    expect(紧张度规则说明.类型).toContain('模型内部');
    expect(紧张度规则说明.反馈).toContain('不进入行动评分');
  });

  it('紧张度有界且对攻击性单调', () => {
    expect(计算紧张度(100, { 平均: 1, 最高: 1 })).toBe(100);
    expect(计算紧张度(0, { 平均: 0, 最高: 0 })).toBe(0);
    const 低 = 计算紧张度(40, { 平均: 0.2, 最高: 0.3 });
    const 高 = 计算紧张度(40, { 平均: 0.8, 最高: 0.9 });
    expect(高).toBeGreaterThan(低);
  });
});

describe('危机动态 · 终止规则', () => {
  it('只在紧张度 >=96 且回合 >=3 时提前终止', () => {
    expect(是否提前终止(3, 96)).toBe(true);
    expect(是否提前终止(4, 100)).toBe(true);
    expect(是否提前终止(2, 96)).toBe(false);
    expect(是否提前终止(3, 95.99)).toBe(false);
    expect(终止规则说明.吸收状态).toContain('没有');
    expect(终止规则说明.提前终止).toContain('96');
  });

  it('最大回合是硬边界', () => {
    const 场景 = 克隆场景(创建空白场景());
    场景.parameters.最大回合 = 3;
    const 记录 = 运行推演(场景, { 种子: 4, 初始紧张度: 0 });
    expect(记录.回合).toHaveLength(3);
  });

  it('失控危机在回合 3 后提前终止', () => {
    const 记录 = 运行推演(按id获取场景('july-1914'), {
      种子: 1,
      初始紧张度: 100,
      最大回合: 10,
    });
    expect(记录.回合).toHaveLength(3);
    expect(记录.回合[2].紧张度).toBeGreaterThanOrEqual(96);
  });
});

describe('危机动态 · 结局分类', () => {
  it('结局标签唯一，判定是确定性互斥分区', () => {
    expect(new Set(结局标签).size).toBe(结局标签.length);
    expect(结局判定说明.互斥).toBe(true);
    expect(判定结局([], 0)).toBe('未运行');
  });

  it('空轨迹与各结局标签均可追踪', () => {
    expect(判定结局([回合(85, 0.5, [{ 行动: 'full', 攻击性: 0.5 }])], 85)).toBe('冲突升级');
    expect(
      判定结局(
        [
          回合(50, 0.2, [{ 行动: 'signal', 攻击性: 0.2 }]),
          回合(45, 0.2, [{ 行动: 'negotiate', 攻击性: 0.12 }]),
        ],
        45,
      ),
    ).toBe('妥协降级');
    expect(
      判定结局(
        [
          回合(50, 0.5, [{ 行动: 'full', 攻击性: 0.5 }]),
          回合(30, 0.5, [{ 行动: 'full', 攻击性: 0.5 }]),
        ],
        30,
      ),
    ).toBe('危机降级');
  });

  it('实际推演的结局属于允许集合', () => {
    for (const id of ['cuban-1962', 'july-1914', 'us-japan-semiconductor-1986']) {
      for (let 种子 = 1; 种子 <= 10; 种子++) {
        const 记录 = 运行推演(按id获取场景(id), { 种子 });
        expect(结局标签).toContain(记录.结局.标签);
      }
    }
  });

  it('结局阈值可由研究者覆盖，默认值保持不变', () => {
    const 轨迹 = [
      回合(50, 0.5, [{ 行动: 'signal', 攻击性: 0.5 }]),
      回合(50, 0.5, [{ 行动: 'signal', 攻击性: 0.5 }]),
    ];
    expect(判定结局(轨迹, 50)).toBe('僵持');
    expect(判定结局(轨迹, 50, { 危机降级最终紧张度: 60 })).toBe('危机降级');
    expect(规范化结局阈值({ 危机降级最终紧张度: 60 }).危机降级最终紧张度).toBe(60);
    expect(规范化结局阈值({ 危机降级最终紧张度: 'bad' }).危机降级最终紧张度)
      .toBe(默认结局阈值.危机降级最终紧张度);
  });
});

describe('危机动态 · 反馈与信息不对称', () => {
  it('重复互动改变信念与信任', () => {
    const 记录 = 运行推演(按id获取场景('cuban-1962'), { 种子: 22 });
    const 初始 = 记录.回合[0].信念;
    const 最终 = 记录.回合[记录.回合.length - 1].信念;
    expect(初始.some((b, i) => b.信任 !== 最终[i].信任 || b.敌意信念 !== 最终[i].敌意信念)).toBe(true);
  });

  it('信息模式改变对手能力观察，从而改变行动成本', () => {
    const [actor] = 初始化行为体状态([
      {
        id: 'a',
        名称: '甲',
        能力: 0.7,
        决心: 0.7,
        风险容忍: 0.4,
        初始信任: 0.4,
        立场: 60,
        利益: [{ 名称: '安全', 权重: 1 }],
      },
    ]);
    const 完整 = { 威胁: 0.6, 平均对手能力: 0.8, 上轮合作度: 0.3 };
    const 不完全 = { 威胁: 0.6, 平均对手能力: 0.5, 上轮合作度: 0.3 };
    const 完整成本 = 计算效用分解(actor, 行动映射.full, 完整).分解.行动成本;
    const 不完全成本 = 计算效用分解(actor, 行动映射.full, 不完全).分解.行动成本;
    expect(完整成本).toBeLessThan(不完全成本);
  });

  it('完全与不完全信息推演都产生合法记录', () => {
    const 场景 = 克隆场景(创建空白场景());
    for (const 模式 of [信息模式.完全信息, 信息模式.能力不完全信息]) {
      const 记录 = 运行推演(场景, { 种子: 8, 信息模式: 模式 });
      expect(记录.信息结构.模式).toBe(模式);
      expect(记录.回合.length).toBeGreaterThan(0);
      expect(结局标签).toContain(记录.结局.标签);
    }
  });

  it('信念/信任/结局阈值模式写入记录', () => {
    const 场景 = 克隆场景(创建空白场景());
    const 记录 = 运行推演(场景, {
      种子: 8,
      信念更新模式: '严格伯努利',
      信任模式: 'dyad',
      结局阈值: { 危机降级最终紧张度: 40 },
    });
    expect(记录.参数.信念更新模式).toBe('严格伯努利');
    expect(记录.参数.信任模式).toBe('dyad');
    expect(记录.结局.阈值.危机降级最终紧张度).toBe(40);
    expect(记录.回合[0].动作[0].上下文.对手信任).toBeTypeOf('object');
  });
});

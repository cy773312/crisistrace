import { describe, it, expect } from 'vitest';
import {
  信念更新规则,
  信任更新规则,
  更新信念,
  更新信任,
} from '../../src/interaction/beliefUpdate.js';
import {
  攻击性统计,
  计算紧张度,
  紧张度规则说明,
} from '../../src/interaction/tension.js';
import {
  识别互动事件,
  互动事件类型,
} from '../../src/interaction/events.js';
import {
  判定结局,
  结局说明表,
  结局标签,
} from '../../src/interaction/outcome.js';
import {
  构建互动矩阵,
  互动协议说明,
} from '../../src/interaction/protocol.js';
import { 初始化行为体状态, 初始化信念, 信念敌意 } from '../../src/agents/actorState.js';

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

function 两名() {
  return 初始化信念(
    初始化行为体状态([
      行为体(),
      行为体({ id: 'b', 名称: '乙' }),
    ]),
  );
}

function 回合(紧张度, 平均, 动作) {
  return { 紧张度, 攻击性: { 平均 }, 动作 };
}

describe('信念与信任更新 · 方向性', () => {
  it('甲对乙的敌意只由乙的行动决定', () => {
    const states = 两名();
    const 原 = 信念敌意(states[0].信念矩阵.b);
    更新信念(states, { a: 'full', b: 'concede' }, 0.2);
    expect(信念敌意(states[0].信念矩阵.b)).toBeLessThan(原);
    expect(信念敌意(states[1].信念矩阵.a)).toBeGreaterThan(原);
  });

  it('甲自己的行动不改变甲对乙的信念', () => {
    const a = 两名();
    const b = 两名();
    更新信念(a, { a: 'full', b: 'concede' }, 0.2);
    更新信念(b, { a: 'concede', b: 'concede' }, 0.2);
    expect(信念敌意(a[0].信念矩阵.b)).toBeCloseTo(信念敌意(b[0].信念矩阵.b), 12);
  });

  it('学习率为 0 时信念与信任不更新', () => {
    const states = 两名();
    const 原敌意 = 信念敌意(states[0].信念矩阵.b);
    const 原信任 = states[0].信任;
    更新信念(states, { a: 'full', b: 'full' }, 0);
    更新信任(states, { a: 'full', b: 'full' }, 0);
    expect(信念敌意(states[0].信念矩阵.b)).toBeCloseTo(原敌意, 12);
    expect(states[0].信任).toBe(原信任);
  });

  it('对手让步提高信任，对手升级降低信任', () => {
    const 上升 = 两名();
    更新信任(上升, { a: 'signal', b: 'concede' }, 0.2);
    expect(上升[0].信任).toBeGreaterThan(0.4);
    expect(上升[0].信任).toBeCloseTo(0.52, 10);

    const 下降 = 两名();
    更新信任(下降, { a: 'signal', b: 'full' }, 0.2);
    expect(下降[0].信任).toBeLessThan(0.4);
    expect(下降[0].信任).toBeCloseTo(0.32, 10);
  });

  it('三行为体的信任更新使用对手平均合作度', () => {
    const states = 初始化信念(
      初始化行为体状态([
        行为体(),
        行为体({ id: 'b', 名称: '乙' }),
        行为体({ id: 'c', 名称: '丙' }),
      ]),
    );
    更新信任(states, { a: 'full', b: 'concede', c: 'full' }, 0.2);
    // 对手合作度 = (1 + 0) / 2 = 0.5；0.4 + 0.2 * (0.5 - 0.4) = 0.42
    expect(states[0].信任).toBeCloseTo(0.42, 10);
    expect(信任更新规则.对象).toContain('所有对手');
    expect(信念更新规则.假设).toContain('独立');
  });
});

describe('紧张度 · 状态转移', () => {
  it('攻击性统计返回平均、最高与最低', () => {
    const 统计 = 攻击性统计([
      { 攻击性: 0.2 },
      { 攻击性: 0.8 },
      { 攻击性: 0.5 },
    ]);
    expect(统计).toEqual({ 平均: 0.5, 最高: 0.8, 最低: 0.2 });
  });

  it('共振升级、共同克制与边界截断符合已批准公式', () => {
    expect(计算紧张度(30, { 平均: 0.5, 最高: 0.8 })).toBeCloseTo(54.08, 2);
    expect(计算紧张度(30, { 平均: 0.1, 最高: 0.2 })).toBeCloseTo(16.03, 2);
    expect(计算紧张度(100, { 平均: 1, 最高: 1 })).toBe(100);
    expect(计算紧张度(0, { 平均: 0, 最高: 0 })).toBe(0);
    expect(紧张度规则说明.惯性).toBe(0.55);
  });

  it('同等条件下更高攻击性带来更高紧张度', () => {
    const 低 = 计算紧张度(40, { 平均: 0.2, 最高: 0.3 });
    const 高 = 计算紧张度(40, { 平均: 0.7, 最高: 0.9 });
    expect(高).toBeGreaterThan(低);
  });
});

describe('互动事件 · 描述性识别', () => {
  it('同时高强度行动触发共振升级', () => {
    const 事件 = 识别互动事件(
      [
        { 角色: '现状维护者', 行动: 'full', 攻击性: 0.9 },
        { 角色: '修正主义者', 行动: 'limited', 攻击性: 0.7 },
      ],
      50,
      60,
    );
    expect(事件.map((e) => e.类型)).toContain('共振升级');
    expect(互动事件类型['共振升级']).toContain('紧张度');
  });

  it('所有行为体低强度行动触发共同克制', () => {
    const 事件 = 识别互动事件(
      [
        { 角色: '现状维护者', 行动: 'concede', 攻击性: 0.1 },
        { 角色: '修正主义者', 行动: 'delay', 攻击性: 0.1 },
      ],
      50,
      20,
    );
    expect(事件.map((e) => e.类型)).toContain('共同克制');
  });

  it('高低强度并存触发不对称施压', () => {
    const 事件 = 识别互动事件(
      [
        { 角色: '现状维护者', 行动: 'full', 攻击性: 0.9 },
        { 角色: '修正主义者', 行动: 'concede', 攻击性: 0.1 },
      ],
      50,
      55,
    );
    expect(事件.map((e) => e.类型)).toContain('不对称施压');
  });

  it('调解者推动低强度互动时标记第三方斡旋', () => {
    const 事件 = 识别互动事件(
      [
        { 角色: '调解者', 行动: 'negotiate', 攻击性: 0.12 },
        { 角色: '现状维护者', 行动: 'concede', 攻击性: 0 },
      ],
      50,
      30,
    );
    expect(事件.map((e) => e.类型)).toContain('第三方斡旋');
  });
});

describe('结局分类 · 确定性分区', () => {
  it('空轨迹返回未运行', () => {
    expect(判定结局([], 0)).toBe('未运行');
    expect(结局标签).toContain('妥协降级');
    expect(结局说明表['妥协降级']).toContain('让步');
  });

  it('高最终紧张度归为冲突升级', () => {
    expect(判定结局([回合(85, 0.5, [{ 行动: 'full', 攻击性: 0.5 }])], 85)).toBe('冲突升级');
  });

  it('末端低强度且有磋商归为妥协降级', () => {
    const 轨迹 = [
      回合(50, 0.2, [{ 行动: 'signal', 攻击性: 0.2 }]),
      回合(45, 0.2, [{ 行动: 'negotiate', 攻击性: 0.12 }]),
    ];
    expect(判定结局(轨迹, 45)).toBe('妥协降级');
  });

  it('低最终紧张度归为危机降级', () => {
    const 轨迹 = [
      回合(50, 0.5, [{ 行动: 'full', 攻击性: 0.5 }]),
      回合(30, 0.5, [{ 行动: 'full', 攻击性: 0.5 }]),
    ];
    expect(判定结局(轨迹, 30)).toBe('危机降级');
  });

  it('上升趋势归为持续对抗', () => {
    const 轨迹 = [
      回合(40, 0.2, [{ 行动: 'signal', 攻击性: 0.2 }]),
      回合(45, 0.2, [{ 行动: 'signal', 攻击性: 0.2 }]),
      回合(50, 0.5, [{ 行动: 'full', 攻击性: 0.5 }]),
      回合(50, 0.5, [{ 行动: 'full', 攻击性: 0.5 }]),
    ];
    expect(判定结局(轨迹, 50)).toBe('持续对抗');
  });

  it('强硬方与让步方并存归为不对称妥协', () => {
    const 轨迹 = [
      回合(50, 0.5, [{ 行动: 'full', 攻击性: 0.5 }]),
      回合(
        50,
        0.5,
        [
          { 行动: 'full', 攻击性: 0.7 },
          { 行动: 'concede', 攻击性: 0 },
        ],
      ),
    ];
    expect(判定结局(轨迹, 50)).toBe('不对称妥协');
  });

  it('无转折且无高低分化归为僵持', () => {
    const 轨迹 = [
      回合(50, 0.5, [{ 行动: 'signal', 攻击性: 0.5 }]),
      回合(50, 0.5, [{ 行动: 'signal', 攻击性: 0.5 }]),
    ];
    expect(判定结局(轨迹, 50)).toBe('僵持');
  });
});

describe('互动协议 · 可追踪矩阵', () => {
  it('为每个有序行为体对生成一行互动记录', () => {
    const states = 两名();
    const 矩阵 = 构建互动矩阵(
      [
        { 行为体id: 'a', 名称: '甲', 行动: 'full', 行动标签: '全面升级', 攻击性: 1 },
        { 行为体id: 'b', 名称: '乙', 行动: 'concede', 行动标签: '让步', 攻击性: 0 },
      ],
      states,
    );
    expect(矩阵).toHaveLength(2);
    const ab = 矩阵.find((r) => r.来源 === 'a' && r.对象 === 'b');
    const ba = 矩阵.find((r) => r.来源 === 'b' && r.对象 === 'a');
    expect(ab).toMatchObject({
      来源: 'a',
      对象: 'b',
      来源行动: 'full',
      来源攻击性: 1,
    });
    expect(ab.对象对来源威胁信念).toBeCloseTo(信念敌意(states[1].信念矩阵.a), 4);
    expect(ba.对象对来源威胁信念).toBeCloseTo(信念敌意(states[0].信念矩阵.b), 4);
  });

  it('三行为体生成六个有序对', () => {
    const states = 初始化信念(
      初始化行为体状态([
        行为体(),
        行为体({ id: 'b', 名称: '乙' }),
        行为体({ id: 'c', 名称: '丙' }),
      ]),
    );
    const 矩阵 = 构建互动矩阵(
      [
        { 行为体id: 'a', 名称: '甲', 行动: 'signal', 行动标签: '信号展示', 攻击性: 0.34 },
        { 行为体id: 'b', 名称: '乙', 行动: 'concede', 行动标签: '让步', 攻击性: 0 },
        { 行为体id: 'c', 名称: '丙', 行动: 'delay', 行动标签: '拖延观望', 攻击性: 0.04 },
      ],
      states,
    );
    expect(矩阵).toHaveLength(6);
    expect(互动协议说明.行动).toContain('广播');
    expect(互动协议说明.未建模).toContain('定向');
  });
});

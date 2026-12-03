import { describe, it, expect } from 'vitest';
import {
  行动库,
  行动映射,
  行动类别说明,
} from '../../src/decision/actionSpace.js';
import {
  基础权重,
  角色权重表,
  解析权重,
} from '../../src/decision/roleWeights.js';
import {
  计算上下文,
  上下文说明,
} from '../../src/decision/context.js';
import {
  计算效用分解,
  生成效用表,
  生成决策理由,
  效用项顺序,
  决策规则说明,
} from '../../src/decision/scoring.js';
import { 选择行动, 选择规则说明 } from '../../src/decision/selection.js';
import { 初始化行为体状态, 初始化信念 } from '../../src/agents/actorState.js';
import { 创建随机数 } from '../../src/logic/rng.js';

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
    利益: [
      { 名称: '安全', 权重: 0.5 },
      { 名称: '声誉', 权重: 0.3 },
      { 名称: '经济', 权重: 0.2 },
    ],
    ...覆盖,
  };
}

function 状态表() {
  return 初始化信念(
    初始化行为体状态([
      行为体(),
      行为体({ id: 'b', 名称: '乙', 能力: 0.2 }),
      行为体({ id: 'c', 名称: '丙', 能力: 0.8 }),
    ]),
  );
}

const 上下文 = { 威胁: 0.6, 平均对手能力: 0.7, 上轮合作度: 0.3 };

describe('行动空间 · 战略含义元数据', () => {
  it('十类行动的键与顺序保持稳定', () => {
    expect(行动库.map((a) => a.key)).toEqual([
      'concede',
      'negotiate',
      'signal',
      'limited',
      'full',
      'coalition',
      'delay',
      'legal',
      'sanction',
      'exercise',
    ]);
  });

  it('每项行动都有可审计的理论含义与影响说明', () => {
    const 文本字段 = [
      'label',
      '说明',
      '类别',
      '理论含义',
      '目标对象',
      '执行条件',
      '可观察性',
      '自身影响',
      '对手影响',
      '环境影响',
      '理论支持',
    ];
    for (const action of 行动库) {
      for (const field of 文本字段) {
        expect(typeof action[field]).toBe('string');
        expect(action[field].trim().length).toBeGreaterThan(0);
      }
      expect(action.aggression).toBeGreaterThanOrEqual(0);
      expect(action.aggression).toBeLessThanOrEqual(1);
      expect(行动映射[action.key]).toBe(action);
    }
  });

  it('行动类别覆盖让步、谈判、信号、强制、升级、联盟、观望、规则、经济与实力展示', () => {
    const 类别 = 行动库.map((a) => a.类别);
    for (const 项 of ['让步', '谈判', '信号', '强制', '升级', '联盟', '观望', '规则', '经济', '实力展示']) {
      expect(类别).toContain(项);
    }
    expect(Object.keys(行动类别说明).length).toBeGreaterThanOrEqual(10);
  });
});

describe('角色权重 · 可解释的异质性', () => {
  it('基础角色使用统一权重', () => {
    const { 权重, 来源 } = 解析权重({ 角色: '现状维护者' });
    expect(权重).toEqual(基础权重);
    expect(来源).toBe('基础');
    expect(解析权重({ 角色: '修正主义者' }).权重).toEqual(基础权重);
    expect(解析权重({ 角色: '不存在的角色' }).权重).toEqual(基础权重);
  });

  it('调解者与盟友使用表中覆盖值', () => {
    const 调解者 = 解析权重({ 角色: '调解者' });
    expect(调解者.权重.安全).toBe(0.25);
    expect(调解者.权重.信誉).toBe(0.3);
    expect(调解者.权重.合作).toBe(1.9);
    expect(调解者.权重.升级).toBe(1.7);
    expect(调解者.来源).toContain('调解者');

    const 盟友 = 解析权重({ 角色: '盟友' });
    expect(盟友.权重.信誉).toBe(0.7);
    expect(盟友.权重.安全).toBe(基础权重.安全);
    expect(盟友.来源).toContain('盟友');
  });

  it('角色权重表明确列出可覆盖的角色', () => {
    expect(Object.keys(角色权重表).sort()).toEqual(['盟友', '调解者'].sort());
  });
});

describe('决策上下文 · 交互信息', () => {
  it('威胁是各对手敌意信念的最大值，并保留对手级明细', () => {
    const 状态 = 状态表();
    状态[0].信念矩阵.b = { alpha: 2, beta: 6 };
    状态[0].信念矩阵.c = { alpha: 6, beta: 2 };
    const ctx = 计算上下文(状态[0], 状态, { b: 'concede', c: 'full' }, 0.4);
    expect(ctx.威胁).toBeCloseTo(0.75, 10);
    expect(ctx.平均对手能力).toBeCloseTo(0.5, 10);
    expect(ctx.上轮合作度).toBeCloseTo(0.5, 10);
    expect(ctx.对手威胁).toEqual({ b: 0.75, c: 0.25 });
    expect(ctx.对手能力).toEqual({ b: 0.2, c: 0.8 });
    expect(ctx.上轮对手合作).toEqual({ b: 1, c: 0 });
    expect(上下文说明.威胁).toContain('敌意');
  });

  it('单行为体没有对手时使用中性威胁与默认合作度', () => {
    const 状态 = 初始化信念(初始化行为体状态([行为体()]));
    const ctx = 计算上下文(状态[0], 状态, null, 0.4);
    expect(ctx.威胁).toBe(0.5);
    expect(ctx.平均对手能力).toBe(0);
    expect(ctx.上轮合作度).toBe(0.4);
    expect(ctx.对手威胁).toEqual({});
  });
});

describe('决策评分 · 保持已批准公式', () => {
  it('signal 的六项分解与总效用保持基线数值', () => {
    const [actor] = 初始化行为体状态([行为体()]);
    const { 分解, 效用, 权重, 权重来源 } = 计算效用分解(actor, 行动映射.signal, 上下文);
    expect(分解).toEqual({
      利益收益: 0.4033,
      安全收益: 0.1533,
      信誉收益: 0.0916,
      合作收益: 0.1565,
      行动成本: -0.0862,
      升级风险: -0.0562,
    });
    expect(效用).toBe(0.6623);
    expect(权重).toEqual(基础权重);
    expect(权重来源).toBe('基础');
  });

  it('六项分解在显示精度上严格相加等于总效用', () => {
    const [actor] = 初始化行为体状态([行为体()]);
    for (const action of 行动库) {
      const { 分解, 效用 } = 计算效用分解(actor, action, 上下文);
      const 合计 = Object.values(分解).reduce((x, y) => x + y, 0);
      expect(Number(合计.toFixed(4))).toBe(效用);
      expect(Object.keys(分解)).toEqual(效用项顺序);
    }
  });

  it('能力、决心与风险容忍的边际方向符合模型说明', () => {
    const 低能力 = 初始化行为体状态([行为体({ 能力: 0.2 })])[0];
    const 高能力 = 初始化行为体状态([行为体({ 能力: 0.9 })])[0];
    const 低决心 = 初始化行为体状态([行为体({ 决心: 0.2 })])[0];
    const 高决心 = 初始化行为体状态([行为体({ 决心: 0.9 })])[0];
    const 低风险 = 初始化行为体状态([行为体({ 风险容忍: 0.1 })])[0];
    const 高风险 = 初始化行为体状态([行为体({ 风险容忍: 0.9 })])[0];
    const 行动 = 行动映射.full;
    expect(计算效用分解(高能力, 行动, 上下文).分解.安全收益).toBeGreaterThan(
      计算效用分解(低能力, 行动, 上下文).分解.安全收益,
    );
    expect(计算效用分解(高决心, 行动, 上下文).分解.信誉收益).toBeGreaterThan(
      计算效用分解(低决心, 行动, 上下文).分解.信誉收益,
    );
    expect(计算效用分解(高风险, 行动, 上下文).分解.行动成本).toBeGreaterThan(
      计算效用分解(低风险, 行动, 上下文).分解.行动成本,
    );
  });

  it('生成效用表覆盖全部启用行动，并附带决策理由', () => {
    const [actor] = 初始化行为体状态([行为体()]);
    const 表 = 生成效用表(actor, 上下文);
    expect(表).toHaveLength(行动库.length);
    expect(表[0]).toHaveProperty('权重来源');
    expect(决策规则说明.类型).toContain('有限理性');
    expect(生成决策理由(表[0].分解, 上下文.威胁)).toContain('感知威胁 60%');
  });
});

describe('决策选择 · softmax / Gumbel-max', () => {
  it('概率合法且同种子结果一致', () => {
    const [actor] = 初始化行为体状态([行为体()]);
    const 表 = 生成效用表(actor, 上下文);
    const a = 选择行动(表, 0.3, 创建随机数(42));
    const b = 选择行动(表, 0.3, 创建随机数(42));
    expect(a).toEqual(b);
    expect(a.索引).toBeGreaterThanOrEqual(0);
    expect(a.索引).toBeLessThan(表.length);
    const 合计 = a.全部概率.reduce((x, y) => x + y, 0);
    expect(合计).toBeCloseTo(1, 3);
    expect(a.概率).toBe(a.全部概率[a.索引]);
    expect(选择规则说明.机制).toContain('softmax');
  });

  it('温度越低，概率越集中', () => {
    const [actor] = 初始化行为体状态([行为体()]);
    const 表 = 生成效用表(actor, 上下文);
    const 低温 = 选择行动(表, 0.05, 创建随机数(7));
    const 高温 = 选择行动(表, 1.5, 创建随机数(7));
    expect(Math.max(...低温.全部概率)).toBeGreaterThan(Math.max(...高温.全部概率));
  });
});

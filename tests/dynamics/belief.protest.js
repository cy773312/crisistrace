import { describe, it, expect } from 'vitest';
import {
  信念更新数学说明,
  信念更新模式,
  信念敌意,
  更新Beta信念,
  更新信念,
} from '../../src/beliefs/betaBelief.js';
import {
  信任更新数学说明,
  信任更新模式,
  更新信任,
} from '../../src/beliefs/trust.js';
import { 初始化行为体状态, 初始化信念 } from '../../src/agents/actorState.js';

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

describe('Beta 信念 · 数学边界', () => {
  it('明确声明不是严格共轭贝叶斯', () => {
    expect(信念更新数学说明.共轭).toBe(false);
    expect(信念更新数学说明.共轭条件).toContain('{0,1}');
    expect(信念更新数学说明.连续观测).toContain('分数伪计数');
  });

  it('Beta 均值有界，无效输入回退 0.5', () => {
    expect(信念敌意({ alpha: 2, beta: 6 })).toBeCloseTo(0.75, 10);
    expect(信念敌意({ alpha: 0, beta: 0 })).toBe(0.5);
    expect(信念敌意(null)).toBe(0.5);
    expect(信念敌意({ alpha: NaN, beta: 1 })).toBe(0.5);
  });

  it('h=0 只增加 α，h=1 只增加 β', () => {
    const 低 = { alpha: 2, beta: 2 };
    const 高 = { alpha: 2, beta: 2 };
    更新Beta信念(低, 0, 0.5);
    更新Beta信念(高, 1, 0.5);
    expect(低).toEqual({ alpha: 4, beta: 2 });
    expect(高).toEqual({ alpha: 2, beta: 4 });
  });

  it('h=0.5 等量增加 α/β，均值不变', () => {
    const 信念 = { alpha: 2, beta: 2 };
    更新Beta信念(信念, 0.5, 0.5);
    expect(信念.alpha).toBeCloseTo(3, 10);
    expect(信念.beta).toBeCloseTo(3, 10);
    expect(信念敌意(信念)).toBeCloseTo(0.5, 10);
  });

  it('连续攻击性按比例分配伪计数', () => {
    const 信念 = { alpha: 2, beta: 2 };
    更新Beta信念(信念, 0.2, 0.25); // 强度 = 1
    expect(信念.alpha).toBeCloseTo(2.8, 10);
    expect(信念.beta).toBeCloseTo(2.2, 10);
  });

  it('严格伯努利模式二值化后只更新一侧，等价于共轭伪计数', () => {
    const 敌意 = { alpha: 2, beta: 2 };
    const 合作 = { alpha: 2, beta: 2 };
    更新Beta信念(敌意, 0.9, 0.5, 信念更新模式.严格伯努利);
    更新Beta信念(合作, 0.1, 0.5, 信念更新模式.严格伯努利);
    expect(敌意).toEqual({ alpha: 2, beta: 4 });
    expect(合作).toEqual({ alpha: 4, beta: 2 });
    expect(信念更新数学说明.严格模式).toContain('0.5');
  });

  it('己方行动不更新己方信念，对手行动才更新', () => {
    const a = 两名();
    const b = 两名();
    更新信念(a, { a: 'full', b: 'concede' }, 0.2);
    更新信念(b, { a: 'concede', b: 'concede' }, 0.2);
    expect(信念敌意(a[0].信念矩阵.b)).toBeCloseTo(信念敌意(b[0].信念矩阵.b), 12);
    expect(信念敌意(a[1].信念矩阵.a)).toBeGreaterThan(信念敌意(b[1].信念矩阵.a));
  });
});

describe('信任 · Rescorla–Wagner', () => {
  it('明确声明不是贝叶斯后验', () => {
    expect(信任更新数学说明.共轭).toBe(false);
    expect(信任更新数学说明.类型).toContain('Rescorla');
    expect(信任更新数学说明.固定点).toContain('c̄');
  });

  it('学习率为 0 时不变，学习率为 1 时等于对手合作度', () => {
    const a = 两名();
    更新信任(a, { a: 'signal', b: 'concede' }, 0);
    expect(a[0].信任).toBe(0.4);
    const b = 两名();
    更新信任(b, { a: 'signal', b: 'concede' }, 1);
    expect(b[0].信任).toBe(1);
    const c = 两名();
    更新信任(c, { a: 'signal', b: 'full' }, 1);
    expect(c[0].信任).toBe(0);
  });

  it('重复合作使信任几何收敛到 1', () => {
    const 状态 = 两名();
    const 值 = [];
    for (let i = 0; i < 5; i++) {
      更新信任(状态, { a: 'signal', b: 'concede' }, 0.5);
      值.push(状态[0].信任);
    }
    expect(值[0]).toBeCloseTo(0.7, 10);
    expect(值[1]).toBeCloseTo(0.85, 10);
    expect(值[4]).toBeGreaterThan(0.96);
    expect(状态[0].信任).toBeLessThanOrEqual(1);
  });

  it('极端初始信任与学习率仍保持 [0,1]', () => {
    const 状态 = 两名();
    状态[0].信任 = 0;
    更新信任(状态, { a: 'signal', b: 'full' }, 0.5);
    expect(状态[0].信任).toBe(0);
    状态[0].信任 = 1;
    更新信任(状态, { a: 'signal', b: 'concede' }, 0.5);
    expect(状态[0].信任).toBe(1);
  });

  it('dyad 模式为每个对手保留不同信任，标量模式删除矩阵', () => {
    const 状态 = 初始化信念(
      初始化行为体状态([
        行为体(),
        行为体({ id: 'b', 名称: '乙' }),
        行为体({ id: 'c', 名称: '丙' }),
      ]),
      信任更新模式.dyad,
    );
    expect(Object.keys(状态[0].信任矩阵).sort()).toEqual(['b', 'c']);
    更新信任(状态, { a: 'signal', b: 'concede', c: 'full' }, 0.5, 信任更新模式.dyad);
    expect(状态[0].信任矩阵.b).toBeGreaterThan(0.4);
    expect(状态[0].信任矩阵.c).toBeLessThan(0.4);
    expect(状态[0].信任).toBeCloseTo(
      (状态[0].信任矩阵.b + 状态[0].信任矩阵.c) / 2,
      4,
    );
    expect(信任更新数学说明.dyad).toContain('逐对手');

    更新信任(状态, { a: 'signal', b: 'concede', c: 'full' }, 0, 信任更新模式.标量);
    expect(状态[0].信任矩阵).toBeUndefined();
  });
});

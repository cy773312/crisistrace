import { describe, it, expect } from 'vitest';
import {
  固定属性,
  动态状态,
  初始化行为体状态,
  初始化信念,
  信念敌意,
  采集信念,
  构建行为体终态,
  验证行为体结构,
} from '../../src/agents/actorState.js';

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

describe('行为体状态 · 固定属性与动态状态', () => {
  it('固定属性与动态状态是分离的集合', () => {
    for (const key of ['id', '名称', '角色', '能力', '决心', '风险容忍', '立场', '利益']) {
      expect(固定属性).toContain(key);
    }
    for (const key of ['信任', '信念矩阵', '累计效用']) {
      expect(动态状态).toContain(key);
    }
    expect(动态状态).not.toContain('能力');
    expect(固定属性).not.toContain('信任');
  });

  it('初始化保留固定属性并追加动态状态', () => {
    const [s] = 初始化行为体状态([行为体()]);
    expect(s.能力).toBe(0.7);
    expect(s.名称).toBe('甲');
    expect(s.立场值).toBe(60);
    expect(s.信任).toBe(0.4);
    expect(s.信念矩阵).toEqual({});
    expect(s.累计效用).toBe(0);
  });

  it('初始化会把立场与初始信任夹到合法区间', () => {
    const [s] = 初始化行为体状态([
      行为体({ 立场: 140, 初始信任: -0.5 }),
    ]);
    expect(s.立场值).toBe(100);
    expect(s.信任).toBe(0);
  });
});

describe('行为体状态 · Beta 信念初始化', () => {
  it('为每个对手建立 Beta 参数，且不包含自己', () => {
    const 状态 = 初始化信念(
      初始化行为体状态([
        行为体(),
        行为体({ id: 'b', 名称: '乙', 初始信任: 0.7 }),
        行为体({ id: 'c', 名称: '丙', 初始信任: 0.2 }),
      ]),
    );
    expect(Object.keys(状态[0].信念矩阵).sort()).toEqual(['b', 'c']);
    expect(状态[0].信念矩阵.a).toBeUndefined();
    const b = 状态[0].信念矩阵.b;
    expect(b.alpha).toBeCloseTo(2 + 0.4 * 4, 10);
    expect(b.beta).toBeCloseTo(2 + (1 - 0.4) * 4, 10);
    expect(b.alpha + b.beta).toBeCloseTo(8, 10);
  });

  it('信念敌意等于 Beta 均值，并对无效输入回退到 0.5', () => {
    expect(信念敌意({ alpha: 2, beta: 6 })).toBeCloseTo(0.75, 10);
    expect(信念敌意({ alpha: 0, beta: 0 })).toBe(0.5);
    expect(信念敌意(undefined)).toBe(0.5);
    expect(信念敌意({ alpha: NaN, beta: 1 })).toBe(0.5);
  });
});

describe('行为体状态 · 快照与终态', () => {
  it('采集信念返回每个行为体的信任与最高对手敌意', () => {
    const 状态 = 初始化信念(
      初始化行为体状态([
        行为体({ 初始信任: 0.3 }),
        行为体({ id: 'b', 名称: '乙', 初始信任: 0.6 }),
      ]),
    );
    状态[0].信念矩阵.b = { alpha: 2, beta: 6 };
    状态[0].信任 = 0.45;
    const 快照 = 采集信念(状态);
    expect(快照).toHaveLength(2);
    expect(快照[0]).toMatchObject({
      id: 'a',
      名称: '甲',
      信任: 0.45,
      敌意信念: 0.75,
    });
  });

  it('单行为体的敌意信念回退到 0.5', () => {
    const 状态 = 初始化信念(初始化行为体状态([行为体()]));
    expect(采集信念(状态)[0].敌意信念).toBe(0.5);
  });

  it('构建终态包含最终信任、最终威胁信念与累计效用', () => {
    const 状态 = 初始化信念(
      初始化行为体状态([
        行为体({ 初始信任: 0.3 }),
        行为体({ id: 'b', 名称: '乙', 初始信任: 0.6 }),
      ]),
    );
    状态[0].信念矩阵.b = { alpha: 2, beta: 4 };
    状态[0].信任 = 0.55;
    状态[0].累计效用 = 1.25;
    const 终态 = 构建行为体终态(状态);
    expect(终态[0]).toMatchObject({
      id: 'a',
      名称: '甲',
      最终信任: 0.55,
      最终威胁信念: 0.6667,
      累计效用: 1.25,
    });
  });
});

describe('行为体状态 · 结构校验', () => {
  it('合法行为体返回空错误列表', () => {
    expect(验证行为体结构(行为体())).toEqual([]);
  });

  it('缺少标识、名称或参数越界会返回明确错误', () => {
    const 错误 = 验证行为体结构(
      行为体({ id: '', 名称: '', 能力: 1.4, 决心: -0.2, 风险容忍: 2, 初始信任: -1, 立场: 200 }),
    );
    const 文本 = 错误.join('；');
    expect(文本).toContain('id');
    expect(文本).toContain('名称');
    expect(文本).toContain('能力');
    expect(文本).toContain('决心');
    expect(文本).toContain('风险容忍');
    expect(文本).toContain('初始信任');
    expect(文本).toContain('立场');
  });

  it('利益列表缺失或权重越界会返回错误', () => {
    expect(验证行为体结构(行为体({ 利益: null })).join('；')).toContain('利益');
    expect(
      验证行为体结构(行为体({ 利益: [{ 名称: '安全', 权重: 1.4 }] })).join('；'),
    ).toContain('权重');
  });
});

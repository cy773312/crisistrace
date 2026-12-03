import { describe, it, expect } from 'vitest';
import {
  计算似然比,
  计算后验概率,
  计算后验比值,
  顺序更新,
  检测证据依赖,
  应用依赖处理,
  生成贝叶斯对账,
  运行证据诊断,
} from '../src/logic/evidence.js';

describe('成对似然比 P(E|H)/P(E|¬H)', () => {
  it('0.8 / 0.2 = 4', () => {
    expect(计算似然比(0.8, 0.2)).toEqual({ lr: 4, error: null });
  });

  it('分母为 0、分子大于 0 时返回 Infinity', () => {
    expect(计算似然比(0.5, 0)).toEqual({ lr: Infinity, error: null });
  });

  it('分子分母均为 0 时未定义', () => {
    const 结果 = 计算似然比(0, 0);
    expect(结果.lr).toBeNull();
    expect(结果.error).toBeTruthy();
  });

  it('概率越界返回错误', () => {
    expect(计算似然比(1.2, 0.2).error).toBeTruthy();
    expect(计算似然比(0.2, -0.1).error).toBeTruthy();
    expect(计算似然比(Number.NaN, 0.2).error).toBeTruthy();
  });
});

describe('成对后验概率', () => {
  it('先验 0.5、LR 4 → 后验 0.8', () => {
    const 结果 = 计算后验概率(0.5, 4);
    expect(结果.后验).toBeCloseTo(0.8, 10);
    expect(结果.error).toBeNull();
  });

  it('先验 0.2、LR 1 → 后验仍为 0.2', () => {
    const 结果 = 计算后验概率(0.2, 1);
    expect(结果.后验).toBeCloseTo(0.2, 10);
  });

  it('先验越界返回错误', () => {
    expect(计算后验概率(0, 4).error).toBeTruthy();
    expect(计算后验概率(1, 4).error).toBeTruthy();
  });

  it('后验比值 = 先验比值 × LR', () => {
    expect(计算后验比值(2, 3)).toEqual({ 后验比值: 6, error: null });
  });
});

describe('顺序贝叶斯更新', () => {
  it('两条独立证据逐步更新，后验成为下一步先验', () => {
    const 结果 = 顺序更新(0.5, [
      { pEgivenH: 0.8, pEgivenNotH: 0.2, epistemic_source: 'EMPIRICAL_EVIDENCE' },
      { pEgivenH: 0.3, pEgivenNotH: 0.6, epistemic_source: 'EMPIRICAL_EVIDENCE' },
    ]);
    expect(结果.步骤).toHaveLength(2);
    expect(结果.步骤[0].后验).toBeCloseTo(0.8, 10);
    expect(结果.步骤[1].先验).toBeCloseTo(0.8, 10);
    expect(结果.最终后验).toBeCloseTo(2 / 3, 10);
    expect(结果.错误).toEqual([]);
  });

  it('独立证据下更新顺序不影响最终后验', () => {
    const a = 顺序更新(0.5, [
      { pEgivenH: 0.8, pEgivenNotH: 0.2, epistemic_source: 'EMPIRICAL_EVIDENCE' },
      { pEgivenH: 0.3, pEgivenNotH: 0.6, epistemic_source: 'EMPIRICAL_EVIDENCE' },
    ]);
    const b = 顺序更新(0.5, [
      { pEgivenH: 0.3, pEgivenNotH: 0.6, epistemic_source: 'EMPIRICAL_EVIDENCE' },
      { pEgivenH: 0.8, pEgivenNotH: 0.2, epistemic_source: 'EMPIRICAL_EVIDENCE' },
    ]);
    expect(a.最终后验).toBeCloseTo(b.最终后验, 10);
  });

  it('无效证据被记录为错误，且不更新当前先验', () => {
    const 结果 = 顺序更新(0.5, [{ pEgivenH: 1.2, pEgivenNotH: 0.2, epistemic_source: 'EMPIRICAL_EVIDENCE' }]);
    expect(结果.错误.length).toBe(1);
    expect(结果.最终后验).toBeCloseTo(0.5, 10);
  });

  it('空证据序列返回初始先验', () => {
    const 结果 = 顺序更新(0.3, []);
    expect(结果.最终后验).toBeCloseTo(0.3, 10);
    expect(结果.步骤).toEqual([]);
  });

  it('缺少来源类别的证据不能进入证据层顺序更新', () => {
    const 结果 = 顺序更新(0.5, [
      { pEgivenH: 0.8, pEgivenNotH: 0.2 },
    ]);
    expect(结果.阻断).toBe(true);
    expect(结果.最终后验).toBeNull();
    expect(结果.错误.some((e) => e.includes('not explicitly EMPIRICAL_EVIDENCE'))).toBe(true);
  });

  it('模拟事件不能进入证据层顺序更新', () => {
    const 结果 = 顺序更新(0.5, [
      { pEgivenH: 0.8, pEgivenNotH: 0.2, epistemic_source: 'SIMULATED_EVENT' },
    ]);
    expect(结果.阻断).toBe(true);
    expect(结果.最终后验).toBeNull();
    expect(结果.错误.some((e) => e.includes('EMPIRICAL_EVIDENCE'))).toBe(true);
  });

  it('依赖权重通过 LR^w 打折', () => {
    const 结果 = 顺序更新(0.5, [
      { pEgivenH: 0.8, pEgivenNotH: 0.2, 依赖权重: 0.5, epistemic_source: 'EMPIRICAL_EVIDENCE' },
    ]);
    expect(结果.步骤[0].权重).toBe(0.5);
    expect(结果.步骤[0].原始lr).toBeCloseTo(4, 10);
    expect(结果.步骤[0].lr).toBeCloseTo(2, 10);
    expect(结果.最终后验).toBeCloseTo(2 / 3, 10);
  });

  it('依赖权重为 0 时证据不更新后验', () => {
    const 结果 = 顺序更新(0.5, [
      { pEgivenH: 0.8, pEgivenNotH: 0.2, 依赖权重: 0, epistemic_source: 'EMPIRICAL_EVIDENCE' },
    ]);
    expect(结果.步骤[0].lr).toBe(1);
    expect(结果.最终后验).toBeCloseTo(0.5, 10);
  });
});

describe('依赖处理策略', () => {
  const 列表 = [
    { id: 'e1', 引用: 'Same archive', 日期: '1962-10-16' },
    { id: 'e2', 引用: 'Same archive', 日期: '1962-10-20' },
    { id: 'e3', 引用: 'Other archive', 日期: '1962-10-16' },
  ];

  it('同源折扣：首条 1，其余按折扣降权', () => {
    const 结果 = 应用依赖处理(列表, 'discount', 0.5);
    expect(结果.证据.find((e) => e.id === 'e1').依赖权重).toBe(1);
    expect(结果.证据.find((e) => e.id === 'e2').依赖权重).toBe(0.5);
    expect(结果.处理.length).toBeGreaterThan(0);
  });

  it('保留首条：重复项权重为 0', () => {
    const 结果 = 应用依赖处理(列表, 'keep_first', 0.5);
    expect(结果.证据.find((e) => e.id === 'e2').依赖权重).toBe(0);
  });

  it('整组排除：组内所有项权重为 0', () => {
    const 结果 = 应用依赖处理(列表, 'exclude_group', 0.5);
    expect(结果.证据.find((e) => e.id === 'e1').依赖权重).toBe(0);
    expect(结果.证据.find((e) => e.id === 'e2').依赖权重).toBe(0);
  });

  it('reset 将所有依赖权重恢复为 1', () => {
    const 结果 = 应用依赖处理([
      { id: 'e1', 依赖权重: 0.2 },
      { id: 'e2', 依赖权重: 0 },
    ], 'none');
    expect(结果.证据.every((e) => e.依赖权重 === 1)).toBe(true);
  });
});

describe('多假说/证据层对账', () => {
  it('同时给出多假说后验、证据层后验与差异', () => {
    const 假说 = [
      { id: 'h1', 名称: 'H1', 先验: 0.5, pEgivenH: 0.7 },
      { id: 'h2', 名称: 'H2', 先验: 0.5, pEgivenH: 0.3 },
    ];
    const 证据 = [
      { id: 'e1', 关联假说id: 'h1', pEgivenH: 0.8, pEgivenNotH: 0.4, epistemic_source: 'EMPIRICAL_EVIDENCE' },
    ];
    const 对账 = 生成贝叶斯对账({ 假说, 证据 });
    expect(对账.错误).toEqual([]);
    expect(对账.行[0].多假说后验).toBeCloseTo(0.7, 10);
    expect(对账.行[0].证据层后验).toBeCloseTo(2 / 3, 10);
    expect(对账.行[0].状态).toBe('different');
    expect(对账.行[1].状态).toBe('no_evidence');
  });

  it('缺少来源类别的证据不产生证据层后验', () => {
    const 对账 = 生成贝叶斯对账({
      假说: [
        { id: 'h1', 名称: 'H1', 先验: 0.5, pEgivenH: 0.7 },
        { id: 'h2', 名称: 'H2', 先验: 0.5, pEgivenH: 0.3 },
      ],
      证据: [
        { id: 'e1', 关联假说id: 'h1', pEgivenH: 0.8, pEgivenNotH: 0.4 },
      ],
    });
    expect(对账.行[0].证据层后验).toBeNull();
    expect(对账.行[0].状态).toBe('evidence_blocked');
  });

  it('先验和错误会出现在对账错误中', () => {
    const 对账 = 生成贝叶斯对账({
      假说: [
        { id: 'h1', 名称: 'H1', 先验: 0.7, pEgivenH: 0.5 },
        { id: 'h2', 名称: 'H2', 先验: 0.7, pEgivenH: 0.5 },
      ],
      证据: [],
    });
    expect(对账.错误.some((e) => e.includes('先验概率之和'))).toBe(true);
  });
});

describe('证据依赖检测', () => {
  it('同一引用被识别为同源组', () => {
    const 组 = 检测证据依赖([
      { id: 'e1', 引用: 'Cuban archives, box 1', 日期: '1962-10-16' },
      { id: 'e2', 引用: 'Cuban archives, box 1', 日期: '1962-10-20' },
      { id: 'e3', 引用: 'EXCOMM minutes', 日期: '1962-10-16' },
    ]);
    expect(组.length).toBeGreaterThan(0);
    expect(组.some((g) => g.ids.includes('e1') && g.ids.includes('e2'))).toBe(true);
  });

  it('同一依赖组被识别', () => {
    const 组 = 检测证据依赖([
      { id: 'e1', 依赖组: 'same-interview' },
      { id: 'e2', 依赖组: 'same-interview' },
    ]);
    expect(组.some((g) => g.ids.includes('e1') && g.ids.includes('e2'))).toBe(true);
  });

  it('独立证据不产生警告', () => {
    const 组 = 检测证据依赖([
      { id: 'e1', 引用: 'A', 日期: '1962-10-16' },
      { id: 'e2', 引用: 'B', 日期: '1962-10-20' },
    ]);
    expect(组).toEqual([]);
  });
});

describe('证据诊断', () => {
  const 假说 = [
    { id: 'h1', 名称: 'Deterrence works', 先验: 0.6 },
    { id: 'h2', 名称: 'Mutual restraint', 先验: 0.4 },
  ];
  const 机制 = { 环节: [{ id: 'm1' }] };

  it('缺少 P(E|¬H) 给出提示', () => {
    const 提示 = 运行证据诊断({
      假说,
      机制,
      证据: [
        {
          id: 'e1',
          标题: 'Evidence 1',
          关联假说id: 'h1',
          关联环节id: 'm1',
          可观察含义: 'Observable implication',
          pEgivenH: 0.7,
        },
      ],
    });
    expect(提示.some((d) => d.id === 'e-缺少PnH-e1')).toBe(true);
  });

  it('证据未关联假说或机制环节给出提示', () => {
    const 提示 = 运行证据诊断({
      假说,
      机制,
      证据: [
        {
          id: 'e1',
          标题: 'Evidence 1',
          pEgivenH: 0.7,
          pEgivenNotH: 0.3,
        },
      ],
    });
    expect(提示.some((d) => d.id === 'e-未关联假说-e1')).toBe(true);
    expect(提示.some((d) => d.id === 'e-未关联环节-e1')).toBe(true);
  });

  it('假说没有证据给出提示', () => {
    const 提示 = 运行证据诊断({
      假说,
      机制,
      证据: [
        {
          id: 'e1',
          标题: 'Evidence 1',
          关联假说id: 'h1',
          关联环节id: 'm1',
          可观察含义: 'Observable implication',
          pEgivenH: 0.7,
          pEgivenNotH: 0.3,
        },
      ],
    });
    expect(提示.some((d) => d.id === 'h-无证据-h2')).toBe(true);
  });

  it('强检验没有竞争性假说给出提示', () => {
    const 提示 = 运行证据诊断({
      假说: [{ id: 'h1', 名称: 'Only hypothesis', 先验: 1 }],
      机制,
      证据: [
        {
          id: 'e1',
          标题: 'Smoking gun',
          关联假说id: 'h1',
          关联环节id: 'm1',
          可观察含义: 'Observable implication',
          确定性: 'weak',
          独特性: 'strong',
          检验类型: 'smoking_gun',
          检验结果: 'pass',
          pEgivenH: 0.99,
          pEgivenNotH: 0.1,
        },
      ],
    });
    expect(提示.some((d) => d.id === 'e-强检验无竞争-e1')).toBe(true);
  });

  it('先验和不为 1 给出提示', () => {
    const 提示 = 运行证据诊断({
      假说: [
        { id: 'h1', 名称: 'H1', 先验: 0.7 },
        { id: 'h2', 名称: 'H2', 先验: 0.7 },
      ],
      机制,
      证据: [],
    });
    expect(提示.some((d) => d.id === 'h-先验和')).toBe(true);
  });
});

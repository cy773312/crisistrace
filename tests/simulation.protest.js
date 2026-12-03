import { describe, it, expect } from 'vitest';
import { 场景库, 按id获取场景, 创建空白场景 } from '../src/logic/scenarios.js';
import { 运行推演, 判定结局, 推算回合时间 } from '../src/logic/simulation.js';
import { 行动库 } from '../src/logic/agentModel.js';

const 可用结局 = ['妥协降级', '冲突升级', '危机降级', '持续对抗', '不对称妥协', '僵持'];

describe('推演引擎 · 可复现性', () => {
  it('相同场景、参数与种子产生完全相同的记录', () => {
    const 场景 = 按id获取场景('cuban-1962');
    const a = 运行推演(场景, { 种子: 22 });
    const b = 运行推演(场景, { 种子: 22 });
    expect(a).toEqual(b);
  });

  it('不同种子可以产生不同轨迹', () => {
    const 场景 = 按id获取场景('cuban-1962');
    const a = 运行推演(场景, { 种子: 22 });
    const b = 运行推演(场景, { 种子: 7 });
    expect(a.回合.map((t) => t.紧张度)).not.toEqual(b.回合.map((t) => t.紧张度));
  });

  it('种子 0 不与种子 1 混同', () => {
    const 场景 = 按id获取场景('cuban-1962');
    const a = 运行推演(场景, { 种子: 0 });
    const b = 运行推演(场景, { 种子: 1 });
    expect(a.回合.map((t) => t.紧张度)).not.toEqual(b.回合.map((t) => t.紧张度));
  });

  it('NaN 参数回退到场景默认值，而不是产生 0 回合', () => {
    const 场景 = 按id获取场景('cuban-1962');
    const r = 运行推演(场景, { 种子: '', 最大回合: NaN, 温度: NaN, 学习率: NaN, 输入策略: 'normalize' });
    expect(r.回合.length).toBe(10);
    expect(r.参数.最大回合).toBe(10);
    expect(r.参数.温度).toBeCloseTo(0.3);
    expect(r.参数.学习率).toBeCloseTo(0.12);
    expect(r.种子).toBe(20261030);
  });
});

describe('推演引擎 · 结构完整性', () => {
  it('每个回合每个行为体都有行动与效用分解', () => {
    for (const 场景 of 场景库) {
      const 记录 = 运行推演(场景, { 种子: 20261030 });
      const 期望行动数 = Array.isArray(场景.行动集) && 场景.行动集.length ? 场景.行动集.length : 行动库.length;
      expect(记录.回合.length).toBeGreaterThan(0);
      for (const 回合 of 记录.回合) {
        expect(回合.动作).toHaveLength(场景.行为体.length);
        for (const 动作 of 回合.动作) {
          expect(行动库.map((a) => a.key)).toContain(动作.行动);
          expect(动作.理由.length).toBeGreaterThan(0);
          expect(动作.候选效用).toHaveLength(期望行动数);
          const 分解合计 = Object.values(动作.分解).reduce((x, y) => x + y, 0);
          expect(分解合计).toBeCloseTo(动作.效用, 1);
        }
      }
    }
  });

  it('结局标签属于允许集合', () => {
    for (const 场景 of 场景库) {
      for (let seed = 1; seed <= 30; seed++) {
        const 记录 = 运行推演(场景, { 种子: seed });
        expect(可用结局).toContain(记录.结局.标签);
      }
    }
  });

  it('紧张度始终在 [0,100] 内', () => {
    for (const 场景 of 场景库) {
      const 记录 = 运行推演(场景, { 种子: 11 });
      for (const 回合 of 记录.回合) {
        expect(回合.紧张度).toBeGreaterThanOrEqual(0);
        expect(回合.紧张度).toBeLessThanOrEqual(100);
      }
    }
  });
});

describe('推演引擎 · 场景行为', () => {
  it('古巴导弹危机在种子 22 下呈现“先升级后妥协”', () => {
    const 记录 = 运行推演(按id获取场景('cuban-1962'), { 种子: 22 });
    expect(记录.结局.标签).toBe('妥协降级');
    expect(记录.结局.峰值紧张度).toBeGreaterThan(70);
    expect(记录.结局.最终紧张度).toBeLessThan(40);
  });

  it('七月危机在基准种子下趋向升级', () => {
    const 记录 = 运行推演(按id获取场景('july-1914'), { 种子: 20261030 });
    expect(记录.结局.标签).toBe('冲突升级');
  });

  it('判定结局对空轨迹返回“未运行”', () => {
    expect(判定结局([], 0)).toBe('未运行');
  });
});


describe('推演引擎 · 信念快照', () => {
  it('每个回合记录每个行为体的信任与敌意信念', () => {
    const 记录 = 运行推演(按id获取场景('cuban-1962'), { 种子: 22 });
    for (const 回合 of 记录.回合) {
      expect(回合.信念).toHaveLength(记录.初始状态.length);
      for (const 快照 of 回合.信念) {
        expect(快照.信任).toBeGreaterThanOrEqual(0);
        expect(快照.信任).toBeLessThanOrEqual(1);
        expect(快照.敌意信念).toBeGreaterThanOrEqual(0);
        expect(快照.敌意信念).toBeLessThanOrEqual(1);
      }
    }
  });
});

describe('推演引擎 · 研究者反事实干预', () => {
  it('只强制指定回合的行动，并保留干预前的基线轨迹', () => {
    const 场景 = 按id获取场景('cuban-1962');
    const 基线 = 运行推演(场景, { 种子: 22 });
    const 反事实 = 运行推演(场景, {
      种子: 22,
      干预: { 回合: 5, 行为体id: 'ussr', 行动: 'full' },
    });
    const 干预动作 = 反事实.回合[4].动作.find((a) => a.行为体id === 'ussr');
    expect(反事实.干预).toMatchObject({ 回合: 5, 行为体id: 'ussr', 行动: 'full' });
    expect(干预动作.行动).toBe('full');
    expect(干预动作.干预).toBe(true);
    expect(干预动作.选择概率).toBe(1);
    expect(反事实.记录id).toContain('-cf-5-ussr-full');
    expect(反事实.回合.slice(0, 4)).toEqual(基线.回合.slice(0, 4));
  });

  it('行动不在场景行动集时不生成反事实记录', () => {
    const 场景 = 按id获取场景('cuban-1962');
    const r = 运行推演(场景, {
      种子: 22,
      输入策略: 'normalize',
      干预: { 回合: 5, 行为体id: 'ussr', 行动: 'sanction' },
    });
    expect(r.干预).toBeNull();
    expect(r.记录id).toBe('sim-cuban-1962-22');
  });

  it('无效回合或无效行为体被忽略', () => {
    const 场景 = 按id获取场景('cuban-1962');
    expect(运行推演(场景, { 种子: 22, 输入策略: 'normalize', 干预: { 回合: 99, 行为体id: 'ussr', 行动: 'full' } }).干预).toBeNull();
    expect(运行推演(场景, { 种子: 22, 输入策略: 'normalize', 干预: { 回合: 5, 行为体id: 'nobody', 行动: 'full' } }).干预).toBeNull();
  });
});

describe('推演时钟', () => {
  it('把回合映射到日期，并在无起点时回退到 T+', () => {
    expect(推算回合时间('1962-10-16', 1, 1)).toBe('1962-10-16');
    expect(推算回合时间('1962-10-16', 1, 5)).toBe('1962-10-20');
    expect(推算回合时间('1962-10-16', 3, 2)).toBe('1962-10-19');
    expect(推算回合时间('', 1, 3)).toBe('T+2');
    expect(推算回合时间('not-a-date', 1, 2)).toBe('T+1');
  });

  it('记录中每个回合都带时间标签', () => {
    const 场景 = 按id获取场景('cuban-1962');
    const 记录 = 运行推演(场景, { 种子: 22 });
    expect(记录.回合[0].时间).toBe('1962-10-16');
    expect(记录.回合[4].时间).toBe('1962-10-20');
    expect(记录.结局.时间起点).toBe('1962-10-16');
    expect(记录.结局.每回合天数).toBe(1);
  });
});

describe('场景顺序与美日半导体案例', () => {
  it('预设顺序为古巴、七月、美日半导体', () => {
    expect(场景库.map((s) => s.id)).toEqual([
      'cuban-1962',
      'july-1914',
      'us-japan-semiconductor-1986',
    ]);
  });

  it('美日半导体默认种子呈现妥协降级', () => {
    const 记录 = 运行推演(按id获取场景('us-japan-semiconductor-1986'), { 种子: 20261030 });
    expect(记录.结局.标签).toBe('妥协降级');
    expect(记录.回合.length).toBe(10);
  });
});

describe('场景行动集', () => {
  it('场景行动别名只改标签，不改底层行动键', () => {
    const 记录 = 运行推演(按id获取场景('us-japan-semiconductor-1986'), { 种子: 20261030 });
    const 动作 = 记录.回合.flatMap((t) => t.动作).find((a) => a.行动 === 'sanction');
    expect(动作?.行动标签).toBe('Tariffs and export restrictions');
    const 候选 = 记录.回合[0].动作[0].候选效用.find((c) => c.行动 === 'sanction');
    expect(候选?.标签).toBe('Tariffs and export restrictions');
  });

  it('古巴保留六类基础行动，自定义场景默认十类扩展行动', () => {
    const 古巴 = 运行推演(按id获取场景('cuban-1962'), { 种子: 22 });
    const 自定义 = 运行推演(创建空白场景(), { 种子: 22 });
    expect(古巴.回合[0].动作[0].候选效用).toHaveLength(6);
    expect(自定义.回合[0].动作[0].候选效用).toHaveLength(10);
    expect(自定义.回合[0].动作[0].候选效用.map((x) => x.标签)).toContain('经济施压');
    expect(自定义.回合[0].动作[0].候选效用.map((x) => x.标签)).toContain('规则与法律行动');
  });
});

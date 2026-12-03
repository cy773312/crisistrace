import { describe, it, expect } from 'vitest';
import {
  安全数值,
  安全整数,
  文本,
  规范化行为体,
  规范化场景,
  验证场景,
  验证记录,
  规范化贝叶斯,
  规范化证据列表,
  规范化机制,
} from '../src/logic/validation.js';
import { 按id获取场景, 克隆场景 } from '../src/logic/scenarios.js';
import { 运行推演 } from '../src/logic/simulation.js';

describe('数值与文本安全处理', () => {
  it('NaN、空字符串和越界值被夹紧', () => {
    expect(安全数值('abc', 0.5, 0, 1)).toBe(0.5);
    expect(安全数值('', 0.5, 0, 1)).toBe(0.5);
    expect(安全数值(-2, 0.5, 0, 1)).toBe(0);
    expect(安全数值(9, 0.5, 0, 1)).toBe(1);
    expect(安全数值('0.7', 0.5, 0, 1)).toBe(0.7);
  });

  it('安全整数四舍五入并夹紧', () => {
    expect(安全整数(10.6, 10, 3, 30)).toBe(11);
    expect(安全整数(99, 10, 3, 30)).toBe(30);
    expect(安全整数('x', 10, 3, 30)).toBe(10);
  });

  it('文本保留空字符串以支持编辑', () => {
    expect(文本('')).toBe('');
    expect(文本(null, '默认')).toBe('默认');
    expect(文本(12)).toBe('12');
  });
});

describe('场景规范化', () => {
  it('补齐缺失字段并夹紧参数', () => {
    const s = 规范化场景({
      name: '测试场景',
      行为体: [
        { 名称: '甲', 能力: 2, 决心: -1, 立场: 200 },
        { id: 'b', 名称: '乙' },
      ],
      parameters: { 最大回合: 99, 温度: -1, 学习率: 9 },
    });
    expect(s.行为体).toHaveLength(2);
    expect(s.行为体[0].能力).toBe(1);
    expect(s.行为体[0].决心).toBe(0);
    expect(s.行为体[0].立场).toBe(100);
    expect(s.parameters.最大回合).toBe(30);
    expect(s.parameters.温度).toBe(0.05);
    expect(s.parameters.学习率).toBe(0.5);
  });

  it('保留编辑中的空名称，由校验环节提示', () => {
    const actor = 规范化行为体({ 名称: '' });
    expect(actor.名称).toBe('');
    const s = 规范化场景({ name: '', 行为体: [actor, { 名称: '乙' }] });
    expect(s.name).toBe('');
  });

  it('不会修改传入对象', () => {
    const 原 = 克隆场景(按id获取场景('cuban-1962'));
    const 快照 = JSON.stringify(原);
    规范化场景(原);
    expect(JSON.stringify(原)).toBe(快照);
  });
});

describe('场景校验', () => {
  it('合法预设通过校验', () => {
    expect(验证场景(按id获取场景('cuban-1962')).有效).toBe(true);
  });

  it('自定义行动集至少保留两类且不能包含未知行动', () => {
    const 场景 = 规范化场景(克隆场景(按id获取场景('cuban-1962')));
    场景.行动集 = ['negotiate'];
    expect(验证场景(场景).有效).toBe(false);
    expect(验证场景(场景).错误.join('')).toContain('至少保留两类行动');
    场景.行动集 = ['negotiate', 'not-an-action'];
    expect(验证场景(场景).有效).toBe(false);
    expect(验证场景(场景).错误.join('')).toContain('未知行动');
    场景.行动集 = ['negotiate', 'signal'];
    expect(验证场景(场景).有效).toBe(true);
  });

  it('行为体少于两个时拒绝', () => {
    const s = 规范化场景({ name: 'X', 行为体: [{ 名称: '甲' }] });
    expect(验证场景(s).有效).toBe(false);
    expect(验证场景(s).错误.join('')).toContain('两个行为体');
  });

  it('空名称、重复 id 被拒绝', () => {
    const s = 规范化场景({
      name: 'X',
      行为体: [
        { id: 'a', 名称: '' },
        { id: 'a', 名称: '乙' },
      ],
    });
    const r = 验证场景(s);
    expect(r.有效).toBe(false);
    expect(r.错误.join('')).toContain('不能为空');
    expect(r.错误.join('')).toContain('重复');
  });

  it('非法参数被拒绝', () => {
    const s = 规范化场景({ name: 'X', 行为体: [{ 名称: '甲' }, { 名称: '乙' }] });
    s.parameters.最大回合 = NaN;
    expect(验证场景(s).有效).toBe(false);
  });
});

describe('记录校验', () => {
  it('真实推演记录通过', () => {
    const 记录 = 运行推演(按id获取场景('cuban-1962'), { 种子: 22 });
    expect(验证记录(记录).有效).toBe(true);
  });

  it('空记录、缺回合、缺结局被拒绝', () => {
    expect(验证记录(null).有效).toBe(false);
    expect(验证记录({ 回合: [], 结局: { 标签: 'x' } }).有效).toBe(false);
    expect(验证记录({ 回合: [{ 紧张度: 10, 动作: [{}] }] }).有效).toBe(false);
    expect(验证记录({ 回合: [{ 紧张度: NaN, 动作: [] }], 结局: { 标签: 'x' } }).有效).toBe(false);
  });

  it('行动字段损坏时拒绝导入', () => {
    const 源 = 运行推演(按id获取场景('cuban-1962'), { 种子: 22 });
    const 坏1 = JSON.parse(JSON.stringify(源));
    坏1.回合[0].动作[0].攻击性 = undefined;
    expect(验证记录(坏1).有效).toBe(false);

    const 坏2 = JSON.parse(JSON.stringify(源));
    坏2.回合[0].动作[0].分解 = null;
    expect(验证记录(坏2).有效).toBe(false);

    const 坏3 = JSON.parse(JSON.stringify(源));
    坏3.回合[0].动作[0].候选效用 = [{ 标签: 'x' }];
    expect(验证记录(坏3).有效).toBe(false);

    const 坏4 = JSON.parse(JSON.stringify(源));
    delete 坏4.初始状态;
    expect(验证记录(坏4).有效).toBe(false);
  });

  it('拒绝数组中的 null 元素，避免导入后渲染崩溃', () => {
    const 源 = 运行推演(按id获取场景('cuban-1962'), { 种子: 22 });
    for (const 修改 of [
      (x) => { x.初始状态 = [null]; },
      (x) => { x.回合[0].互动 = [null]; },
      (x) => { x.行为体终态 = [null]; },
      (x) => { x.回合[0].动作 = [null]; },
    ]) {
      const 坏 = JSON.parse(JSON.stringify(源));
      修改(坏);
      expect(验证记录(坏).有效).toBe(false);
    }
  });

  it('拒绝缺失种子、结局或攻击性统计的记录', () => {
    const 源 = 运行推演(按id获取场景('cuban-1962'), { 种子: 22 });
    for (const 修改 of [
      (x) => { delete x.种子; },
      (x) => { delete x.参数; },
      (x) => { delete x.结局.最终紧张度; },
      (x) => { delete x.结局.转折回合; },
      (x) => { delete x.回合[0].攻击性.最高; },
    ]) {
      const 坏 = JSON.parse(JSON.stringify(源));
      修改(坏);
      expect(验证记录(坏).有效).toBe(false);
    }
  });

  it('行为体数组中的 null 不会让场景校验抛错', () => {
    const s = {
      name: 'X',
      parameters: { 最大回合: 10, 温度: 0.3, 学习率: 0.1, 初始紧张度: 30, 初始合作度: 0.4 },
      行为体: [null, { id: 'b', 名称: '乙' }],
    };
    expect(() => 验证场景(s)).not.toThrow();
    expect(验证场景(s).有效).toBe(false);
  });
});

describe('机制规范化', () => {
  it('空环节的机制视为未提取', () => {
    expect(规范化机制({ 环节: [] })).toBeNull();
    expect(规范化机制(null)).toBeNull();
  });

  it('保留确认状态与锚点', () => {
    const m = 规范化机制({
      环节: [{ id: 'a', 类型: '结果', 标题: 'R', 描述: 'D', 锚点: ['outcome'], 确认: true }],
    });
    expect(m.环节[0].确认).toBe(true);
    expect(m.环节[0].锚点).toEqual(['outcome']);
  });
});

describe('贝叶斯规范化', () => {
  it('补齐 id 与名称，保留越界数值，并将非法先验保留为缺失', () => {
    const b = 规范化贝叶斯({
      观察: 'E',
      假说: [{ 名称: '', 先验: 'x', pEgivenH: 2 }],
    });
    expect(b.假说[0].id).toBe('h-1');
    expect(b.假说[0].先验).toBeNull();
    expect(b.假说[0].pEgivenH).toBe(2);
  });
});

describe('证据规范化', () => {
  it('不会把缺失的似然填成 0.5', () => {
    const [e] = 规范化证据列表([{ id: 'e1', 标题: 'No likelihood' }]);
    expect(e.pEgivenH).toBeNull();
    expect(e.pEgivenNotH).toBeNull();
  });

  it('缺失的检验结果不被默认为 pass', () => {
    const [e] = 规范化证据列表([{ id: 'e1', 检验类型: 'smoking_gun' }]);
    expect(e.检验结果).toBe('');
  });

  it('保留 Phase 3.7 来源与独立性字段', () => {
    const [e] = 规范化证据列表([{
      id: 'e1',
      作者或机构: 'Archive',
      原文摘录: 'Excerpt',
      研究者解释: 'Interpretation',
      证据可靠性: 'high',
      相关性: 'medium',
      公开权限: 'public',
      独立状态: 'assumed_conditionally_independent',
      独立说明: 'Different agencies.',
    }]);
    expect(e.作者或机构).toBe('Archive');
    expect(e.证据可靠性).toBe('high');
    expect(e.公开权限).toBe('public');
    expect(e.独立状态).toBe('assumed_conditionally_independent');
  });
});

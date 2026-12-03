import { describe, it, expect } from 'vitest';
import { 按id获取场景 } from '../../src/logic/scenarios.js';
import { 运行配对实验 } from '../../src/counterfactual/paired.js';
import {
  序列化配对,
  生成配对Markdown,
} from '../../src/counterfactual/serialization.js';

const 场景 = 按id获取场景('cuban-1962');

function 行动干预() {
  return {
    intervention_type: 'ACTION',
    intervention_round: 4,
    intervention_mode: 'one_shot',
    changes: [
      { target: { actor_id: 'ussr', variable: '行动' }, modified_value: 'concede' },
    ],
    theoretical_justification: 'Paired example.',
  };
}

describe('配对实验 · 重复与差值分布', () => {
  it('每次重复使用同一种子运行基线与分支，并报告差值统计', () => {
    const p = 运行配对实验(场景, 行动干预(), {
      次数: 5,
      种子: 22,
      种子步长: 104729,
    });
    expect(p.schema).toBe('crisistrace-counterfactual-paired/v1');
    expect(p.次数).toBe(5);
    expect(p.配对).toHaveLength(5);
    expect(p.汇总.可比较数).toBe(5);
    expect(p.汇总.阻断数).toBe(0);
    expect(p.汇总.差值统计['最终紧张度差值'].n).toBe(5);
    expect(p.汇总.差值统计['最终紧张度差值'].mean).toBeTypeOf('number');
    expect(p.汇总.差值统计['最终紧张度差值'].sd).toBeTypeOf('number');
    expect(p.汇总.差值统计['最终紧张度差值'].ci95.下限).toBeLessThanOrEqual(
      p.汇总.差值统计['最终紧张度差值'].ci95.上限,
    );
    expect(p.汇总.区间说明).toContain('不是现实世界因果效应的置信区间');
  });

  it('种子按步长递增，示例保留第一对完整记录', () => {
    const p = 运行配对实验(场景, 行动干预(), { 次数: 3, 种子: 22, 种子步长: 1000 });
    expect(p.配对.map((x) => x.种子)).toEqual([22, 1022, 2022]);
    expect(p.示例.基线.seed).toBe(22);
    expect(p.示例.分支.seed).toBe(22);
    expect(p.示例.比较.comparable).toBe(true);
  });

  it('结局变化按配对统计，不写成概率', () => {
    const p = 运行配对实验(场景, 行动干预(), { 次数: 5, 种子: 22 });
    expect(p.汇总.结局变化.变化数 + p.汇总.结局变化.未变化数).toBe(5);
    expect(p.汇总.结局变化.比例).toBeGreaterThanOrEqual(0);
    expect(p.汇总.结局变化.比例).toBeLessThanOrEqual(1);
  });

  it('基线早于干预回合结束时，该配对标记为不可比较', () => {
    const p = 运行配对实验(场景, 行动干预(), {
      次数: 3,
      种子: 22,
      最大回合: 3,
    });
    expect(p.汇总.可比较数).toBe(0);
    expect(p.汇总.阻断数).toBe(3);
    expect(p.配对[0].status).toBe('baseline_too_short');
    expect(p.警告.join(' ')).toContain('配对被阻断');
  });

  it('序列化与 Markdown 保留区间解释和边界声明', () => {
    const p = 运行配对实验(场景, 行动干预(), { 次数: 3, 种子: 22 });
    const s = 序列化配对(p);
    expect(s.schema).toBe('crisistrace-counterfactual-paired/v1');
    expect(s.summary.区间说明).toContain('t 近似区间');
    const md = 生成配对Markdown(p);
    expect(md).toContain('Paired Counterfactual Experiment');
    expect(md).toContain('95% normal interval');
    expect(md).toContain('现实世界的因果效应');
    expect(md).not.toContain('proves');
  });
});

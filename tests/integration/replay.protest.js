import { describe, it, expect } from 'vitest';
import {
  复现运行,
  复现蒙特卡洛,
  复现反事实,
  复现研究包,
  复现等级,
  构建研究包,
} from '../../src/integration/index.js';
import { 运行基准 } from '../../src/counterfactual/index.js';
import {
  构建固定设计,
  运行参数蒙特卡洛,
} from '../../src/monte_carlo/index.js';
import { 运行推演 } from '../../src/logic/simulation.js';
import { 古巴场景, 运行示例, 机制示例 } from './fixtures.js';

describe('推演记录复现', () => {
  it('相同场景、参数和种子得到精确复现', () => {
    const { 场景, 记录 } = 运行示例(22);
    const r = 复现运行(场景, 记录);
    expect(r.level).toBe(复现等级.精确);
    expect(r.diff).toBeNull();
  });

  it('篡改数值后判定为不一致', () => {
    const { 场景, 记录 } = 运行示例(22);
    const 篡改 = JSON.parse(JSON.stringify(记录));
    篡改.回合[0].紧张度 += 5;
    const r = 复现运行(场景, 篡改);
    expect(r.level).toBe(复现等级.不一致);
    expect(r.diff.max_absolute_difference).toBeGreaterThan(4);
  });

  it('删除事件或修改行动概率后不再判定为精确复现', () => {
    const { 场景, 记录 } = 运行示例(22);
    const 删事件 = JSON.parse(JSON.stringify(记录));
    删事件.事件 = 删事件.事件.slice(0, 2);
    expect(复现运行(场景, 删事件).level).not.toBe(复现等级.精确);

    const 改概率 = JSON.parse(JSON.stringify(记录));
    改概率.回合[0].动作[0].选择概率 = 0.01;
    expect(复现运行(场景, 改概率).level).not.toBe(复现等级.精确);

    const 改事件类型 = JSON.parse(JSON.stringify(记录));
    改事件类型.事件[0].event_type = 'Fabricated';
    expect(复现运行(场景, 改事件类型).level).not.toBe(复现等级.精确);
  });

  it('可复现旧版研究者强制行动记录', () => {
    const 场景 = 古巴场景();
    const 记录 = 运行推演(场景, {
      种子: 22,
      干预: {
        回合: 3,
        行为体id: 场景.行为体[0].id,
        行动: 'concede',
      },
    });
    expect(记录.干预).toBeTruthy();
    const r = 复现运行(场景, 记录);
    expect(r.level).toBe(复现等级.精确);
  });

  it('缺少场景或记录时不可复现', () => {
    expect(复现运行(null, null).level).toBe(复现等级.无法复现);
  });
});

describe('蒙特卡洛复现', () => {
  it('相同设计、次数和种子得到精确复现', () => {
    const 场景 = 古巴场景();
    const 设计 = 构建固定设计(场景);
    const 原 = 运行参数蒙特卡洛(场景, 设计, { 次数: 20, 种子: 22, 保留轨迹: false });
    const r = 复现蒙特卡洛(场景, { 设计, 结果: 原 });
    expect(r.level).toBe(复现等级.精确);
  });

  it('统计量被篡改后判定为不一致', () => {
    const 场景 = 古巴场景();
    const 设计 = 构建固定设计(场景);
    const 原 = 运行参数蒙特卡洛(场景, 设计, { 次数: 20, 种子: 22, 保留轨迹: false });
    const 篡改 = JSON.parse(JSON.stringify(原));
    篡改.statistics.最终紧张度.mean += 3;
    const r = 复现蒙特卡洛(场景, { 设计, 结果: 篡改 });
    expect(r.level).toBe(复现等级.不一致);
  });

  it('缺少设计或结果时不可复现', () => {
    expect(复现蒙特卡洛(古巴场景(), {}).level).toBe(复现等级.无法复现);
  });
});

describe('反事实复现', () => {
  it('无效干预不会被误判为精确复现', () => {
    const 场景 = 古巴场景();
    const 基准 = 运行基准(场景, { 种子: 22 });
    const 反事实 = {
      基准,
      干预: {
        intervention_type: 'ACTION',
        intervention_round: 3,
        intervention_mode: 'one_shot',
        intervention_duration: 1,
        changes: [{
          target: { actor_id: 场景.行为体[0].id, variable: '行动' },
          modified_value: 'does_not_exist_action',
        }],
        theoretical_justification: 'invalid-action test',
      },
      比较: { 指标: { 最终紧张度: { 差值: 0 } } },
      分支: null,
    };
    const r = 复现反事实(场景, 反事实);
    expect(r.level).not.toBe(复现等级.精确);
  });

  it('无干预时只复现基线', () => {
    const 场景 = 古巴场景();
    const 基准 = 运行基准(场景, { 种子: 22 });
    const r = 复现反事实(场景, { 基准, 干预: null, 比较: null });
    expect(r.level).toBe(复现等级.精确); // no intervention: baseline-only replay
  });
});

describe('整个研究包复现', () => {
  it('无实验模块时仍能复现推演', () => {
    const { 场景, 记录 } = 运行示例(22);
    const 包 = 构建研究包({ 场景, 记录, 机制: 机制示例(场景, 记录) });
    const r = 复现研究包(包);
    expect(r.ok).toBe(true);
    expect(r.components.run.level).toBe(复现等级.精确);
    expect(r.study_id).toBe(包.study.study_id);
  });

  it('拒绝 schema 错误的研究包', () => {
    const r = 复现研究包({ schema: 'wrong' });
    expect(r.ok).toBe(false);
    expect(r.level).toBe(复现等级.无法复现);
  });
});

import { describe, it, expect } from 'vitest';
import { 运行推演 } from '../../src/logic/simulation.js';
import { 按id获取场景 } from '../../src/logic/scenarios.js';
import { 事件类型 } from '../../src/tracing/eventTypes.js';
import {
  校验轨迹,
  轨迹统计,
  溯源摘要,
} from '../../src/tracing/integrity.js';

function 轨迹() {
  return 运行推演(按id获取场景('cuban-1962'), { 种子: 22 });
}

function 深拷贝(x) {
  return JSON.parse(JSON.stringify(x));
}

const 选项 = (记录, 覆盖 = {}) => ({
  run_id: 记录.记录id,
  预期行为体: 记录.初始状态.map((a) => a.id),
  预期干预: false,
  ...覆盖,
});

describe('轨迹完整性 · 合法轨迹', () => {
  it('完整轨迹通过校验', () => {
    const 记录 = 轨迹();
    const 结果 = 校验轨迹(记录.事件, 选项(记录));
    expect(结果.通过).toBe(true);
    expect(结果.错误).toEqual([]);
  });

  it('统计事件数、回合数、类型与字节数', () => {
    const 记录 = 轨迹();
    const 统计 = 轨迹统计(记录.事件);
    expect(统计.事件数).toBe(记录.事件.length);
    expect(统计.回合数).toBe(10);
    expect(统计.按类型[事件类型.决策]).toBe(30);
    expect(统计.字节数).toBeGreaterThan(0);
    expect(统计.运行数).toBe(1);
  });

  it('溯源摘要包含运行、参数、结局与完整性', () => {
    const 记录 = 轨迹();
    const 摘要 = 溯源摘要(记录, 记录.事件);
    expect(摘要.run_id).toBe(记录.记录id);
    expect(摘要.种子).toBe(22);
    expect(摘要.结局).toBe(记录.结局.标签);
    expect(摘要.完整性.通过).toBe(true);
  });
});

describe('轨迹完整性 · 可检测缺陷', () => {
  it('检测重复 event_id', () => {
    const 记录 = 轨迹();
    const 事件 = 深拷贝(记录.事件);
    事件[1].event_id = 事件[0].event_id;
    const 结果 = 校验轨迹(事件, 选项(记录));
    expect(结果.通过).toBe(false);
    expect(结果.错误.join('；')).toContain('重复');
  });

  it('检测不存在的父事件', () => {
    const 记录 = 轨迹();
    const 事件 = 深拷贝(记录.事件);
    事件[2].parent_event_ids.push('missing-parent');
    const 结果 = 校验轨迹(事件, 选项(记录));
    expect(结果.错误.join('；')).toContain('父事件不存在');
  });

  it('检测跨运行数据污染', () => {
    const 记录 = 轨迹();
    const 事件 = 深拷贝(记录.事件);
    事件[3].run_id = 'other-run';
    const 结果 = 校验轨迹(事件, 选项(记录));
    expect(结果.错误.join('；')).toContain('多个 run_id');
  });

  it('检测紧张度不连续/状态变化不一致', () => {
    const 记录 = 轨迹();
    const 事件 = 深拷贝(记录.事件);
    const 环境 = 事件.find((e) => e.event_type === 事件类型.环境);
    环境.post_state.紧张度 += 10;
    const 结果 = 校验轨迹(事件, 选项(记录));
    expect(结果.通过).toBe(false);
    expect(结果.错误.join('；')).toContain('状态变化不一致');
  });

  it('检测缺失的关键事件', () => {
    const 记录 = 轨迹();
    const 事件 = 深拷贝(记录.事件);
    const 索引 = 事件.findIndex((e) => e.event_type === 事件类型.观察);
    事件.splice(索引, 1);
    const 结果 = 校验轨迹(事件, 选项(记录));
    expect(结果.错误.join('；')).toContain('缺少');
  });

  it('检测干预标记不一致', () => {
    const 记录 = 轨迹();
    expect(校验轨迹(记录.事件, 选项(记录, { 预期干预: true })).错误.join('；'))
      .toContain('预期有干预');
    const 干预记录 = 运行推演(按id获取场景('cuban-1962'), {
      种子: 22,
      干预: { 回合: 5, 行为体id: 'ussr', 行动: 'full' },
    });
    expect(校验轨迹(干预记录.事件, 选项(干预记录, { 预期干预: false })).错误.join('；'))
      .toContain('未预期干预');
  });
});

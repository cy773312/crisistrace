import { describe, it, expect } from 'vitest';
import {
  保存会话,
  读取会话,
  清除会话,
  会话存储键,
  会话版本,
} from '../src/logic/sessionStore.js';
import { 按id获取场景 } from '../src/logic/scenarios.js';
import { 运行推演 } from '../src/logic/simulation.js';

function 内存存储() {
  const 数据 = new Map();
  return {
    数据,
    setItem: (k, v) => 数据.set(k, String(v)),
    getItem: (k) => (数据.has(k) ? 数据.get(k) : null),
    removeItem: (k) => 数据.delete(k),
  };
}

function 示例状态() {
  const 场景 = 按id获取场景('cuban-1962');
  const 记录 = 运行推演(场景, { 种子: 22 });
  return {
    场景,
    记录,
    机制: null,
    贝叶斯: { 观察: 'E', 假说: [{ id: 'h1', 名称: 'H1', 先验: 0.5, pEgivenH: 0.6 }] },
    证据: [
      {
        id: 'e1',
        标题: 'EXCOMM transcript',
        关联假说id: 'h1',
        可观察含义: 'A blockade was considered.',
        确定性: 'strong',
        独特性: 'weak',
        检验类型: 'hoop',
        检验结果: 'pass',
        pEgivenH: 0.8,
        pEgivenNotH: 0.4,
      },
    ],
    蒙特卡洛: null,
    敏感性: null,
    种子: '22',
    tab: 'evidence',
  };
}

describe('会话保存与恢复', () => {
  it('保存后可以完整读取', () => {
    const 存储 = 内存存储();
    const 状态 = 示例状态();
    expect(保存会话(状态, 存储).ok).toBe(true);
    const r = 读取会话(存储);
    expect(r.ok).toBe(true);
    expect(r.data.场景.id).toBe('cuban-1962');
    expect(r.data.记录.结局.标签).toBe('妥协降级');
    expect(r.data.种子).toBe('22');
    expect(r.data.tab).toBe('evidence');
    expect(r.data.证据).toHaveLength(1);
    expect(r.data.证据[0].标题).toBe('EXCOMM transcript');
  });

  it('保存并恢复反事实、不确定性与研究者备注', () => {
    const 存储 = 内存存储();
    const 状态 = {
      ...示例状态(),
      反事实: { 随机流: 'single_shared', 基准: { baseline_run_id: 'b-1' }, 比较: { status: 'comparable' } },
      不确定性: { 设计类型: 'fixed', 次数: 20, 结果: { n: 20, seed: 22 } },
      备注: 'Scope note.',
    };
    expect(保存会话(状态, 存储).ok).toBe(true);
    const r = 读取会话(存储);
    expect(r.ok).toBe(true);
    expect(r.data.反事实.基准.baseline_run_id).toBe('b-1');
    expect(r.data.不确定性.设计类型).toBe('fixed');
    expect(r.data.备注).toBe('Scope note.');
  });

  it('没有存储环境时返回可读错误而不是抛出', () => {
    const r = 保存会话(示例状态(), undefined);
    expect(r.ok).toBe(false);
    expect(r.原因).toContain('本地存储');
  });

  it('存储写入异常被捕获', () => {
    const r = 保存会话(示例状态(), {
      setItem: () => { throw new Error('quota'); },
      getItem: () => null,
      removeItem: () => {},
    });
    expect(r.ok).toBe(false);
    expect(r.原因).toContain('空间不足');
  });

  it('损坏的 JSON 被安全忽略', () => {
    const 存储 = 内存存储();
    存储.setItem(会话存储键, '{not json');
    const r = 读取会话(存储);
    expect(r.ok).toBe(false);
    expect(r.原因).toContain('损坏');
  });

  it('版本不兼容时忽略', () => {
    const 存储 = 内存存储();
    存储.setItem(会话存储键, JSON.stringify({ 版本: 会话版本 + 1, 场景: {} }));
    const r = 读取会话(存储);
    expect(r.ok).toBe(false);
    expect(r.原因).toContain('版本');
  });

  it('损坏的推演记录被丢弃但场景仍可恢复', () => {
    const 存储 = 内存存储();
    const 状态 = 示例状态();
    存储.setItem(
      会话存储键,
      JSON.stringify({ ...状态, 版本: 会话版本, 记录: { 坏数据: true } }),
    );
    const r = 读取会话(存储);
    expect(r.ok).toBe(true);
    expect(r.data.场景.id).toBe('cuban-1962');
    expect(r.data.记录).toBeNull();
  });

  it('清除会话会移除存储项', () => {
    const 存储 = 内存存储();
    保存会话(示例状态(), 存储);
    expect(清除会话(存储).ok).toBe(true);
    expect(存储.getItem(会话存储键)).toBeNull();
  });
});

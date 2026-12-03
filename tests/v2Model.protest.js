import { describe, it, expect, afterEach } from 'vitest';
import { 运行推演 } from '../src/logic/simulation.js';
import { 场景库 } from '../src/logic/scenarios.js';
import {
  设置模型版本,
  重置模型版本,
  获取模型版本,
  模型版本V2,
  模型版本V1,
} from '../src/logic/modelVersion.js';
import {
  应用界面模型版本,
  界面模型版本,
} from '../src/logic/uiModelVersion.js';

const 场景 = 场景库.find((s) => s.id === 'cuban-1962');

describe('v2 model-version integration', () => {
  afterEach(() => {
    重置模型版本();
  });

  it('records the v2 model version and xoshiro stream metadata', () => {
    设置模型版本(模型版本V2);
    const 记录 = 运行推演(场景, { 种子: 22 });
    expect(记录.模型版本).toBe(模型版本V2);
    expect(记录.追踪.模型版本).toBe(模型版本V2);
    expect(记录.随机流.随机数算法).toContain('xoshiro128');
    expect(记录.事件.length).toBeGreaterThan(0);
    expect(记录.事件[0].model_version).toBe(模型版本V2);
  });

  it('is deterministic within v2 and differs from v1 for the same seed', () => {
    设置模型版本(模型版本V2);
    const a = 运行推演(场景, { 种子: 22 });
    const b = 运行推演(场景, { 种子: 22 });
    expect(a.回合).toEqual(b.回合);

    重置模型版本();
    expect(设置模型版本(模型版本V1)).toBe(模型版本V1);
    const c = 运行推演(场景, { 种子: 22 });
    expect(c.模型版本).toBe(模型版本V1);
    expect(a.回合).not.toEqual(c.回合);
  });

  it('browser entry selects v2 while the library default remains v1', () => {
    重置模型版本();
    expect(获取模型版本()).toBe(模型版本V1);
    expect(界面模型版本).toBe(模型版本V2);
    expect(应用界面模型版本()).toBe(模型版本V2);
    expect(获取模型版本()).toBe(模型版本V2);
  });

  it('reproduces the manuscript Cuban selected run under v2', () => {
    设置模型版本(模型版本V2);
    const 记录 = 运行推演(场景, { 种子: 31016 });
    expect(记录.模型版本).toBe(模型版本V2);
    expect(记录.种子).toBe(31016);
    expect(记录.结局.标签).toBe('不对称妥协');
    expect(记录.结局.最终紧张度).toBeCloseTo(57.92, 2);
    expect(记录.结局.峰值紧张度).toBeCloseTo(83.7, 2);
    expect(记录.回合.length).toBe(10);
    expect(记录.事件.length).toBe(149);
  });
});

import { describe, it, expect } from 'vitest';
import { sha256, 内容哈希 } from '../src/logic/hash.js';
import { 应用版本, 构建commit, 构建时间 } from '../src/version.js';
import { 按id获取场景 } from '../src/logic/scenarios.js';
import { 运行推演 } from '../src/logic/simulation.js';
import { 构建导出记录, 导出JSON, 导出Markdown } from '../src/logic/exportRecord.js';

describe('SHA-256 内容指纹', () => {
  it('匹配标准测试向量', () => {
    expect(sha256('')).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
    expect(sha256('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });

  it('对对象生成 64 位十六进制指纹，且同内容一致', () => {
    const a = 内容哈希({ b: 2, a: 1 });
    const b = 内容哈希({ b: 2, a: 1 });
    expect(a).toHaveLength(64);
    expect(a).toBe(b);
    expect(a).not.toBe(内容哈希({ a: 1, b: 3 }));
  });
});

describe('复现元数据', () => {
  it('导出记录带版本、commit、构建时间与内容哈希', () => {
    const 场景 = 按id获取场景('cuban-1962');
    const 记录 = 运行推演(场景, { 种子: 22 });
    const 数据 = 构建导出记录({ 场景, 记录 });
    expect(数据.元数据.版本).toBe(应用版本);
    expect(数据.元数据.commit).toBe(构建commit);
    expect(数据.元数据.构建时间).toBe(构建时间);
    expect(数据.元数据.内容哈希算法).toBe('SHA-256');
    expect(数据.元数据.内容哈希).toHaveLength(64);
    expect(数据.元数据.内容哈希).toBe(内容哈希(记录));
  });

  it('同记录同哈希；不同种子不同哈希', () => {
    const 场景 = 按id获取场景('cuban-1962');
    const 记录A = 运行推演(场景, { 种子: 22 });
    const 记录B = 运行推演(场景, { 种子: 22 });
    const 记录C = 运行推演(场景, { 种子: 23 });
    expect(内容哈希(记录A)).toBe(内容哈希(记录B));
    expect(内容哈希(记录A)).not.toBe(内容哈希(记录C));
  });

  it('Markdown 显示 commit 与 SHA-256 哈希', () => {
    const 场景 = 按id获取场景('cuban-1962');
    const 记录 = 运行推演(场景, { 种子: 22 });
    const md = 导出Markdown(构建导出记录({ 场景, 记录 }));
    expect(md).toContain('构建 commit');
    expect(md).toContain('内容哈希（SHA-256）');
    expect(md).toContain(内容哈希(记录));
  });

  it('JSON 元数据可重新解析且哈希稳定', () => {
    const 场景 = 按id获取场景('cuban-1962');
    const 记录 = 运行推演(场景, { 种子: 22 });
    const 数据 = 构建导出记录({ 场景, 记录 });
    const 解析 = JSON.parse(导出JSON(数据));
    expect(解析.元数据.内容哈希).toBe(数据.元数据.内容哈希);
  });
});

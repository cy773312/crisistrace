import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { 验证结构 } from '../src/validation/jsonSchema.js';
import { 验证引擎输入 } from '../src/logic/engineInput.js';
import { 校验轨迹 } from '../src/tracing/integrity.js';
import { 提取事件候选机制 } from '../src/mechanisms/matcher.js';

const 根 = path.resolve(import.meta.dirname, '..');
const 场景目录 = path.join(根, 'benchmarks', 'scenarios');
const 性质目录 = path.join(根, 'benchmarks', 'expected_properties');
const 轨迹目录 = path.join(根, 'benchmarks', 'event_traces');

function 读JSON(路径) {
  return JSON.parse(fs.readFileSync(路径, 'utf8'));
}

function 文件列表(目录) {
  return fs.readdirSync(目录).filter((f) => f.endsWith('.json')).sort();
}

function 摘要(路径) {
  return crypto.createHash('sha256').update(fs.readFileSync(路径)).digest('hex');
}

describe('Phase 4.3 synthetic benchmark package', () => {
  it('contains twelve benchmark IDs represented by fourteen loadable scenario files', () => {
    const 文件 = 文件列表(场景目录);
    expect(文件).toHaveLength(14);
    const ids = 文件.map((f) => 读JSON(path.join(场景目录, f)).benchmark_id);
    expect(new Set(ids).size).toBe(12);
    expect(ids.filter((id) => id === 'SYN-04')).toHaveLength(2);
    expect(ids.filter((id) => id === 'SYN-09')).toHaveLength(2);
  });

  it('keeps research purpose, assumptions, expected properties, and limitations explicit', () => {
    for (const 文件 of 文件列表(场景目录)) {
      const 包装 = 读JSON(path.join(场景目录, 文件));
      expect(包装.schema).toBe('crisistrace-synthetic-benchmark/v1');
      expect(包装.version).toBe('1.0.0-phase4.3');
      expect(包装.research_purpose.length).toBeGreaterThan(10);
      expect(包装.theoretical_motivation.length).toBeGreaterThan(10);
      expect(包装.expected_model_properties.length).toBeGreaterThan(0);
      expect(包装.known_limitations.length).toBeGreaterThan(0);
      expect(包装.information_structure.mode).toBeTruthy();
      expect(包装.decision_rules.rule_id).toBe('rule:weighted-score-softmax/v1');
      expect(包装.scenario.行为体.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('validates every scenario structurally and against strict engine input', () => {
    for (const 文件 of 文件列表(场景目录)) {
      const 包装 = 读JSON(path.join(场景目录, 文件));
      const 结构 = 验证结构('scenario', 包装.scenario);
      expect(结构.ok, `${文件}: ${结构.errors.join('; ')}`).toBe(true);
      const 输入 = 验证引擎输入(包装.scenario, { 种子: 1001 });
      expect(输入.ok, `${文件}: ${输入.errors.join('; ')}`).toBe(true);
    }
  });

  it('has a matching expected-properties file for every scenario wrapper', () => {
    for (const 文件 of 文件列表(场景目录)) {
      const 包装 = 读JSON(path.join(场景目录, 文件));
      const 期望路径 = path.join(性质目录, 文件);
      expect(fs.existsSync(期望路径), 文件).toBe(true);
      const 期望 = 读JSON(期望路径);
      expect(期望.schema).toBe('crisistrace-expected-properties/v1');
      expect(期望.benchmark_id).toBe(包装.benchmark_id);
      expect(期望.properties.map((p) => p.id)).toEqual(包装.expected_model_properties);
    }
  });

  it('labels every manual trace as constructed test data', () => {
    for (const 文件 of 文件列表(轨迹目录).filter((f) => f !== 'labels.json')) {
      const 轨迹 = 读JSON(path.join(轨迹目录, 文件));
      expect(轨迹.schema).toBe('crisistrace-manual-trace/v1');
      expect(轨迹.manual_test_data).toBe(true);
      expect(轨迹.warning).toMatch(/manually constructed test data/i);
      expect(轨迹.record.事件.length).toBeGreaterThan(0);
    }
  });

  it('detects the constructed integrity defects and keeps the negative control empty', () => {
    const 完整 = 读JSON(path.join(轨迹目录, 'complete.json'));
    const 完整校验 = 校验轨迹(完整.record.事件, { 预期行为体: ['alpha', 'beta'] });
    expect(完整校验.通过).toBe(true);

    const 结果 = {};
    for (const 名称 of ['missing-decision', 'wrong-order', 'duplicate-event', 'invalid-reference', 'state-inconsistent', 'outcome-only']) {
      结果[名称] = 读JSON(path.join(轨迹目录, `${名称}.json`));
    }
    expect(校验轨迹(结果['missing-decision'].record.事件, { 预期行为体: ['alpha', 'beta'] }).通过).toBe(false);
    expect(校验轨迹(结果['wrong-order'].record.事件).通过).toBe(true);
    expect(校验轨迹(结果['duplicate-event'].record.事件).通过).toBe(false);
    expect(校验轨迹(结果['invalid-reference'].record.事件).通过).toBe(false);
    expect(校验轨迹(结果['state-inconsistent'].record.事件).通过).toBe(false);
    expect(校验轨迹(结果['outcome-only'].record.事件).通过).toBe(true);
    expect(提取事件候选机制(结果['outcome-only'].record).候选).toHaveLength(0);
  });

  it('matches the construction labels for the complete and overlapping traces', () => {
    const 完整 = 读JSON(path.join(轨迹目录, 'complete.json'));
    const 完整候选 = 提取事件候选机制(完整.record).候选;
    expect(完整候选.some((c) => c.mechanism_id === 'MECH-THREAT-ESCALATION' && c.match_status === 'matched')).toBe(true);

    const 重叠 = 读JSON(path.join(轨迹目录, 'overlapping-mechanisms.json'));
    const 重叠候选 = 提取事件候选机制(重叠.record).候选;
    expect(重叠候选.some((c) => c.mechanism_id === 'MECH-THREAT-ESCALATION' && c.match_status === 'matched')).toBe(true);
    expect(重叠候选.some((c) => c.mechanism_id === 'MECH-MUTUAL-CONCESSION' && c.match_status === 'matched')).toBe(true);
  });

  it('freezes every benchmark artifact with SHA-256 hashes', () => {
    const 清单路径 = path.join(根, 'benchmarks', 'BENCHMARK_MANIFEST.json');
    expect(fs.existsSync(清单路径)).toBe(true);
    const 清单 = 读JSON(清单路径);
    expect(清单.status).toBe('frozen');
    expect(清单.benchmark_version).toBe('1.0.0-phase4.3');
    for (const 文件 of 清单.files) {
      expect(fs.existsSync(path.join(根, 文件.path)), 文件.path).toBe(true);
      expect(摘要(path.join(根, 文件.path)), 文件.path).toBe(文件.sha256);
    }
  });
});

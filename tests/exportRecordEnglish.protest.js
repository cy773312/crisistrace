import { describe, it, expect } from 'vitest';
import { 按id获取场景 } from '../src/logic/scenarios.js';
import { 运行推演 } from '../src/logic/simulation.js';
import { 构建导出记录 } from '../src/logic/exportRecord.js';
import {
  构建英文导出记录,
  导出英文JSON,
  导出英文Markdown,
  导出英文CSV,
} from '../src/logic/exportRecordEnglish.js';

function 数据() {
  const 场景 = 按id获取场景('july-1914');
  const 记录 = 运行推演(场景, { 种子: 20261030 });
  return 构建导出记录({
    场景,
    记录,
    贝叶斯: {
      观察: 'Crisis escalated',
      假说: [
        { id: 'h1', 名称: 'Deterrence failed', 先验: 0.5, pEgivenH: 0.7 },
        { id: 'h2', 名称: 'Mutual restraint', 先验: 0.5, pEgivenH: 0.3 },
      ],
    },
  });
}

describe('English research-record export', () => {
  it('uses English top-level keys and scenario fields', () => {
    const 英文 = 构建英文导出记录(数据());
    expect(英文.schema).toBe('crisistrace-record-en/v1');
    expect(英文.scenario.name).toBe('July Crisis (1914)');
    expect(英文.simulation.outcome.label).toBe('Conflict escalation');
    expect(英文.simulation.rounds[0].actions[0].action_label).toBeTruthy();
    expect(英文.metadata.content_hash).toHaveLength(64);
  });

  it('maps candidate mechanism names and boundaries to English', () => {
    const 英文 = 构建英文导出记录(数据());
    const 候选 = 英文.candidate_mechanisms.candidates;
    expect(候选.length).toBeGreaterThan(0);
    expect(候选[0].mechanism_name).not.toMatch(/[一-鿿]/);
    expect(候选[0].rule_satisfaction_meaning).toContain('not a probability');
  });

  it('Markdown uses English sections and avoids Chinese headings', () => {
    const md = 导出英文Markdown(数据());
    expect(md).toContain('# July Crisis (1914)');
    expect(md).toContain('## 1. Research design');
    expect(md).toContain('## 6. Candidate mechanisms');
    expect(md).toContain('## 11. Method boundaries');
    expect(md).not.toContain('## 一、研究设计');
  });

  it('Markdown trajectory keeps mean and max aggression values', () => {
    const md = 导出英文Markdown(数据());
    const 行 = md.split('\n').find((line) => /^\| 1 \|/.test(line));
    expect(行).toBeTruthy();
    const 单元格 = 行.split('|').map((x) => x.trim());
    expect(单元格[5]).not.toBe('');
    expect(单元格[6]).not.toBe('');
  });

  it('CSV header and values are English', () => {
    const 记录 = 运行推演(按id获取场景('cuban-1962'), { 种子: 22 });
    const csv = 导出英文CSV(记录);
    const 行 = csv.split('\n');
    expect(行[0]).toContain('round,time,tension');
    expect(行[0]).toContain('action_label');
    expect(行[1]).toContain('United States');
  });

  it('English JSON and Markdown contain no CJK characters', () => {
    const 记录 = 数据();
    expect(导出英文JSON(记录)).not.toMatch(/[㐀-鿿]/);
    expect(导出英文Markdown(记录)).not.toMatch(/[㐀-鿿]/);
  });

  it('JSON can be parsed and keeps a stable content hash', () => {
    const 数据1 = 数据();
    const 解析 = JSON.parse(导出英文JSON(数据1));
    expect(解析.schema).toBe('crisistrace-record-en/v1');
    expect(解析.metadata.content_hash).toBe(数据1.元数据.内容哈希);
  });
});

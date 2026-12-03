import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const 根 = path.resolve(import.meta.dirname, '..');
const 案例目录 = path.join(根, 'benchmarks', 'mechanism_cases');
const 结果目录 = path.join(根, 'results', 'raw', 'mechanisms');
const 追踪目录 = path.join(根, 'results', 'raw', 'tracing');

function 读JSON(路径) {
  return JSON.parse(fs.readFileSync(路径, 'utf8'));
}

function 摘要(路径) {
  return crypto.createHash('sha256').update(fs.readFileSync(路径)).digest('hex');
}

describe('Phase 4.4 trace and mechanism evaluation artifacts', () => {
  it('keeps every supplementary mechanism case marked as manual test data', () => {
    const 文件 = fs.readdirSync(案例目录)
      .filter((f) => f.endsWith('.json') && f !== 'labels.json' && f !== 'MANIFEST.json');
    expect(文件.length).toBeGreaterThanOrEqual(16);
    for (const f of 文件) {
      const 项 = 读JSON(path.join(案例目录, f));
      expect(项.schema).toBe('crisistrace-manual-trace/v1');
      expect(项.manual_test_data).toBe(true);
      expect(项.warning).toMatch(/manually constructed test data/i);
    }
  });

  it('resolves every labeled mechanism case and records the expected status vocabulary', () => {
    const 标签 = 读JSON(path.join(案例目录, 'labels.json'));
    const 允许 = new Set(['matched', 'partial', 'absent']);
    for (const [templateId, 配置] of Object.entries(标签.templates)) {
      expect(templateId).toMatch(/^MECH-/);
      expect(配置.cases.length).toBeGreaterThan(0);
      for (const 项 of 配置.cases) {
        expect(允许.has(项.expected)).toBe(true);
        const [来源, id] = 项.case_id.split(':');
        if (来源 === 'frozen') {
          expect(fs.existsSync(path.join(根, 'benchmarks', 'event_traces', `${id}.json`))).toBe(true);
        } else {
          expect(fs.existsSync(path.join(案例目录, `${id}.json`))).toBe(true);
        }
      }
    }
  });

  it('freezes the supplementary cases and labels with SHA-256 hashes', () => {
    const 清单 = 读JSON(path.join(案例目录, 'MANIFEST.json'));
    expect(清单.status).toBe('frozen');
    expect(清单.version).toBe('1.0.0-phase4.4');
    for (const 文件 of 清单.files) {
      expect(摘要(path.join(根, 文件.path)), 文件.path).toBe(文件.sha256);
    }
  });

  it('records a passing trace evaluation with no non-interference failure', () => {
    const 追踪 = 读JSON(path.join(追踪目录, 'trace_evaluation.json'));
    expect(追踪.run_count).toBe(15);
    expect(追踪.all_checks_pass).toBe(true);
    expect(追踪.all_non_interference).toBe(true);
    expect(追踪.all_trace_integrity).toBe(true);
    expect(追踪.failures).toEqual([]);
  });

  it('excludes the missing-Decision case after the matcher v2 completeness check', () => {
    const 基准 = 读JSON(path.join(结果目录, 'mechanism_benchmark.json'));
    const 威胁 = 基准.templates.find((t) => t.template_id === 'MECH-THREAT-ESCALATION');
    expect(威胁.full_match.fp).toBe(0);
    const 案例 = 基准.cases.find(
      (c) => c.template_id === 'MECH-THREAT-ESCALATION' && c.case_id === 'frozen:missing-decision',
    );
    expect(案例.expected).toBe('absent');
    expect(案例.observed).toBe('absent');
  });

  it('keeps the same-trace/different-label leakage checks passing', () => {
    const 泄漏 = 读JSON(path.join(结果目录, 'outcome_leakage.json'));
    expect(泄漏.all_same_trace_checks_pass).toBe(true);
    expect(泄漏.repeated_escalation_check_pass).toBe(true);
  });

  it('does not auto-confirm sampled candidates or lose event references', () => {
    const 追溯 = 读JSON(path.join(结果目录, 'traceability.json'));
    expect(追溯.all_template_known).toBe(true);
    expect(追溯.all_references_resolve).toBe(true);
    expect(追溯.all_not_auto_confirmed).toBe(true);
    expect(追溯.all_have_boundary_text).toBe(true);
  });
});

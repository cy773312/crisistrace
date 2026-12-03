import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const 项目根 = path.resolve(process.cwd());
const 脚本 = path.join(项目根, 'scripts', 'run-experiment.mjs');

function 临时目录() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'crisistrace-exp-'));
}

describe('文件系统实验运行器', () => {
  it('写入 run、bundle、manifest 和可校验的 SHA256SUMS', () => {
    const 根 = 临时目录();
    const 输出 = path.join(根, 'run');
    const stdout = execFileSync('node', [
      脚本,
      '--scenario', 'cuban-1962',
      '--seed', '22',
      '--experiment-id', 'test-cuban-22',
      '--out', 输出,
    ], { cwd: 项目根, encoding: 'utf8' });
    const 摘要 = JSON.parse(stdout);
    expect(摘要.ok).toBe(true);
    expect(摘要.outcome).toBe('妥协降级');
    for (const 文件 of ['experiment.json', 'run.json', 'bundle.json', 'SHA256SUMS', 'README.md']) {
      expect(fs.existsSync(path.join(输出, 文件)), 文件).toBe(true);
    }
    const 实验 = JSON.parse(fs.readFileSync(path.join(输出, 'experiment.json'), 'utf8'));
    expect(实验.schema).toBe('crisistrace-experiment-run/v1');
    expect(实验.boundary).toMatch(/not an empirical finding/);
    const 包 = JSON.parse(fs.readFileSync(path.join(输出, 'bundle.json'), 'utf8'));
    expect(包.study.study_id).toBe(摘要.study_id);
    const 校验和 = fs.readFileSync(path.join(输出, 'SHA256SUMS'), 'utf8').trim().split('\n');
    expect(校验和).toHaveLength(3);
  });

  it('拒绝覆盖已有实验目录，避免破坏原始记录', () => {
    const 根 = 临时目录();
    const 输出 = path.join(根, 'run');
    fs.mkdirSync(输出);
    fs.writeFileSync(path.join(输出, 'keep.txt'), 'original');
    let 失败 = false;
    try {
      execFileSync('node', [
        脚本,
        '--scenario', 'cuban-1962',
        '--seed', '22',
        '--experiment-id', 'test-cuban-22',
        '--out', 输出,
      ], { cwd: 项目根, encoding: 'utf8', stdio: 'pipe' });
    } catch (错误) {
      失败 = true;
      expect(String(错误.stderr)).toMatch(/Refusing to overwrite/);
    }
    expect(失败).toBe(true);
    expect(fs.readFileSync(path.join(输出, 'keep.txt'), 'utf8')).toBe('original');
  });
});

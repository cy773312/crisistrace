// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import UncertaintyPanel from '../src/components/UncertaintyPanel.jsx';
import { 按id获取场景 } from '../src/logic/scenarios.js';

afterEach(cleanup);

const 场景 = 按id获取场景('cuban-1962');

describe('不确定性面板', () => {
  it('渲染设计、边界与操作按钮', () => {
    render(<UncertaintyPanel 场景={场景} 种子="22" onToast={vi.fn()} />);
    expect(screen.getByText('Uncertainty and sensitivity analysis')).toBeTruthy();
    expect(screen.getByText('1 · Sampling design')).toBeTruthy();
    expect(screen.getByText(/not the real-world probability/)).toBeTruthy();
    expect(screen.getByText('▶ Run Monte Carlo')).toBeTruthy();
    expect(screen.getByText('Uncertainty report JSON')).toBeTruthy();
  });

  it('固定设计运行后显示模拟升级频率与 MCSE', async () => {
    render(<UncertaintyPanel 场景={场景} 种子="22" onToast={vi.fn()} />);
    fireEvent.click(screen.getByText('▶ Run Monte Carlo'));
    await waitFor(() => expect(screen.getByText('2 · Monte Carlo estimate')).toBeTruthy());
    expect(screen.getByText('Simulated escalation frequency')).toBeTruthy();
    expect(screen.getByText('MCSE (escalation)')).toBeTruthy();
    expect(screen.getByText(/model-internal frequency/)).toBeTruthy();
  });

  it('切换到均匀设计后可运行分解', async () => {
    render(<UncertaintyPanel 场景={场景} 种子="22" onToast={vi.fn()} />);
    fireEvent.change(screen.getByDisplayValue('Fixed parameters (model stochasticity only)'), {
      target: { value: 'uniform' },
    });
    fireEvent.click(screen.getByText('Uncertainty decomposition'));
    await waitFor(() => expect(screen.getByText('3 · Uncertainty decomposition')).toBeTruthy());
    expect(screen.getByText('Model-internal stochasticity')).toBeTruthy();
  });

  it('可运行结构情景比较', async () => {
    render(<UncertaintyPanel 场景={场景} 种子="22" onToast={vi.fn()} />);
    fireEvent.click(screen.getByText('Structural comparison'));
    await waitFor(() => expect(screen.getByText('3b · Structural comparison')).toBeTruthy());
    expect(screen.getByText(/Complete information/)).toBeTruthy();
    expect(screen.getByText(/Capability-incomplete information/)).toBeTruthy();
  });

  it('可查看 Sobol/MCMC 可行性', async () => {
    render(<UncertaintyPanel 场景={场景} 种子="22" onToast={vi.fn()} />);
    fireEvent.click(screen.getByText('Sobol / MCMC feasibility'));
    await waitFor(() => expect(screen.getByText('7 · Method feasibility')).toBeTruthy());
    expect(screen.getByText(/MCMC_NOT_REQUIRED/)).toBeTruthy();
  });

  it('可运行 Sobol 分析（均匀设计）', async () => {
    render(<UncertaintyPanel 场景={场景} 种子="22" onToast={vi.fn()} />);
    fireEvent.change(screen.getByDisplayValue('Fixed parameters (model stochasticity only)'), {
      target: { value: 'uniform' },
    });
    const N输入 = screen.getByDisplayValue('16384');
    expect(N输入.max).toBe('16384');
    fireEvent.change(N输入, { target: { value: '32' } });
    fireEvent.click(screen.getByText('Run Sobol'));
    await waitFor(
      () => expect(screen.getByText('7a · Sobol variance decomposition')).toBeTruthy(),
      { timeout: 15000 },
    );
    expect(screen.getByText(/First-order S1/)).toBeTruthy();
  });

  it('可运行 MCMC 合成诊断', async () => {
    render(<UncertaintyPanel 场景={场景} 种子="22" onToast={vi.fn()} />);
    fireEvent.click(screen.getByText('MCMC synthetic diagnostic'));
    await waitFor(
      () => expect(screen.getByText('7b · MCMC synthetic diagnostic')).toBeTruthy(),
      { timeout: 8000 },
    );
    expect(screen.getAllByText(/not an empirical posterior/).length).toBeGreaterThan(0);
  });

  it('可运行校准（研究者输入目标）', async () => {
    render(<UncertaintyPanel 场景={场景} 种子="22" onToast={vi.fn()} />);
    fireEvent.change(screen.getByPlaceholderText('empirical'), {
      target: { value: '60' },
    });
    fireEvent.click(screen.getByText('Run calibration'));
    await waitFor(
      () => expect(screen.getByText(/Loss /)).toBeTruthy(),
      { timeout: 15000 },
    );
    expect(screen.getByText(/This is a search for model-internal target matching/)).toBeTruthy();
  });

  it('可运行局部敏感性', async () => {
    render(<UncertaintyPanel 场景={场景} 种子="22" onToast={vi.fn()} />);
    fireEvent.click(screen.getByText('Local sensitivity'));
    await waitFor(
      () => expect(screen.getByText('5 · Local one-factor sensitivity')).toBeTruthy(),
      { timeout: 8000 },
    );
    expect(screen.getByText('Standardized effect')).toBeTruthy();
  });

  it('可运行 Morris 筛选', async () => {
    render(<UncertaintyPanel 场景={场景} 种子="22" onToast={vi.fn()} />);
    fireEvent.change(screen.getByDisplayValue('Fixed parameters (model stochasticity only)'), {
      target: { value: 'uniform' },
    });
    fireEvent.click(screen.getByText('Morris screening'));
    await waitFor(
      () => expect(screen.getByText('6 · Morris screening')).toBeTruthy(),
      { timeout: 8000 },
    );
    expect(screen.getByText('mu_star')).toBeTruthy();
  });
});

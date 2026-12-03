// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import CounterfactualPanel from '../src/components/CounterfactualPanel.jsx';
import { 按id获取场景 } from '../src/logic/scenarios.js';

afterEach(cleanup);

const 场景 = 按id获取场景('cuban-1962');

describe('反事实面板', () => {
  it('渲染基线、干预和解释边界', () => {
    render(<CounterfactualPanel 场景={场景} 种子="22" onToast={vi.fn()} />);
    expect(screen.getByText('Counterfactual intervention and paired simulation')).toBeTruthy();
    expect(screen.getByText('1 · Baseline')).toBeTruthy();
    expect(screen.getByText('2 · Intervention')).toBeTruthy();
    expect(screen.getByText(/not real-world causal effects/)).toBeTruthy();
  });

  it('运行基线后显示基线与原值', () => {
    render(<CounterfactualPanel 场景={场景} 种子="22" onToast={vi.fn()} />);
    fireEvent.click(screen.getByText('▶ Run baseline'));
    expect(screen.getByText('Baseline ID')).toBeTruthy();
    expect(screen.getByText('State snapshots')).toBeTruthy();
    expect(screen.getByText(/Baseline original value at this point/)).toBeTruthy();
  });

  it('缺少理论理由时阻断分支，填写后可运行并显示比较', () => {
    render(<CounterfactualPanel 场景={场景} 种子="22" onToast={vi.fn()} />);
    fireEvent.click(screen.getByText('▶ Run baseline'));
    fireEvent.click(screen.getByText('▶ Run branch'));
    expect(screen.getByText(/theoretical_justification/)).toBeTruthy();
    fireEvent.change(screen.getByPlaceholderText(/Why should this intervention/), {
      target: { value: 'Teaching example.' },
    });
    fireEvent.click(screen.getByText('▶ Run branch'));
    expect(screen.getByText('3 · Comparison')).toBeTruthy();
    expect(screen.getByText('Prefix check')).toBeTruthy();
    expect(screen.getByText('Final tension Δ')).toBeTruthy();
  });
});

// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import EventMechanismPanel from '../../src/components/EventMechanismPanel.jsx';
import { 按id获取场景 } from '../../src/logic/scenarios.js';
import { 运行推演 } from '../../src/logic/simulation.js';
import { 提取事件候选机制, 审阅状态 } from '../../src/mechanisms/index.js';

afterEach(cleanup);

function 生成() {
  const 场景 = 按id获取场景('july-1914');
  const 记录 = 运行推演(场景, { 种子: 20261030 });
  const 结果 = 提取事件候选机制(记录);
  return { 记录, 结果 };
}

describe('事件级候选机制视图', () => {
  it('显示候选、规则满足比例与认识论边界', () => {
    const { 记录, 结果 } = 生成();
    render(
      <EventMechanismPanel
        记录={记录}
        结果={结果}
        候选={结果.候选}
        on更新审阅={() => {}}
      />,
    );
    expect(screen.getByText(/Event-level candidate mechanisms/)).toBeTruthy();
    expect(screen.getAllByText(/Rule satisfaction/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/not empirically validated/).length).toBeGreaterThan(0);
  });

  it('自动候选不能直接确认，研究者可以拒绝并传入备注', () => {
    const { 记录, 结果 } = 生成();
    const 候选 = 结果.候选[0];
    const on更新审阅 = vi.fn();
    render(
      <EventMechanismPanel
        记录={记录}
        结果={结果}
        候选={结果.候选}
        on更新审阅={on更新审阅}
      />,
    );
    const 确认按钮 = screen.getAllByText('Confirm model-consistent')[0];
    expect(确认按钮.disabled).toBe(true);

    fireEvent.click(screen.getAllByText('Reject')[0]);
    expect(on更新审阅).toHaveBeenCalledWith(
      候选.candidate_id,
      审阅状态.已拒绝,
      { notes: '', theoretical_label: '' },
    );
  });
});

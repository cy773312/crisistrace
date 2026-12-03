// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import ErrorBoundary from '../src/components/ErrorBoundary.jsx';
import NumberField from '../src/components/NumberField.jsx';
import ResearchGuide from '../src/components/ResearchGuide.jsx';
import ConflictPreview from '../src/components/ConflictPreview.jsx';
import SimulationPanel from '../src/components/SimulationPanel.jsx';
import ScenarioPanel from '../src/components/ScenarioPanel.jsx';
import App from '../src/App.jsx';
import { 场景库, 克隆场景 } from '../src/logic/scenarios.js';
import { 运行推演 } from '../src/logic/simulation.js';
import { 默认AI配置 } from '../src/logic/llmClient.js';
import { 会话存储键 } from '../src/logic/sessionStore.js';

afterEach(cleanup);

function 炸弹() {
  throw new Error('boom');
}

describe('错误边界', () => {
  it('子组件正常时直接渲染', () => {
    render(
      <ErrorBoundary>
        <div>Normal content</div>
      </ErrorBoundary>,
    );
    expect(screen.getByText('Normal content')).toBeTruthy();
  });

  it('渲染异常时显示可恢复的兜底界面', () => {
    const 控制台 = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <ErrorBoundary>
        <炸弹 />
      </ErrorBoundary>,
    );
    expect(screen.getByText('Safe recovery is available')).toBeTruthy();
    expect(screen.getByText('Reload')).toBeTruthy();
    expect(screen.getByText('Clear local session and reload')).toBeTruthy();
    控制台.mockRestore();
  });
});

describe('研究指南', () => {
  it('展示评审维度，并可跳转到快速体验', () => {
    const onClose = vi.fn();
    const on快速体验 = vi.fn();
    render(
      <ResearchGuide open onClose={onClose} on演示={vi.fn()} on快速体验={on快速体验} />,
    );
    expect(screen.getByText('Research guide · Product overview')).toBeTruthy();
        fireEvent.click(screen.getByText('See a simulation'));
    expect(on快速体验).toHaveBeenCalledWith('simulation');
    expect(onClose).toHaveBeenCalled();
  });

  it('按 Escape 关闭', () => {
    const onClose = vi.fn();
    render(<ResearchGuide open onClose={onClose} on演示={vi.fn()} on快速体验={vi.fn()} />);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalled();
  });
});

describe('欢迎页预览', () => {
  it('展示示例推演与行为体立场', () => {
    render(<ConflictPreview />);
    expect(screen.getByText('Cuban Missile Crisis · Seed 22')).toBeTruthy();
    expect(screen.getByText('United States')).toBeTruthy();
    expect(screen.getByText('Local decisions')).toBeTruthy();
  });
});

describe('推演决策解释', () => {
  it('标注非最高效用的抽样结果，并展开效用与概率计算', () => {
    const 场景 = 克隆场景(场景库[0]);
    const 记录 = 运行推演(场景, { 种子: 22 });
    render(
      <SimulationPanel
        场景={场景}
        记录={记录}
        种子="22"
        set种子={vi.fn()}
        on运行={vi.fn()}
        on更新={vi.fn()}
        on生成机制={vi.fn()}
        on前往机制={vi.fn()}
        aiConfig={默认AI配置}
      />,
    );
    expect(screen.getByText(/did not select it/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Round 5.*tension 88\.11/ }));
    expect(screen.getAllByText('Expand the utility and sampling calculation').length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Probability sampling allows low-probability actions/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Utilities are shown to four decimals/).length).toBeGreaterThan(0);
    expect(screen.getAllByText('+0.7218').length).toBeGreaterThan(0);
  });

  it('候选行动可触发研究者反事实回调', () => {
    const 场景 = 克隆场景(场景库[0]);
    const 记录 = 运行推演(场景, { 种子: 22 });
    const on反事实 = vi.fn();
    render(
      <SimulationPanel
        场景={场景}
        记录={记录}
        种子="22"
        set种子={vi.fn()}
        on运行={vi.fn()}
        on更新={vi.fn()}
        on生成机制={vi.fn()}
        on前往机制={vi.fn()}
        on反事实={on反事实}
        aiConfig={默认AI配置}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: /Round 5.*tension 88\.11/ }));
    const 按钮 = screen.getAllByRole('button', { name: /rerun the counterfactual/ });
    expect(按钮.length).toBeGreaterThan(0);
    fireEvent.click(按钮[0]);
    expect(on反事实).toHaveBeenCalledTimes(1);
    expect(on反事实.mock.calls[0][0]).toMatchObject({ 回合: 5, 行为体id: 'ussr' });
  });

  it('缺少权重字段的旧记录仍可展开计算', () => {
    const 场景 = 克隆场景(场景库[0]);
    const 记录 = 运行推演(场景, { 种子: 22 });
    记录.回合.forEach((t) => t.动作.forEach((a) => { delete a.权重; }));
    render(
      <SimulationPanel
        场景={场景}
        记录={记录}
        种子="22"
        set种子={vi.fn()}
        on运行={vi.fn()}
        on更新={vi.fn()}
        on生成机制={vi.fn()}
        on前往机制={vi.fn()}
        aiConfig={默认AI配置}
      />,
    );
    expect(screen.getAllByText('Expand the utility and sampling calculation').length).toBeGreaterThan(0);
  });
});

describe('数字输入框', () => {
  it('失焦时提交并夹紧到范围内', () => {
    const onCommit = vi.fn();
    render(<NumberField value={10} min={3} max={30} onCommit={onCommit} />);
    const input = screen.getByRole('spinbutton');
    fireEvent.change(input, { target: { value: '99' } });
    fireEvent.blur(input);
    expect(onCommit).toHaveBeenCalledWith(30);
  });

  it('输入非数字时恢复原值且不提交', () => {
    const onCommit = vi.fn();
    render(<NumberField value={10} min={3} max={30} onCommit={onCommit} />);
    const input = screen.getByRole('spinbutton');
    fireEvent.change(input, { target: { value: '' } });
    fireEvent.blur(input);
    expect(onCommit).not.toHaveBeenCalled();
  });
});

describe('自动保存落盘', () => {
  it('pagehide 时立即写入，不等 600ms 防抖', () => {
    localStorage.clear();
    render(<App />);
    fireEvent.click(screen.getByText('▶ 3-minute tour'));
    expect(localStorage.getItem(会话存储键)).toBeNull();
    window.dispatchEvent(new Event('pagehide'));
    expect(localStorage.getItem(会话存储键)).toBeTruthy();
  });
});


describe('初始条件编辑器', () => {
  it('逐条展示，并支持添加与删除', () => {
    const 场景 = 克隆场景(场景库[0]);
    const on更新设计 = vi.fn();
    render(
      <ScenarioPanel
        场景={场景}
        on更新设计={on更新设计}
        on加载={vi.fn()}
        on运行={vi.fn()}
        种子="22"
        set种子={vi.fn()}
        记录={null}
      />,
    );
    const 原数 = 场景.initialConditions.length;
    expect(screen.getAllByLabelText(/^Initial condition \d+$/).length).toBe(原数);
    fireEvent.click(screen.getByRole('button', { name: '＋ Add item' }));
    expect(on更新设计.mock.calls.at(-1)[0].initialConditions.length).toBe(原数 + 1);
    fireEvent.click(screen.getByLabelText('Delete initial condition 1'));
    expect(on更新设计.mock.calls.at(-1)[0].initialConditions.length).toBe(原数 - 1);
  });

  it('输入法组合中的 Enter 不会新增条件', () => {
    const 场景 = 克隆场景(场景库[0]);
    const on更新设计 = vi.fn();
    render(
      <ScenarioPanel
        场景={场景}
        on更新设计={on更新设计}
        on加载={vi.fn()}
        on运行={vi.fn()}
        种子="22"
        set种子={vi.fn()}
        记录={null}
      />,
    );
    fireEvent.keyDown(screen.getByLabelText('Initial condition 1'), { key: 'Enter', keyCode: 229 });
    expect(on更新设计).not.toHaveBeenCalled();
  });
});

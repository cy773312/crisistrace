// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import ExportPanel from '../../src/components/ExportPanel.jsx';
import { 提取事件候选机制 } from '../../src/mechanisms/index.js';
import {
  运行基准,
  运行分支,
  比较运行,
} from '../../src/counterfactual/index.js';
import {
  构建固定设计,
  运行参数蒙特卡洛,
} from '../../src/monte_carlo/index.js';
import { 研究标识 } from '../../src/integration/index.js';
import {
  运行示例,
  机制示例,
  贝叶斯示例,
  证据示例,
} from './fixtures.js';

afterEach(cleanup);

function 组装() {
  const { 场景, 记录 } = 运行示例(22);
  const 机制 = 机制示例(场景, 记录);
  const 基准 = 运行基准(场景, { 种子: 22 });
  const 干预 = {
    intervention_type: 'ACTION',
    intervention_round: 3,
    intervention_mode: 'one_shot',
    intervention_duration: 1,
    changes: [{ target: { actor_id: 场景.行为体[0].id, variable: '行动' }, modified_value: 'concede' }],
    theoretical_justification: 'Panel fixture.',
  };
  const 分支 = 运行分支(场景, 基准, 干预, { 随机流模式: 'single_shared' });
  const 反事实 = {
    随机流: 'single_shared',
    类型: 'ACTION',
    干预,
    理论说明: 'Panel fixture.',
    基准,
    分支,
    比较: 分支.record ? 比较运行(基准, 分支) : null,
    配对: null,
    错误: '',
  };
  const 设计 = 构建固定设计(场景);
  const 结果 = 运行参数蒙特卡洛(场景, 设计, { 次数: 20, 种子: 22, 保留轨迹: false });
  const 不确定性 = {
    设计类型: 'fixed',
    次数: 20,
    幅度: 0.1,
    设计,
    结果,
  };
  return {
    场景,
    记录,
    机制,
    反事实,
    不确定性,
    贝叶斯: 贝叶斯示例(),
    证据: 证据示例(),
  };
}

describe('ExportPanel 研究整合', () => {
  it('显示研究标识、溯源节点和跨模块就绪状态', () => {
    const d = 组装();
    render(
      <ExportPanel
        场景={d.场景}
        记录={d.记录}
        机制={d.机制}
        机制审阅={{}}
        贝叶斯={d.贝叶斯}
        证据={d.证据}
        蒙特卡洛={null}
        敏感性={null}
        反事实={d.反事实}
        不确定性={d.不确定性}
        备注="Panel note"
        on更新备注={vi.fn()}
        诊断={[]}
        onToast={vi.fn()}
        on导入={vi.fn()}
        on前往推演={vi.fn()}
      />,
    );
    expect(screen.getByText('Integrated research bundle')).toBeTruthy();
    const 标识 = 研究标识({ 场景: d.场景, 记录: d.记录 });
    expect(screen.getAllByText(标识.study_id).length).toBeGreaterThan(0);
    expect(screen.getByText(/nodes ·/)).toBeTruthy();
    expect(screen.getByText('Counterfactual')).toBeTruthy();
    expect(screen.getByText('Uncertainty')).toBeTruthy();
    expect(screen.getByText('Passed')).toBeTruthy();
  });

  it('研究者备注可以经回调写回研究工作区', () => {
    const d = 组装();
    const on更新备注 = vi.fn();
    render(
      <ExportPanel
        场景={d.场景}
        记录={d.记录}
        机制={d.机制}
        机制审阅={{}}
        贝叶斯={d.贝叶斯}
        证据={d.证据}
        蒙特卡洛={null}
        敏感性={null}
        反事实={null}
        不确定性={null}
        备注=""
        on更新备注={on更新备注}
        诊断={[]}
        onToast={vi.fn()}
        on导入={vi.fn()}
        on前往推演={vi.fn()}
      />,
    );
    fireEvent.change(screen.getByPlaceholderText(/Scope conditions/), {
      target: { value: 'New scope note' },
    });
    expect(on更新备注).toHaveBeenCalledWith('New scope note');
  });

  it('可以在界面上重跑并显示复现等级', () => {
    const d = 组装();
    render(
      <ExportPanel
        场景={d.场景}
        记录={d.记录}
        机制={d.机制}
        机制审阅={{}}
        贝叶斯={d.贝叶斯}
        证据={d.证据}
        蒙特卡洛={null}
        敏感性={null}
        反事实={null}
        不确定性={null}
        备注=""
        on更新备注={vi.fn()}
        诊断={[]}
        onToast={vi.fn()}
        on导入={vi.fn()}
        on前往推演={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByText('Rerun and classify reproducibility'));
    expect(screen.getByText(/Reproduction level:/)).toBeTruthy();
    expect(screen.getByText(/exact/)).toBeTruthy();
  });
});

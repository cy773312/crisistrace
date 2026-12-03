// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import EvidencePanel from '../src/components/EvidencePanel.jsx';

afterEach(cleanup);

const 贝叶斯 = {
  观察: 'Crisis de-escalated',
  假说: [
    { id: 'h1', 名称: 'Deterrence works', 先验: 0.5, pEgivenH: 0.7 },
    { id: 'h2', 名称: 'Mutual restraint', 先验: 0.5, pEgivenH: 0.3 },
  ],
  假说关系: {
    relation: 'mutually_exclusive',
    exhaustive: true,
    assumption_acknowledged: true,
  },
};

const 机制 = {
  环节: [
    { id: 'm1', 标题: 'Initial conditions', 类型: '初始条件' },
    { id: 'm2', 标题: 'Key decision', 类型: '关键决策' },
  ],
};

const 证据 = [
  {
    id: 'e1',
    标题: 'EXCOMM transcript',
    来源类型: 'archival',
    引用: 'FRUS 1962, doc. 1',
    日期: '1962-10-16',
    作者或机构: 'National Archives',
    页码: '1',
    来源链接: '',
    原文摘录: 'A blockade was considered before an air strike.',
    研究者解释: 'The United States chose a blockade.',
    证据可靠性: 'high',
    相关性: 'high',
    公开权限: 'public',
    摘要: 'A blockade was considered before an air strike.',
    关联假说id: 'h1',
    关联环节id: 'm1',
    可观察含义: 'The United States chose a blockade.',
    确定性: 'strong',
    独特性: 'weak',
    检验类型: 'hoop',
    检验结果: 'pass',
    pEgivenH: 0.8,
    pEgivenNotH: 0.4,
    依赖组: '',
    独立状态: 'assumed_conditionally_independent',
    独立说明: 'Single evidence item.',
    epistemic_source: 'EMPIRICAL_EVIDENCE',
    笔记: '',
  },
];

describe('证据面板', () => {
  it('渲染证据、LR、顺序后验与 Van Evera 汇总', () => {
    render(
      <EvidencePanel
        证据={证据}
        贝叶斯={贝叶斯}
        机制={机制}
        on更新证据={vi.fn()}
        on更新贝叶斯={vi.fn()}
      />,
    );
    expect(screen.getByText('Evidence & Bayesian Process Tracing')).toBeTruthy();
    expect(screen.getAllByText('EXCOMM transcript').length).toBeGreaterThan(0);
    expect(screen.getByText(/Final posterior/)).toBeTruthy();
    expect(screen.getAllByText(/Hoop Test/).length).toBeGreaterThan(0);
  });

  it('可以打开新增证据表单', () => {
    render(
      <EvidencePanel
        证据={[]}
        贝叶斯={贝叶斯}
        机制={机制}
        on更新证据={vi.fn()}
        on更新贝叶斯={vi.fn()}
      />,
    );
    fireEvent.click(screen.getAllByRole('button', { name: /Add evidence/i })[0]);
    expect(screen.getByText('New evidence item')).toBeTruthy();
  });

  it('新增证据必须显式选择知识来源类别', () => {
    const on更新证据 = vi.fn();
    render(
      <EvidencePanel
        证据={[]}
        贝叶斯={贝叶斯}
        机制={机制}
        on更新证据={on更新证据}
        on更新贝叶斯={vi.fn()}
      />,
    );
    fireEvent.click(screen.getAllByRole('button', { name: /Add evidence/i })[0]);
    const select = screen.getByLabelText('Epistemic source class');
    expect(select.value).toBe('');
    const save = screen.getByRole('button', { name: /^Save$/i });
    expect(save.disabled).toBe(true);
    fireEvent.change(select, { target: { value: 'RESEARCHER_JUDGMENT' } });
    expect(save.disabled).toBe(false);
    fireEvent.click(save);
    expect(on更新证据).toHaveBeenCalledTimes(1);
    const 条目 = on更新证据.mock.calls[0][0][0];
    expect(条目.epistemic_source).toBe('RESEARCHER_JUDGMENT');
  });
});

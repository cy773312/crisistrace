// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import BayesPanel from '../src/components/BayesPanel.jsx';

afterEach(cleanup);

const 贝叶斯 = {
  观察: '危机转向磋商',
  假说: [
    { id: 'h1', 名称: '威慑奏效', 先验: 0.5, pEgivenH: 0.8 },
    { id: 'h2', 名称: '相互克制', 先验: 0.5, pEgivenH: 0.4 },
  ],
  假说关系: {
    relation: 'mutually_exclusive',
    exhaustive: true,
    assumption_acknowledged: true,
  },
};

describe('贝叶斯面板敏感性视图', () => {
  it('显示先验与似然扰动区间，并声明不是置信区间', () => {
    render(
      <BayesPanel
        贝叶斯={贝叶斯}
        on更新={() => {}}
        记录={null}
        证据={[]}
      />,
    );
    expect(screen.getByText(/Prior\/likelihood sensitivity/)).toBeTruthy();
    expect(screen.getByText('Prior perturbation')).toBeTruthy();
    expect(screen.getByText('Likelihood perturbation')).toBeTruthy();
    expect(screen.getByText(/not a probability distribution, confidence interval/)).toBeTruthy();
  });
});

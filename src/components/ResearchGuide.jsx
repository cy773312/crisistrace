import React, { useEffect, useRef } from 'react';

const 快速入口 = [
  { 目的地: 'simulation', 序号: '01', 标题: 'See a simulation', 说明: 'Curves, outcome, and turn-by-turn decisions' },
  { 目的地: 'mechanism', 序号: '02', 标题: 'Read a mechanism chain', 说明: 'Candidate steps, anchors, and researcher confirmation' },
  { 目的地: 'bayes', 序号: '03', 标题: 'Compare rival explanations', 说明: 'Manual priors, normalized posteriors' },
];

const 对照 = [
  ['Generates conclusions or explanations directly', 'Generates an auditable decision process'],
  ['A black-box probability or a paragraph of prose', 'Six-term utility decomposition + selection probability + perceived threat'],
  ['A one-off demo that is hard to reproduce', 'Same seed, same trajectory; parameters editable and comparable'],
  ['Requires network, keys, and API costs', 'Single offline file with zero external requests by default'],
  ['Automates judgments for the researcher', 'Candidate mechanism chains and Bayesian inputs are confirmed by the researcher'],
];

const 可验证 = ['Rerun with the same seed for an identical trajectory', 'Change the temperature and probabilities/outcomes change', 'Open a decision and verify that the six utility terms sum to the total'];

export default function ResearchGuide({ open, onClose, on演示, on快速体验 }) {
  const 关闭按钮 = useRef(null);
  const 弹层 = useRef(null);
  const 先前焦点 = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    先前焦点.current = document.activeElement;
    const 原溢出 = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const 处理按键 = (e) => {
      if (e.key === 'Escape') {
        onClose?.();
        return;
      }
      if (e.key !== 'Tab') return;
      const 节点 = 弹层.current?.querySelectorAll(
        'button:not([disabled]), a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
      );
      if (!节点?.length) return;
      const 首 = 节点[0];
      const 尾 = 节点[节点.length - 1];
      if (e.shiftKey && document.activeElement === 首) {
        e.preventDefault();
        尾.focus();
      } else if (!e.shiftKey && document.activeElement === 尾) {
        e.preventDefault();
        首.focus();
      }
    };
    window.addEventListener('keydown', 处理按键);
    const 计时 = setTimeout(() => 关闭按钮.current?.focus(), 30);
    return () => {
      document.body.style.overflow = 原溢出;
      window.removeEventListener('keydown', 处理按键);
      clearTimeout(计时);
      先前焦点.current?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  const 快速进入 = (目的地) => {
    on快速体验?.(目的地);
    onClose?.();
  };

  return (
    <div className="guide-overlay" role="presentation" onClick={onClose}>
      <div
        className="guide-modal"
        ref={弹层}
        role="dialog"
        aria-modal="true"
        aria-labelledby="guide-title"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="guide-head">
          <div>
            <span className="guide-kicker">Research guide · Product overview</span>
            <h2 id="guide-title">CrisisTrace Crisis Analysis Workbench</h2>
            <p>A browser-based workbench for explicit, reproducible crisis analysis.</p>
          </div>
          <button
            type="button"
            className="icon-btn guide-close"
            ref={关闭按钮}
            onClick={onClose}
            aria-label="Close guide"
          >
            ×
          </button>
        </header>

        <div className="guide-body">
          <section className="guide-pitch">
            <div>
              <span>Problem</span>
              <strong>Conflict decisions are often black boxes, and mechanisms are often slogans</strong>
              <p>Let multiple bounded-rational actors interact under explicit rules, then organize the log into traceable candidate mechanism chains.</p>
            </div>
            <div>
              <span>Approach</span>
              <strong>Weighted utility + Bayesian beliefs + Monte Carlo</strong>
              <p>Every action outputs a selection probability, utility decomposition, and perceived threat; all computation is local in the browser.</p>
            </div>
            <div>
              <span>Research value</span>
              <strong>Interpretable, reproducible, researcher judgment first</strong>
              <p>Seeded simulation, step-by-step mechanism confirmation, and manually entered Bayesian inputs.</p>
            </div>
          </section>

          <section>
            <div className="guide-section-head">
              <h3>Difference from common practice</h3>
              <span>Verifiable on the spot, not just claimed</span>
            </div>
            <table className="compare-table">
              <thead>
                <tr>
                  <th>Common practice</th>
                  <th>CrisisTrace</th>
                </tr>
              </thead>
              <tbody>
                {对照.map(([常见, 本作品]) => (
                  <tr key={常见}>
                    <td>{常见}</td>
                    <td>{本作品}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="guide-checks">
              {可验证.map((项, i) => (
                <span key={项}>
                  <b>{i + 1}</b>
                  {项}
                </span>
              ))}
            </div>
          </section>

          <section>
            <div className="guide-section-head">
              <h3>Three-minute path</h3>
              <span>Click any step to enter with example data</span>
            </div>
            <div className="guide-steps">
              {快速入口.map((入口) => (
                <button
                  type="button"
                  className="guide-step"
                  key={入口.序号}
                  onClick={() => 快速进入(入口.目的地)}
                >
                  <span className="guide-step-no">{入口.序号}</span>
                  <strong>{入口.标题}</strong>
                  <em>{入口.说明}</em>
                  <span className="quick-arrow">→</span>
                </button>
              ))}
            </div>
          </section>

          <div className="guide-two-col">
            <section>
              <h3>How the model decides</h3>
              <ul className="plain-list">
                <li><strong>Decision</strong>: six-term weighted utility + softmax/Gumbel-max sampling</li>
                <li><strong>Beliefs</strong>: Beta distribution; α and β updated from action aggression</li>
                <li><strong>Learning</strong>: trust adjusted by prediction error (Rescorla–Wagner)</li>
                <li><strong>Robustness</strong>: Monte Carlo and one-factor sensitivity</li>
              </ul>
              <p className="guide-note">
                Runtime is a multi-agent simulation with all core computation local; no generative model is called.
              </p>
            </section>
            <section>
              <h3>Scope</h3>
              <ul className="plain-list">
                <li>Simulation gives one possible trajectory under modeling assumptions, useful for comparing conditions</li>
                <li>Candidate mechanism chains require step-by-step researcher confirmation</li>
                <li>Bayesian priors and P(E|H) are entered entirely by the researcher</li>
                <li>Evidence interpretation and causal judgment remain with the researcher</li>
              </ul>
              <p className="guide-note">
                These boundaries make outputs reviewable and keep researcher judgment central.
              </p>
            </section>
          </div>
        </div>

        <footer className="guide-foot">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              on演示?.();
              onClose?.();
            }}
          >
            ▶ Start the full 8-step demo
          </button>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Explore on my own
          </button>
          <span className="guide-foot-note">No API · local runtime · works offline</span>
        </footer>
      </div>
    </div>
  );
}

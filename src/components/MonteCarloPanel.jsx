import React, { useState } from 'react';
import { DistributionBars, SampleTrajectories } from './Charts.jsx';
import { 属性英 } from '../i18n/en.js';

export default function MonteCarloPanel({
  场景,
  蒙特卡洛,
  敏感性,
  on运行,
  on敏感性,
  种子,
}) {
  const [次数, 设置次数] = useState(200);
  const [抖动, 设置抖动] = useState(0.1);
  const [计算中, 设置计算中] = useState(false);

  const 安全次数 =
    String(次数).trim() !== '' && Number.isFinite(Number(次数)) ? Number(次数) : 200;
  const 安全抖动 =
    String(抖动).trim() !== '' && Number.isFinite(Number(抖动)) ? Number(抖动) : 0.1;
  const 低频结局 = Boolean(蒙特卡洛)
    && (Number(蒙特卡洛.升级次数) < 10 || Number(蒙特卡洛.未降级次数) < 10);

  const 运行 = () => {
    设置计算中(true);
    setTimeout(() => {
      on运行({ 次数: 安全次数, 抖动: 安全抖动, 种子 });
      设置计算中(false);
    }, 30);
  };

  const 运行敏感性 = () => {
    设置计算中(true);
    setTimeout(() => {
      on敏感性({ 次数: Math.min(120, 安全次数), 种子 });
      设置计算中(false);
    }, 30);
  };

  return (
    <div className="stack">
      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>Monte Carlo robustness check</h2>
            <p>
              Add small random perturbations to capability, resolve, risk tolerance, trust, and position, rerun the simulation, and observe how outcomes respond to parameter uncertainty.
            </p>
          </div>
        </div>

        <div className="inline-controls">
          <label className="inline-field">
            <span>Runs</span>
            <input
              type="number"
              min="20"
              max="1000"
              step="10"
              value={次数}
              onChange={(e) => 设置次数(e.target.value)}
            />
          </label>
          <label className="inline-field">
            <span>Perturbation SD σ</span>
            <input
              type="number"
              min="0"
              max="0.4"
              step="0.01"
              value={抖动}
              onChange={(e) => 设置抖动(e.target.value)}
            />
          </label>
          <button type="button" className="btn btn-primary" disabled={计算中} onClick={运行}>
            {计算中 ? 'Computing…' : '▶ Run Monte Carlo'}
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            disabled={计算中 || !蒙特卡洛}
            onClick={运行敏感性}
          >
            One-factor sensitivity
          </button>
        </div>

        <p className="hint-line">
          Perturbations represent researcher uncertainty about parameter estimates; model structure and behavioral rules stay fixed. The same seed and parameters remain reproducible.
        </p>
        <p className="hint-line">
          Legacy assumptions: parameters are drawn independently, with no correlation structure and no mean standard error. Use the Uncertainty page for explicit sampling designs, Monte Carlo standard errors, uncertainty decomposition, local sensitivity, and Morris screening.
        </p>
      </section>

      {!蒙特卡洛 ? (
        <section className="panel empty-state">
          <div className="empty-mark">⑥</div>
          <h3>No robustness check yet</h3>
          <p>Run Monte Carlo once to see how outcomes are distributed under the current modeling assumptions.</p>
          <button type="button" className="btn btn-primary" disabled={计算中} onClick={运行}>
            {计算中 ? 'Computing…' : 'Run Monte Carlo'}
          </button>
        </section>
      ) : (
        <>
          <section className="panel">
            <div className="panel-head">
              <div>
                <h2>Outcome distribution</h2>
                <p>
                  {蒙特卡洛.次数} runs; perturbation SD σ={蒙特卡洛.抖动} (normal, truncated to the valid range); seed {蒙特卡洛.种子}.
                </p>
              </div>
            </div>
            <div className="stat-row">
              <div className="stat">
                <span className="stat-label">Model-internal escalation frequency</span>
                <strong style={{ color: 蒙特卡洛.升级概率 >= 0.5 ? 'var(--red)' : 'var(--green)' }}>
                  {(蒙特卡洛.升级概率 * 100).toFixed(1)}%
                </strong>
                {蒙特卡洛.升级频率置信区间?.下限 !== null && (
                  <em className="field-note">
                    Wilson 95% model-internal interval [{(蒙特卡洛.升级频率置信区间.下限 * 100).toFixed(1)}, {(蒙特卡洛.升级频率置信区间.上限 * 100).toFixed(1)}]
                  </em>
                )}
              </div>
              <div className="stat">
                <span className="stat-label">Non-de-escalation frequency (escalation or sustained confrontation)</span>
                <strong>
                  {((蒙特卡洛.未降级概率 ?? 蒙特卡洛.升级概率) * 100).toFixed(1)}%
                </strong>
                {蒙特卡洛.未降级频率置信区间?.下限 !== null && (
                  <em className="field-note">
                    Wilson 95% model-internal interval [{(蒙特卡洛.未降级频率置信区间.下限 * 100).toFixed(1)}, {(蒙特卡洛.未降级频率置信区间.上限 * 100).toFixed(1)}]
                  </em>
                )}
              </div>
              <div className="stat">
                <span className="stat-label">Mean final tension</span>
                <strong>{蒙特卡洛.平均最终紧张度}</strong>
              </div>
              <div className="stat">
                <span className="stat-label">Mean peak</span>
                <strong>{蒙特卡洛.平均峰值紧张度}</strong>
              </div>
              <div className="stat">
                <span className="stat-label">Mean rounds</span>
                <strong>{蒙特卡洛.平均回合数}</strong>
              </div>
            </div>

            {低频结局 && (
              <p className="field-note neg-text">
                Low outcome count (&lt;10). The Wilson interval is wide; increase replications or report the count explicitly. A zero count is not evidence that the probability is zero.
              </p>
            )}
            <p className="hint-line">
              These are simulation frequencies under the given model structure, parameters, and perturbation distribution, not real-world escalation probabilities. Intervals reflect only finite Monte Carlo sampling uncertainty.
            </p>

            <DistributionBars data={蒙特卡洛.结局分布} />

            <h3 className="chart-title">Sample trajectories (first 30)</h3>
            <SampleTrajectories paths={蒙特卡洛.轨迹示例} />
            <p className="hint-line">
              Each thin line is a tension trajectory under one parameter perturbation. More dispersion indicates greater sensitivity to parameter uncertainty.
            </p>
          </section>

          <section className="panel">
            <div className="panel-head">
              <div>
                <h2>One-factor sensitivity</h2>
                <p>
                  Increase or decrease one actor attribute by 0.10 at a time and observe the change in escalation frequency relative to baseline.
                </p>
              </div>
              {敏感性 && (
                <span className="badge badge-dim">
                  Baseline escalation frequency {(敏感性.基线升级概率 * 100).toFixed(1)}%
                </span>
              )}
            </div>

            {!敏感性 ? (
              <div className="empty-inline">
                <p>No sensitivity analysis yet.</p>
                <button type="button" className="btn btn-ghost btn-sm" disabled={计算中} onClick={运行敏感性}>
                  {计算中 ? 'Computing…' : 'Run sensitivity analysis'}
                </button>
              </div>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Actor</th>
                      <th>Attribute</th>
                      <th>Change</th>
                      <th>Model-internal escalation frequency</th>
                      <th>Relative to baseline</th>
                    </tr>
                  </thead>
                  <tbody>
                    {敏感性.结果.map((r) => (
                      <tr key={`${r.行为体}-${r.属性}-${r.变化}`}>
                        <td>{r.行为体}</td>
                        <td>{属性英(r.属性)}</td>
                        <td className="num">{r.变化}</td>
                        <td className="num">{(r.升级概率 * 100).toFixed(1)}%</td>
                        <td className={`num strong ${r.变化量 > 0 ? 'neg-text' : r.变化量 < 0 ? 'pos-text' : ''}`}>
                          {r.变化量 > 0 ? '+' : ''}
                          {(r.变化量 * 100).toFixed(1)} pp
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="hint-line">
                  Sorted by absolute impact. Sensitivity results describe model-internal relations only and are not causal inferences about the real world.
                </p>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

import React, { useEffect, useState } from 'react';
import { 生成贝叶斯对照表 } from '../logic/bayes.js';
import { 生成贝叶斯敏感性 } from '../logic/bayesSensitivity.js';
import { 结局英, 证据强度英 } from '../i18n/en.js';
import { 生成贝叶斯对账 } from '../logic/evidence.js';
import {
  运行工作区贝叶斯审计,
  假说集合模式标签,
} from '../bayesian/index.js';
import ReadingHint from './ReadingHint.jsx';

const 假说颜色 = ['#0a607f', '#9a5b12', '#5b3f8c', '#1c6b43', '#a52f28', '#b45309'];

// 概率输入使用本地草稿，允许清空后重新输入，避免出现 “00.7” 这类显示。
function 概率输入({ 值, 最小, 最大, onCommit, ariaLabel }) {
  const 显示值 = 值 === null || 值 === undefined ? '' : String(值);
  const [草稿, set草稿] = useState(显示值);
  const [聚焦, set聚焦] = useState(false);

  useEffect(() => {
    if (!聚焦) set草稿(显示值);
  }, [显示值, 聚焦]);

  const 归整 = (文本) => {
    if (String(文本 ?? '').trim() === '') return null;
    const 数值 = Number(文本);
    if (!Number.isFinite(数值)) return null;
    return Math.min(最大, Math.max(最小, 数值));
  };

  return (
    <input
      className="input input-num"
      type="text"
      inputMode="decimal"
      value={草稿}
      aria-label={ariaLabel}
      onFocus={(e) => {
        set聚焦(true);
        e.target.select();
      }}
      onChange={(e) => {
        const 文本 = e.target.value;
        set草稿(文本);
        const 数值 = 归整(文本);
        if (数值 !== null) onCommit(数值);
      }}
      onBlur={() => {
        set聚焦(false);
        const 数值 = 归整(草稿);
        if (数值 === null) {
          set草稿('');
          onCommit(null);
        } else {
          set草稿(String(数值));
          onCommit(数值);
        }
      }}
    />
  );
}

export default function BayesPanel({ 贝叶斯, on更新, 记录, 证据, on前往证据 }) {
  const 表 = 生成贝叶斯对照表(贝叶斯.假说);
  const 敏感性 = 生成贝叶斯敏感性(贝叶斯.假说, { 扰动: 0.1 });
  const 对账 = 生成贝叶斯对账({ 假说: 贝叶斯.假说, 证据 });
  const [独立确认, set独立确认] = useState(false);
  const 严格审计 = 运行工作区贝叶斯审计({ 贝叶斯, 证据, 允许条件独立假设: 独立确认 });
  const 显示联合后验 = 严格审计.分类.模式 === 'normalized_joint';
  const 关系 = 贝叶斯.假说关系 || {
    relation: 'unspecified',
    exhaustive: null,
    assumption_acknowledged: false,
    conditional_on: [],
    notes: '',
  };
  const statusLabel = {
    consistent: 'Consistent',
    different: 'Different',
    no_evidence: 'No evidence-layer estimate',
    no_joint_posterior: 'No valid joint posterior',
    evidence_blocked: 'Evidence-layer blocked',
    error: 'Evidence-layer error',
  };

  const 更新关系 = (patch) => {
    on更新({
      ...贝叶斯,
      假说关系: {
        ...关系,
        ...patch,
      },
    });
  };

  const 更新假说 = (id, patch) => {
    on更新({
      ...贝叶斯,
      假说: 贝叶斯.假说.map((h) => (h.id === id ? { ...h, ...patch } : h)),
    });
  };

  const 添加假说 = () => {
    const n = 贝叶斯.假说.length + 1;
    on更新({
      ...贝叶斯,
      假说: [
        ...贝叶斯.假说,
        { id: `h-${Date.now()}`, 名称: `Rival hypothesis ${n}`, 先验: 0.2, pEgivenH: 0.5 },
      ],
    });
  };

  const 删除假说 = (id) => {
    if (贝叶斯.假说.length <= 2) return;
    on更新({ ...贝叶斯, 假说: 贝叶斯.假说.filter((h) => h.id !== id) });
  };

  const 用推演结局填入观察 = () => {
    if (!记录) return;
    on更新({
      ...贝叶斯,
      观察来源: 'simulation_demo',
      观察: `Observed simulation outcome: “${结局英(记录.结局.标签)}”; final tension ${记录.结局.最终紧张度}; peak ${记录.结局.峰值紧张度}.`,
    });
  };

  return (
    <div className="stack">
      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>Bayesian comparison (joint hypotheses)</h2>
            <p>
              Compare multiple rival explanations for the same observation. Priors and P(E|H) are entered by the researcher; this page performs joint normalization and relative likelihood ratios only. For P(E|¬H), sequential updating, and Van Evera coding, use the Evidence page.
            </p>
          </div>
          <div className="row gap-sm">
            {on前往证据 && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={on前往证据}>
                Go to evidence layer (P(E|¬H)) →
              </button>
            )}
            <span className="badge badge-dim" title="Current priors and P(E|H) are demo presets and can be rewritten">
              Example values
            </span>
            {记录 && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={用推演结局填入观察}>
                Fill in simulation outcome (demo)
              </button>
            )}
            <button type="button" className="btn btn-ghost btn-sm" onClick={添加假说}>
              ＋ Add hypothesis
            </button>
          </div>
        </div>

        <ReadingHint title="How to read">
          Priors and P(E|H) are entered or rewritten by you; posteriors are normalization results. Whether an explanation holds is your judgment, using theory and evidence. The current table contains demo presets; replace them in formal research.
        </ReadingHint>
        <p className="hint-line">
          In formal research, enter independently coded empirical observations; the simulation outcome is only a UI demonstration.
        </p>
        <p className="hint-line table-hint">The table is wide; scroll horizontally to see all columns.</p>

        <label className="field">
          <span>
            Observation E
            <em className="field-note">Formal research requires independent empirical evidence</em>
          </span>
          <textarea
            rows={2}
            value={贝叶斯.观察}
            onChange={(e) => on更新({ ...贝叶斯, 观察: e.target.value, 观察来源: 'researcher' })}
            placeholder="e.g. The crisis shifted toward negotiation and mutual concessions under high pressure"
          />
        </label>

        <div className="table-wrap">
          <table className="data-table bayes-table">
              <colgroup>
                <col style={{ width: '29%' }} />
                <col style={{ width: '13%' }} />
                <col style={{ width: '13%' }} />
                <col style={{ width: '12%' }} />
                <col style={{ width: '15%' }} />
                <col style={{ width: '13%' }} />
                <col style={{ width: '5%' }} />
              </colgroup>
            <thead>
              <tr>
                <th>Hypothesis H</th>
                <th>Prior P(H)</th>
                <th>P(E|H)</th>
                <th>Relative likelihood ratio</th>
                <th>Relative evidence strength</th>
                <th>Posterior P(H|E)</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {表.行.map((h, i) => (
                <tr key={h.id}>
                  <td>
                    <div className="hypothesis-cell">
                      <span className="legend-dot" style={{ background: 假说颜色[i % 假说颜色.length] }} />
                      <input
                        className="input input-table"
                        value={h.名称}
                        onChange={(e) => 更新假说(h.id, { 名称: e.target.value })}
                      />
                    </div>
                  </td>
                  <td>
                    <概率输入
                      值={h.先验}
                      最小={0.01}
                      最大={0.99}
                      ariaLabel={`Prior for ${h.名称}`}
                      onCommit={(v) => 更新假说(h.id, { 先验: v })}
                    />
                  </td>
                  <td>
                    <概率输入
                      值={h.pEgivenH}
                      最小={0}
                      最大={1}
                      ariaLabel={`P(E|H) for ${h.名称}`}
                      onCommit={(v) => 更新假说(h.id, { pEgivenH: v })}
                    />
                  </td>
                  <td className="num">
                    {h.相对似然比 === null ? '—' : Number(h.相对似然比).toFixed(3)}
                  </td>
                  <td>
                    <span className="badge badge-dim">{证据强度英(h.证据强度)}</span>
                  </td>
                  <td className="num strong">
                    {h.后验 === null || !显示联合后验 ? '—' : `${(h.后验 * 100).toFixed(1)}%`}
                  </td>
                  <td>
                    <button
                      type="button"
                      className="icon-btn"
                      title="Delete hypothesis"
                      aria-label={`Delete hypothesis: ${h.名称}`}
                      disabled={贝叶斯.假说.length <= 2}
                      onClick={() => 删除假说(h.id)}
                    >
                      ×
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {表.错误.length > 0 && (
          <div className="callout callout-error">
            {(表.错误英 || 表.错误).map((e) => (
              <div key={e}>{e}</div>
            ))}
          </div>
        )}

        {!显示联合后验 && (
          <div className="callout callout-warn">
            <strong>Joint posterior suppressed.</strong> The selected hypothesis set is not
            mutually exclusive and exhaustive, so the posterior column and bar chart are not
            shown. The audited status and pairwise/blocking result appear below.
          </div>
        )}

        <h3 className="chart-title">Hypothesis-set assumption (rigorous layer)</h3>
        <p className="hint-line">
          A normalized joint posterior requires mutually exclusive and exhaustive hypotheses.
          Compatible hypotheses receive pairwise H-versus-¬H updates only. Conditional
          hypotheses are blocked until a conditioning model is supplied. The legacy table
          above is a display calculation; this layer is the audit.
        </p>
        <div className="grid-2">
          <label className="field">
            <span>Relationship among the listed hypotheses</span>
            <select
              value={关系.relation}
              onChange={(e) => 更新关系({ relation: e.target.value })}
            >
              <option value="unspecified">Unspecified</option>
              <option value="mutually_exclusive">Mutually exclusive</option>
              <option value="compatible">Compatible (can coexist)</option>
              <option value="conditional">Conditional</option>
            </select>
          </label>
          <label className="field">
            <span>Exhaustiveness</span>
            <select
              value={关系.exhaustive === true ? 'yes' : 关系.exhaustive === false ? 'no' : 'not_asserted'}
              onChange={(e) => 更新关系({
                exhaustive: e.target.value === 'yes' ? true : e.target.value === 'no' ? false : null,
              })}
            >
              <option value="not_asserted">Not asserted</option>
              <option value="yes">Asserted: all relevant alternatives are listed</option>
              <option value="no">Explicitly not exhaustive</option>
            </select>
          </label>
        </div>
        <label className="field">
          <span>Assumption note</span>
          <input
            value={关系.notes || ''}
            onChange={(e) => 更新关系({ notes: e.target.value })}
            placeholder="Why is this set exhaustive? Which alternatives were omitted?"
          />
        </label>
        <label className="inline-field" style={{ marginTop: '0.4rem' }}>
          <input
            type="checkbox"
            checked={关系.assumption_acknowledged === true}
            onChange={(e) => 更新关系({ assumption_acknowledged: e.target.checked })}
          />
          <span>I acknowledge that a normalized posterior is conditional on this exhaustiveness assumption.</span>
        </label>

        <label className="inline-field" style={{ marginTop: '0.4rem' }}>
          <input
            type="checkbox"
            checked={独立确认}
            onChange={(e) => set独立确认(e.target.checked)}
          />
          <span>
            I acknowledge the recorded conditional-independence assumption for the strict
            multi-evidence audit. This does not supply a joint likelihood.
          </span>
        </label>

        <div className={`callout ${严格审计.分类.模式 === 'blocked' ? 'callout-error' : 'callout-warn'}`} style={{ marginTop: '0.6rem' }}>
          <strong>Audit status:</strong>{' '}
          {假说集合模式标签[严格审计.分类.模式] || 严格审计.分类.模式}
          <div>{严格审计.分类.说明}</div>
        </div>

        {(严格审计.更新.状态 === 'ok' || 严格审计.更新.状态 === 'conditional') && 严格审计.更新.后验 && (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Hypothesis</th>
                  <th>Prior</th>
                  <th>Audited posterior</th>
                </tr>
              </thead>
              <tbody>
                {严格审计.更新.假说.map((h) => (
                  <tr key={h.hypothesis_id}>
                    <td>{h.hypothesis_statement || h.hypothesis_id}</td>
                    <td className="num">{Number(h.prior_probability).toFixed(2)}</td>
                    <td className="num strong">
                      {严格审计.更新.后验[h.hypothesis_id] === undefined
                        ? '—'
                        : `${(严格审计.更新.后验[h.hypothesis_id] * 100).toFixed(1)}%`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {严格审计.更新.状态 === 'pairwise_only' && (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Hypothesis</th>
                  <th>P(E|H)</th>
                  <th>P(E|¬H)</th>
                  <th>Pairwise posterior</th>
                </tr>
              </thead>
              <tbody>
                {严格审计.更新.成对.map((r) => (
                  <tr key={r.hypothesis_id}>
                    <td>{r.hypothesis_id}</td>
                    <td className="num">{Number.isFinite(r.p_e_given_h) ? r.p_e_given_h : '—'}</td>
                    <td className="num">{Number.isFinite(r.p_e_given_not_h) ? r.p_e_given_not_h : '—'}</td>
                    <td className="num">{r.后验 === null ? '—' : `${(r.后验 * 100).toFixed(1)}%`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {严格审计.更新.条件于完备性假设 && (
          <p className="hint-line">
            These weights are conditional on the listed set being exhaustive. They are not
            unconditional probabilities over all possible explanations.
          </p>
        )}

        {(严格审计.错误.length > 0 || 严格审计.警告.length > 0) && (
          <div className={`callout ${严格审计.错误.length > 0 ? 'callout-error' : 'callout-warn'}`}>
            {严格审计.错误.map((e) => <div key={e}>Error: {e}</div>)}
            {严格审计.警告.map((w) => <div key={w}>Warning: {w}</div>)}
          </div>
        )}

        <p className="hint-line">
          Provenance audit: {严格审计.来源审计.filter((x) => x.错误.length === 0).length} of{' '}
          {严格审计.来源审计.length} evidence item(s) have complete source fields. Independence
          flags: {严格审计.依赖审计.未建模.length} unmodeled, {严格审计.依赖审计.未知.length} unstated,{' '}
          {严格审计.依赖审计.组.length} dependency group(s).
        </p>

        <h3 className="chart-title">Posterior distribution</h3>
        {显示联合后验 ? (
          <div className="posterior-bars">
            {表.行.map((h, i) => (
              <div className="posterior-row" key={h.id}>
                <span className="posterior-label">{h.名称}</span>
                <div className="posterior-track">
                  <div
                    className="posterior-fill"
                    style={{
                      width: `${h.后验 === null ? 0 : h.后验 * 100}%`,
                      background: 假说颜色[i % 假说颜色.length],
                    }}
                  />
                </div>
                <span className="posterior-value">
                  {h.后验 === null ? '—' : `${(h.后验 * 100).toFixed(1)}%`}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="hint-line">
            No joint posterior distribution is shown for this set. Use the pairwise or
            relative-likelihood information below.
          </p>
        )}

        <h3 className="chart-title">Prior/likelihood sensitivity (±0.10)</h3>
        <p className="hint-line">
          Change one prior or one P(E|H) at a time, renormalize, and record the posterior range. This is a local sensitivity check, not a probability distribution, confidence interval, or causal robustness test.
        </p>
        {显示联合后验 ? (
          <>
        <div className="grid-2">
          <div>
            <h4>Prior perturbation</h4>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Hypothesis</th>
                    <th>Baseline posterior</th>
                    <th>Posterior range</th>
                    <th>Span</th>
                  </tr>
                </thead>
                <tbody>
                  {敏感性.先验.行.map((r) => (
                    <tr key={`prior-${r.id}`}>
                      <td>{r.名称}</td>
                      <td className="num">{r.基线后验 === null ? '—' : `${(r.基线后验 * 100).toFixed(1)}%`}</td>
                      <td className="num">
                        {r.后验下限 === null ? '—' : `${(r.后验下限 * 100).toFixed(1)}–${(r.后验上限 * 100).toFixed(1)}%`}
                      </td>
                      <td className="num">{r.后验跨度 === null ? '—' : `${(r.后验跨度 * 100).toFixed(1)} pp`}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div>
            <h4>Likelihood perturbation</h4>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Hypothesis</th>
                    <th>Baseline posterior</th>
                    <th>Posterior range</th>
                    <th>Span</th>
                  </tr>
                </thead>
                <tbody>
                  {敏感性.似然.行.map((r) => (
                    <tr key={`lik-${r.id}`}>
                      <td>{r.名称}</td>
                      <td className="num">{r.基线后验 === null ? '—' : `${(r.基线后验 * 100).toFixed(1)}%`}</td>
                      <td className="num">
                        {r.后验下限 === null ? '—' : `${(r.后验下限 * 100).toFixed(1)}–${(r.后验上限 * 100).toFixed(1)}%`}
                      </td>
                      <td className="num">{r.后验跨度 === null ? '—' : `${(r.后验跨度 * 100).toFixed(1)} pp`}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
        {(敏感性.先验.错误.length > 0 || 敏感性.似然.错误.length > 0) && (
          <div className="callout callout-error">
            {[...new Set([...(敏感性.先验.错误英 || 敏感性.先验.错误), ...(敏感性.似然.错误英 || 敏感性.似然.错误)])].map((e) => (
              <div key={e}>{e}</div>
            ))}
          </div>
        )}
          </>
        ) : (
          <p className="hint-line">
            Sensitivity ranges are not shown because the current hypothesis set is not
            mutually exclusive and exhaustive. Change the set relationship or add the omitted
            alternatives first.
          </p>
        )}

        <h3 className="chart-title">Evidence-layer reconciliation</h3>
        <p className="hint-line">
          The joint posterior answers “relative support among explanations for one observation”; the evidence-layer posterior answers “pairwise/sequential support for H versus ¬H.” They are not the same mathematical object; differences are not resolved automatically.
        </p>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Hypothesis</th>
                <th>Prior</th>
                <th>Joint posterior</th>
                <th>Evidence-layer posterior</th>
                <th>Difference</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {对账.行.map((row) => (
                <tr key={row.id}>
                  <td>{row.名称}</td>
                  <td className="num">{(row.先验 * 100).toFixed(1)}%</td>
                  <td className="num">{row.多假说后验 === null ? '—' : `${(row.多假说后验 * 100).toFixed(1)}%`}</td>
                  <td className="num">{row.证据层后验 === null ? '—' : `${(row.证据层后验 * 100).toFixed(1)}%`}</td>
                  <td className="num">{row.差异 === null ? '—' : `${(row.差异 * 100).toFixed(1)} pp`}</td>
                  <td><span className="badge badge-dim">{statusLabel[row.状态] || row.状态}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {对账.错误.length > 0 && (
          <div className="callout callout-error">
            {(对账.错误英 || 对账.错误).map((e) => <div key={e}>{e}</div>)}
          </div>
        )}
        <div className="callout callout-warn">
          <strong>Boundary:</strong>The evidence-layer posterior uses P(E|¬H) and sequential updating; the joint posterior uses P(E|H) and joint normalization. If they differ, check the prior sum, evidence links, dependence weights, and the definition of ¬H before interpreting; the system never adjusts automatically.
        </div>

        <div className="callout">
          <strong>Computation note:</strong>
          Posteriors use P(Hᵢ|E) = P(Hᵢ)·P(E|Hᵢ) / Σ P(Hⱼ)·P(E|Hⱼ). Relative likelihood ratios use the first explanation as reference and only show which side the evidence relatively supports. This page does not use P(E|¬H). Evidence strength is a product-defined relative band for horizontal comparison; test types are researcher judgments. These numbers are for relative comparison only.
        </div>
      </section>
    </div>
  );
}

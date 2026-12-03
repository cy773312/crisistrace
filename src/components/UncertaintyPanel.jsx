import React, { useEffect, useMemo, useState } from 'react';
import { 触发下载 } from '../logic/exportRecord.js';
import {
  构建固定设计,
  构建均匀设计,
  构建Legacy抖动设计,
  运行参数蒙特卡洛,
  运行不确定性分解,
  运行结构情景比较,
  运行稳定性分析,
  运行MCMC,
  运行校准,
  应用参数值,
  评估MCMC可行性,
} from '../monte_carlo/index.js';
import {
  运行局部敏感性,
  运行Morris筛选,
  评估Sobol适用性,
  运行Sobol分析,
} from '../sensitivity/index.js';
import { 运行推演 } from '../logic/simulation.js';

function 百分比(x) {
  if (x === null || x === undefined || !Number.isFinite(Number(x))) return 'n/a';
  return `${(Number(x) * 100).toFixed(1)}%`;
}

function 数值(x, d = 2) {
  if (x === null || x === undefined || !Number.isFinite(Number(x))) return 'n/a';
  return Number(x).toFixed(d);
}

function 区间(x) {
  if (!x) return 'n/a';
  return `[${数值(x.下限)}, ${数值(x.上限)}]`;
}

const 分解标签 = {
  模型内: 'Model-internal stochasticity',
  参数: 'Parameter variation (one fixed seed)',
  总: 'Total',
};

export default function UncertaintyPanel({ 场景, 种子, 已存结果 = null, on结果, onToast }) {
  const 初 = 已存结果 && typeof 已存结果 === 'object' ? 已存结果 : {};
  const [设计类型, set设计类型] = useState(初.设计类型 || 'fixed');
  const [次数, set次数] = useState(初.次数 ?? 200);
  const [幅度, set幅度] = useState(初.幅度 ?? 0.1);
  const [结果, set结果] = useState(初.结果 || null);
  const [分解, set分解] = useState(初.分解 || null);
  const [结构, set结构] = useState(初.结构 || null);
  const [稳定, set稳定] = useState(初.稳定 || null);
  const [局部, set局部] = useState(初.局部 || null);
  const [morris, setMorris] = useState(初.morris || null);
  const [sobol, setSobol] = useState(null);
  const [sobol分析, setSobol分析] = useState(初.sobol分析 || null);
  const [sobolN, setSobolN] = useState(16384);
  const [mcmc, setMcmc] = useState(null);
  const [mcmc运行, setMcmc运行] = useState(初.mcmc运行 || null);
  const [校准行为体id, set校准行为体id] = useState(初.校准目标?.行为体id || 场景.行为体?.[0]?.id || '');
  const [校准目标紧张度, set校准目标紧张度] = useState(初.校准目标?.目标紧张度 ?? '');
  const [校准目标升级频率, set校准目标升级频率] = useState(初.校准目标?.目标升级频率 ?? '');
  const [校准预算, set校准预算] = useState(初.校准目标?.预算 ?? 200);
  const [校准次数, set校准次数] = useState(初.校准目标?.次数 ?? 20);
  const [校准结果, set校准结果] = useState(初.校准结果 || null);
  const [错误, set错误] = useState(初.错误 || null);
  const [运行中, set运行中] = useState(false);

  const 有效种子 = Number.isFinite(Number(种子)) ? Number(种子) : 20261030;
  const 安全次数 = Math.max(10, Math.min(2000, Math.round(Number(次数) || 200)));
  const 安全幅度 = Math.max(0.01, Math.min(0.4, Number(幅度) || 0.1));

  const 设计 = useMemo(() => {
    if (设计类型 === 'uniform') return 构建均匀设计(场景);
    if (设计类型 === 'truncated_normal') return 构建Legacy抖动设计(场景, 安全幅度);
    return 构建固定设计(场景);
  }, [场景, 设计类型, 安全幅度]);

  // 把面板结果提升到研究工作区，供 Research Bundle、自动保存和导入恢复使用。
  useEffect(() => {
    on结果?.({
      设计类型,
      次数,
      幅度,
      设计,
      结果,
      分解,
      结构,
      稳定,
      局部,
      morris,
      sobol分析,
      mcmc运行,
      校准结果,
      校准目标: {
        行为体id: 校准行为体id,
        目标紧张度: 校准目标紧张度,
        目标升级频率: 校准目标升级频率,
        预算: 校准预算,
        次数: 校准次数,
      },
      错误: 错误 || '',
    });
  }, [
    设计类型, 次数, 幅度, 设计, 结果, 分解, 结构, 稳定, 局部, morris,
    sobol分析, mcmc运行, 校准结果, 校准行为体id, 校准目标紧张度,
    校准目标升级频率, 校准预算, 校准次数, 错误, on结果,
  ]);

  const 清空结果 = () => {
    set结果(null);
    set分解(null);
    set结构(null);
    set稳定(null);
    set局部(null);
    setMorris(null);
    setSobol(null);
    setSobol分析(null);
    setMcmc(null);
    setMcmc运行(null);
    set校准结果(null);
    set错误(null);
  };

  const 切换设计 = (v) => {
    set设计类型(v);
    清空结果();
  };

  const 运行MC = () => {
    set错误(null);
    set运行中(true);
    setTimeout(() => {
      try {
        const r = 运行参数蒙特卡洛(场景, 设计, { 次数: 安全次数, 种子: 有效种子 });
        if (!r.ok) set错误((r.errors || []).join('; '));
        set结果(r);
        onToast?.('Model-internal Monte Carlo completed');
      } catch (e) {
        set错误(e?.message || 'Monte Carlo failed');
      } finally {
        set运行中(false);
      }
    }, 30);
  };

  const 运行分解 = () => {
    set错误(null);
    set运行中(true);
    setTimeout(() => {
      try {
        const r = 运行不确定性分解(场景, 设计, { 次数: 安全次数, 种子: 有效种子 });
        if (!r.ok) set错误((r.errors || []).join('; '));
        set分解(r);
        onToast?.('Uncertainty decomposition completed');
      } catch (e) {
        set错误(e?.message || 'Decomposition failed');
      } finally {
        set运行中(false);
      }
    }, 30);
  };

  const 运行结构 = () => {
    set错误(null);
    set运行中(true);
    setTimeout(() => {
      try {
        const r = 运行结构情景比较(场景, [
          { id: 'complete', label: 'Complete information', options: { 信息模式: '完全信息' } },
          { id: 'incomplete', label: 'Capability-incomplete information', options: { 信息模式: '能力不完全信息' } },
        ], { 次数: 安全次数, 种子: 有效种子 });
        if (!r.ok) set错误((r.scenarios || []).flatMap((s) => s.errors || []).join('; ') || 'Structural comparison failed');
        set结构(r);
        onToast?.('Structural scenario comparison completed');
      } catch (e) {
        set错误(e?.message || 'Structural comparison failed');
      } finally {
        set运行中(false);
      }
    }, 30);
  };

  const 运行稳定 = () => {
    set错误(null);
    set运行中(true);
    setTimeout(() => {
      try {
        const r = 运行稳定性分析(场景, 设计, {
          次数列表: [50, 100, 200, 400],
          种子: 有效种子,
          目标相对MCSE: 0.1,
        });
        if (!r.ok) set错误((r.errors || []).join('; '));
        set稳定(r);
        onToast?.('Sampling stability analysis completed');
      } catch (e) {
        set错误(e?.message || 'Stability analysis failed');
      } finally {
        set运行中(false);
      }
    }, 30);
  };

  const 运行局部 = () => {
    set错误(null);
    set运行中(true);
    setTimeout(() => {
      try {
        const r = 运行局部敏感性(场景, {
          次数: Math.min(100, 安全次数),
          种子: 有效种子,
          指标: 'mean_final_tension',
        });
        if (!r.ok) set错误((r.errors || []).join('; '));
        set局部(r);
        onToast?.('Local one-factor sensitivity completed');
      } catch (e) {
        set错误(e?.message || 'Local sensitivity failed');
      } finally {
        set运行中(false);
      }
    }, 30);
  };

  const 运行Morris = () => {
    set错误(null);
    set运行中(true);
    setTimeout(() => {
      try {
        const r = 运行Morris筛选(场景, 设计, {
          轨迹数: 10,
          水平数: 4,
          种子: 有效种子,
        });
        if (!r.ok) set错误((r.errors || []).join('; '));
        setMorris(r);
        onToast?.('Morris screening completed');
      } catch (e) {
        set错误(e?.message || 'Morris screening failed');
      } finally {
        set运行中(false);
      }
    }, 30);
  };

  const 运行SobolUI = () => {
    set错误(null);
    set运行中(true);
    setTimeout(() => {
      try {
        const 评估函数 = (paramValues, seed) => {
          const 应用 = 应用参数值(场景, paramValues);
          if (!应用.ok) throw new Error((应用.errors || []).join('; '));
          const 记录 = 运行推演(应用.场景, { 种子: seed, 追踪: false });
          return 记录.结局.最终紧张度;
        };
        const N = Math.max(16, Math.min(16384, Math.round(Number(sobolN) || 16384)));
        const r = 运行Sobol分析(评估函数, 设计, {
          基础样本数N: N,
          种子: 有效种子,
          输出连续: true,
          重复种子数: 1,
          bootstrap: 100,
        });
        if (!r.ok) set错误((r.errors || []).join('; '));
        setSobol分析(r);
        onToast?.('Sobol analysis completed');
      } catch (e) {
        set错误(e?.message || 'Sobol analysis failed');
      } finally {
        set运行中(false);
      }
    }, 30);
  };

  const 运行可行性 = () => {
    const s = 评估Sobol适用性(场景, 设计, {
      固定模拟种子: true,
      输出连续: true,
      基础样本数N: 512,
      预算运行数: 20000,
    });
    const m = 评估MCMC可行性({});
    setSobol(s);
    setMcmc(m);
  };

  const 运行MCMC诊断 = () => {
    set错误(null);
    set运行中(true);
    setTimeout(() => {
      try {
        const r = 运行MCMC({
          logPosterior: (theta) => -0.5 * (theta[0] ** 2 + theta[1] ** 2),
          initial: [0, 0],
          parameterNames: ['x', 'y'],
          proposalScale: [0.5, 0.5],
          chains: 4,
          iterations: 4000,
          burnIn: 1000,
          seed: 有效种子,
        });
        if (!r.ok) set错误((r.errors || []).join('; '));
        setMcmc运行(r);
        onToast?.('Synthetic MCMC diagnostic completed');
      } catch (e) {
        set错误(e?.message || 'MCMC diagnostic failed');
      } finally {
        set运行中(false);
      }
    }, 30);
  };

  const 运行校准UI = () => {
    set错误(null);
    const targets = [];
    if (String(校准目标紧张度).trim() !== '') {
      const v = Number(校准目标紧张度);
      if (!Number.isFinite(v)) { set错误('Target final tension must be finite'); return; }
      targets.push({ name: 'final_tension', value: v, weight: 1 });
    }
    if (String(校准目标升级频率).trim() !== '') {
      const v = Number(校准目标升级频率);
      if (!Number.isFinite(v) || v < 0 || v > 1) { set错误('Target escalation frequency must be in [0,1]'); return; }
      targets.push({ name: 'escalation', value: v, weight: 1 });
    }
    if (!targets.length) {
      set错误('Enter at least one empirical target; the software does not generate targets.');
      return;
    }
    const actor = 场景.行为体?.find((a) => a.id === 校准行为体id) || 场景.行为体?.[0];
    if (!actor) { set错误('No actor available for calibration'); return; }
    const 次数 = Math.max(10, Math.min(200, Math.round(Number(校准次数) || 20)));
    const simulate = (values, seed) => {
      const 决心 = values.find((v) => v.key === '决心')?.value;
      const 风险 = values.find((v) => v.key === '风险容忍')?.value;
      const design = {
        parameters: [
          { actor_id: actor.id, scope: 'actor', name: '决心', distribution: 'fixed', fixed_value: 决心, lower: 0, upper: 1 },
          { actor_id: actor.id, scope: 'actor', name: '风险容忍', distribution: 'fixed', fixed_value: 风险, lower: 0, upper: 1 },
        ],
      };
      const r = 运行参数蒙特卡洛(场景, design, { 次数, 种子: seed, 保留轨迹: false });
      if (!r.ok) throw new Error((r.errors || []).join('; '));
      return {
        metrics: {
          final_tension: r.statistics.最终紧张度.mean,
          escalation: r.statistics.模拟升级频率.proportion,
        },
      };
    };
    set运行中(true);
    setTimeout(() => {
      try {
        const r = 运行校准({
          parameters: [
            { key: '决心', lower: 0, upper: 1, initial: actor.决心 },
            { key: '风险容忍', lower: 0, upper: 1, initial: actor.风险容忍 },
          ],
          simulate,
          targets,
          method: 'both',
          budget: Math.max(20, Math.min(500, Math.round(Number(校准预算) || 200))),
          seed: 有效种子,
          seedsPerCandidate: 1,
          targetTolerance: 0.1,
        });
        if (!r.ok) set错误((r.errors || []).join('; '));
        set校准结果(r);
        onToast?.('Calibration search completed');
      } catch (e) {
        set错误(e?.message || 'Calibration failed');
      } finally {
        set运行中(false);
      }
    }, 30);
  };

  const 导出JSON = () => {
    const 文档 = {
      schema: 'crisistrace-uncertainty-report/v1',
      scenario_id: 场景.id,
      seed: 有效种子,
      design: 设计,
      monte_carlo: 结果?.statistics || null,
      decomposition: 分解 || null,
      stability: 稳定 || null,
      local_sensitivity: 局部 || null,
      morris: morris || null,
      sobol_feasibility: sobol || null,
      sobol_analysis: sobol分析 || null,
      mcmc_feasibility: mcmc || null,
      mcmc_diagnostic: mcmc运行 || null,
      calibration: 校准结果 || null,
      boundary: [
        'All frequencies are model-internal under the specified design and seeds.',
        'They are not real-world probabilities or causal effects.',
        'Local sensitivity is not global importance; Morris is not variance decomposition.',
      ],
    };
    if (触发下载(
      `CrisisTrace-uncertainty-${场景.shortName || 场景.id}-${种子}.json`,
      JSON.stringify(文档, null, 2),
      'application/json;charset=utf-8',
    )) onToast?.('Uncertainty report JSON exported');
  };

  return (
    <div className="stack">
      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>Uncertainty and sensitivity analysis</h2>
            <p>
              Separate model-internal stochasticity, parameter uncertainty, structural uncertainty, and Monte Carlo error. Structural comparison varies information structure; parameter distributions are explicit researcher assumptions, not empirical posteriors.
            </p>
          </div>
          <span className="badge badge-dim">Model-internal</span>
        </div>
        <p className="hint-line">
          Simulated escalation frequency is a model-internal frequency under the specified design and seeds. It is not the real-world probability that a crisis escalates to war.
        </p>
        {错误 && <p className="field-note neg-text">{错误}</p>}
      </section>

      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>1 · Sampling design</h2>
            <p>Choose a design, then run Monte Carlo, decomposition, stability, local sensitivity, or Morris screening.</p>
          </div>
        </div>
        <div className="inline-controls">
          <label className="inline-field">
            <span>Design</span>
            <select value={设计类型} onChange={(e) => 切换设计(e.target.value)}>
              <option value="fixed">Fixed parameters (model stochasticity only)</option>
              <option value="uniform">Independent uniform actor parameters</option>
              <option value="truncated_normal">Truncated normal (legacy SD mapping)</option>
            </select>
          </label>
          <label className="inline-field">
            <span>Replications</span>
            <input
              className="input input-num"
              type="number"
              min="10"
              max="2000"
              value={次数}
              onChange={(e) => set次数(e.target.value)}
            />
          </label>
          {设计类型 === 'truncated_normal' && (
            <label className="inline-field">
              <span>SD for resolve/trust</span>
              <input
                className="input input-num"
                type="number"
                min="0.01"
                max="0.4"
                step="0.01"
                value={幅度}
                onChange={(e) => set幅度(e.target.value)}
              />
            </label>
          )}
          <button type="button" className="btn btn-primary" disabled={运行中} onClick={运行MC}>
            {运行中 ? 'Computing…' : '▶ Run Monte Carlo'}
          </button>
          <button type="button" className="btn btn-ghost" disabled={运行中} onClick={运行分解}>
            Uncertainty decomposition
          </button>
          <button type="button" className="btn btn-ghost" disabled={运行中} onClick={运行结构}>
            Structural comparison
          </button>
          <button type="button" className="btn btn-ghost" disabled={运行中} onClick={运行稳定}>
            Sampling stability
          </button>
          <button type="button" className="btn btn-ghost" disabled={运行中} onClick={运行局部}>
            Local sensitivity
          </button>
          <button type="button" className="btn btn-ghost" disabled={运行中} onClick={运行Morris}>
            Morris screening
          </button>
          <label className="inline-field">
            <span>Sobol base N</span>
            <input
              className="input input-num"
              type="number"
              min="16"
              max="16384"
              value={sobolN}
              onChange={(e) => setSobolN(e.target.value)}
              title="Cost = N × (2k+2) model runs; N=16384 is the Phase 4.7 formal size."
            />
          </label>
          <button type="button" className="btn btn-ghost" disabled={运行中} onClick={运行SobolUI}>
            Run Sobol
          </button>
          <button type="button" className="btn btn-ghost" disabled={运行中} onClick={运行可行性}>
            Sobol / MCMC feasibility
          </button>
          <button type="button" className="btn btn-ghost" disabled={运行中} onClick={运行MCMC诊断}>
            MCMC synthetic diagnostic
          </button>
        </div>
        <p className="hint-line">
          Design ID: <code>{设计.design_id}</code>. Both uniform and truncated-normal designs treat actor parameters as independent; continuous correlation is not modelled. Truncated normal uses the legacy SD mapping (capability 0.5×SD, stance 30×SD). Both are researcher assumptions. Sobol requires a non-fixed uniform or truncated-normal design.
        </p>
      </section>

      {结果 && 结果.ok && (
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>2 · Monte Carlo estimate</h2>
              <p>{结果.n} replications; seed {结果.seed}; {结果.sampling_strategy} sampling.</p>
            </div>
          </div>
          <div className="stat-row">
            <div className="stat">
              <span className="stat-label">Simulated escalation frequency</span>
              <strong>{百分比(结果.statistics.模拟升级频率.proportion)}</strong>
              <em className="field-note">Wilson 95% {区间(结果.statistics.模拟升级频率.wilson_95)}</em>
            </div>
            <div className="stat">
              <span className="stat-label">MCSE (escalation)</span>
              <strong>{数值(结果.statistics.模拟升级频率.monte_carlo_standard_error, 3)}</strong>
            </div>
            <div className="stat">
              <span className="stat-label">Mean final tension</span>
              <strong>{数值(结果.statistics.最终紧张度.mean)}</strong>
              <em className="field-note">95% {区间(结果.statistics.最终紧张度.mean_ci95)}</em>
            </div>
            <div className="stat">
              <span className="stat-label">MCSE (mean)</span>
              <strong>{数值(结果.statistics.最终紧张度.standard_error)}</strong>
            </div>
            <div className="stat">
              <span className="stat-label">Median final tension</span>
              <strong>{数值(结果.statistics.最终紧张度.median)}</strong>
              <em className="field-note">Bootstrap 95% {区间(结果.statistics.中位最终紧张度.bootstrap_95)}</em>
            </div>
          </div>
          {结果.statistics.警告.map((w) => <p key={w} className="field-note">• {w}</p>)}
          <p className="hint-line">{结果.statistics.统计对象}</p>
          <p className="hint-line">
            The Wilson, t, and bootstrap intervals describe finite-replication model-internal sampling error. They are not real-world confidence intervals for an event probability or causal effect.
          </p>
        </section>
      )}

      {分解 && 分解.ok && (
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>3 · Uncertainty decomposition</h2>
              <p>Model-internal stochasticity, parameter uncertainty, and total; descriptive, not an additive variance decomposition.</p>
            </div>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Component</th>
                  <th>Mean final tension</th>
                  <th>SD</th>
                  <th>MCSE</th>
                  <th>Simulated escalation</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(分解.components).map(([名称, c]) => (
                  <tr key={名称}>
                    <td>{c.label || 分解标签[名称] || 名称}</td>
                    <td className="num">{数值(c.最终紧张度?.mean)}</td>
                    <td className="num">{数值(c.最终紧张度?.sd)}</td>
                    <td className="num">{数值(c.最终紧张度?.standard_error)}</td>
                    <td className="num">{百分比(c.模拟升级频率?.proportion)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="hint-line">{分解.comparisons.说明}</p>
          <p className="hint-line">{分解.comparisons.参数组件说明}</p>
          {分解.warnings.map((w) => <p key={w} className="field-note">• {w}</p>)}
        </section>
      )}

      {结构 && 结构.ok && (
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>3b · Structural comparison</h2>
              <p>Same parameter design and seeds, different information structure. Structural differences are not parameter effects.</p>
            </div>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Structure</th>
                  <th>Simulated escalation</th>
                  <th>Mean final tension</th>
                  <th>MCSE</th>
                </tr>
              </thead>
              <tbody>
                {结构.scenarios.map((s) => (
                  <tr key={s.scenario_id}>
                    <td>{s.label}</td>
                    <td className="num">{百分比(s.statistics?.模拟升级频率?.proportion)}</td>
                    <td className="num">{数值(s.statistics?.最终紧张度?.mean)}</td>
                    <td className="num">{数值(s.statistics?.最终紧张度?.standard_error)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {结构.warnings.map((w) => <p key={w} className="field-note">• {w}</p>)}
        </section>
      )}

      {稳定 && 稳定.ok && (
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>4 · Sampling stability</h2>
              <p>Fixed 1,000 or 10,000 replications are not automatically sufficient; precision depends on the target quantity.</p>
            </div>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>n</th>
                  <th>Simulated escalation</th>
                  <th>MCSE</th>
                  <th>Mean final tension</th>
                  <th>MCSE</th>
                </tr>
              </thead>
              <tbody>
                {稳定.points.map((p) => (
                  <tr key={p.n}>
                    <td>{p.n}</td>
                    <td className="num">{百分比(p.模拟升级频率)}</td>
                    <td className="num">{数值(p.升级频率MCSE, 3)}</td>
                    <td className="num">{数值(p.最终紧张度均值)}</td>
                    <td className="num">{数值(p.最终紧张度MCSE)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {稳定.recommendation && (
            <p className="hint-line">
              Suggested n for relative MCSE {稳定.recommendation.目标相对MCSE}: escalation {稳定.recommendation.比例所需n ?? 'n/a'}, mean final tension {稳定.recommendation.均值所需n ?? 'n/a'}.
            </p>
          )}
          {稳定.warnings.map((w) => <p key={w} className="field-note">• {w}</p>)}
        </section>
      )}

      {局部 && 局部.ok && (
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>5 · Local one-factor sensitivity</h2>
              <p>±10% of each parameter range; common simulation seeds; mean final tension. Local, not global importance.</p>
            </div>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Parameter</th>
                  <th>Direction</th>
                  <th>Actual Δ</th>
                  <th>Δ metric</th>
                  <th>Paired MCSE</th>
                  <th>Standardized effect</th>
                  <th>Effect 95%</th>
                </tr>
              </thead>
              <tbody>
                {局部.rows.slice(0, 10).map((r) => (
                  <tr key={`${r.key}-${r.direction}`}>
                    <td>{r.rank}</td>
                    <td>{r.actor_id}:{r.name}</td>
                    <td>{r.direction > 0 ? '+' : '−'}</td>
                    <td className="num">{数值(r.actual_delta, 3)}</td>
                    <td className="num">{数值(r.metric_delta)}</td>
                    <td className="num">{数值(r.paired_difference.standard_error)}</td>
                    <td className="num">{数值(r.standardized_effect)}</td>
                    <td className="num">{r.standardized_effect_ci95 ? 区间(r.standardized_effect_ci95) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="hint-line">{局部.warnings.join(' ')}</p>
          <p className="hint-line">
            Actual Δ is the realized step after boundary clamping. For the median metric, the headline delta is the difference of medians; the paired mean difference is a separate diagnostic. Standardized effects are secant slopes over the actual step, not global importance.
          </p>
        </section>
      )}

      {morris && morris.ok && (
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>6 · Morris screening</h2>
              <p>r={morris.trajectories}, k={morris.k}, p={morris.levels}, cost={morris.cost} model runs. Screening, not variance decomposition.</p>
            </div>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Parameter</th>
                  <th>mu_star</th>
                  <th>sigma</th>
                </tr>
              </thead>
              <tbody>
                {morris.summary.map((s) => (
                  <tr key={s.key}>
                    <td>{s.rank}</td>
                    <td>{s.key}</td>
                    <td className="num">{数值(s.mu_star, 3)}</td>
                    <td className="num">{数值(s.sigma, 3)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="hint-line">
            Morris steps are in probability space: each step is mapped through the declared distribution's inverse CDF. Fixed parameters use their fixed_value; Beta is not supported. mu_star is a screening statistic, not a Sobol index or raw-unit slope.
          </p>
          {morris.warnings.map((w) => <p key={w} className="field-note">• {w}</p>)}
        </section>
      )}

      {(sobol || mcmc) && (
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>7 · Method feasibility</h2>
              <p>Feasibility assessment only; Sobol indices and MCMC are not implemented.</p>
            </div>
          </div>
          {sobol && (
            <>
              <p className="field-note">Sobol: <strong>{sobol.status}</strong>; required runs {sobol.required_runs ?? 'n/a'}. {sobol.reasons.join(' ')}</p>
              <p className="hint-line">
                This assessment assumes a continuous final-tension output. A binary escalation indicator would be conditional. {sobol.recommendations.join(' ')}
              </p>
            </>
          )}
          {mcmc && (
            <p className="field-note">MCMC: <strong>{mcmc.status}</strong>. {mcmc.conclusion}</p>
          )}
        </section>
      )}

      {sobol分析 && sobol分析.ok && (
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>7a · Sobol variance decomposition</h2>
              <p>N={sobol分析.N}; cost {sobol分析.cost} model runs; indices conditional on the declared marginals and seed schedule.</p>
            </div>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Parameter</th>
                  <th>First-order S1</th>
                  <th>95% CI</th>
                  <th>Total effect ST</th>
                  <th>95% CI</th>
                </tr>
              </thead>
              <tbody>
                {sobol分析.first_order.map((s, i) => {
                  const 总 = sobol分析.total_effect[i];
                  return (
                    <tr key={s.key}>
                      <td>{s.key}</td>
                      <td className="num">{数值(s.estimate, 3)}</td>
                      <td className="num">{区间(s.ci95)}</td>
                      <td className="num">{数值(总?.estimate, 3)}</td>
                      <td className="num">{区间(总?.ci95)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="hint-line">
            Convergence: {sobol分析.convergence?.converged ? 'heuristic pass' : 'heuristic not converged'}; points {JSON.stringify(sobol分析.convergence?.points || [])}. Sobol indices are variance shares under the declared input distribution, not real-world causal contributions.
          </p>
          {sobol分析.warnings.map((w) => <p key={w} className="field-note">• {w}</p>)}
        </section>
      )}

      {mcmc运行 && mcmc运行.ok && (
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>7b · MCMC synthetic diagnostic</h2>
              <p>Standard-normal target `log p(x,y) = -0.5(x²+y²)`. This is an algorithm check, not an empirical posterior.</p>
            </div>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Parameter</th>
                  <th>Mean</th>
                  <th>SD</th>
                  <th>2.5%</th>
                  <th>97.5%</th>
                </tr>
              </thead>
              <tbody>
                {mcmc运行.posterior.map((p, i) => (
                  <tr key={p.name}>
                    <td>{p.name}</td>
                    <td className="num">{数值(p.mean, 3)}</td>
                    <td className="num">{数值(p.sd, 3)}</td>
                    <td className="num">{数值(p.q025, 3)}</td>
                    <td className="num">{数值(p.q975, 3)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="hint-line">
            Acceptance {mcmc运行.acceptance.map((x) => 百分比(x)).join(', ')}; R-hat {mcmc运行.rhat.map((x) => 数值(x, 3)).join(', ')}; ESS {mcmc运行.ess.map((x) => 数值(x, 0)).join(', ')}.
          </p>
          {mcmc运行.warnings.map((w) => <p key={w} className="field-note">• {w}</p>)}
          <p className="hint-line">
            The engine requires a researcher-supplied log posterior. No empirical data, likelihood, or prior is built in, and these draws are not a real-world posterior.
          </p>
        </section>
      )}

      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>7c · Calibration to researcher-supplied targets</h2>
            <p>Targets must come from empirical sources the researcher supplies. The module does not generate targets, and calibration is not causal identification.</p>
          </div>
        </div>
        <div className="inline-controls">
          <label className="inline-field">
            <span>Actor to calibrate</span>
            <select value={校准行为体id} onChange={(e) => set校准行为体id(e.target.value)}>
              {(场景.行为体 || []).map((a) => <option key={a.id} value={a.id}>{a.名称}</option>)}
            </select>
          </label>
          <label className="inline-field">
            <span>Target final tension</span>
            <input className="input input-num" type="number" value={校准目标紧张度} onChange={(e) => set校准目标紧张度(e.target.value)} placeholder="empirical" />
          </label>
          <label className="inline-field">
            <span>Target escalation frequency</span>
            <input className="input input-num" type="number" min="0" max="1" step="0.01" value={校准目标升级频率} onChange={(e) => set校准目标升级频率(e.target.value)} placeholder="0–1" />
          </label>
          <label className="inline-field">
            <span>Budget (candidates)</span>
            <input className="input input-num" type="number" min="20" max="500" value={校准预算} onChange={(e) => set校准预算(e.target.value)} />
          </label>
          <label className="inline-field">
            <span>Simulations per candidate</span>
            <input className="input input-num" type="number" min="10" max="200" value={校准次数} onChange={(e) => set校准次数(e.target.value)} />
          </label>
          <button type="button" className="btn btn-primary" disabled={运行中} onClick={运行校准UI}>Run calibration</button>
        </div>
        <p className="hint-line">
          Parameters calibrated: the selected actor's resolve and risk tolerance, bounded [0,1]; other parameters stay at scenario values. Targets are point values with 10% relative tolerance. This is a search for model-internal target matching, not an empirical posterior.
        </p>
        {校准结果 && 校准结果.ok && (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Parameter</th>
                    <th>Best value</th>
                    <th>Target</th>
                    <th>Model metric</th>
                    <th>Relative error</th>
                    <th>Within tolerance</th>
                  </tr>
                </thead>
                <tbody>
                  {校准结果.best.values.map((v) => (
                    <tr key={v.key}>
                      <td>{v.key}</td>
                      <td className="num">{数值(v.value, 3)}</td>
                      <td colSpan={4} />
                    </tr>
                  ))}
                  {校准结果.best.residuals.map((r) => (
                    <tr key={r.name}>
                      <td>↳ {r.name}</td>
                      <td />
                      <td className="num">{数值(r.target, 3)}</td>
                      <td className="num">{数值(r.simulated, 3)}</td>
                      <td className="num">{数值(r.relative_error, 3)}</td>
                      <td>{r.within_tolerance ? 'yes' : 'no'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="hint-line">
              Loss {数值(校准结果.best.loss, 4)}; evaluations {校准结果.usedEvaluations}/{校准结果.budget}; method {校准结果.method}. {校准结果.warnings.join(' ')}
            </p>
          </>
        )}
        {校准结果 && !校准结果.ok && (
          <p className="field-note neg-text">{(校准结果.errors || []).join('; ')}</p>
        )}
      </section>

      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>8 · Export</h2>
            <p>Export the current design and results for audit.</p>
          </div>
        </div>
        <div className="inline-controls">
          <button type="button" className="btn btn-ghost" onClick={导出JSON}>Uncertainty report JSON</button>
        </div>
        <p className="hint-line">
          The legacy Robustness page remains available as a historical view; this page is the explicit sampling-design and uncertainty interface.
        </p>
      </section>
    </div>
  );
}

import React, { useEffect, useMemo, useState } from 'react';
import { 行动库 } from '../decision/actionSpace.js';
import { 行动英, 结局英, 变量英 } from '../i18n/en.js';
import { 触发下载 } from '../logic/exportRecord.js';
import {
  运行基准,
  运行分支,
  运行配对实验,
  比较运行,
  验证干预,
  从基准读取原值,
  序列化干预,
  序列化比较,
  序列化配对,
  生成比较Markdown,
  生成配对Markdown,
} from '../counterfactual/index.js';

const 类型标签 = {
  ACTION: 'Action intervention',
  DYNAMIC_STATE: 'Dynamic state intervention',
  INITIAL_PARAMETER: 'Initial parameter intervention',
  INFORMATION: 'Information intervention',
  RULE: 'Rule intervention',
};

const 类型选项 = [
  ['ACTION', 'Action (force an action)'],
  ['DYNAMIC_STATE', 'Dynamic state (trust, belief, stance, tension)'],
  ['INITIAL_PARAMETER', 'Initial parameter (before the run)'],
  ['INFORMATION', 'Information structure'],
  ['RULE', 'Decision / update rule parameter'],
];

const 变量表 = {
  ACTION: ['行动'],
  DYNAMIC_STATE: ['信任', '立场值', '累计效用', '紧张度', '信念矩阵.alpha', '信念矩阵.beta'],
  INITIAL_PARAMETER: ['决心', '风险容忍', '初始信任', '能力', '立场', '温度', '学习率', '初始紧张度', '初始合作度', '最大回合'],
  INFORMATION: ['信息模式'],
  RULE: ['温度', '学习率'],
};

const 需要行为体的变量 = new Set([
  '行动', '决心', '风险容忍', '初始信任', '能力', '立场',
  '信任', '立场值', '累计效用', '信念矩阵.alpha', '信念矩阵.beta',
]);

function 默认值(类型) {
  if (类型 === 'ACTION') return 'concede';
  if (类型 === 'INFORMATION') return '能力不完全信息';
  if (类型 === 'DYNAMIC_STATE') return '0.8';
  return '0.5';
}

function 默认变量(类型) {
  if (类型 === 'ACTION') return '行动';
  if (类型 === 'DYNAMIC_STATE') return '信任';
  if (类型 === 'INFORMATION') return '信息模式';
  if (类型 === 'RULE') return '温度';
  return '决心';
}

function 数值文本(value, digits = 3) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return 'n/a';
  return Number(value).toFixed(digits);
}

export default function CounterfactualPanel({
  场景,
  种子,
  已存结果 = null,
  on结果,
  onToast,
}) {
  const 初 = 已存结果 && typeof 已存结果 === 'object' ? 已存结果 : {};
  const 初干预 = 初.干预 && Array.isArray(初.干预.changes) ? 初.干预 : null;
  const 初变更 = 初干预?.changes?.[0] || null;
  const [随机流, set随机流] = useState(初.随机流 || 'single_shared');
  const [类型, set类型] = useState(初.类型 || 初干预?.intervention_type || 'ACTION');
  const [回合, set回合] = useState(初干预?.intervention_round || 4);
  const [行为体id, set行为体id] = useState(
    初变更?.target?.actor_id || 场景.行为体?.[0]?.id || '',
  );
  const [对手id, set对手id] = useState(
    初变更?.target?.opponent_id || 场景.行为体?.[1]?.id || '',
  );
  const [变量, set变量] = useState(初变更?.target?.variable || '行动');
  const [新值, set新值] = useState(
    初变更?.modified_value !== undefined ? String(初变更.modified_value) : 'concede',
  );
  const [持续, set持续] = useState(初干预?.intervention_duration || 1);
  const [模式, set模式] = useState(初干预?.intervention_mode || 'one_shot');
  const [理论说明, set理论说明] = useState(初.理论说明 || '');
  const [配对次数, set配对次数] = useState(20);
  const [基准, set基准] = useState(初.基准 || null);
  const [分支, set分支] = useState(初.分支 || null);
  const [比较, set比较] = useState(初.比较 || null);
  const [配对, set配对] = useState(初.配对 || null);
  const [错误, set错误] = useState(初.错误 || null);
  const [运行中, set运行中] = useState(false);

  const 种子数 = Number(种子);
  const 有效种子 = Number.isFinite(种子数) ? 种子数 : 20261030;
  const 行为体列表 = 场景.行为体 || [];
  const 对手列表 = 行为体列表.filter((a) => a.id !== 行为体id);
  const 可用行动 = useMemo(() => {
    const keys = Array.isArray(场景.行动集) && 场景.行动集.length
      ? 场景.行动集
      : 行动库.map((a) => a.key);
    return 行动库.filter((a) => keys.includes(a.key));
  }, [场景]);

  const 当前变量选项 = 变量表[类型] || [];
  const 使用行为体 = 需要行为体的变量.has(变量);

  const 切换类型 = (下一个) => {
    set类型(下一个);
    const v = 默认变量(下一个);
    set变量(v);
    set新值(默认值(下一个));
    set模式(下一个 === 'DYNAMIC_STATE' || 下一个 === 'ACTION' ? 'one_shot' : 'sustained');
    set持续(1);
    set错误(null);
    set分支(null);
    set比较(null);
    set配对(null);
  };

  const 切换变量 = (下一个) => {
    set变量(下一个);
    if (下一个 === '行动') set新值('concede');
    else if (下一个 === '信息模式') set新值('能力不完全信息');
    else if (下一个 === '最大回合') set新值('10');
    else set新值('0.5');
    set错误(null);
  };

  const 目标对象 = useMemo(() => {
    const 目标 = {
      actor_id: 使用行为体 ? 行为体id : null,
      variable: 变量,
    };
    if (变量 === '信念矩阵.alpha' || 变量 === '信念矩阵.beta') {
      目标.opponent_id = 对手id;
    }
    return 目标;
  }, [使用行为体, 行为体id, 变量, 对手id]);

  const 当前原值 = useMemo(() => {
    if (!基准) return null;
    const 结果 = 从基准读取原值(
      基准,
      { 目标: 目标对象, _回合: Number(回合) || 1 },
      类型,
    );
    return 结果.ok ? 结果.原值 : null;
  }, [基准, 目标对象, 回合, 类型]);

  const 构建干预 = () => {
    const 修改值 = 变量 === '行动' || 变量 === '信息模式'
      ? String(新值)
      : Number(新值);
    return {
      intervention_type: 类型,
      intervention_round: 类型 === 'INITIAL_PARAMETER' ? 1 : Math.max(1, Number(回合) || 1),
      intervention_mode: 类型 === 'INITIAL_PARAMETER' ? 'one_shot' : 模式,
      intervention_duration: 类型 === 'INITIAL_PARAMETER' || String(持续).trim() === ''
        ? null
        : Math.max(1, Number(持续) || 1),
      changes: [{ target: 目标对象, modified_value: 修改值 }],
      theoretical_justification: 理论说明,
    };
  };

  // 把面板结果提升到研究工作区，供 Research Bundle、自动保存和导入恢复使用。
  useEffect(() => {
    on结果?.({
      随机流,
      类型,
      理论说明,
      干预: 基准 ? 构建干预() : null,
      基准,
      分支,
      比较,
      配对,
      错误: 错误 || '',
    });
  }, [随机流, 类型, 理论说明, 基准, 分支, 比较, 配对, 错误, 回合, 行为体id, 对手id, 变量, 新值, 持续, 模式, on结果]);

  const 运行基准UI = () => {
    set错误(null);
    try {
      const b = 运行基准(场景, {
        种子: 有效种子,
        随机流模式: 随机流,
      });
      set基准(b);
      set分支(null);
      set比较(null);
      set配对(null);
      onToast?.('Baseline run created with full state snapshots');
    } catch (e) {
      set错误(e?.message || 'Baseline failed');
    }
  };

  const 运行分支UI = () => {
    if (!基准) {
      set错误('Run a baseline first');
      return;
    }
    set错误(null);
    const 结果 = 运行分支(场景, 基准, 构建干预(), { 随机流模式: 随机流 });
    set分支(结果);
    set比较(结果.record ? 比较运行(基准, 结果) : null);
    set配对(null);
    if (!结果.comparable) set错误((结果.errors || []).join('; ') || 'Branch blocked');
    else onToast?.('Branch run created; compare the model-internal paths');
  };

  const 运行配对UI = () => {
    if (!String(理论说明).trim()) {
      set错误('Fill the theoretical justification before running a paired experiment');
      return;
    }
    set错误(null);
    set运行中(true);
    setTimeout(() => {
      try {
        const p = 运行配对实验(场景, 构建干预(), {
          次数: Math.max(2, Math.min(200, Number(配对次数) || 20)),
          种子: 有效种子,
          随机流模式: 随机流,
        });
        set配对(p);
        if (p.示例) {
          set基准(p.示例.基线);
          set分支(p.示例.分支);
          set比较(p.示例.比较);
        }
        onToast?.(`Paired experiment completed: ${p.汇总.可比较数}/${p.汇总.配对数} comparable`);
      } catch (e) {
        set错误(e?.message || 'Paired experiment failed');
      } finally {
        set运行中(false);
      }
    }, 30);
  };

  const 导出干预 = () => {
    if (!基准) {
      set错误('Run a baseline first; the intervention must reference a baseline run');
      return;
    }
    const 验证 = 验证干预(构建干预(), { 场景, 基准 });
    if (!验证.ok) {
      set错误(验证.errors.join('; '));
      return;
    }
    const 文档 = 序列化干预(验证.intervention);
    if (触发下载(
      `CrisisTrace-intervention-${场景.shortName || 场景.id}-${种子}.json`,
      退出JSON(文档),
      'application/json;charset=utf-8',
    )) onToast?.('Intervention JSON exported');
  };

  const 导出比较 = () => {
    if (!比较) return onToast?.('Run a branch first');
    const 文档 = 序列化比较(比较);
    if (触发下载(
      `CrisisTrace-counterfactual-${场景.shortName || 场景.id}-${种子}.json`,
      退出JSON(文档),
      'application/json;charset=utf-8',
    )) onToast?.('Comparison JSON exported');
  };

  const 导出比较Markdown = () => {
    if (!比较) return onToast?.('Run a branch first');
    if (触发下载(
      `CrisisTrace-counterfactual-${场景.shortName || 场景.id}-${种子}.md`,
      生成比较Markdown(比较, 分支?.intervention),
      'text/markdown;charset=utf-8',
    )) onToast?.('Comparison Markdown exported');
  };

  const 导出配对 = () => {
    if (!配对) return onToast?.('Run a paired experiment first');
    const 文档 = 序列化配对(配对);
    if (触发下载(
      `CrisisTrace-paired-${场景.shortName || 场景.id}-${种子}.json`,
      退出JSON(文档),
      'application/json;charset=utf-8',
    )) onToast?.('Paired experiment JSON exported');
  };

  const 导出配对Markdown = () => {
    if (!配对) return onToast?.('Run a paired experiment first');
    if (触发下载(
      `CrisisTrace-paired-${场景.shortName || 场景.id}-${种子}.md`,
      生成配对Markdown(配对),
      'text/markdown;charset=utf-8',
    )) onToast?.('Paired experiment Markdown exported');
  };

  return (
    <div className="stack">
      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>Counterfactual intervention and paired simulation</h2>
            <p>
              Compare a baseline run with a branch that changes one explicitly specified action, state, parameter, information condition, or rule. The pre-intervention path is checked against the baseline before any difference is reported.
            </p>
          </div>
          <span className="badge badge-dim">Model-internal</span>
        </div>
        <p className="hint-line">
          These are model-conditioned counterfactual differences, not real-world causal effects, historical counterfactual proofs, or statistical causal identification. The software does not choose interventions or write the theoretical justification.
        </p>
        {错误 && <p className="field-note neg-text">{错误}</p>}
      </section>

      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>1 · Baseline</h2>
            <p>Run a baseline with full state snapshots so that the pre-intervention state and original values can be checked.</p>
          </div>
        </div>
        <div className="inline-controls">
          <label className="inline-field">
            <span>Seed</span>
            <input className="input input-seed" value={种子} readOnly />
          </label>
          <label className="inline-field">
            <span>Random stream</span>
            <select value={随机流} onChange={(e) => set随机流(e.target.value)}>
              <option value="single_shared">Single shared stream</option>
              <option value="actor_round">Actor × round streams</option>
            </select>
          </label>
          <button type="button" className="btn btn-primary" onClick={运行基准UI}>
            ▶ Run baseline
          </button>
        </div>
        {基准 && (
          <div className="stat-row">
            <div className="stat">
              <span className="stat-label">Baseline ID</span>
              <strong className="mono">{基准.baseline_run_id.slice(0, 28)}…</strong>
            </div>
            <div className="stat">
              <span className="stat-label">Outcome</span>
              <strong>{结局英(基准.record.结局.标签)}</strong>
            </div>
            <div className="stat">
              <span className="stat-label">Rounds</span>
              <strong>{基准.record.回合.length}</strong>
            </div>
            <div className="stat">
              <span className="stat-label">Final / peak tension</span>
              <strong>{基准.record.结局.最终紧张度} / {基准.record.结局.峰值紧张度}</strong>
            </div>
            <div className="stat">
              <span className="stat-label">State snapshots</span>
              <strong>{基准.state_snapshots.length}</strong>
            </div>
          </div>
        )}
      </section>

      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>2 · Intervention</h2>
            <p>The intervention is a researcher-set condition. The theoretical justification is required and is never generated by the software.</p>
          </div>
        </div>
        <div className="inline-controls">
          <label className="inline-field">
            <span>Type</span>
            <select value={类型} onChange={(e) => 切换类型(e.target.value)}>
              {类型选项.map(([值, 标签]) => <option key={值} value={值}>{标签}</option>)}
            </select>
          </label>
          {类型 !== 'INITIAL_PARAMETER' && (
            <label className="inline-field">
              <span>Round</span>
              <input
                className="input input-num"
                type="number"
                min="1"
                max="30"
                value={回合}
                onChange={(e) => set回合(e.target.value)}
              />
            </label>
          )}
          {使用行为体 && (
            <label className="inline-field">
              <span>Actor</span>
              <select value={行为体id} onChange={(e) => set行为体id(e.target.value)}>
                {行为体列表.map((a) => <option key={a.id} value={a.id}>{a.名称}</option>)}
              </select>
            </label>
          )}
          <label className="inline-field">
            <span>Variable</span>
            <select value={变量} onChange={(e) => 切换变量(e.target.value)}>
              {当前变量选项.map((v) => <option key={v} value={v}>{变量英(v)}</option>)}
            </select>
          </label>
          {(变量 === '信念矩阵.alpha' || 变量 === '信念矩阵.beta') && (
            <label className="inline-field">
              <span>Opponent</span>
              <select value={对手id} onChange={(e) => set对手id(e.target.value)}>
                {对手列表.map((a) => <option key={a.id} value={a.id}>{a.名称}</option>)}
              </select>
            </label>
          )}
          <label className="inline-field">
            <span>Modified value</span>
            {变量 === '行动' ? (
              <select value={新值} onChange={(e) => set新值(e.target.value)}>
                {可用行动.map((a) => <option key={a.key} value={a.key}>{行动英(a.key)}</option>)}
              </select>
            ) : 变量 === '信息模式' ? (
              <select value={新值} onChange={(e) => set新值(e.target.value)}>
                <option value="完全信息">Complete information</option>
                <option value="能力不完全信息">Capability incomplete information</option>
              </select>
            ) : (
              <input
                className="input input-num"
                type="number"
                step="0.01"
                value={新值}
                onChange={(e) => set新值(e.target.value)}
              />
            )}
          </label>
          {类型 !== 'INITIAL_PARAMETER' && (
            <>
              <label className="inline-field">
                <span>Mode</span>
                <select value={模式} onChange={(e) => set模式(e.target.value)}>
                  <option value="one_shot">One-shot</option>
                  <option value="sustained">Sustained</option>
                </select>
              </label>
              <label className="inline-field">
                <span>Duration (rounds)</span>
                <input
                  className="input input-num"
                  type="number"
                  min="1"
                  max="30"
                  value={持续}
                  onChange={(e) => set持续(e.target.value)}
                />
              </label>
            </>
          )}
        </div>
        <label className="inline-field" style={{ marginTop: 12 }}>
          <span>Theoretical justification (required, researcher-authored)</span>
          <textarea
            className="input"
            rows={2}
            value={理论说明}
            onChange={(e) => set理论说明(e.target.value)}
            placeholder="Why should this intervention be interpreted as a meaningful counterfactual condition?"
          />
        </label>
        <p className="hint-line">
          Baseline original value at this point: <strong>{当前原值 === null ? 'run baseline to derive' : String(当前原值)}</strong>.
          The run will reject the intervention if a supplied original value does not match the baseline.
        </p>
        <div className="inline-controls" style={{ marginTop: 12 }}>
          <button type="button" className="btn btn-primary" onClick={运行分支UI}>▶ Run branch</button>
          <button type="button" className="btn btn-ghost" onClick={运行配对UI}>Run paired experiment</button>
          <label className="inline-field">
            <span>Paired replications</span>
            <input
              className="input input-num"
              type="number"
              min="2"
              max="200"
              value={配对次数}
              onChange={(e) => set配对次数(e.target.value)}
            />
          </label>
        </div>
      </section>

      {比较 && (
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>3 · Comparison</h2>
              <p>{比较.说明}</p>
            </div>
            <span className={`badge ${比较.comparable ? 'badge-ok' : 'badge-warn'}`}>
              {比较.comparable ? 'comparable' : 'blocked'}
            </span>
          </div>
          {!比较.comparable ? (
            <>
              <p className="field-note neg-text">{比较.status}</p>
              {比较.警告.map((w) => <p key={w} className="field-note">• {w}</p>)}
            </>
          ) : (
            <>
              <div className="stat-row">
                <div className="stat">
                  <span className="stat-label">Prefix check</span>
                  <strong>{比较.前缀校验?.一致 ? 'matched' : 'mismatch'}</strong>
                  <em className="field-note">{比较.前缀校验?.比较回合数 ?? 0} rounds</em>
                </div>
                <div className="stat">
                  <span className="stat-label">Final tension Δ</span>
                  <strong>{数值文本(比较.指标.最终紧张度.差值)}</strong>
                  <em className="field-note">{比较.指标.最终紧张度.基线} → {比较.指标.最终紧张度.分支}</em>
                </div>
                <div className="stat">
                  <span className="stat-label">Peak tension Δ</span>
                  <strong>{数值文本(比较.指标.峰值紧张度.差值)}</strong>
                  <em className="field-note">{比较.指标.峰值紧张度.基线} → {比较.指标.峰值紧张度.分支}</em>
                </div>
                <div className="stat">
                  <span className="stat-label">Outcome</span>
                  <strong>{结局英(比较.指标.结局类型.基线)} → {结局英(比较.指标.结局类型.分支)}</strong>
                  <em className="field-note">{比较.指标.结局类型.是否变化 ? 'changed' : 'unchanged'}</em>
                </div>
                <div className="stat">
                  <span className="stat-label">Action difference</span>
                  <strong>{比较.指标.行动差异.差异数} / {比较.指标.行动差异.总决策数}</strong>
                  <em className="field-note">{数值文本(比较.指标.行动差异.差异比例 * 100, 1)}%</em>
                </div>
              </div>

              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Round</th>
                      <th>Baseline tension</th>
                      <th>Branch tension</th>
                      <th>Δ</th>
                      <th>Action differences</th>
                    </tr>
                  </thead>
                  <tbody>
                    {比较.轨迹.map((r) => (
                      <tr key={r.回合}>
                        <td>{r.回合}</td>
                        <td className="num">{r.基线紧张度}</td>
                        <td className="num">{r.分支紧张度}</td>
                        <td className={`num strong ${r.紧张度差 > 0 ? 'neg-text' : r.紧张度差 < 0 ? 'pos-text' : ''}`}>
                          {r.紧张度差 > 0 ? '+' : ''}{r.紧张度差.toFixed(2)}
                        </td>
                        <td>{r.动作差异.length ? r.动作差异.map((d) => `${d.行为体id}: ${行动英(d.基线)} → ${行动英(d.分支)}`).join('; ') : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {比较.首个分歧 && (
                <p className="hint-line">
                  First divergence: round {比较.首个分歧.回合} ({比较.首个分歧.类型.join(', ')}). This is a model-internal computational difference, not a demonstrated real-world causal mechanism.
                </p>
              )}
              {比较.警告.map((w) => <p key={w} className="field-note">• {w}</p>)}
              <p className="hint-line">
                All differences are model-conditioned. They do not identify real-world causal effects and do not validate a theory.
              </p>
            </>
          )}
        </section>
      )}

      {配对 && (
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>4 · Paired experiment</h2>
              <p>
                {配对.次数} replications; base seed {配对.种子}; stride {配对.种子步长}; stream {配对.随机流模式}.
                Comparable {配对.汇总.可比较数} / {配对.汇总.配对数}.
              </p>
            </div>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Paired difference</th>
                  <th>n</th>
                  <th>Mean</th>
                  <th>Median</th>
                  <th>SD</th>
                  <th>95% normal interval</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(配对.汇总.差值统计).map(([标签, s]) => (
                  <tr key={标签}>
                    <td>{标签}</td>
                    <td className="num">{s.n}</td>
                    <td className="num">{数值文本(s.mean)}</td>
                    <td className="num">{数值文本(s.median)}</td>
                    <td className="num">{数值文本(s.sd)}</td>
                    <td className="num">
                      {s.ci95 ? `[${数值文本(s.ci95.下限)}, ${数值文本(s.ci95.上限)}]` : 'n/a'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="hint-line">{配对.汇总.区间说明}</p>
          <p className="hint-line">
            Paired correlation (final tension): {数值文本(配对.汇总.随机性控制.配对相关性.r)} (n={配对.汇总.随机性控制.配对相关性.n}). {配对.汇总.随机性控制.说明}
          </p>
          {配对.警告.map((w) => <p key={w} className="field-note">• {w}</p>)}
        </section>
      )}

      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>5 · Export</h2>
            <p>Export the intervention, comparison, and paired summary for audit. The full baseline and branch records remain in memory.</p>
          </div>
        </div>
        <div className="inline-controls">
          <button type="button" className="btn btn-ghost" onClick={导出干预}>Intervention JSON</button>
          <button type="button" className="btn btn-ghost" disabled={!比较} onClick={导出比较}>Comparison JSON</button>
          <button type="button" className="btn btn-ghost" disabled={!比较} onClick={导出比较Markdown}>Comparison Markdown</button>
          <button type="button" className="btn btn-ghost" disabled={!配对} onClick={导出配对}>Paired JSON</button>
          <button type="button" className="btn btn-ghost" disabled={!配对} onClick={导出配对Markdown}>Paired Markdown</button>
        </div>
        <p className="hint-line">
          Counterfactual results are published to the workspace and included in the autosaved Research Bundle. Download the artifacts as well if you need a standalone record.
        </p>
      </section>
    </div>
  );
}

function 退出JSON(对象) {
  return JSON.stringify(对象, null, 2);
}

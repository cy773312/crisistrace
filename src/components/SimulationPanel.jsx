import React, { useEffect, useMemo, useState } from 'react';
import { TensionChart, ActorAggressionChart, BeliefChart, UtilityBars, 结局配色 } from './Charts.jsx';
import { 行动库 } from '../logic/agentModel.js';
import { 行动英, 结局英, 英文行动类别, 角色英, 互动英, 目标英, 权重来源英, 英文效用项, 英文决策理由 } from '../i18n/en.js';
import { 信息模式 } from '../information/structure.js';
import { 信念更新模式 } from '../beliefs/betaBelief.js';
import { 信任更新模式 } from '../beliefs/trust.js';
import NumberField from './NumberField.jsx';
import ReadingHint from './ReadingHint.jsx';
import {
  AI配置可用,
  构建声明提示,
  生成行为体声明,
} from '../logic/llmClient.js';

function 百分比(x) {
  return `${Math.round((Number(x) || 0) * 100)}%`;
}

// 兼容旧导出/旧会话：早期记录没有“权重”字段，回退到基准权重。
const 默认效用权重 = { 利益: 1, 安全: 0.9, 信誉: 0.55, 合作: 0.75, 成本: 1.05, 升级: 0.9 };

function 紧张度色调(v) {
  if (v >= 80) return 'var(--red)';
  if (v >= 60) return 'var(--orange)';
  if (v >= 40) return 'var(--accent)';
  return 'var(--cyan)';
}

export default function SimulationPanel({
  场景,
  记录,
  反事实基线,
  种子,
  set种子,
  on运行,
  on更新,
  on生成机制,
  on前往机制,
  on反事实,
  on恢复基线,
  aiConfig,
}) {
  const [选中回合, set选中回合] = useState(null);
  const [声明, set声明] = useState({});

  useEffect(() => {
    if (记录?.回合?.length) {
      set选中回合(记录.干预?.回合 || 记录.回合[记录.回合.length - 1].回合);
    } else {
      set选中回合(null);
    }
    set声明({});
  }, [记录]);

  const 当前 = useMemo(() => {
    if (!记录) return null;
    return 记录.回合.find((t) => t.回合 === 选中回合) || 记录.回合[记录.回合.length - 1];
  }, [记录, 选中回合]);

  const 故事 = useMemo(() => {
    if (!记录?.回合?.length) return null;
    const 峰值回合 = 记录.回合.reduce(
      (a, b) => (b.紧张度 > a.紧张度 ? b : a),
      记录.回合[0],
    );
    const 转折回合 =
      记录.回合.find((t) => t.回合 === 记录.结局.转折回合) || 记录.回合[0];
    const 主导 = [...峰值回合.动作].sort((a, b) => b.攻击性 - a.攻击性)[0];
    const 主导最优 = [...(主导.候选效用 || [])].sort((a, b) => b.效用 - a.效用)[0];
    const 主导非最优 = Boolean(主导最优 && 主导最优.行动 !== 主导.行动);
    const 动作摘要 = 峰值回合.动作
      .slice(0, 3)
      .map((m) => `${m.简称 || m.名称} · ${行动英(m.行动)}`)
      .join(' / ');
    return { 峰值回合, 转折回合, 主导, 主导最优, 主导非最优, 动作摘要 };
  }, [记录]);

  const 干预行为体 = 记录?.干预
    ? (记录.初始状态 || []).find((a) => a.id === 记录.干预.行为体id)?.名称 ||
      记录.干预.行为体id
    : '';

  const 对比 = useMemo(() => {
    if (!反事实基线 || !记录) return null;
    const 基线 = 反事实基线.结局;
    const 当前 = 记录.结局;
    return {
      结局变化: `${结局英(基线.标签)} → ${结局英(当前.标签)}`,
      最终变化: 当前.最终紧张度 - 基线.最终紧张度,
      峰值变化: 当前.峰值紧张度 - 基线.峰值紧张度,
    };
  }, [反事实基线, 记录]);

  const 参数 = 场景.parameters || {};
  const 更新参数 = (k, v) =>
    on更新({ ...场景, parameters: { ...参数, [k]: Number(v) } });
  const 更新文本参数 = (k, v) =>
    on更新({ ...场景, parameters: { ...参数, [k]: v } });

  const 生成声明 = async (动作, 回合) => {
    const key = `${回合.回合}-${动作.行为体id}`;
    const actor = (场景.行为体 || []).find((a) => a.id === 动作.行为体id) || {
      名称: 动作.名称,
      角色: 动作.角色,
      利益: [],
    };
    const 基础行动 = 行动库.find((a) => a.key === 动作.行动);
    const 别名 = 场景.行动别名?.[动作.行动];
    const action = 基础行动 && 别名
      ? { ...基础行动, label: 别名.标签 || 基础行动.label, 说明: 别名.说明 || 基础行动.说明 }
      : 基础行动;
    const 提示 = 构建声明提示({
      场景,
      行为体: actor,
      行动: action,
      理由: 动作.理由,
      紧张度: 回合.紧张度,
      回合: 回合.回合,
    });
    set声明((s) => ({ ...s, [key]: { loading: true } }));
    const r = await 生成行为体声明(aiConfig, 提示);
    set声明((s) => ({ ...s, [key]: { loading: false, ...r } }));
  };

  return (
    <div className="stack">
      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>Run simulation</h2>
            <p>
              Simulation is turn-based: all actors decide simultaneously from the previous round’s observations; tension, hostility beliefs, and trust are then updated.
            </p>
          </div>
          <div className="row gap-sm">
            <input
              className="input input-seed"
              value={种子}
              onChange={(e) => set种子(e.target.value)}
              aria-label="Random seed"
              title="The same seed reproduces the same trajectory"
            />
            <button type="button" className="btn btn-primary" onClick={() => on运行(种子)}>
              ▶ Run simulation
            </button>
          </div>
        </div>

        <details className="advanced">
          <summary>Advanced parameters (changing them requires a rerun)</summary>
          <div className="form-grid form-grid-3">
            <label className="field">
              <span>Maximum rounds</span>
              <NumberField
                value={参数.最大回合 ?? 10}
                min={3}
                max={30}
                step={1}
                ariaLabel="Maximum rounds"
                onCommit={(v) => 更新参数('最大回合', v)}
              />
            </label>
            <label className="field">
              <span>Decision temperature τ (higher = more random)</span>
              <NumberField
                value={参数.温度 ?? 0.3}
                min={0.05}
                max={1.5}
                step={0.01}
                ariaLabel="Decision temperature"
                onCommit={(v) => 更新参数('温度', v)}
              />
            </label>
            <label className="field">
              <span>Belief / trust learning rate</span>
              <NumberField
                value={参数.学习率 ?? 0.12}
                min={0}
                max={0.5}
                step={0.01}
                ariaLabel="Learning rate"
                onCommit={(v) => 更新参数('学习率', v)}
              />
            </label>
          </div>
          <div className="form-grid form-grid-3">
            <label className="field">
              <span>Information mode</span>
              <select
                value={参数.信息模式 ?? 信息模式.完全信息}
                onChange={(e) => 更新文本参数('信息模式', e.target.value)}
                aria-label="Information mode"
              >
                <option value={信息模式.完全信息}>Complete information (capability visible)</option>
                <option value={信息模式.能力不完全信息}>Capability-incomplete information (estimate 0.5)</option>
              </select>
            </label>
            <label className="field">
              <span>Belief update</span>
              <select
                value={参数.信念更新模式 ?? 信念更新模式.分数伪计数}
                onChange={(e) => 更新文本参数('信念更新模式', e.target.value)}
                aria-label="Belief update mode"
              >
                <option value={信念更新模式.分数伪计数}>Fractional pseudo-count (default)</option>
                <option value={信念更新模式.严格伯努利}>Strict Bernoulli (binarized)</option>
              </select>
            </label>
            <label className="field">
              <span>Trust mode</span>
              <select
                value={参数.信任模式 ?? 信任更新模式.标量}
                onChange={(e) => 更新文本参数('信任模式', e.target.value)}
                aria-label="Trust mode"
              >
                <option value={信任更新模式.标量}>Scalar (default)</option>
                <option value={信任更新模式.dyad}>Dyad (per opponent)</option>
              </select>
            </label>
          </div>
          <p className="hint-line">
            The random seed determines the sampling sequence; the same scenario, parameters, and seed produce an identical trajectory. Information, belief, and trust modes change modeling assumptions, not randomness.
          </p>
        </details>

        <ReadingHint title="Check it live">
          Rerun with the same seed for an identical trajectory; change the temperature to 0.2 and rerun to see probabilities and outcomes change; open any decision card to verify that the six utility terms sum to the total utility.
        </ReadingHint>
      </section>

      {!记录 ? (
        <section className="panel empty-state">
          <div className="empty-mark">▶</div>
          <h3>No simulation yet</h3>
          <p>
            After running, you will see turn-by-turn actions, tension trajectories, utility decompositions for each decision, and a log that can be turned into candidate mechanism chains.
          </p>
          <button type="button" className="btn btn-primary" onClick={() => on运行(种子)}>
            Run the first simulation
          </button>
        </section>
      ) : (
        <>
          <section className="panel">
            <div className="panel-head">
              <div>
                <h2>Simulation results</h2>
                <p>
                  Record ID: <code>{记录.记录id}</code> · Seed: <code>{记录.种子}</code>
                </p>
              </div>
              <div className="row gap-sm">
                <button type="button" className="btn btn-ghost btn-sm" onClick={on生成机制}>
                  Extract candidate mechanism chain
                </button>
                <button type="button" className="btn btn-primary btn-sm" onClick={on前往机制}>
                  Go to mechanism chain →
                </button>
              </div>
            </div>

            {记录.干预 && (
              <div className="counterfactual-banner">
                <div>
                  <strong>Counterfactual trajectory</strong>
                  <span>
                    Researcher override: round {记录.干预.回合} · {干预行为体}“{行动英(记录.干预.行动)}”
                  </span>
                </div>
                {反事实基线 && (
                  <button type="button" className="btn btn-ghost btn-sm" onClick={on恢复基线}>
                    Restore baseline
                  </button>
                )}
              </div>
            )}

            <div className="stat-row">
              <div className="stat">
                <span className="stat-label">Outcome</span>
                <strong style={{ color: 结局配色[记录.结局.标签] || 'var(--text)' }}>
                  {结局英(记录.结局.标签)}
                </strong>
              </div>
              <div className="stat">
                <span className="stat-label">Final tension</span>
                <strong style={{ color: 紧张度色调(记录.结局.最终紧张度) }}>
                  {记录.结局.最终紧张度}
                </strong>
              </div>
              <div className="stat">
                <span className="stat-label">Peak tension</span>
                <strong>{记录.结局.峰值紧张度}</strong>
              </div>
              <div className="stat">
                <span className="stat-label">Turning point</span>
                <strong>Round {记录.结局.转折回合}</strong>
              </div>
              <div className="stat">
                <span className="stat-label">Rounds</span>
                <strong>{记录.回合.length}</strong>
              </div>
            </div>

            {对比 && (
              <div className="counterfactual-compare">
                <div>
                  <span>Baseline → counterfactual</span>
                  <strong>{对比.结局变化}</strong>
                </div>
                <div>
                  <span>Final tension change</span>
                  <strong className={对比.最终变化 >= 0 ? 'neg-text' : 'pos-text'}>
                    {对比.最终变化 >= 0 ? '+' : ''}
                    {对比.最终变化.toFixed(2)}
                  </strong>
                </div>
                <div>
                  <span>Peak change</span>
                  <strong className={对比.峰值变化 >= 0 ? 'neg-text' : 'pos-text'}>
                    {对比.峰值变化 >= 0 ? '+' : ''}
                    {对比.峰值变化.toFixed(2)}
                  </strong>
                </div>
              </div>
            )}

            <p className="outcome-note">
              Under the current parameters, this outcome is one possible trajectory, useful for comparing conditions and mechanisms.
            </p>

            {故事 && (
              <div className="story-card">
                <div className="story-head">
                  <strong>What happened in this trajectory</strong>
                  <span className="badge badge-dim">Auto summary · researcher review required</span>
                </div>
                <p className="story-lead">
                  Tension rose from <b>{记录.结局.初始紧张度}</b> to <b>{故事.峰值回合.紧张度}</b> at round {故事.峰值回合.回合}
                  {故事.峰值回合.时间 ? ` (${故事.峰值回合.时间})` : ''}. The largest turning point occurred at round {故事.转折回合.回合}
                  {故事.转折回合.时间 ? ` (${故事.转折回合.时间})` : ''} ({故事.转折回合.紧张度变化 >= 0 ? '+' : ''}{故事.转折回合.紧张度变化}).
                  The trajectory ended in“{结局英(记录.结局.标签)}”.
                </p>
                <div className="story-points">
                  <div>
                    <span>Peak</span>
                    <strong>Round {故事.峰值回合.回合} · {故事.峰值回合.紧张度}</strong>
                    <em>{故事.动作摘要}</em>
                  </div>
                  <div>
                    <span>Turning point</span>
                    <strong>
                      Round {故事.转折回合.回合} · {故事.转折回合.紧张度变化 >= 0 ? '+' : ''}
                      {故事.转折回合.紧张度变化}
                    </strong>
                    <em>{故事.转折回合.互动.map((e) => 互动英(e.类型)).join(' / ') || 'No special events'}</em>
                  </div>
                  <div>
                    <span>Outcome</span>
                    <strong>{结局英(记录.结局.标签)}</strong>
                    <em>Final tension {记录.结局.最终紧张度} · peak {记录.结局.峰值紧张度}</em>
                  </div>
                </div>
                <p className="story-quote">
                  At the peak, {故事.主导.名称} sampled“
                  {行动英(故事.主导.行动)}”with probability {百分比(故事.主导.选择概率)}: {英文决策理由(故事.主导.分解, 故事.主导.感知威胁)}
                </p>
                {故事.主导非最优 && (
                  <p className="story-caveat">
                    The highest-utility action in that round was“{行动英(故事.主导最优.行动)}” (
                    {百分比(故事.主导最优.概率)}); this draw did not select it. This is bounded-rational sampling, not a rule script; the same seed reproduces it, a different seed changes it.
                  </p>
                )}
              </div>
            )}

            <h3 className="chart-title">Tension trajectory</h3>
            <TensionChart turns={记录.回合} />
            <h3 className="chart-title">Action intensity by actor</h3>
            <ActorAggressionChart turns={记录.回合} actors={记录.初始状态} />
            <h3 className="chart-title">Trust and hostility beliefs over time</h3>
            <BeliefChart turns={记录.回合} actors={记录.初始状态} metric="信任" />
            <BeliefChart turns={记录.回合} actors={记录.初始状态} metric="敌意信念" />
          </section>

          <section className="panel">
            <div className="panel-head">
              <div>
                <h2>Turn-by-turn decision log</h2>
                <p>Click any round to inspect each actor’s action, selection probability, and utility decomposition.</p>
              </div>
            </div>

            <ReadingHint title="How to read">
              Start with the curves, then click the peak or turning-point round. Selection probability is the model’s tendency under the current parameters and temperature, not a real-world probability. In the utility decomposition, positive values are benefits and negative values are constraints.
            </ReadingHint>

            {(记录.回合[0]?.时间 || 记录.结局?.时间起点) && (
              <p className="turn-clock">
                Time span: {记录.回合[0]?.时间 || 'T+0'} → {记录.回合[记录.回合.length - 1]?.时间 || '—'}
                <span>{记录.结局?.每回合天数 ?? 场景.每回合天数 ?? 1} days per round</span>
              </p>
            )}

            <div className="turn-strip">
              {记录.回合.map((t) => (
                <button
                  type="button"
                  key={t.回合}
                  className={`turn-chip ${t.回合 === 当前?.回合 ? 'active' : ''} ${记录.干预?.回合 === t.回合 ? 'intervened' : ''}`}
                  onClick={() => set选中回合(t.回合)}
                  aria-pressed={t.回合 === 当前?.回合}
                  aria-label={`Round ${t.回合}${t.时间 ? `, ${t.时间}` : ''}, tension ${t.紧张度}`}
                >
                  <span className="turn-chip-no">T{t.回合}{t.时间 ? ` · ${t.时间.slice(5)}` : ''}</span>
                  <span className="turn-chip-val" style={{ color: 紧张度色调(t.紧张度) }}>
                    {t.紧张度}
                  </span>
                  <span className={`turn-chip-delta ${t.紧张度变化 >= 0 ? 'up' : 'down'}`}>
                    {t.紧张度变化 >= 0 ? '+' : ''}
                    {t.紧张度变化}
                  </span>
                </button>
              ))}
            </div>

            {当前 && (
              <div className="turn-detail">
                <div className="turn-detail-head">
                  <h3>
                    Round {当前.回合}{当前.时间 ? ` · ${当前.时间}` : ''} · tension {当前.紧张度}
                  </h3>
                  <div className="turn-events">
                    {当前.互动.length ? (
                      当前.互动.map((e) => (
                        <span className="chip chip-event" key={互动英(e.类型)} title={互动英(e.类型)}>
                          {互动英(e.类型)}
                        </span>
                      ))
                    ) : (
                      <span className="muted">No special interaction events</span>
                    )}
                  </div>
                </div>

                <div className="decision-grid">
                  {[...当前.动作].sort((a, b) => b.攻击性 - a.攻击性).map((m, 序) => {
                    const key = `${当前.回合}-${m.行为体id}`;
                    const 草稿 = 声明[key];
                    const 候选 = [...m.候选效用].sort((a, b) => b.效用 - a.效用);
                    const 最优 = 候选[0];
                    const 非最优 = Boolean(最优 && 最优.行动 !== m.行动);
                    const 温度 = 记录.参数?.温度 ?? 场景.parameters?.温度 ?? 0.3;
                    const 权重 = m.权重 || 默认效用权重;
                    const 公式 = `U = ${Number(权重.利益).toFixed(2)}·Interest + ${Number(权重.安全).toFixed(2)}·Security + ${Number(权重.信誉).toFixed(2)}·Reputation + ${Number(权重.合作).toFixed(2)}·Cooperation − ${Number(权重.成本).toFixed(2)}·Cost − ${Number(权重.升级).toFixed(2)}·Escalation risk`;
                    return (
                      <article className="decision-card" key={m.行为体id} style={{ '--actor-color': m.颜色 }}>
                        <div className="decision-head">
                          <span className="actor-swatch" />
                          <strong>{m.名称}</strong>
                          {序 === 0 && <span className="badge badge-accent">Round focus</span>}
                          <span className="action-badge">{行动英(m.行动)}</span>
                          {m.干预 && <span className="badge badge-warn">Researcher intervention</span>}
                          <span
                            className="decision-prob"
                            title={m.干预 ? `Researcher override; original sampling probability ${百分比(m.原选择概率)}` : 'Selection probability computed from utility'}
                          >
                            P {百分比(m.选择概率)}
                          </span>
                        </div>
                        <div className="decision-meta">
                          <span>Perceived threat {百分比(m.感知威胁)}</span>
                          <span>Action intensity {m.攻击性.toFixed(2)}</span>
                          <span>Utility {m.效用.toFixed(2)}</span>
                          {m.行动类别 && (
                            <span>
                              Category {英文行动类别[m.行动类别] || m.行动类别} · Target {目标英(m.目标对象)}
                            </span>
                          )}
                          {m.权重来源 && m.权重来源 !== '基础' && (
                            <span>{权重来源英(m.权重来源)}</span>
                          )}
                        </div>
                        <p className="decision-reason">{英文决策理由(m.分解, m.感知威胁)}</p>

                        <div className="decision-cols">
                          <div>
                            <h4 className="mini-title">Utility decomposition</h4>
                            <UtilityBars breakdown={m.分解} />
                          </div>
                          <div>
                            <h4 className="mini-title">Candidate actions</h4>
                            <div className="candidate-list">
                              {候选.map((c) => (
                                <div
                                  key={c.行动}
                                  className={`candidate ${c.行动 === m.行动 ? 'chosen' : ''}`}
                                >
                                  <span>{行动英(c.行动)}</span>
                                  <span className="candidate-u">{c.效用.toFixed(2)}</span>
                                  <span className="candidate-p">{百分比(c.概率)}</span>
                                  {on反事实 && (
                                    <button
                                      type="button"
                                      className="candidate-cf"
                                      title={`Rerun the counterfactual with“${行动英(c.行动)}”`}
                                      aria-label={`${m.名称}, round ${当前.回合}, rerun the counterfactual with“${行动英(c.行动)}”`}
                                      onClick={() =>
                                        on反事实({
                                          回合: 当前.回合,
                                          行为体id: m.行为体id,
                                          行动: c.行动,
                                        })
                                      }
                                    >
                                      ↻
                                    </button>
                                  )}
                                </div>
                              ))}
                            </div>
                            {on反事实 && (
                              <p className="candidate-hint">
                                Click ↻ to lock this action and rerun the counterfactual with the same seed
                              </p>
                            )}
                          </div>
                        </div>

                        <details className="decision-math">
                          <summary>Expand the utility and sampling calculation</summary>
                          <div className="math-body">
                            <p className="math-line">
                              <span>Utility formula</span>
                              <code>{公式}</code>
                            </p>
                            {m.权重 && ['调解者', '盟友'].includes(m.角色) && (
                              <p className="math-note">
                                This actor’s role is“{角色英(m.角色)}”; utility weights are role-adjusted. The values above are the weights actually used.
                              </p>
                            )}
                            <p className="math-line">
                              <span>Substitution for this action</span>
                              <code>
                                {Object.entries(m.分解)
                                  .map(([k, v]) => `${英文效用项[k] || k} ${v >= 0 ? '+' : ''}${v.toFixed(4)}`)
                                  .join('  ')}{' '}
                                = {m.效用 >= 0 ? '+' : ''}
                                {Number(m.效用).toFixed(4)}
                              </code>
                            </p>
                            <p className="math-line">
                              <span>Selection probability</span>
                              <code>
                                P = exp(U/τ) / Σ exp(U/τ), τ = {温度}, this action P ={' '}
                                {百分比(m.选择概率)}
                              </code>
                            </p>
                            <p className="math-note">
                              Utilities are shown to four decimals and sum to the total utility; percentages are rounded and may differ by ±0.1%. Selection probabilities are normalized before rounding.
                            </p>
                            {非最优 ? (
                              <p className="math-note">
                                The highest-utility action“{行动英(最优.行动)}”had probability {百分比(最优.概率)} but was not drawn. Probability sampling allows low-probability actions, which reflects bounded rationality; the same seed reproduces it.
                              </p>
                            ) : (
                              <p className="math-note">
                                This draw selected the highest-utility action; a different seed could still change the choice.
                              </p>
                            )}
                          </div>
                        </details>

                        {AI配置可用(aiConfig) && (
                          <div className="declaration">
                            <button
                              type="button"
                              className="btn btn-ghost btn-xs"
                              disabled={草稿?.loading}
                              onClick={() => 生成声明(m, 当前)}
                            >
                              {草稿?.loading ? 'Generating…' : 'Generate an actor statement with the configured API (optional)'}
                            </button>
                            {草稿?.text && <blockquote>{草稿.text}</blockquote>}
                            {草稿?.error && <p className="error-text">{草稿.error}</p>}
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

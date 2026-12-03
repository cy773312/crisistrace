import React from 'react';
import { 角色英 } from '../i18n/en.js';

const 颜色池 = ['#5B8DEF', '#E0677A', '#E3B45C', '#6FB3A8', '#A78BFA', '#F08C5A', '#7ED0A0'];
const 角色选项 = ['现状维护者', '修正主义者', '盟友', '调解者'];

function 滑杆({ label, 值, onChange, min = 0, max = 1, step = 0.01, 显示 }) {
  return (
    <label className="slider-row">
      <span className="slider-label">{label}</span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={值}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      <span className="slider-value">{显示 ?? Number(值).toFixed(2)}</span>
    </label>
  );
}

export default function ActorPanel({ 场景, on更新, on运行 }) {
  const 行为体 = 场景.行为体 || [];

  const 更新行为体 = (id, patch) => {
    on更新({
      ...场景,
      行为体: 行为体.map((a) => (a.id === id ? { ...a, ...patch } : a)),
    });
  };

  const 新增行为体 = () => {
    const n = 行为体.length + 1;
    on更新({
      ...场景,
      行为体: [
        ...行为体,
        {
          id: `actor-${Date.now()}`,
          名称: `Actor ${n}`,
          简称: `${n}`,
          角色: '现状维护者',
          颜色: 颜色池[n % 颜色池.length],
          能力: 0.6,
          决心: 0.65,
          风险容忍: 0.4,
          初始信任: 0.4,
          立场: 62,
          利益: [
            { 名称: 'Security', 权重: 0.5 },
            { 名称: 'Reputation', 权重: 0.3 },
            { 名称: 'Economy', 权重: 0.2 },
          ],
        },
      ],
    });
  };

  const 删除行为体 = (id) => {
    if (行为体.length <= 2) return;
    on更新({ ...场景, 行为体: 行为体.filter((a) => a.id !== id) });
  };

  return (
    <div className="stack">
      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>Actors and modeling assumptions</h2>
            <p>
              Each actor is a bounded-rational agent: it weighs capability, resolve, risk tolerance, trust in opponents, and current position when choosing among the actions enabled by the scenario.
            </p>
          </div>
          <div className="row gap-sm">
            <button type="button" className="btn btn-ghost btn-sm" onClick={新增行为体}>
              ＋ Add actor
            </button>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => on运行()}>
              ▶ Run with current configuration
            </button>
          </div>
        </div>

        <div className="callout">
          <strong>Parameters are modeling assumptions.</strong>
          Capability, resolve, and risk tolerance are researcher inputs; changing them changes the utility structure of available actions. Changing any parameter clears old simulation results to avoid mixing assumptions; run again with the current configuration.
        </div>

        <div className="actor-grid">
          {行为体.map((a) => (
            <article className="actor-card" key={a.id} style={{ '--actor-color': a.颜色 }}>
              <div className="actor-head">
                <span className="actor-swatch" />
                <input
                  className="input input-inline"
                  value={a.名称}
                  onChange={(e) => 更新行为体(a.id, { 名称: e.target.value })}
                  aria-label="Actor name"
                />
                <button
                  type="button"
                  className="icon-btn"
                  title="Delete actor"
                  aria-label={`Delete actor: ${a.名称 || a.简称}`}
                  disabled={行为体.length <= 2}
                  onClick={() => 删除行为体(a.id)}
                >
                  ×
                </button>
              </div>

              <div className="actor-role-row">
                <select
                  value={a.角色}
                  onChange={(e) => 更新行为体(a.id, { 角色: e.target.value })}
                  aria-label="Role"
                >
                  {角色选项.map((r) => (
                    <option key={r} value={r}>
                      {角色英(r)}
                    </option>
                  ))}
                </select>
                <span className="actor-abbr">{a.简称 || a.名称.slice(0, 1)}</span>
              </div>

              <div className="interests">
                {(a.利益 || []).map((x) => (
                  <span className="chip" key={x.名称}>
                    {x.名称} <em>{Math.round(x.权重 * 100)}%</em>
                  </span>
                ))}
              </div>

              <div className="sliders">
                <滑杆
                  label="Capability"
                  值={a.能力}
                  onChange={(v) => 更新行为体(a.id, { 能力: v })}
                />
                <滑杆
                  label="Resolve"
                  值={a.决心}
                  onChange={(v) => 更新行为体(a.id, { 决心: v })}
                />
                <滑杆
                  label="Risk tolerance"
                  值={a.风险容忍}
                  onChange={(v) => 更新行为体(a.id, { 风险容忍: v })}
                />
                <滑杆
                  label="Initial trust"
                  值={a.初始信任}
                  onChange={(v) => 更新行为体(a.id, { 初始信任: v })}
                />
                <滑杆
                  label="Positional firmness"
                  值={a.立场}
                  min={0}
                  max={100}
                  step={1}
                  显示={`${Math.round(a.立场)}`}
                  onChange={(v) => 更新行为体(a.id, { 立场: v })}
                />
              </div>
            </article>
          ))}
        </div>

        <p className="hint-line">
          Tip: run once with a fixed seed, then change only one parameter and rerun for a single-factor comparison.
        </p>
      </section>
    </div>
  );
}

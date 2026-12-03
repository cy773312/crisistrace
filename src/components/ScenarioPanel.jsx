import React, { useEffect, useRef, useState } from 'react';
import { 场景库, 创建空白场景 } from '../logic/scenarios.js';
import { 行动库 } from '../logic/agentModel.js';
import { 结局配色 } from './Charts.jsx';
import { 行动英, 结局英 } from '../i18n/en.js';

export default function ScenarioPanel({
  场景,
  预设列表 = 场景库,
  on加载,
  on更新设计,
  on运行,
  种子,
  set种子,
  记录,
}) {
  const 更新字段 = (字段, 值) => on更新设计({ ...场景, [字段]: 值 });

  const 当前行动集 =
    Array.isArray(场景.行动集) && 场景.行动集.length
      ? 场景.行动集
      : 行动库.map((a) => a.key);
  const 切换行动 = (key) => {
    const 已选 = new Set(当前行动集);
    if (已选.has(key)) {
      if (已选.size <= 2) return;
      已选.delete(key);
    } else {
      已选.add(key);
    }
    更新字段(
      '行动集',
      行动库.filter((a) => 已选.has(a.key)).map((a) => a.key),
    );
  };

  const 条件列表 = Array.isArray(场景.initialConditions) ? 场景.initialConditions : [];
  const 条件输入 = useRef([]);
  const [待聚焦, set待聚焦] = useState(null);

  useEffect(() => {
    if (待聚焦 === null) return;
    条件输入.current[待聚焦]?.focus();
    set待聚焦(null);
  }, [待聚焦, 条件列表.length]);

  const 设置条件 = (列表) => 更新字段('initialConditions', 列表);
  const 修改条件 = (索引, 值) => {
    const 下一版 = [...条件列表];
    下一版[索引] = 值;
    设置条件(下一版);
  };
  const 插入条件 = (索引, 文本 = '') => {
    const 下一版 = [...条件列表];
    下一版.splice(索引, 0, 文本);
    设置条件(下一版);
    set待聚焦(索引);
  };
  const 删除条件 = (索引) => {
    const 下一版 = 条件列表.filter((_, i) => i !== 索引);
    设置条件(下一版);
    if (下一版.length) set待聚焦(Math.min(索引, 下一版.length - 1));
  };
  const 处理条件粘贴 = (事件, 索引) => {
    const 文本内容 = 事件.clipboardData?.getData('text') || '';
    if (!/\r?\n/.test(文本内容)) return;
    事件.preventDefault();
    const 行 = 文本内容
      .split(/\r?\n/)
      .map((x) => x.trim())
      .filter(Boolean);
    if (!行.length) return;
    const 下一版 = [...条件列表];
    下一版.splice(索引, 1, ...行);
    设置条件(下一版);
    set待聚焦(索引 + 行.length - 1);
  };

  return (
    <div className="stack">
      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>Conflict scenario</h2>
            <p>
              Scenarios provide the research question, initial conditions, and actor configuration. Use a preset, adjust parameters, or create a custom scenario. Every parameter is an auditable modeling assumption.
            </p>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => on加载(创建空白场景())}>
            ＋ New blank scenario
          </button>
        </div>

        <div className="scenario-grid">
          {预设列表.map((s) => {
            const 激活 = s.id === 场景.id;
            return (
              <button
                type="button"
                key={s.id}
                className={`scenario-card ${激活 ? 'active' : ''}`}
                onClick={() => on加载(s)}
              >
                <div className="scenario-card-top">
                  <span className="badge badge-dim">{s.era}</span>
                  <span className="badge badge-accent">{s.tag}</span>
                </div>
                <h3>{s.name}</h3>
                <p>{s.question}</p>
                <div className="scenario-card-meta">
                  <span>{s.行为体.length} actors</span>
                  <span>{s.parameters.最大回合} round limit</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>Research design</h2>
            <p>These fields enter the exported research record and document the question and outcome variable.</p>
          </div>
          <div className="row gap-sm">
            <input
              className="input input-seed"
              value={种子}
              onChange={(e) => set种子(e.target.value)}
              aria-label="Random seed"
              title="Random seed: the same seed reproduces the same simulation"
            />
            <button type="button" className="btn btn-primary" onClick={() => on运行(种子)}>
              ▶ Run simulation
            </button>
          </div>
        </div>

        <div className="form-grid">
          <label className="field">
            <span>Scenario name</span>
            <input value={场景.name} onChange={(e) => 更新字段('name', e.target.value)} />
          </label>
          <label className="field">
            <span>Outcome variable</span>
            <input value={场景.outcomeVariable || ''} onChange={(e) => 更新字段('outcomeVariable', e.target.value)} />
          </label>
        </div>

        <div className="form-grid form-grid-3">
          <label className="field">
            <span>Period</span>
            <input
              value={场景.时间段 || ''}
              onChange={(e) => 更新字段('时间段', e.target.value)}
              placeholder="e.g. 16–28 October 1962"
            />
          </label>
          <label className="field">
            <span>Start date</span>
            <input
              type="date"
              value={场景.时间起点 || ''}
              onChange={(e) => 更新字段('时间起点', e.target.value)}
            />
          </label>
          <label className="field">
            <span>Days per round</span>
            <input
              type="number"
              min="1"
              max="30"
              step="1"
              value={场景.每回合天数 ?? 1}
              onChange={(e) => 更新字段('每回合天数', Math.max(1, Math.min(30, Number(e.target.value) || 1)))}
            />
          </label>
        </div>

        <div className="field">
          <div className="condition-head">
            <span>Available actions (enabled per scenario)</span>
            <span className="condition-count">{当前行动集.length} / {行动库.length}</span>
          </div>
          <div className="action-toggle-grid">
            {行动库.map((a) => {
              const 选中 = 当前行动集.includes(a.key);
              const 标签 = 场景.行动别名?.[a.key]?.标签 || 行动英(a.key);
              return (
                <label className={`action-toggle ${选中 ? 'active' : ''}`} key={a.key}>
                  <input
                    type="checkbox"
                    checked={选中}
                    onChange={() => 切换行动(a.key)}
                  />
                  <span>{标签}</span>
                </label>
              );
            })}
          </div>
          <p className="hint-line">Keep at least two actions; changing the action set clears old simulation results.</p>
        </div>

        <label className="field">
          <span>Research question</span>
          <textarea
            rows={2}
            value={场景.question || ''}
            onChange={(e) => 更新字段('question', e.target.value)}
          />
        </label>

        <label className="field">
          <span>Background</span>
          <textarea
            rows={3}
            value={场景.background || ''}
            onChange={(e) => 更新字段('background', e.target.value)}
          />
        </label>

        <div className="field condition-field">
          <div className="condition-head">
            <span>Initial conditions</span>
            <span className="condition-count">{条件列表.length} items</span>
          </div>
          <div className="condition-list">
            {条件列表.map((条件, i) => (
              <div className="condition-row" key={i}>
                <span className="condition-no">{String(i + 1).padStart(2, '0')}</span>
                <input
                  ref={(节点) => {
                    条件输入.current[i] = 节点;
                  }}
                  value={条件}
                  onChange={(e) => 修改条件(i, e.target.value)}
                  onPaste={(e) => 处理条件粘贴(e, i)}
                  onKeyDown={(e) => {
                    if (e.nativeEvent?.isComposing || e.keyCode === 229) return;
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      插入条件(i + 1);
                    }
                  }}
                  placeholder="e.g. The Soviet Union deployed medium-range missiles in Cuba"
                  aria-label={`Initial condition ${i + 1}`}
                />
                <button
                  type="button"
                  className="icon-btn condition-remove"
                  onClick={() => 删除条件(i)}
                  aria-label={`Delete initial condition ${i + 1}`}
                  title="Delete this item"
                >
                  ×
                </button>
              </div>
            ))}
            {!条件列表.length && (
              <p className="condition-empty">No initial conditions yet. Add one, or paste multiple lines to split them automatically.</p>
            )}
            <button
              type="button"
              className="btn btn-ghost btn-sm condition-add"
              onClick={() => 插入条件(条件列表.length)}
            >
              ＋ Add item
            </button>
          </div>
          <p className="hint-line">One item per line; press Enter in the input to add another, or paste multiple lines to split them.</p>
        </div>

        {记录 && (
          <p className="hint-line">
            A simulation record exists (outcome: {结局英(记录.结局.标签)}). After changing the scenario or actor parameters, run the simulation again.
          </p>
        )}
      </section>

      {场景.historical && (
        <section className="panel panel-history">
          <div className="panel-head">
            <div>
              <h2>Historical comparison</h2>
              <p>For teaching comparison only; not used for automatic outcome classification.</p>
            </div>
            <span
              className="badge"
              style={{
                background: `${结局配色[场景.historical.outcome] || '#64748b'}22`,
                color: 结局配色[场景.historical.outcome] || '#64748b',
              }}
            >
              Historical outcome: {结局英(场景.historical.outcome)}
            </span>
          </div>
          <p className="history-summary">{场景.historical.summary}</p>
          <div className="grid-2">
            <div>
              <h4 className="mini-title">Key events</h4>
              <ul className="plain-list">
                {场景.historical.keyEvents.map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="mini-title">References</h4>
              <ul className="plain-list">
                {场景.historical.references.map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

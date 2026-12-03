import React, { useEffect, useState } from 'react';
import { 机制确认进度 } from '../logic/mechanism.js';
import { 结局配色 } from './Charts.jsx';
import { 结局英 } from '../i18n/en.js';
import DiagnosticsList from './DiagnosticsList.jsx';
import ReadingHint from './ReadingHint.jsx';
import EventMechanismPanel from './EventMechanismPanel.jsx';

const 类型样式 = {
  初始条件: 'type-init',
  关键决策: 'type-decision',
  互动机制: 'type-mechanism',
  结果: 'type-outcome',
};

function 锚点文本(锚点) {
  if (!锚点) return '—';
  return 锚点
    .map((a) => {
      if (a === 'init') return 'Scenario initial conditions';
      if (a === 'outcome') return 'Outcome classification';
      if (a.startsWith('turn-')) {
        const 部分 = a.split('-');
        return 部分.length >= 3 ? `Round ${部分[1]} · ${部分[2]}` : `Round ${部分[1]} event`;
      }
      return a;
    })
    .join(', ');
}

function 理论标签编辑({ 标签, on更新 }) {
  const [草稿, set草稿] = useState((标签 || []).join(', '));
  useEffect(() => set草稿((标签 || []).join(', ')), [标签]);
  const 提交 = () => {
    const 下一个 = 草稿
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    on更新(下一个);
  };
  return (
    <label className="field">
      <span>Researcher theory tags</span>
      <input
        value={草稿}
        onChange={(e) => set草稿(e.target.value)}
        onBlur={提交}
        placeholder="e.g. security dilemma, escalation spiral"
      />
      <em className="field-note">
        The system never assigns these automatically. Separate tags with commas.
      </em>
    </label>
  );
}

export default function MechanismPanel({
  场景,
  记录,
  机制,
  事件结果,
  事件候选,
  on更新审阅,
  on生成,
  on更新机制,
  诊断,
  on前往贝叶斯,
  on前往推演,
}) {
  const [Edit中, setEdit中] = useState(null);

  if (!记录) {
    return (
      <section className="panel empty-state">
        <div className="empty-mark">④</div>
        <h3>A simulation is required first</h3>
        <p>Mechanism chains are extracted from the simulation log. Run a simulation on the Simulation page first.</p>
        <button type="button" className="btn btn-primary" onClick={on前往推演}>
          Go to simulation →
        </button>
      </section>
    );
  }

  if (!机制) {
    return (
      <div className="stack">
        <EventMechanismPanel
          记录={记录}
          结果={事件结果}
          候选={事件候选}
          on更新审阅={on更新审阅}
        />
        <section className="panel empty-state">
          <div className="empty-mark">④</div>
          <h3>No mechanism chain extracted yet</h3>
          <p>The system organizes the log into a candidate chain: initial conditions → key decisions → interaction mechanism → outcome.</p>
          <button type="button" className="btn btn-primary" onClick={on生成}>
            Extract candidate mechanism chain
          </button>
        </section>
      </div>
    );
  }

  const 进度 = 机制确认进度(机制);
  const 更新环节 = (id, patch) => {
    on更新机制({
      ...机制,
      环节: 机制.环节.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    });
  };
  const 全部确认 = (确认) => {
    on更新机制({ ...机制, 环节: 机制.环节.map((s) => ({ ...s, 确认 })) });
  };

  return (
    <div className="stack">
      <EventMechanismPanel
        记录={记录}
        结果={事件结果}
        候选={事件候选}
        on更新审阅={on更新审阅}
      />

      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>Candidate mechanism chain</h2>
            <p>
              This is an explanatory draft extracted from the simulation log, awaiting researcher review. Causal conclusions remain the researcher’s responsibility.
            </p>
          </div>
          <div className="row gap-sm">
            <button type="button" className="btn btn-ghost btn-sm" onClick={on生成}>
              Re-extract
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => 全部确认(false)}>
              Reset confirmation
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => 全部确认(true)}
              title="For quick demos only; in formal research, confirm each step individually."
            >
              Confirm all (demo)
            </button>
          </div>
        </div>

        <div className="mechanism-meta">
          <div>
            <span className="anchor-label">Auto description</span>
            <div className="tag-row">
              {(机制.机制标签 || []).map((t) => (
                <span className="chip chip-tag" key={t}>
                  {t}
                </span>
              ))}
            </div>
            {(机制.理论标签 || []).length > 0 && (
              <>
                <span className="anchor-label">Researcher theory tags</span>
                <div className="tag-row">
                  {(机制.理论标签 || []).map((t) => (
                    <span className="chip" key={t}>
                      {t}
                    </span>
                  ))}
                </div>
              </>
            )}
          </div>
          <span
            className="badge"
            style={{
              background: 进度.完成 ? 'var(--green-soft)' : 'var(--accent-soft)',
              color: 进度.完成 ? 'var(--green)' : 'var(--accent)',
            }}
          >
            Confirmed {进度.已确认} / {进度.总数}
          </span>
        </div>

        <理论标签编辑
          标签={机制.理论标签 || []}
          on更新={(下一个) => on更新机制({ ...机制, 理论标签: 下一个 })}
        />
        <div
          className="mechanism-progress"
          role="progressbar"
          aria-label="Mechanism chain confirmation progress"
          aria-valuemin={0}
          aria-valuemax={进度.总数}
          aria-valuenow={进度.已确认}
        >
          <span style={{ width: `${进度.总数 ? (进度.已确认 / 进度.总数) * 100 : 0}%` }} />
        </div>

        <div className="callout callout-warn">
          <strong>Chain source:</strong>
          {机制.说明英 || 机制.说明}
          Automatic tags only describe event patterns in the log; theoretical interpretations such as the security dilemma or escalation spiral must be entered by the researcher below.
        </div>

        <ReadingHint title="How to read">
          Start with the mechanism tags, then inspect key decisions and log anchors. Each confirmation is a researcher judgment; only confirmed steps enter the formal interpretation.
        </ReadingHint>

        <ol className="mechanism-chain">
          {机制.环节.map((步, i) => (
            <li className={`chain-step ${步.确认 ? 'confirmed' : ''}`} key={步.id}>
              <div className="chain-index">{步.确认 ? '✓' : i + 1}</div>
              <div className="chain-card">
                <div className="chain-head">
                  <span className={`type-badge ${类型样式[步.类型] || ''}`}>{步.类型英 || 步.类型}</span>
                  <h3
                    style={
                      步.类型 === '结果'
                        ? { color: 结局配色[记录.结局.标签] || 'inherit' }
                        : undefined
                    }
                  >
                    {步.标题英 || 步.标题}
                  </h3>
                  <div className="chain-actions">
                    <button
                      type="button"
                      className="btn btn-ghost btn-xs"
                      onClick={() => setEdit中(Edit中 === 步.id ? null : 步.id)}
                    >
                      {Edit中 === 步.id ? 'Done' : 'Edit'}
                    </button>
                    <button
                      type="button"
                      className={`btn btn-xs ${步.确认 ? 'btn-ghost' : 'btn-primary'}`}
                      onClick={() => 更新环节(步.id, { 确认: !步.确认 })}
                    >
                      {步.确认 ? 'Unconfirm' : 'Researcher confirm'}
                    </button>
                  </div>
                </div>

                {Edit中 === 步.id ? (
                  <textarea
                    className="textarea-edit"
                    rows={3}
                    value={步.描述英 || 步.描述}
                    onChange={(e) => 更新环节(步.id, { 描述: e.target.value })}
                  />
                ) : (
                  <p className="chain-desc">{步.描述英 || 步.描述}</p>
                )}

                <div className="anchor-row">
                  <span className="anchor-label">Traceable log anchors</span>
                  {步.锚点.map((a) => (
                    <code className="anchor-chip" key={a}>
                      {锚点文本([a])}
                    </code>
                  ))}
                </div>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>Deterministic diagnostics</h2>
            <p>Checks structural completeness and consistency only; does not decide whether a mechanism holds.</p>
          </div>
          <button type="button" className="btn btn-primary btn-sm" onClick={on前往贝叶斯}>
            Next: Bayesian comparison →
          </button>
        </div>
        <DiagnosticsList items={诊断} />
      </section>
    </div>
  );
}

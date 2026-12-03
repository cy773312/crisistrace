import React, { useEffect, useMemo, useState } from 'react';
import {
  解释候选机制,
  匹配状态,
  审阅状态,
} from '../mechanisms/index.js';
import { 英文匹配状态, 英文审阅状态, 机制名英, 互动英, 互动描述英 } from '../i18n/en.js';
import {
  条件描述英,
  排除描述英,
  中间状态英,
  替代解释英,
  不能证明英,
  缺失证据英,
  规则满足比例说明英,
} from '../i18n/mechanism.js';

const 匹配徽章 = {
  [匹配状态.完整]: 'badge-ok',
  [匹配状态.部分]: 'badge-warn',
  [匹配状态.排除]: 'badge-dim',
};

function 显示观察值(id, value) {
  if (id === 'interaction' && Array.isArray(value)) {
    return value
      .map((项) => `${互动英(项.类型)}: ${互动描述英(项.描述)}`)
      .join('; ');
  }
  return value === undefined ? 'Not recorded' : JSON.stringify(value);
}

function 条件表(条件列表) {
  if (!条件列表?.length) return <p className="muted">None</p>;
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th>Rule</th>
            <th>Condition</th>
            <th>Required</th>
            <th>Result</th>
            <th>Evidence event</th>
          </tr>
        </thead>
        <tbody>
          {条件列表.map((条件) => (
            <tr key={条件.rule_id}>
              <td><code>{条件.rule_id}</code></td>
              <td>{条件描述英(条件.rule_id, 条件.description)}</td>
              <td>{条件.required ? 'Yes' : 'No'}</td>
              <td>{条件.satisfied ? 'Satisfied' : 'Not satisfied'}</td>
              <td className="num">{(条件.evidence_event_ids || []).join(', ') || '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function 候选卡片({ 候选, 记录, on更新审阅 }) {
  const 解释 = useMemo(() => 解释候选机制(候选, 记录), [候选, 记录]);
  const [备注, set备注] = useState(候选.researcher?.notes || '');
  const [理论标签, set理论标签] = useState(候选.researcher?.theoretical_label || '');
  const 状态 = 候选.researcher?.review_status || 审阅状态.自动建议;
  const 可确认 = [审阅状态.已审阅, 审阅状态.需要更多证据].includes(状态);

  useEffect(() => {
    set备注(候选.researcher?.notes || '');
    set理论标签(候选.researcher?.theoretical_label || '');
  }, [候选.candidate_id, 候选.researcher?.notes, 候选.researcher?.theoretical_label]);

  const 更新 = (下一个状态) => on更新审阅(候选.candidate_id, 下一个状态, {
    notes: 备注,
    theoretical_label: 理论标签,
  });

  return (
    <details className="panel" style={{ padding: 0 }}>
      <summary style={{ cursor: 'pointer', padding: '14px 16px', listStyle: 'none' }}>
        <div className="row gap-sm" style={{ alignItems: 'center', flexWrap: 'wrap' }}>
          <span className={`badge ${匹配徽章[候选.match_status] || 'badge-dim'}`}>
            {英文匹配状态[候选.match_status] || 候选.match_status}
          </span>
          <strong>{机制名英(候选.mechanism_id, 候选.mechanism_name)}</strong>
          <span className="chip chip-event">{候选.mechanism_id}</span>
          <span className="chip">Rounds {候选.round_start}–{候选.round_end}</span>
          <span className="chip">{候选.matched_event_ids.length} events</span>
          <span className="chip">
            Rule satisfaction {候选.required_satisfied}/{候选.required_total} ({候选.rule_satisfaction}, not a probability)
          </span>
          <span className="badge badge-dim">{英文审阅状态[状态] || 状态}</span>
        </div>
      </summary>

      <div className="stack" style={{ padding: '0 16px 16px' }}>
        <div className="callout callout-warn">
          <strong>Boundary:</strong>
          {规则满足比例说明英}
          {' '}A candidate only means that the model event sequence satisfies template conditions; it is not an empirically validated causal mechanism.
        </div>

        <div>
          <h4>Matching conditions</h4>
          {条件表(候选.conditions)}
        </div>

        {候选.failed_conditions?.length > 0 && (
          <div>
            <h4>Unmet conditions</h4>
            <ul>
              {候选.failed_conditions.map((条件) => (
                <li key={条件.rule_id}>
                  <code>{条件.rule_id}</code>: {条件.satisfied ? 'Satisfied' : 'Not satisfied'}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div>
          <h4>Related events</h4>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Event ID</th>
                  <th>Round</th>
                  <th>Type</th>
                  <th>Actor</th>
                  <th>Summary</th>
                </tr>
              </thead>
              <tbody>
                {解释?.events.map((事件) => (
                  <tr key={事件.event_id}>
                    <td><code>{事件.event_id}</code></td>
                    <td className="num">{事件.round}</td>
                    <td>{事件.event_type}</td>
                    <td>{事件.actor_id || '—'}</td>
                    <td>{事件.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <h4>Intermediate states</h4>
          <ul>
            {(候选.intermediate_states || []).map((状态项) => (
              <li key={状态项.id}>
                {中间状态英(状态项.id, 状态项.label)}:
                {显示观察值(状态项.id, 状态项.观察值)}
                {状态项.event_id ? `(${状态项.event_id})` : ''}
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4>Alternative explanations</h4>
          <ul>
            {替代解释英(候选.mechanism_id, 候选.alternative_explanations).map((项) => (
              <li key={项.id || 项.label}><strong>{项.label}</strong>: {项.description}</li>
            ))}
          </ul>
        </div>

        {候选.exclusion_conditions?.length > 0 && (
          <div>
            <h4>Exclusion conditions</h4>
            <ul>
              {候选.exclusion_conditions.map((项) => (
                <li key={项.rule_id}>
                  <code>{项.rule_id}</code>: {排除描述英(项.rule_id, 项.description)}
                  {' '} ({项.satisfied ? 'Satisfied in this episode; excluded' : 'Not triggered in this episode'})
                </li>
              ))}
            </ul>
          </div>
        )}

        <div>
          <h4>Missing empirical evidence</h4>
          <ul>
            {缺失证据英(候选.mechanism_id, 候选.missing_empirical_evidence).map((项) => <li key={项}>{项}</li>)}
          </ul>
        </div>

        <div>
          <h4>Does not establish</h4>
          <ul>
            {不能证明英(候选.mechanism_id, 候选.does_not_establish).map((项) => <li key={项}>{项}</li>)}
          </ul>
        </div>

        <div className="grid-2">
          <label className="field">
            <span>Researcher notes</span>
            <textarea
              rows={3}
              value={备注}
              onChange={(e) => set备注(e.target.value)}
              placeholder="Record why you accept, reject, or need more evidence; conclusions are never written automatically."
            />
          </label>
          <label className="field">
            <span>Researcher theory tags</span>
            <input
              value={理论标签}
              onChange={(e) => set理论标签(e.target.value)}
              placeholder="e.g. security dilemma, commitment problem"
            />
            <em className="field-note">The system never assigns theory tags automatically.</em>
          </label>
        </div>

        <div className="row gap-sm" style={{ flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => 更新(审阅状态.已审阅)}>
            Mark reviewed
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={!可确认}
            title={可确认 ? 'Model consistency only; not empirical validation' : 'Mark reviewed first'}
            onClick={() => 更新(审阅状态.已确认)}
          >
            Confirm model-consistent
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => 更新(审阅状态.已拒绝)}>
            Reject
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => 更新(审阅状态.需要更多证据)}>
            Requires more evidence
          </button>
        </div>
      </div>
    </details>
  );
}

function 比较视图({ 比较 }) {
  if (!比较) return null;
  const 行 = [];
  for (const x of 比较.共存 || []) 行.push(['Coexistence', `${x.a} ↔ ${x.b}`, 'The two candidates have disjoint event sets.']);
  for (const x of 比较.重叠 || []) 行.push(['Overlap', `${x.a} ↔ ${x.b}`, `Shared events: ${x.shared_event_ids.join(', ')}`]);
  for (const x of 比较.嵌套 || []) 行.push(['Nesting', `${x.outer} ⊃ ${x.inner}`, `One candidate's event set contains the other. Shared events: ${x.shared_event_ids.join(', ')}`]);
  for (const x of 比较.竞争 || []) 行.push(['Competition', `${x.a} ↔ ${x.b}`, 'Different templates overlap in the same round range.']);
  for (const x of 比较.替代路径 || []) 行.push(['Alternative paths', x.candidates.join(' / '), 'The same template has multiple disjoint event paths.']);

  return (
    <section className="panel">
      <div className="panel-head">
        <div>
          <h2>Mechanism competition and overlap</h2>
          <p>
            Reports structural relations between event sets only; does not decide which mechanism is more real. Multiple candidates can coexist in one trajectory.
          </p>
        </div>
      </div>
      {行.length === 0 ? (
        <p className="muted">No comparable candidates at present.</p>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr><th>Relation</th><th>Candidates</th><th>Note</th></tr>
            </thead>
            <tbody>
              {行.map((r, i) => (
                <tr key={`${r[0]}-${i}`}>
                  <td>{r[0]}</td>
                  <td><code>{r[1]}</code></td>
                  <td>{r[2]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="callout">
        Comparison is not a causal verdict. Researchers should review each candidate with theory, case knowledge, and external evidence.
      </div>
    </section>
  );
}

export default function EventMechanismPanel({
  记录,
  结果,
  候选,
  on更新审阅,
}) {
  if (!记录) return null;

  if (!记录.事件?.length) {
    return (
      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>Event-level candidate mechanisms</h2>
            <p>This simulation has no event trace, so event-level candidates cannot be generated.</p>
          </div>
        </div>
        <div className="callout callout-warn">
          No event record does not mean the mechanism is absent; it only means the current record is insufficient for rule matching.
        </div>
      </section>
    );
  }

  const 排除 = 结果?.排除 || [];
  return (
    <div className="stack">
      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>Event-level candidate mechanisms (Phase 3.6)</h2>
            <p>
              Match theoretically meaningful event sequences from the structured event record with deterministic templates.
              Candidates are not empirically validated causal mechanisms; the rule-satisfaction ratio is not a probability.
            </p>
          </div>
          <span className="badge badge-dim">
            {候选?.length || 0} candidates · {排除.length} excluded
          </span>
        </div>

        <div className="callout callout-warn">
          <strong>Epistemic boundary:</strong>
          A candidate only means that a model event sequence satisfies template conditions. It does not establish that the mechanism exists in the real world, and it does not replace archival, interview, statistical, or case evidence. Researcher confirmation means model consistency only.
        </div>

        {候选?.length ? (
          <div className="stack">
            {候选.map((项) => (
              <候选卡片
                key={项.candidate_id}
               候选={项}
                记录={记录}
                on更新审阅={on更新审阅}
              />
            ))}
          </div>
        ) : (
          <p className="muted">
            No active template matched this trajectory. No match does not mean the mechanism is absent or refuted.
          </p>
        )}

        {排除.length > 0 && (
          <details style={{ marginTop: 12 }}>
            <summary>View excluded records ({排除.length})</summary>
            <ul>
              {排除.map((项) => (
                <li key={`${项.mechanism_id}-${项.anchor_event_id}`}>
                  <strong>{机制名英(项.mechanism_id, 项.mechanism_name)}</strong> ({项.anchor_event_id}):
                  {项.reasons.map((r) => r.reason).join('; ')}
                </li>
              ))}
            </ul>
          </details>
        )}
      </section>

      <比较视图 比较={结果?.比较} />
    </div>
  );
}

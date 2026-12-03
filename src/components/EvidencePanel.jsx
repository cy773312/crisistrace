import React, { useMemo, useState } from 'react';
import {
  计算似然比,
  顺序更新,
  检测证据依赖,
  应用依赖处理,
  运行证据诊断,
} from '../logic/evidence.js';
import { 英文严重程度, 英文诊断类型 } from '../i18n/en.js';
import { 运行工作区贝叶斯审计 } from '../bayesian/index.js';
import { 知识来源类型, 知识来源标签 } from '../bayesian/constants.js';
import {
  获取检验类型,
  检验类型标签,
  统计检验结果,
  生成VanEvera推断,
} from '../logic/vanEvera.js';

const 空草稿 = {
  id: '',
  标题: '',
  来源类型: 'secondary',
  引用: '',
  日期: '',
  作者或机构: '',
  页码: '',
  来源链接: '',
  原文摘录: '',
  研究者解释: '',
  证据可靠性: 'unassessed',
  相关性: 'unassessed',
  公开权限: 'unknown',
  摘要: '',
  关联假说id: '',
  关联环节id: '',
  可观察含义: '',
  确定性: 'weak',
  独特性: 'weak',
  检验结果: 'pass',
  pEgivenH: '',
  pEgivenNotH: '',
  似然判断依据: '',
  理论解释: '',
  史料支持: '',
  主观程度: 'unstated',
  不确定性范围: null,
  不确定性范围文本: '',
  可替代取值: [],
  可替代取值文本: '',
  依赖组: '',
  独立状态: 'unknown',
  独立说明: '',
  epistemic_source: '',
  笔记: '',
};

function 数值文本(v) {
  return typeof v === 'number' && Number.isFinite(v) ? String(v) : '';
}

function 概率(v) {
  const 文本值 = String(v ?? '').trim();
  if (!文本值) return null;
  const n = Number(文本值);
  return Number.isFinite(n) ? n : null;
}

export default function EvidencePanel({
  证据,
  贝叶斯,
  机制,
  on更新证据,
  on更新贝叶斯,
}) {
  const 证据列表 = Array.isArray(证据) ? 证据 : [];
  const 假说列表 = Array.isArray(贝叶斯?.假说) ? 贝叶斯.假说 : [];
  const 环节列表 = Array.isArray(机制?.环节) ? 机制.环节 : [];
  const [编辑id, set编辑id] = useState(null);
  const [草稿, set草稿] = useState(空草稿);
  const [焦点假说id, set焦点假说id] = useState('');
  const [依赖策略, set依赖策略] = useState('none');
  const [依赖折扣, set依赖折扣] = useState(0.5);
  const [独立确认, set独立确认] = useState(false);

  const 焦点 = 假说列表.find((h) => h.id === 焦点假说id) || 假说列表[0] || null;
  const 相关证据 = 焦点
    ? 证据列表.filter((e) => e.关联假说id === 焦点.id)
    : [];
  const 更新结果 = 焦点 ? 顺序更新(Number(焦点.先验), 相关证据) : null;
  const 依赖组 = 检测证据依赖(证据列表);
  const 依赖预览 = 应用依赖处理(证据列表, 依赖策略, 依赖折扣);
  const 折扣证据数 = 证据列表.filter((e) => Number(e.依赖权重) < 1).length;
  const 诊断 = 运行证据诊断({ 假说: 假说列表, 证据: 证据列表, 机制 });
  const 严格审计 = 运行工作区贝叶斯审计({
    贝叶斯: { ...贝叶斯, 假说: 假说列表 },
    证据: 证据列表,
    允许条件独立假设: 独立确认,
  });
  const 检验计数 = 统计检验结果(证据列表);
  const vanEvera摘要 = 生成VanEvera推断(检验计数);

  const 开始新增 = () => {
    set编辑id('__new__');
    set草稿({
      ...空草稿,
      关联假说id: 假说列表[0]?.id || '',
      关联环节id: 环节列表[0]?.id || '',
    });
  };

  const 开始编辑 = (e) => {
    set编辑id(e.id);
    set草稿({
      ...空草稿,
      ...e,
      epistemic_source: e.epistemic_source || '',
      pEgivenH: 数值文本(e.pEgivenH),
      pEgivenNotH: 数值文本(e.pEgivenNotH),
      不确定性范围文本: Array.isArray(e.不确定性范围) ? e.不确定性范围.join(', ') : '',
      可替代取值文本: Array.isArray(e.可替代取值) ? e.可替代取值.join(', ') : '',
    });
  };

  const 取消编辑 = () => {
    set编辑id(null);
    set草稿(空草稿);
  };

  const 保存 = () => {
    if (!草稿.epistemic_source) return;
    const { 类型 } = 获取检验类型(草稿.确定性, 草稿.独特性);
    const 解析数值列表 = (文本值) => String(文本值 || '')
      .split(',')
      .map((x) => Number(x.trim()))
      .filter(Number.isFinite);
    const 范围 = 解析数值列表(草稿.不确定性范围文本);
    const 条目 = {
      ...草稿,
      id: 草稿.id || `e-${Date.now()}`,
      标题: String(草稿.标题 || '').trim(),
      检验类型: 类型 || '',
      pEgivenH: 概率(草稿.pEgivenH),
      pEgivenNotH: 概率(草稿.pEgivenNotH),
      不确定性范围: 范围.length === 2 ? 范围 : null,
      可替代取值: 解析数值列表(草稿.可替代取值文本),
    };
    delete 条目.不确定性范围文本;
    delete 条目.可替代取值文本;
    const 下一个 = 编辑id === '__new__' || !编辑id
      ? [...证据列表, 条目]
      : 证据列表.map((e) => (e.id === 编辑id ? 条目 : e));
    on更新证据(下一个);
    取消编辑();
  };

  const 删除 = (id) => {
    on更新证据(证据列表.filter((e) => e.id !== id));
    if (编辑id === id) 取消编辑();
  };

  const 更新先验 = (id, 值) => {
    const n = Number(值);
    on更新贝叶斯({
      ...贝叶斯,
      假说: 假说列表.map((h) => (h.id === id ? { ...h, 先验: Number.isFinite(n) ? n : h.先验 } : h)),
    });
  };

  const 假说名称 = (id) => 假说列表.find((h) => h.id === id)?.名称 || id || '—';
  const 环节名称 = (id) => {
    const s = 环节列表.find((x) => x.id === id);
    return s?.标题英 || s?.标题 || id || '—';
  };

  return (
    <div className="stack">
      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>Evidence &amp; Bayesian Process Tracing</h2>
            <p>
              Code each item manually. The system computes likelihood ratios, sequential
              posteriors, and Van Evera mappings; it does not interpret evidence or decide
              whether a hypothesis is true.
            </p>
          </div>
          <button type="button" className="btn btn-primary btn-sm" onClick={开始新增}>
            + Add evidence
          </button>
        </div>

        <div className="callout callout-warn">
          <strong>Scope:</strong> P(E|H) and P(E|¬H) are researcher inputs. ¬H means all
          alternatives to the focal hypothesis, not a single named rival. Sequential updating
          assumes conditional independence; same-source items are flagged and can be discounted or excluded below.
        </div>

        <h3 className="chart-title">Hypothesis priors</h3>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Hypothesis</th>
                <th>Prior P(H)</th>
                <th>Linked evidence</th>
              </tr>
            </thead>
            <tbody>
              {假说列表.map((h) => (
                <tr key={h.id}>
                  <td>{h.名称}</td>
                  <td className="num">
                    <input
                      className="input input-num"
                      type="number"
                      min="0.01"
                      max="0.99"
                      step="0.01"
                      value={h.先验}
                      onChange={(e) => 更新先验(h.id, e.target.value)}
                      aria-label={`Prior for ${h.名称}`}
                    />
                  </td>
                  <td className="num">
                    {证据列表.filter((e) => e.关联假说id === h.id).length}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {(编辑id === '__new__' || 编辑id) && (
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>{编辑id === '__new__' ? 'New evidence item' : 'Edit evidence item'}</h2>
              <p>All fields are researcher inputs. Test type is derived from certainty × uniqueness.</p>
            </div>
            <div className="row gap-sm">
              <button type="button" className="btn btn-ghost btn-sm" onClick={取消编辑}>
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={保存}
                disabled={!草稿.epistemic_source}
                title={!草稿.epistemic_source ? 'Select an epistemic source class before saving.' : undefined}
              >
                Save
              </button>
            </div>
          </div>

          <div className="grid-2">
            <label className="field">
              <span>Title</span>
              <input value={草稿.标题} onChange={(e) => set草稿({ ...草稿, 标题: e.target.value })} />
            </label>
            <label className="field">
              <span>Source type</span>
              <select value={草稿.来源类型} onChange={(e) => set草稿({ ...草稿, 来源类型: e.target.value })}>
                <option value="primary">Primary document</option>
                <option value="archival">Archive</option>
                <option value="interview">Interview</option>
                <option value="secondary">Secondary source</option>
                <option value="news">News report</option>
                <option value="other">Other</option>
              </select>
            </label>
            <label className="field">
              <span>Epistemic source class</span>
              <select
                value={草稿.epistemic_source}
                onChange={(e) => set草稿({ ...草稿, epistemic_source: e.target.value })}
              >
                <option value="">— Select a source class —</option>
                {Object.values(知识来源类型).map((值) => (
                  <option key={值} value={值}>{知识来源标签[值] || 值}</option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Citation / archive number</span>
              <input value={草稿.引用} onChange={(e) => set草稿({ ...草稿, 引用: e.target.value })} />
            </label>
            <label className="field">
              <span>Date</span>
              <input value={草稿.日期} onChange={(e) => set草稿({ ...草稿, 日期: e.target.value })} placeholder="YYYY-MM-DD" />
            </label>
            <label className="field">
              <span>Author or institution</span>
              <input value={草稿.作者或机构} onChange={(e) => set草稿({ ...草稿, 作者或机构: e.target.value })} />
            </label>
            <label className="field">
              <span>Page / folio</span>
              <input value={草稿.页码} onChange={(e) => set草稿({ ...草稿, 页码: e.target.value })} />
            </label>
            <label className="field">
              <span>Source URL</span>
              <input value={草稿.来源链接} onChange={(e) => set草稿({ ...草稿, 来源链接: e.target.value })} placeholder="https://…" />
            </label>
            <label className="field field-wide">
              <span>Original excerpt</span>
              <textarea rows={3} value={草稿.原文摘录} onChange={(e) => set草稿({ ...草稿, 原文摘录: e.target.value })} />
            </label>
            <label className="field field-wide">
              <span>Researcher interpretation</span>
              <textarea rows={3} value={草稿.研究者解释} onChange={(e) => set草稿({ ...草稿, 研究者解释: e.target.value })} />
            </label>
            <label className="field">
              <span>Evidence reliability</span>
              <select value={草稿.证据可靠性} onChange={(e) => set草稿({ ...草稿, 证据可靠性: e.target.value })}>
                <option value="unassessed">Unassessed</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </label>
            <label className="field">
              <span>Relevance</span>
              <select value={草稿.相关性} onChange={(e) => set草稿({ ...草稿, 相关性: e.target.value })}>
                <option value="unassessed">Unassessed</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </label>
            <label className="field">
              <span>Redistribution / permission</span>
              <select value={草稿.公开权限} onChange={(e) => set草稿({ ...草稿, 公开权限: e.target.value })}>
                <option value="unknown">Unknown</option>
                <option value="public">Public</option>
                <option value="quoted_fair_use">Quoted under fair use</option>
                <option value="restricted_not_exported">Restricted — do not export excerpt</option>
              </select>
            </label>
            <label className="field field-wide">
              <span>Summary</span>
              <textarea rows={3} value={草稿.摘要} onChange={(e) => set草稿({ ...草稿, 摘要: e.target.value })} />
            </label>
            <label className="field">
              <span>Linked hypothesis</span>
              <select value={草稿.关联假说id} onChange={(e) => set草稿({ ...草稿, 关联假说id: e.target.value })}>
                <option value="">—</option>
                {假说列表.map((h) => (
                  <option key={h.id} value={h.id}>{h.名称}</option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Linked mechanism step</span>
              <select value={草稿.关联环节id} onChange={(e) => set草稿({ ...草稿, 关联环节id: e.target.value })}>
                <option value="">—</option>
                {环节列表.map((s) => (
                  <option key={s.id} value={s.id}>{s.标题英 || s.标题}</option>
                ))}
              </select>
            </label>
            <label className="field field-wide">
              <span>Observable implication</span>
              <textarea rows={2} value={草稿.可观察含义} onChange={(e) => set草稿({ ...草稿, 可观察含义: e.target.value })} />
            </label>
            <label className="field">
              <span>Certainty</span>
              <select value={草稿.确定性} onChange={(e) => set草稿({ ...草稿, 确定性: e.target.value })}>
                <option value="weak">Weak</option>
                <option value="strong">Strong</option>
              </select>
            </label>
            <label className="field">
              <span>Uniqueness</span>
              <select value={草稿.独特性} onChange={(e) => set草稿({ ...草稿, 独特性: e.target.value })}>
                <option value="weak">Weak</option>
                <option value="strong">Strong</option>
              </select>
            </label>
            <label className="field">
              <span>Test result</span>
              <select value={草稿.检验结果} onChange={(e) => set草稿({ ...草稿, 检验结果: e.target.value })}>
                <option value="pass">Pass (evidence found)</option>
                <option value="fail">Fail (evidence not found)</option>
              </select>
            </label>
            <label className="field">
              <span>Dependency group (optional)</span>
              <input value={草稿.依赖组} onChange={(e) => set草稿({ ...草稿, 依赖组: e.target.value })} />
            </label>
            <label className="field">
              <span>P(E|H)</span>
              <input type="number" min="0" max="1" step="0.01" value={草稿.pEgivenH} onChange={(e) => set草稿({ ...草稿, pEgivenH: e.target.value })} />
            </label>
            <label className="field">
              <span>P(E|¬H)</span>
              <input type="number" min="0" max="1" step="0.01" value={草稿.pEgivenNotH} onChange={(e) => set草稿({ ...草稿, pEgivenNotH: e.target.value })} />
            </label>
            <label className="field field-wide">
              <span>Likelihood basis</span>
              <textarea rows={2} value={草稿.似然判断依据} onChange={(e) => set草稿({ ...草稿, 似然判断依据: e.target.value })} placeholder="Why is P(E|H) set to this value?" />
            </label>
            <label className="field">
              <span>Theoretical explanation</span>
              <textarea rows={2} value={草稿.理论解释} onChange={(e) => set草稿({ ...草稿, 理论解释: e.target.value })} />
            </label>
            <label className="field">
              <span>Source support</span>
              <textarea rows={2} value={草稿.史料支持} onChange={(e) => set草稿({ ...草稿, 史料支持: e.target.value })} />
            </label>
            <label className="field">
              <span>Degree of subjective judgment</span>
              <select value={草稿.主观程度} onChange={(e) => set草稿({ ...草稿, 主观程度: e.target.value })}>
                <option value="unstated">Not stated</option>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </label>
            <label className="field">
              <span>Plausible range for P(E|H)</span>
              <input value={草稿.不确定性范围文本} onChange={(e) => set草稿({ ...草稿, 不确定性范围文本: e.target.value })} placeholder="e.g. 0.6, 0.8" />
            </label>
            <label className="field">
              <span>Alternative P(E|H) values</span>
              <input value={草稿.可替代取值文本} onChange={(e) => set草稿({ ...草稿, 可替代取值文本: e.target.value })} placeholder="e.g. 0.6, 0.8" />
            </label>
            <label className="field">
              <span>Independence status</span>
              <select value={草稿.独立状态} onChange={(e) => set草稿({ ...草稿, 独立状态: e.target.value })}>
                <option value="unknown">Not stated</option>
                <option value="assumed_conditionally_independent">Conditionally independent (assumed)</option>
                <option value="dependent_unmodeled">Dependent — not modeled</option>
                <option value="joint_likelihood_supplied">Joint likelihood supplied</option>
              </select>
            </label>
            <label className="field field-wide">
              <span>Independence rationale</span>
              <textarea rows={2} value={草稿.独立说明} onChange={(e) => set草稿({ ...草稿, 独立说明: e.target.value })} placeholder="Why are these items conditionally independent, or how is dependence modeled?" />
            </label>
            <label className="field field-wide">
              <span>Notes</span>
              <textarea rows={2} value={草稿.笔记} onChange={(e) => set草稿({ ...草稿, 笔记: e.target.value })} />
            </label>
          </div>

          <p className="hint-line">
            Epistemic source: only <strong>Empirical evidence</strong> can enter the
            empirical Bayesian update. Simulated events, model assumptions, candidate
            mechanisms, and researcher judgments are recorded but blocked from that update.
          </p>
          <p className="hint-line">
            Van Evera type:{' '}
            <strong>{检验类型标签[获取检验类型(草稿.确定性, 草稿.独特性).类型] || '—'}</strong>
          </p>
        </section>
      )}

      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>Evidence items</h2>
            <p>{证据列表.length} item(s). All links and probabilities are researcher inputs.</p>
          </div>
        </div>

        {证据列表.length === 0 ? (
          <div className="empty-inline">
            <p>No evidence yet. Add an item to start the Bayesian process-tracing layer.</p>
            <button type="button" className="btn btn-primary btn-sm" onClick={开始新增}>
              Add evidence
            </button>
          </div>
        ) : (
          <div className="stack">
            {证据列表.map((e) => {
              const lr = 计算似然比(e.pEgivenH, e.pEgivenNotH);
              return (
                <article className="info-card" key={e.id}>
                  <div className="panel-head">
                    <div>
                      <h3>{e.标题 || 'Untitled evidence'}</h3>
                      <p>
                        {检验类型标签[e.检验类型] || '—'} · {e.检验结果 === 'pass' ? 'Pass' : 'Fail'} ·{' '}
                        {假说名称(e.关联假说id)} · {环节名称(e.关联环节id)}
                      </p>
                    </div>
                    <div className="row gap-sm">
                      <button type="button" className="btn btn-ghost btn-xs" onClick={() => 开始编辑(e)}>
                        Edit
                      </button>
                      <button type="button" className="btn btn-ghost btn-xs" onClick={() => 删除(e.id)}>
                        Delete
                      </button>
                    </div>
                  </div>
                  <p>{e.摘要 || '—'}</p>
                  <p className="hint-line">
                    Citation: {e.引用 || '—'} · Author/institution: {e.作者或机构 || '—'} · Page: {e.页码 || '—'} · Date: {e.日期 || '—'}
                  </p>
                  <p className="hint-line">
                    Source: {e.来源类型 || '—'} · Reliability: {e.证据可靠性 || 'unassessed'} · Relevance: {e.相关性 || 'unassessed'} · Permission: {e.公开权限 || 'unknown'}
                  </p>
                  <p className="hint-line">
                    P(E|H)={e.pEgivenH} · P(E|¬H)={e.pEgivenNotH} · weight={e.依赖权重 ?? 1} · LR={lr.lr === null ? '—' : Number.isFinite(lr.lr) ? lr.lr.toFixed(3) : '∞'}
                  </p>
                  {e.可观察含义 && <p className="hint-line">Observable implication: {e.可观察含义}</p>}
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>Dependence handling</h2>
            <p>
              Same-source or duplicated items can be discounted or excluded before sequential
              updating. Weights are stored on each evidence item and are exported with the record.
            </p>
          </div>
        </div>

        <div className="grid-2">
          <label className="field">
            <span>Policy</span>
            <select value={依赖策略} onChange={(e) => set依赖策略(e.target.value)}>
              <option value="none">Flag only / reset weights</option>
              <option value="discount">Discount duplicates (LR^w)</option>
              <option value="keep_first">Keep first, exclude duplicates</option>
              <option value="exclude_group">Exclude all in group</option>
            </select>
          </label>
          <label className="field">
            <span>Discount weight</span>
            <input
              className="input input-num"
              type="number"
              min="0"
              max="1"
              step="0.1"
              value={依赖折扣}
              disabled={依赖策略 !== 'discount'}
              onChange={(e) => set依赖折扣(Number(e.target.value))}
            />
          </label>
        </div>

        <div className="row gap-sm" style={{ marginTop: '0.6rem' }}>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={证据列表.length === 0}
            onClick={() => on更新证据(依赖预览.证据)}
          >
            Apply weights to evidence
          </button>
          <span className="hint-line">
            {折扣证据数 > 0 ? `${折扣证据数} item(s) currently weighted below 1.` : 'No discounted items.'}
          </span>
        </div>

        {依赖组.length > 0 ? (
          <ul className="plain-list" style={{ marginTop: '0.6rem' }}>
            {依赖组.map((g) => (
              <li key={g.键}>
                <strong>{g.键}</strong> · {g.ids.join(', ')} · {g.原因}
              </li>
            ))}
          </ul>
        ) : (
          <p className="hint-line">No same-source groups detected by citation, date, or dependency group.</p>
        )}

        <div className="callout callout-warn">
          <strong>Method boundary:</strong> LR^w is a heuristic discount for dependence, not a
          formal correlated-evidence model. The researcher remains responsible for judging whether
          items are independent.
        </div>
      </section>

      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>Sequential Bayesian update (legacy display)</h2>
            <p>
              Posterior after each item becomes the prior for the next item under conditional
              independence. This table is the legacy pairwise display. The strict audit on this
              page blocks it when evidence source or dependence checks fail.
            </p>
          </div>
          <label className="inline-field">
            <span>Focal hypothesis</span>
            <select value={焦点?.id || ''} onChange={(e) => set焦点假说id(e.target.value)}>
              {假说列表.map((h) => (
                <option key={h.id} value={h.id}>{h.名称}</option>
              ))}
            </select>
          </label>
        </div>

        {!焦点 || 相关证据.length === 0 ? (
          <p className="hint-line">No evidence linked to the selected hypothesis.</p>
        ) : 更新结果.阻断 || 更新结果.最终后验 === null || !严格审计.联合似然可行性.ok ? (
          <div className="callout callout-error">
            <strong>Evidence-layer posterior blocked.</strong>
            {[...new Set([...更新结果.错误, ...严格审计.联合似然可行性.阻断])].map((err) => (
              <div key={err}>{err}</div>
            ))}
          </div>
        ) : (
          <>
            <div className="callout callout-warn">
              <strong>Legacy display:</strong> this sequential table multiplies the linked
              items and does not itself model dependency groups. The strict multi-evidence
              audit is reported separately in the provenance section below.
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Evidence</th>
                    <th>P(E|H)</th>
                    <th>P(E|¬H)</th>
                    <th>Weight</th>
                    <th>LR (weighted)</th>
                    <th>Prior</th>
                    <th>Posterior</th>
                  </tr>
                </thead>
                <tbody>
                  {更新结果.步骤.map((step, i) => (
                    <tr key={`${相关证据[i]?.id || i}`}>
                      <td>{i + 1}</td>
                      <td>{相关证据[i]?.标题 || '—'}</td>
                      <td className="num">{相关证据[i]?.pEgivenH}</td>
                      <td className="num">{相关证据[i]?.pEgivenNotH}</td>
                      <td className="num">{(step.权重 ?? 1).toFixed(2)}</td>
                      <td className="num">
                        {step.lr === null ? '—' : Number.isFinite(step.lr) ? step.lr.toFixed(3) : '∞'}
                      </td>
                      <td className="num">{(step.先验 * 100).toFixed(1)}%</td>
                      <td className="num strong">
                        {step.后验 === null ? '—' : `${(step.后验 * 100).toFixed(1)}%`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="hint-line">
              Final posterior for <strong>{焦点.名称}</strong>:{' '}
              <strong>{(更新结果.最终后验 * 100).toFixed(1)}%</strong>. This is conditional on the
              researcher's priors, likelihoods, and independence assumption.
            </p>
            {更新结果.错误.length > 0 && (
              <div className="callout callout-error">
                {更新结果.错误.map((err) => <div key={err}>{err}</div>)}
              </div>
            )}
          </>
        )}
      </section>

      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>Van Evera summary</h2>
            <p>Deterministic summary of the researcher's coded test results.</p>
          </div>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Test type</th>
                <th>Pass</th>
                <th>Fail</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(检验计数).map(([类型, 计数]) => (
                <tr key={类型}>
                  <td>{检验类型标签[类型] || 类型}</td>
                  <td className="num">{计数.pass}</td>
                  <td className="num">{计数.fail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="hint-line">{vanEvera摘要 || 'No coded tests yet.'}</p>
      </section>

      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>Provenance and epistemic isolation</h2>
            <p>
              Checks that each item has a citable source, separates the original excerpt
              from the researcher's interpretation, and is classified as empirical evidence.
              Simulated events and candidate mechanisms cannot enter this layer.
            </p>
          </div>
        </div>
        <p className="hint-line">
          Items created in this form are recorded as EMPIRICAL_EVIDENCE. Imported items with
          another source class are rejected by the audit below.
        </p>
        <label className="inline-field">
          <input
            type="checkbox"
            checked={独立确认}
            onChange={(e) => set独立确认(e.target.checked)}
          />
          <span>
            I acknowledge the recorded conditional-independence assumption for the strict
            multi-evidence audit. This does not supply a joint likelihood; a joint likelihood
            must come from imported data or the module API.
          </span>
        </label>
        {严格审计.错误.length > 0 && (
          <div className="callout callout-error">
            {严格审计.错误.slice(0, 8).map((e) => <div key={e}>{e}</div>)}
          </div>
        )}
        {严格审计.警告.length > 0 && (
          <div className="callout callout-warn">
            {严格审计.警告.slice(0, 8).map((w) => <div key={w}>{w}</div>)}
          </div>
        )}
        <ul className="plain-list">
          {严格审计.来源审计.map((a) => (
            <li key={a.证据.evidence_id}>
              <strong>{a.证据.evidence_id}</strong> ·{' '}
              {a.错误.length === 0 ? 'source fields complete' : `${a.错误.length} provenance issue(s)`}
              {' · '}
              {a.警告.length === 0 ? 'no warnings' : `${a.警告.length} warning(s)`}
            </li>
          ))}
        </ul>
        <div className="callout callout-warn">
          <strong>Method boundary:</strong> Source completeness is not source truth. The
          researcher remains responsible for source criticism, interpretation, and the
          likelihood judgment.
        </div>
      </section>

      {(依赖组.length > 0 || 诊断.length > 0) && (
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Evidence diagnostics</h2>
              <p>Structural checks only. The system does not judge whether a hypothesis holds.</p>
            </div>
          </div>
          {依赖组.length > 0 && (
            <div className="callout callout-warn">
              <strong>Possible dependence:</strong>{' '}
              {依赖组.map((g) => `${g.键} (${g.ids.join(', ')})`).join('; ')}. Sequential updating
              may overstate evidential weight if these items are not independent.
            </div>
          )}
          {诊断.length > 0 && (
            <ul className="plain-list">
              {诊断.map((d) => (
                <li key={d.id}>
                  <strong>{英文严重程度[d.严重程度] || d.严重程度}</strong> · {d.描述}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}

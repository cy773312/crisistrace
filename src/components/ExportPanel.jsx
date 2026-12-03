import React, { useMemo, useRef, useState } from 'react';
import {
  构建导出记录,
  导出JSON,
  触发下载,
} from '../logic/exportRecord.js';
import { 生成贝叶斯对照表 } from '../logic/bayes.js';
import { 机制确认进度 } from '../logic/mechanism.js';
import { 导出英文JSON, 导出英文Markdown, 导出英文CSV } from '../logic/exportRecordEnglish.js';
import { 诊断摘要 } from '../logic/mechanism.js';
import { 最大导入字符数 } from '../logic/importRecord.js';
import {
  构建研究包,
  验证研究包,
  复现研究包,
} from '../integration/index.js';

export default function ExportPanel({
  场景,
  记录,
  机制,
  机制审阅,
  贝叶斯,
  证据,
  蒙特卡洛,
  敏感性,
  反事实,
  不确定性,
  备注,
  on更新备注,
  诊断,
  onToast,
  on导入,
  on前往推演,
}) {
  const [预览, set预览] = useState(false);
  const [导入状态, set导入状态] = useState(null);
  const [复现结果, set复现结果] = useState(null);
  const 文件输入 = useRef(null);

  const 数据 = useMemo(
    () =>
      构建导出记录({
        场景,
        记录,
        机制,
        机制审阅,
        贝叶斯,
        证据,
        蒙特卡洛,
        敏感性,
        诊断提示: 诊断,
        诊断摘要: 诊断摘要(诊断),
      }),
    [场景, 记录, 机制, 机制审阅, 贝叶斯, 证据, 蒙特卡洛, 敏感性, 诊断],
  );

  const 研究包 = useMemo(
    () => 构建研究包({
      场景,
      记录,
      机制,
      机制审阅,
      贝叶斯,
      证据,
      蒙特卡洛,
      敏感性,
      反事实,
      不确定性,
      诊断提示: 诊断,
      备注,
    }),
    [场景, 记录, 机制, 机制审阅, 贝叶斯, 证据, 蒙特卡洛, 敏感性, 反事实, 不确定性, 诊断, 备注],
  );
  const 研究包校验 = useMemo(() => 验证研究包(研究包), [研究包]);

  const 文件名 = `CrisisTrace-${场景.shortName || 'scenario'}-${记录?.种子 ?? 'not-run'}`;
  const 进度 = 机制确认进度(机制);
  const 贝叶斯表 = 生成贝叶斯对照表(贝叶斯?.假说 || []);

  const 下载规范JSON = () => {
    if (触发下载(`${文件名}-canonical.json`, 导出JSON(数据), 'application/json;charset=utf-8'))
      onToast?.('Exported canonical JSON record (importable)');
  };
  const 下载JSON = () => {
    if (触发下载(`${文件名}.json`, 导出英文JSON(数据), 'application/json;charset=utf-8'))
      onToast?.('Exported English JSON presentation record');
  };
  const 下载Markdown = () => {
    if (触发下载(`${文件名}.md`, 导出英文Markdown(数据), 'text/markdown;charset=utf-8'))
      onToast?.('Exported Markdown report');
  };
  const 下载CSV = () => {
    if (!记录) return onToast?.('Run a simulation first');
    if (触发下载(`${文件名}-decision-log.csv`, 导出英文CSV(记录), 'text/csv;charset=utf-8'))
      onToast?.('Exported CSV decision log');
  };
  const 复制Markdown = async () => {
    try {
      await navigator.clipboard.writeText(导出英文Markdown(数据));
      onToast?.('Markdown copied to clipboard');
    } catch {
      onToast?.('Copy failed; use download instead');
    }
  };

  const 下载研究包 = () => {
    if (!研究包校验.ok) {
      onToast?.(`Research bundle is invalid: ${研究包校验.errors[0] || 'unknown error'}`);
      return;
    }
    if (触发下载(
      `${文件名}-research-bundle.json`,
      JSON.stringify(研究包, null, 2),
      'application/json;charset=utf-8',
    )) onToast?.('Exported integrated research bundle (importable)');
  };

  const 运行复现 = () => {
    const 结果 = 复现研究包(研究包);
    set复现结果(结果);
    onToast?.(`Rerun: ${结果.level}`);
  };

  const 处理导入 = async (e) => {
    const 文件 = e.target.files?.[0];
    e.target.value = '';
    if (!文件) return;
    if (文件.size > 最大导入字符数) {
      set导入状态({ ok: false, 文本: 'File is too large to import safely' });
      return;
    }
    try {
      const 原文 = await 文件.text();
      const 结果 = on导入?.(原文);
      if (结果?.ok) {
        set导入状态({ ok: true, 文本: `Imported: ${文件.name}` });
        onToast?.('Imported research record');
      } else {
        set导入状态({ ok: false, 文本: 结果?.error || 'Import failed' });
        onToast?.('Import failed; check the file');
      }
    } catch {
      set导入状态({ ok: false, 文本: 'Failed to read file' });
    }
  };

  return (
    <div className="stack">
      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>Export reproducible research record</h2>
            <p>
              The export includes the scenario, actor parameters, random seed, turn-by-turn decision log, candidate mechanism chain, Bayesian comparison, robustness results, and diagnostics. The same inputs reconstruct the same record.
            </p>
          </div>
        </div>

        <div className="readiness">
          <div className={`ready-item ${记录 ? 'ok' : ''}`}>
            <span className="ready-dot" /> Simulation record
            <em>{记录 ? `${记录.回合.length} rounds` : 'Not run'}</em>
          </div>
          <div className={`ready-item ${机制 ? 'ok' : ''}`}>
            <span className="ready-dot" /> Mechanism chain
            <em>{机制 ? `${进度.已确认}/${进度.总数} confirmed` : 'Not extracted'}</em>
          </div>
          <div className={`ready-item ${证据?.length ? 'ok' : ''}`}>
            <span className="ready-dot" /> Evidence layer
            <em>{证据?.length ? `${证据.length} items` : 'Not coded (optional)'}</em>
          </div>
          <div className={`ready-item ${贝叶斯表.错误.length === 0 && 贝叶斯?.假说?.length >= 2 ? 'ok' : ''}`}>
            <span className="ready-dot" /> Bayesian comparison
            <em>
              {贝叶斯?.假说?.length >= 2 && 贝叶斯表.错误.length === 0
                ? 'Inputs valid'
                : 'Inputs incomplete'}
            </em>
          </div>
          <div className={`ready-item ${蒙特卡洛 ? 'ok' : ''}`}>
            <span className="ready-dot" /> Robustness check
            <em>{蒙特卡洛 ? `${蒙特卡洛.次数} runs` : 'Not run (optional)'}</em>
          </div>
        </div>

        {!记录 && (
          <div className="callout callout-warn">
            <strong>No simulation record yet.</strong>
            Run a simulation first, or import a previously exported JSON record, then return to export the full record.
            <button
              type="button"
              className="btn btn-ghost btn-xs"
              style={{ marginLeft: 10 }}
              onClick={on前往推演}
            >
              Go to simulation →
            </button>
          </div>
        )}

        {进度.总数 > 0 && !进度.完成 && (
          <div className="callout callout-warn">
            {进度.总数 - 进度.已确认} mechanism-chain steps are still unconfirmed. Export is not blocked, but the record will mark them as candidates.
          </div>
        )}

        <div className="row gap-sm wrap">
          <button type="button" className="btn btn-primary" onClick={下载研究包} disabled={!记录}>
            Download research bundle (integrated)
          </button>
          <button type="button" className="btn btn-ghost" onClick={下载规范JSON} disabled={!记录}>
            Download canonical JSON (legacy import)
          </button>
          <button type="button" className="btn btn-ghost" onClick={下载JSON} disabled={!记录}>
            Download English JSON (presentation)
          </button>
          <button type="button" className="btn btn-ghost" onClick={下载Markdown} disabled={!记录}>
            Download Markdown
          </button>
          <button type="button" className="btn btn-ghost" onClick={下载CSV} disabled={!记录}>
            Download CSV
          </button>
          <button type="button" className="btn btn-ghost" onClick={复制Markdown} disabled={!记录}>
            Copy Markdown
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => set预览((p) => !p)} disabled={!记录}>
            {预览 ? 'Hide preview' : 'Preview Markdown'}
          </button>
          <input
            ref={文件输入}
            type="file"
            accept=".json,application/json"
            className="visually-hidden"
            onChange={处理导入}
          />
          <button type="button" className="btn btn-ghost" onClick={() => 文件输入.current?.click()}>
            Import JSON record
          </button>
        </div>

        <p className="hint-line">
          The canonical JSON is the importable record. The English JSON is a presentation
          layer for international readers and is not accepted by the import button.
          Markdown can serve as an appendix; CSV supports row-by-row review of the decision
          log. Importing replaces the current workspace and is intended for restoring a
          previously exported canonical record.
        </p>
        {导入状态 && (
          <p className={`import-status ${导入状态.ok ? 'ok' : 'error'}`} role="status">
            {导入状态.文本}
          </p>
        )}
      </section>

      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>Integrated research bundle</h2>
            <p>
              The bundle is the unified research object: scenario, run, event trace,
              candidate mechanisms, researcher-coded evidence, Bayesian inputs,
              counterfactual experiments, and uncertainty results are linked by explicit IDs.
              Importing it restores every module, not only the simulation log.
            </p>
          </div>
        </div>

        <div className="readiness">
          <div className={`ready-item ${记录 ? 'ok' : ''}`}>
            <span className="ready-dot" /> Study ID
            <em>{研究包.study.study_id}</em>
          </div>
          <div className={`ready-item ${研究包.provenance.nodes.length > 1 ? 'ok' : ''}`}>
            <span className="ready-dot" /> Provenance
            <em>{研究包.provenance.nodes.length} nodes · {研究包.provenance.edges.length} edges</em>
          </div>
          <div className={`ready-item ${反事实 ? 'ok' : ''}`}>
            <span className="ready-dot" /> Counterfactual
            <em>{反事实 ? 'linked' : 'Not run (optional)'}</em>
          </div>
          <div className={`ready-item ${不确定性 ? 'ok' : ''}`}>
            <span className="ready-dot" /> Uncertainty
            <em>{不确定性 ? 'linked' : 'Not run (optional)'}</em>
          </div>
          <div className={`ready-item ${研究包校验.ok ? 'ok' : ''}`}>
            <span className="ready-dot" /> Cross-reference check
            <em>{研究包校验.ok ? 'Passed' : `${研究包校验.errors.length} error(s)`}</em>
          </div>
        </div>

        {研究包校验.ok ? (
          <p className="hint-line">
            All recorded module references resolve to existing scenario, run, event, and
            candidate IDs. Passing this check means the links are structurally valid; it does
            not validate the theory or the evidence.
          </p>
        ) : (
          <div className="callout callout-warn">
            <strong>Reference check failed.</strong>
            {研究包校验.errors.slice(0, 5).map((e) => <div key={e}>{e}</div>)}
          </div>
        )}

        <div className="row gap-sm wrap" style={{ marginTop: 12 }}>
          <button type="button" className="btn btn-ghost" onClick={运行复现} disabled={!记录}>
            Rerun and classify reproducibility
          </button>
        </div>
        {复现结果 && (
          <p className="hint-line">
            Reproduction level: <strong>{复现结果.level}</strong>.
            {复现结果.components?.run ? ` Run: ${复现结果.components.run.reason}` : ''}
            {复现结果.components?.uncertainty ? ` Monte Carlo: ${复现结果.components.uncertainty.reason}` : ''}
            {复现结果.components?.counterfactual ? ` Counterfactual: ${复现结果.components.counterfactual.reason}` : ''}
          </p>
        )}

        <label className="field">
          <span>Researcher notes carried in the bundle</span>
          <textarea
            value={备注 || ''}
            onChange={(e) => on更新备注?.(e.target.value)}
            rows={3}
            placeholder="Scope conditions, coding decisions, unresolved questions, or data-access notes."
          />
        </label>

        <details className="hint-line">
          <summary>Linked artifacts</summary>
          <ul>
            {研究包.provenance.nodes.slice(0, 24).map((n) => (
              <li key={n.id}>
                <code>{n.type}</code> · {n.label}
                {n.depends_on?.length ? ` ← ${n.depends_on.join(', ')}` : ''}
              </li>
            ))}
          </ul>
        </details>
      </section>

      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>What the record contains</h2>
            <p>The same record is readable by humans and computable again; JSON is the primary format, Markdown and CSV are reading and tabular views.</p>
          </div>
        </div>
        <div className="export-grid">
          <div className="export-item">
            <span className="export-no">01</span>
            <h3>Scenario and modeling assumptions</h3>
            <p>Research question, outcome variable, initial conditions, and each actor’s capability, resolve, risk tolerance, trust, and interest weights.</p>
          </div>
          <div className="export-item">
            <span className="export-no">02</span>
            <h3>Turn-by-turn decision log</h3>
            <p>Each actor’s action, six-term utility decomposition, selection probability, perceived threat, interaction events, and tension trajectory; counterfactual records also mark the researcher-forced round, actor, and action.</p>
          </div>
          <div className="export-item">
            <span className="export-no">03</span>
            <h3>Mechanisms, Bayes, and robustness</h3>
            <p>Candidate mechanism chain and confirmation status, prior and P(E|H) inputs, posterior comparison, and Monte Carlo outcome distribution.</p>
          </div>
        </div>
      </section>

      {预览 && 记录 && (
        <section className="panel">
          <div className="panel-head">
            <h2>Markdown preview</h2>
          </div>
          <pre className="markdown-preview">{导出英文Markdown(数据)}</pre>
        </section>
      )}
    </div>
  );
}

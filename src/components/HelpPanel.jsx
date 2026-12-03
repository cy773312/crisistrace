import React, { useEffect, useState } from 'react';
import { AI配置可用 } from '../logic/llmClient.js';

export default function HelpPanel({ aiConfig, on保存配置, on清除配置, on开始新会话 }) {
  const [表单, 设置表单] = useState(aiConfig);
  useEffect(() => 设置表单(aiConfig), [aiConfig]);

  const 更新 = (k, v) => 设置表单((f) => ({ ...f, [k]: v }));

  return (
    <div className="stack">
      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>What is CrisisTrace?</h2>
            <p>A multi-agent conflict simulation and analysis workbench built around Bayesian process tracing, for policy analysis, industrial competition, negotiation planning, and teaching. It places conflict scenarios, actor assumptions, and rival explanations in one reproducible workflow.</p>
          </div>
          <span className="badge badge-accent">CrisisTrace Pro</span>
        </div>

        <div className="grid-3">
          <div className="info-card">
            <h3>① Multi-agent decisions</h3>
            <p>Each actor evaluates enabled actions with a six-term weighted utility (ten action types, with scenario-specific aliases) and then samples an action probabilistically.</p>
          </div>
          <div className="info-card">
            <h3>② Learning and beliefs</h3>
            <p>Actors represent hostility beliefs with a Beta distribution, update α and β from action aggression, and adjust trust by prediction error (Rescorla–Wagner).</p>
          </div>
          <div className="info-card">
            <h3>③ Mechanism tracing</h3>
            <p>The simulation log is organized into candidate mechanism chains; only researcher-confirmed steps enter the interpretation.</p>
          </div>
        </div>

        <div className="callout callout-warn">
          <strong>It does three things:</strong>
          It organizes a scenario into simulatable assumptions, records decisions as a reviewable process, and turns key junctures into discussable mechanism chains. Hypothesis choice, evidence coding, and causal conclusions remain with the researcher.
        </div>
      </section>

      <section className="panel">
        <h2>Model card</h2>
        <ul className="plain-list">
          <li><strong>System type:</strong> rule-based multi-agent simulation; not machine learning and not generative AI.</li>
          <li><strong>Decision:</strong> six weighted terms (interest, security, reputation, cooperation, cost, escalation risk); softmax probabilities plus Gumbel-max sampling.</li>
          <li><strong>Beliefs:</strong> Beta distribution; α and β are pseudo-counts updated from action aggression.</li>
          <li><strong>Trust:</strong> adjusted by prediction error (Rescorla–Wagner rule).</li>
          <li><strong>Boundaries:</strong> parameters are modeling assumptions; no training, no empirical calibration; no automatic evidence interpretation or causal adjudication.</li>
        </ul>
      </section>

      <section className="panel">
        <h2>Recommended demo flow (about 3 minutes)</h2>
        <ol className="plain-list numbered">
          <li>On the Scenario page, choose “Cuban Missile Crisis (1962).”</li>
          <li>On the Actors page, inspect the capability, resolve, risk tolerance, and trust assumptions for the United States, Soviet Union, and Cuba.</li>
          <li>On the Simulation page, run with seed 22 and observe tension rise to a peak and then decline.</li>
          <li>Click any round to inspect selection probabilities and utility decompositions.</li>
          <li>Click ↻ beside a candidate action to lock it and rerun the counterfactual with the same seed.</li>
          <li>On the Mechanism page, extract candidate mechanisms and confirm them step by step.</li>
          <li>On the Bayesian page, compare “deterrence worked / mutual restraint / misperception and escalation.”</li>
          <li>On the Robustness page, run Monte Carlo and inspect the outcome distribution.</li>
          <li>On the Export page, download the JSON and Markdown records.</li>
        </ol>
        <p className="hint-line">The “Run demo” button prepares the data and navigates through this sequence automatically.</p>
      </section>

      <section className="panel">
        <h2>Full workflow without an API</h2>
        <p>
          By default, simulation, mechanism extraction, diagnostics, Bayesian comparison, Monte Carlo, and export all run locally in the browser, with no network requests, accounts, or API costs.
        </p>
        <ul className="plain-list">
          <li>Data stays in the local browser; exports are generated locally.</li>
          <li>The workspace autosaves to localStorage; after refresh, resume the last session from the welcome page.</li>
          <li>Random seed + scenario parameters + actor parameters = reproducible trajectory.</li>
          <li>The page includes no remote fonts, analytics scripts, or third-party tracking.</li>
        </ul>
      </section>

      <section className="panel">
        <h2>Local session</h2>
        <p>
          Autosave writes only to local localStorage and never uploads. Clearing the session removes the autosaved scenario, simulation, mechanism chain, Bayesian inputs, and robustness results, but does not delete files you have already downloaded.
        </p>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => {
            const 确认 =
              typeof window === 'undefined' ||
              window.confirm('Clear the local session and return to the welcome page? Downloaded files are unaffected.');
            if (确认) on开始新会话?.();
          }}
        >
          Clear local session and return home
        </button>
      </section>

      <section className="panel" id="api-settings">
        <div className="panel-head">
          <div>
            <h2>Optional text enhancement (API, off by default)</h2>
            <p>
              The model API is called only when you explicitly click “Generate actor statement.” It rewrites the existing decision log as a first-person statement; it does not participate in simulation or write academic judgments.
            </p>
          </div>
          <span className={`badge ${AI配置可用(aiConfig) ? 'badge-ok' : 'badge-dim'}`}>
            {AI配置可用(aiConfig) ? 'Configured (optional)' : 'Not configured · core workflow unaffected'}
          </span>
        </div>

        <div className="api-preset-row">
          <span>Quick fill:</span>
          <button
            type="button"
            className="btn btn-ghost btn-xs"
            onClick={() =>
              设置表单((f) => ({
                ...f,
                提供方: 'openai',
                baseUrl: 'https://api.deepseek.com/v1',
                模型: 'deepseek-flash',
              }))
            }
          >
            DeepSeek (official preset)
          </button>
          <span className="muted">Uses an OpenAI-compatible endpoint; the preset fills in the official current deepseek-flash model.</span>
        </div>

        <div className="form-grid">
          <label className="field">
            <span>Provider</span>
            <select value={表单.提供方} onChange={(e) => 更新('提供方', e.target.value)}>
              <option value="openai">OpenAI-compatible endpoint</option>
              <option value="anthropic">Anthropic</option>
            </select>
          </label>
          <label className="field">
            <span>Model name</span>
            <input value={表单.模型} onChange={(e) => 更新('模型', e.target.value)} placeholder="e.g. deepseek-flash" />
          </label>
          <label className="field field-wide">
            <span>Base URL</span>
            <input value={表单.baseUrl} onChange={(e) => 更新('baseUrl', e.target.value)} />
          </label>
          <label className="field field-wide">
            <span>API key (local localStorage only; never written to exports)</span>
            <input
              type="password"
              value={表单.apiKey}
              onChange={(e) => 更新('apiKey', e.target.value)}
              placeholder="sk-..."
              autoComplete="off"
            />
          </label>
        </div>

        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={表单.启用}
            onChange={(e) => 更新('启用', e.target.checked)}
          />
          <span>Allow me to call this API from the Simulation page to generate actor statements</span>
        </label>

        <div className="row gap-sm">
          <button type="button" className="btn btn-primary btn-sm" onClick={() => on保存配置(表单)}>
            Save configuration
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => {
              on清除配置();
              设置表单({ ...表单, apiKey: '', 启用: false });
            }}
          >
            Clear key and configuration
          </button>
        </div>

        <div className="callout">
          Requests are sent only when you click “Generate actor statement.” The key stays on this machine and is never included in exports. Generated text is a draft statement; academic judgment remains yours. Other features work without configuration.
        </div>
      </section>

      <section className="panel">
        <h2>Glossary</h2>
        <p className="hint-line" style={{ marginTop: 0 }}>
          These terms appear on the Simulation page and decision cards; you can revisit them as needed.
        </p>
        <dl className="glossary">
          <div>
            <dt>Weighted utility</dt>
            <dd>Six benefit and constraint terms are weighted and summed into a comparable action score; this is not an expected value over outcome probabilities.</dd>
          </div>
          <div>
            <dt>softmax / Gumbel-max</dt>
            <dd>Utilities are converted into selection probabilities and sampled; the highest score is not always chosen, and a fixed seed reproduces the draw.</dd>
          </div>
          <div>
            <dt>Beta-distribution belief</dt>
            <dd>Two pseudo-counts, α and β, represent hostility beliefs; they are updated from observed action aggression.</dd>
          </div>
          <div>
            <dt>Rescorla–Wagner</dt>
            <dd>Trust is adjusted step by step by the prediction error “actual cooperation − prior trust.”</dd>
          </div>
          <div>
            <dt>Monte Carlo</dt>
            <dd>Repeatedly perturb parameters and rerun to inspect the outcome distribution rather than a single trajectory.</dd>
          </div>
          <div>
            <dt>One-factor sensitivity</dt>
            <dd>Change one attribute at a time and compare the escalation frequency with baseline.</dd>
          </div>
        </dl>
      </section>

      <section className="panel">
        <h2>Method and sources</h2>
        <ul className="plain-list">
          <li><strong>Simulation results</strong> give one possible trajectory under modeling assumptions, useful for comparing conditions and mechanisms.</li>
          <li><strong>Candidate mechanism chains</strong> are extracted from the log; researcher-confirmed steps enter the interpretation and the confirmation status is exported.</li>
          <li><strong>Bayesian numbers</strong> use researcher-entered priors and P(E|H); the system performs normalization.</li>
          <li><strong>Historical comparison</strong> supports teaching and helps identify differences between model trajectories and the historical record.</li>
          <li><strong>Optional API text</strong> is stored as draft statements, separately from mechanism chains and Bayesian inputs.</li>
        </ul>
        <p className="hint-line">
          Researcher judgment first, pure-function computation, local storage, and reproducible export are the basic design principles.
        </p>
      </section>
    </div>
  );
}

import React from 'react';
import ConflictPreview from './ConflictPreview.jsx';
import { 结局英 } from '../i18n/en.js';

function 标识() {
  return (
    <svg className="brand-mark" viewBox="0 0 48 48" aria-hidden="true">
      <circle cx="24" cy="24" r="21" fill="none" stroke="currentColor" strokeWidth="1.4" opacity="0.5" />
      <circle cx="24" cy="24" r="13" fill="none" stroke="currentColor" strokeWidth="1.4" opacity="0.75" />
      <circle cx="24" cy="24" r="4.5" fill="currentColor" />
      <path d="M24 3v9M24 36v9M3 24h9M36 24h9" stroke="currentColor" strokeWidth="1.4" opacity="0.6" />
      <path d="M38 10l-6 6M10 38l6-6M38 38l-6-6M10 10l6 6" stroke="currentColor" strokeWidth="1.2" opacity="0.35" />
    </svg>
  );
}

const 快速入口 = [
  { 目的地: 'simulation', 序号: '01', 标题: 'See a simulation', 说明: 'How tension rises and falls across turns' },
  { 目的地: 'mechanism', 序号: '02', 标题: 'Read a mechanism chain', 说明: 'Candidate steps, traceable anchors, and confirmation' },
  { 目的地: 'evidence', 序号: '03', 标题: 'Compare rival explanations', 说明: 'Researcher-supplied priors, P(E|H), and P(E|¬H)' },
];

export default function WelcomeScreen({
  on演示,
  on进入,
  on说明,
  on打开导读,
  on快速体验,
  上次会话,
  on继续,
}) {
  return (
    <div className="welcome">
      <div className="welcome-glow" />
      <header className="welcome-top">
        <div className="brand">
          <span className="brand-icon">
            <标识 />
          </span>
          <span className="brand-name">CrisisTrace</span>
          <span className="brand-sub">Crisis Analysis Workbench</span>
        </div>
        <div className="welcome-top-actions">
          <button type="button" className="btn btn-ghost btn-sm" onClick={on打开导读}>
            Demo guide
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={on说明}>
            Methods &amp; limits
          </button>
        </div>
      </header>

      <main className="welcome-main">
        <div className="welcome-hero">
          <div className="welcome-copy">
            <span className="welcome-badge">Research software · browser-based · offline by default</span>
            <h1>
              <span>Multi-agent simulation</span>
              <span className="welcome-sep">×</span>
              <br />
              <span className="welcome-title-accent">process tracing</span>
            </h1>
            <p className="welcome-hook">
              <span>Model the process</span> · not the outcome
            </p>
            <p className="welcome-lead">
              An interactive research environment for crisis analysis: several bounded-rational
              actors weigh interests, risk, and trust; the system records every choice, turns the
              log into candidate mechanism steps, and lets the researcher compare rival explanations
              with explicit Bayesian inputs.
            </p>

            <div className="welcome-actions">
              <button
                type="button"
                className="btn btn-primary btn-lg"
                onClick={() => on快速体验?.('simulation')}
              >
                ▶ 3-minute tour
              </button>
              <button type="button" className="btn btn-ghost btn-lg" onClick={on演示}>
                Full 8-step demo
              </button>
              <button type="button" className="btn btn-ghost btn-lg" onClick={on进入}>
                Explore freely
              </button>
            </div>
            <p className="hero-note">Bayesian process tracing · no API required · offline · single HTML file</p>

            {上次会话 && (
              <button type="button" className="resume-card" onClick={on继续}>
                <span className="resume-kicker">Resume last session</span>
                <strong>{上次会话.场景名称}</strong>
                <em>
                  {结局英(上次会话.结局)} · {上次会话.保存时间}
                </em>
                <span className="resume-arrow">→</span>
              </button>
            )}
          </div>

          <ConflictPreview />
        </div>

        <section className="quick-path">
          <div className="quick-path-head">
            <div>
              <span className="quick-kicker">Quick tour</span>
              <strong>Understand the system in three minutes</strong>
            </div>
            <span className="quick-note">Each entry prepares the Cuban missile crisis example data.</span>
          </div>
          <div className="quick-grid">
            {快速入口.map((入口) => (
              <button
                type="button"
                className="quick-card"
                key={入口.序号}
                onClick={() => on快速体验?.(入口.目的地)}
              >
                <span className="quick-no">{入口.序号}</span>
                <span className="quick-copy">
                  <strong>{入口.标题}</strong>
                  <em>{入口.说明}</em>
                </span>
                <span className="quick-arrow">→</span>
              </button>
            ))}
          </div>
        </section>

        <div className="welcome-metrics">
          <div>
            <strong>0</strong>
            <span>cloud API dependencies</span>
          </div>
          <div>
            <strong>10</strong>
            <span>action types</span>
          </div>
          <div>
            <strong>8</strong>
            <span>research steps</span>
          </div>
          <div>
            <strong>100%</strong>
            <span>local &amp; reproducible</span>
          </div>
        </div>

        <div className="welcome-cards">
          <article>
            <span className="welcome-card-no">01</span>
            <h3>No black-box decisions</h3>
            <p>Every action carries a selection probability, a six-term utility decomposition, and perceived threat.</p>
          </article>
          <article>
            <span className="welcome-card-no">02</span>
            <h3>From simulation to mechanism</h3>
            <p>Key turns become candidate mechanism steps with traceable anchors; confirmation stays with the researcher.</p>
          </article>
          <article>
            <span className="welcome-card-no">03</span>
            <h3>Reproducible and portable</h3>
            <p>Seeded simulations, JSON/Markdown/CSV export, and a single offline HTML file.</p>
          </article>
        </div>

        <p className="welcome-foot">
          Core workflow runs without an API · workspace stays in this browser ·
          all academic judgments are entered by the researcher
        </p>
      </main>
    </div>
  );
}

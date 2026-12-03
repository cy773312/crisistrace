import React from 'react';

export default function DemoBar({ step, index, total, onNext, onPrev, onExit }) {
  return (
    <div className="demo-bar" role="region" aria-label="Demo tour">
      <div className="demo-progress">
        {Array.from({ length: total }).map((_, i) => (
          <span key={i} className={`demo-dot ${i <= index ? 'done' : ''}`} />
        ))}
      </div>
      <div className="demo-text">
        <strong>{step.title}</strong>
        <span>{step.detail}</span>
      </div>
      <div className="demo-actions">
        <span className="demo-count">
          {index + 1} / {total}
        </span>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={onPrev}
          disabled={index === 0}
        >
          Previous
        </button>
        <button type="button" className="btn btn-primary btn-sm" onClick={onNext}>
          {index === total - 1 ? 'Finish demo' : 'Next'}
        </button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onExit}>
          Exit
        </button>
      </div>
    </div>
  );
}

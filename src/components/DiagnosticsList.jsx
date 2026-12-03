import React from 'react';
import { 英文严重程度, 英文诊断类型 } from '../i18n/en.js';

const 严重程度样式 = {
  高: 'sev-high',
  中: 'sev-mid',
  低: 'sev-low',
};

export default function DiagnosticsList({ items = [] }) {
  if (!items.length) {
    return (
      <div className="diagnostics-empty">
        <span className="dot-ok" /> No structural prompts found. Research judgment remains with the researcher.
      </div>
    );
  }
  return (
    <div className="diagnostics">
      {items.map((d) => (
        <div className={`diagnostic ${严重程度样式[d.严重程度] || 'sev-low'}`} key={d.id}>
          <span className="diagnostic-sev">{英文严重程度[d.严重程度] || d.严重程度}</span>
          <span className="diagnostic-type">{英文诊断类型[d.类型] || d.类型}</span>
          <span className="diagnostic-text">{d.描述}</span>
        </div>
      ))}
    </div>
  );
}

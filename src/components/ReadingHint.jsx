import React from 'react';

export default function ReadingHint({ title = 'How to read', children }) {
  return (
    <div className="reading-hint">
      <strong>{title}</strong>
      <span>{children}</span>
    </div>
  );
}

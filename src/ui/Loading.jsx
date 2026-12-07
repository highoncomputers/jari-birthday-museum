import React from 'react';

const MESSAGES = [
  'Warming the golden light…',
  'Arranging the roses…',
  'Hanging your photographs…',
  'Placing the last candle…',
  'Opening the doors…'
];

export function Loading({ progress, museum }) {
  const pct = Math.max(0, Math.min(100, progress || 0));
  const message = MESSAGES[Math.min(MESSAGES.length - 1, Math.floor((pct / 100) * MESSAGES.length))];
  return (
    <div className="loading">
      <div className="loading-glow" />
      <div className="loading-card">
        <div className="loading-mark">J</div>
        <p className="loading-eyebrow">{museum.museumName}</p>
        <h2>{museum.loadingLabel}</h2>
        <div className="loading-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow={pct}>
          <div className="loading-fill" style={{ width: `${pct}%` }} />
        </div>
        <div className="loading-meta">
          <span>{message}</span>
          <span>{pct}%</span>
        </div>
      </div>
    </div>
  );
}

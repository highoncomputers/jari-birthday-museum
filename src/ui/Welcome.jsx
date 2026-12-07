import React from 'react';

export function Welcome({ museum, onEnter }) {
  const petals = Array.from({ length: 14 });
  return (
    <div className="welcome">
      <div className="welcome-vignette" />
      <div className="welcome-rays" />
      <div className="petal-field" aria-hidden="true">
        {petals.map((_, i) => (
          <span
            key={i}
            className="petal"
            style={{
              left: `${(i * 37 + 9) % 96}%`,
              animationDelay: `${(i * 1.7) % 14}s`,
              animationDuration: `${16 + (i % 7) * 2.4}s`,
              transform: `scale(${0.5 + (i % 5) * 0.16})`
            }}
          />
        ))}
      </div>

      <header className="welcome-brand">
        <span className="brand-mark">J</span>
        <span>{museum.museumName}</span>
      </header>

      <main className="welcome-card">
        <div className="welcome-ornament" aria-hidden="true">
          <svg viewBox="0 0 320 40" role="presentation">
            <path d="M4 20h92M224 20h92" stroke="currentColor" strokeWidth="1" />
            <path d="M112 20c12-14 24-14 36 0 12-14 24-14 36 0" fill="none" stroke="currentColor" strokeWidth="1" />
            <circle cx="160" cy="20" r="3.2" fill="currentColor" />
            <path d="M128 27c4 3 8 3 12 0M180 27c4 3 8 3 12 0" fill="none" stroke="currentColor" strokeWidth="0.8" />
          </svg>
        </div>

        <p className="welcome-eyebrow">{museum.welcomeEyebrow}</p>
        <h1 className="welcome-title">{museum.welcomeMain}</h1>
        <p className="welcome-sub">{museum.welcomeSub}</p>

        <button type="button" className="enter-button" onClick={onEnter}>
          <span>{museum.enterLabel}</span>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        <p className="welcome-note">Best with sound · take your time, this place is yours</p>
      </main>

      <footer className="welcome-footer">
        <span>Memories · roses · golden light</span>
      </footer>
    </div>
  );
}

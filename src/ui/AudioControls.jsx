import React, { useState } from 'react';
import { useMuseum } from '../store.js';

function SpeakerIcon({ muted }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 9.5v5h3.2L12 18V6L7.2 9.5H4z" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      {muted ? (
        <path d="M15 9l5 6M20 9l-5 6" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      ) : (
        <>
          <path d="M15.5 9.2a4 4 0 010 5.6" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M18 7a7.4 7.4 0 010 10" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

export function AudioControls() {
  const muted = useMuseum((state) => state.muted);
  const volume = useMuseum((state) => state.volume);
  const setMuted = useMuseum((state) => state.setMuted);
  const setVolume = useMuseum((state) => state.setVolume);
  const [open, setOpen] = useState(false);

  return (
    <div className="audio-controls">
      <button
        type="button"
        className="icon-button"
        aria-label={muted ? 'Unmute music' : 'Mute music'}
        onClick={() => setMuted(!muted)}
      >
        <SpeakerIcon muted={muted} />
      </button>
      <button
        type="button"
        className="icon-button small"
        aria-label="Music volume"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 9l4 6M14 9l4 6" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      </button>
      {open && (
        <div className="volume-pop">
          <span>Music</span>
          <input
            type="range"
            min="0"
            max="100"
            value={Math.round(volume * 100)}
            aria-label="Music volume"
            onChange={(event) => {
              const value = Number(event.target.value) / 100;
              setVolume(value);
              if (value > 0 && muted) setMuted(false);
            }}
          />
          <span className="volume-value">{Math.round((muted ? 0 : volume) * 100)}</span>
        </div>
      )}
    </div>
  );
}

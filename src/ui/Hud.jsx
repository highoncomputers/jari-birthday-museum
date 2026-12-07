import React, { useEffect } from 'react';
import { useMuseum } from '../store.js';
import { AudioControls } from './AudioControls.jsx';
import { Joystick } from './Joystick.jsx';

export function Hud({ museum, coarse, paused }) {
  const focus = useMuseum((state) => state.focus);
  const overlay = useMuseum((state) => state.overlay);
  const helpOpen = useMuseum((state) => state.helpOpen);
  const firstHint = useMuseum((state) => state.firstHint);
  const toast = useMuseum((state) => state.toast);
  const dismissHint = useMuseum((state) => state.dismissHint);
  const setHelp = useMuseum((state) => state.setHelp);
  const showToast = useMuseum((state) => state.showToast);
  const openPhoto = useMuseum((state) => state.openPhoto);
  const openLetter = useMuseum((state) => state.openLetter);
  const celebrate = useMuseum((state) => state.celebrate);

  useEffect(() => {
    if (!firstHint) return;
    const timer = setTimeout(dismissHint, 11000);
    return () => clearTimeout(timer);
  }, [firstHint, dismissHint]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => showToast(null), 2600);
    return () => clearTimeout(timer);
  }, [toast, showToast]);

  useEffect(() => {
    if (focus) dismissHint();
  }, [focus, dismissHint]);

  const showCaption = focus && !paused && !overlay;

  return (
    <>
      <header className="hud-top">
        <div className="hud-brand">
          <span className="hud-mark">J</span>
          <span className="hud-title">{museum.museumName}</span>
        </div>
        <div className="hud-actions">
          <AudioControls />
          <button
            type="button"
            className="icon-button"
            aria-label="How to explore"
            onClick={() => setHelp(true)}
          >
            <span className="help-glyph">?</span>
          </button>
        </div>
      </header>

      <div className={`crosshair ${showCaption ? 'active' : ''}`} aria-hidden="true">
        <span />
      </div>

      {showCaption && (
        <button
          type="button"
          className="focus-caption"
          onClick={() => {
            if (focus.type === 'letter') openLetter();
            else if (focus.type === 'cake') celebrate();
            else openPhoto(focus.index);
          }}
        >
          <span className="focus-kicker">
            {focus.type === 'letter' ? 'A letter for you' : focus.type === 'cake' ? 'A birthday wish' : 'A memory'}
          </span>
          <span className="focus-title">{focus.title}</span>
          <span className="focus-action">
            {focus.type === 'cake'
              ? coarse
                ? 'tap to make a wish'
                : 'click or press E to make a wish'
              : coarse
                ? 'tap to open'
                : 'click or press E to open'}
          </span>
        </button>
      )}

      {firstHint && !overlay && !helpOpen && (
        <div className="hint-pill" role="status">
          <span className="hint-dot" />
          {coarse ? museum.hintMobile : museum.hintDesktop}
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}

      <Joystick />

      {helpOpen && (
        <div className="modal-backdrop help-backdrop" onClick={() => setHelp(false)}>
          <div className="help-card" onClick={(event) => event.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="help-title">
            <button type="button" className="close-button" aria-label="Close help" onClick={() => setHelp(false)}>
              <span />
              <span />
            </button>
            <p className="eyebrow">A little guidance</p>
            <h2 id="help-title">Wander freely.</h2>
            <p className="help-lead">There is no hurry here, and nothing to win. Only memories to find.</p>
            <div className="help-grid">
              <div>
                <span className="help-icon">◉</span>
                <h3>Walk</h3>
                <p>{coarse ? 'Use the golden joystick at the bottom left.' : 'Use W A S D or the arrow keys.'}</p>
              </div>
              <div>
                <span className="help-icon">↻</span>
                <h3>Look around</h3>
                <p>{coarse ? 'Drag anywhere on the screen to turn.' : 'Drag with the mouse to turn.'}</p>
              </div>
              <div>
                <span className="help-icon">▭</span>
                <h3>Open a memory</h3>
                <p>{coarse ? 'Come close and tap a framed photograph.' : 'Come close, then click a photograph or press E.'}</p>
              </div>
              <div>
                <span className="help-icon">✉</span>
                <h3>The letter</h3>
                <p>Walk to the last room and open the envelope on the pedestal.</p>
              </div>
            </div>
            <button type="button" className="btn-gold" onClick={() => setHelp(false)}>
              Continue exploring
            </button>
          </div>
        </div>
      )}
    </>
  );
}

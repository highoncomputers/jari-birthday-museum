import React, { useEffect } from 'react';
import { useMuseum } from '../store.js';
import letter from '../../content/letter.json';

export function LetterModal() {
  const closeOverlay = useMuseum((state) => state.closeOverlay);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeOverlay();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [closeOverlay]);

  return (
    <div className="modal-backdrop letter-backdrop" onClick={closeOverlay}>
      <div className="letter-shell" onClick={(event) => event.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="letter-title">
        <button type="button" className="close-button" aria-label="Close letter" onClick={closeOverlay}>
          <span />
          <span />
        </button>
        <div className="letter-paper">
          <div className="letter-wax" aria-hidden="true">
            <span>J</span>
          </div>
          <p className="eyebrow">A letter, sealed with love</p>
          <h2 id="letter-title">{letter.heading}</h2>
          <p className="letter-salutation">{letter.salutation}</p>
          <div className="letter-body">
            {letter.paragraphs.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>
          <p className="letter-closing">{letter.closing}</p>
          <p className="letter-signature">{letter.signature}</p>
          <div className="letter-rule" />
          <p className="letter-footnote">Happy birthday, Jari. Always.</p>
        </div>
      </div>
    </div>
  );
}

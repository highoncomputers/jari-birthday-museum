import React from 'react';
import { useMuseum } from '../store.js';
import { AudioControls } from './AudioControls.jsx';

/**
 * A calm, scrollable version of the museum for devices where WebGL is not
 * available. It shows every photograph and the letter, so nothing is lost.
 */
export function FlatMuseum({ photos, museum }) {
  const openPhoto = useMuseum((state) => state.openPhoto);
  const openLetter = useMuseum((state) => state.openLetter);

  return (
    <div className="flat-museum">
      <header className="flat-header">
        <div className="hud-brand">
          <span className="hud-mark">J</span>
          <span className="flat-title">{museum.museumName}</span>
        </div>
        <div className="hud-actions">
          <AudioControls />
        </div>
      </header>

      <main className="flat-main">
        <p className="eyebrow">A private collection · made with love</p>
        <h1>Every memory, in one quiet room.</h1>
        <p className="flat-lead">{museum.flatNote || 'The 3D tour is not available on this device, so here is the whole collection in a simple gallery.'}</p>

        <button type="button" className="flat-letter" onClick={openLetter}>
          <span className="flat-letter-mark">✉</span>
          <span>
            <strong>To My Favourite Person ❤️</strong>
            <em>Open your birthday letter</em>
          </span>
        </button>

        <div className="flat-grid">
          {photos.map((photo, index) => (
            <button
              type="button"
              className="flat-card"
              key={photo.id}
              onClick={() => openPhoto(index)}
            >
              <span className="flat-photo">
                <img src={photo.image} alt={photo.title} loading="lazy" decoding="async" />
              </span>
              <span className="flat-card-title">{photo.title}</span>
              {photo.date && <span className="flat-card-date">{photo.date}</span>}
            </button>
          ))}
        </div>

        <footer className="flat-footer">
          <span>Memories · roses · golden light</span>
        </footer>
      </main>
    </div>
  );
}

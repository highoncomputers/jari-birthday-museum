import React, { useEffect, useState } from 'react';
import { useMuseum } from '../store.js';

export function PhotoModal({ photos, index }) {
  const closeOverlay = useMuseum((state) => state.closeOverlay);
  const openPhoto = useMuseum((state) => state.openPhoto);
  const photo = photos[index];
  const [loaded, setLoaded] = useState(false);
  const [src, setSrc] = useState(photo?.fullImage || '');

  useEffect(() => {
    setLoaded(false);
    setSrc(photo?.fullImage || '');
  }, [photo?.fullImage]);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeOverlay();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        openPhoto((index + 1) % photos.length);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        openPhoto((index - 1 + photos.length) % photos.length);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [index, photos.length, closeOverlay, openPhoto]);

  if (!photo) return null;

  return (
    <div className="modal-backdrop photo-backdrop" onClick={closeOverlay}>
      <div className="photo-viewer" onClick={(event) => event.stopPropagation()} role="dialog" aria-modal="true" aria-label={photo.title}>
        <button type="button" className="close-button" aria-label="Close memory" onClick={closeOverlay}>
          <span />
          <span />
        </button>

        <div className="photo-stage">
          {!loaded && <div className="photo-loading"><span /></div>}
          <div className={`photo-image-frame ${loaded ? 'is-loaded' : ''}`}>
            {src ? (
              <img
                src={src}
                alt={photo.title}
                onLoad={() => setLoaded(true)}
                onError={() => {
                  if (src !== photo.image) {
                    setSrc(photo.image);
                  } else {
                    setLoaded(true);
                  }
                }}
              />
            ) : (
              <div className="photo-missing">This photograph could not be loaded.</div>
            )}
          </div>
        </div>

        <div className="photo-text">
          <p className="eyebrow">A memory · {String(index + 1).padStart(2, '0')} / {photos.length}</p>
          <h2>{photo.title}</h2>
          {photo.message && <p className="photo-message">“{photo.message}”</p>}
          {photo.date && <p className="photo-date">{photo.date}</p>}
          {photo.description && <p className="photo-description">{photo.description}</p>}

          {photos.length > 1 && (
            <div className="photo-nav">
              <button type="button" aria-label="Previous memory" onClick={() => openPhoto((index - 1 + photos.length) % photos.length)}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
                <span>Previous</span>
              </button>
              <button type="button" aria-label="Next memory" onClick={() => openPhoto((index + 1) % photos.length)}>
                <span>Next</span>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

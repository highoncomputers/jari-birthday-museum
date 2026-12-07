import React, { Component, Suspense, useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import '@fontsource/cormorant-garamond/400.css';
import '@fontsource/cormorant-garamond/500.css';
import '@fontsource/cormorant-garamond/600.css';
import '@fontsource/cormorant-garamond/700.css';
import '@fontsource/cormorant-garamond/400-italic.css';
import '@fontsource/great-vibes/400.css';
import '@fontsource/jost/300.css';
import '@fontsource/jost/400.css';
import '@fontsource/jost/500.css';
import './styles/global.css';

import { useMuseum } from './store.js';
import { museumMusic } from './audio/AmbientMusic.js';
import photosData from './data/photos.json';
import { fetchPublishedPhotos, readCachedPhotos } from './data/publishedPhotos.js';
import museum from '../content/museum.json';
import { Museum } from './scene/Museum.jsx';
import { Welcome } from './ui/Welcome.jsx';
import { Loading } from './ui/Loading.jsx';
import { Hud } from './ui/Hud.jsx';
import { PhotoModal } from './ui/PhotoModal.jsx';
import { LetterModal } from './ui/LetterModal.jsx';
import { FlatMuseum } from './ui/FlatMuseum.jsx';

function canUseWebGL() {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl'))
    );
  } catch {
    return false;
  }
}

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  openSimpleGallery = () => {
    useMuseum.getState().setFlat(true);
    useMuseum.getState().ready();
    this.setState({ error: null });
  };

  render() {
    if (this.state.error) {
      return (
        <div className="fatal">
          <div className="fatal-card">
            <p className="eyebrow">A small pause</p>
            <h1>The 3D museum could not open.</h1>
            <p>
              This is usually a temporary graphics issue. Reloading almost always fixes it — or
              open the simple gallery and every memory is still here.
            </p>
            <div className="fatal-actions">
              <button type="button" className="btn-gold" onClick={this.openSimpleGallery}>
                Open the simple gallery
              </button>
              <button type="button" className="btn-quiet" onClick={() => window.location.reload()}>
                Reload the museum
              </button>
            </div>
            <details>
              <summary>Technical detail</summary>
              <pre>{String(this.state.error?.message || this.state.error)}</pre>
            </details>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function App() {
  const phase = useMuseum((state) => state.phase);
  const progress = useMuseum((state) => state.progress);
  const overlay = useMuseum((state) => state.overlay);
  const helpOpen = useMuseum((state) => state.helpOpen);
  const muted = useMuseum((state) => state.muted);
  const volume = useMuseum((state) => state.volume);
  const enter = useMuseum((state) => state.enter);
  const setVolume = useMuseum((state) => state.setVolume);
  const setProgress = useMuseum((state) => state.setProgress);
  const flat = useMuseum((state) => state.flat);
  const setFlat = useMuseum((state) => state.setFlat);
  const setStorePhotos = useMuseum((state) => state.setPhotos);
  const [webgl] = useState(canUseWebGL);
  const [photos, setPhotoList] = useState(() => readCachedPhotos() || photosData);

  const coarse = useMemo(
    () => typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches,
    []
  );

  useEffect(() => {
    document.getElementById('boot')?.remove();
    if (museum.musicVolume != null) setVolume(museum.musicVolume);
    if (!webgl) setFlat(true);
  }, [setVolume, setFlat, webgl]);

  useEffect(() => {
    setStorePhotos(photos);
  }, [photos, setStorePhotos]);

  // Prefer the photographs published with the public repository, so adding or
  // replacing one there updates the museum without a new build. The bundled
  // collection is the offline fallback, and the last published list is cached.
  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams(window.location.search);
    const remoteBase = params.has('remote') ? params.get('remote') : museum.remoteBase;
    fetchPublishedPhotos(remoteBase).then((list) => {
      if (cancelled || !list?.length) return;
      setPhotoList((previous) => {
        const unchanged =
          previous.length === list.length &&
          previous.every(
            (photo, index) =>
              photo.id === list[index].id &&
              photo.image === list[index].image &&
              photo.title === list[index].title &&
              photo.message === list[index].message
          );
        return unchanged ? previous : list;
      });
    });
    return () => {
      cancelled = true;
    };
  }, []);


  useEffect(() => {
    museumMusic.setVolume(volume);
  }, [volume]);

  useEffect(() => {
    museumMusic.setMuted(muted);
  }, [muted]);

  const handleEnter = () => {
    museumMusic.start(museum.musicFile || '').catch(() => {});
    museumMusic.setVolume(volume);
    museumMusic.setMuted(muted);
    enter();
    if (flat) {
      setProgress(100);
      window.setTimeout(() => useMuseum.getState().ready(), 650);
    }
  };

  return (
    <ErrorBoundary>
      {phase === 'welcome' && <Welcome museum={museum} onEnter={handleEnter} />}

      {phase !== 'welcome' && !flat && (
        <div className="scene-shell">
          <Canvas
            dpr={coarse ? [1, 1.6] : [1, 2]}
            shadows={false}
            frameloop="always"
            camera={{ fov: coarse ? 66 : 62, near: 0.05, far: 90, position: [0, 1.62, 13.35] }}
            gl={{ antialias: !coarse, powerPreference: 'high-performance', alpha: false, stencil: false }}
            onCreated={({ gl, scene }) => {
              gl.toneMapping = THREE.ACESFilmicToneMapping;
              gl.toneMappingExposure = 0.94;
              gl.outputColorSpace = THREE.SRGBColorSpace;
              const pmrem = new THREE.PMREMGenerator(gl);
              const environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
              scene.environment = environment;
              scene.environmentIntensity = 0.32;
              pmrem.dispose();
              if (typeof window !== 'undefined') window.__SCENE__ = scene;
            }}
          >
            <Suspense fallback={null}>
              <Museum
                photos={photos}
                onProgress={(loaded, total) => {
                  setProgress(total ? Math.round((loaded / total) * 100) : 100);
                }}
              />
            </Suspense>
          </Canvas>
          <div className="scene-vignette" aria-hidden="true" />
        </div>
      )}

      {phase === 'loading' && <Loading progress={progress} museum={museum} />}
      {phase === 'museum' && flat && <FlatMuseum photos={photos} museum={museum} />}
      {phase === 'museum' && !flat && <Hud museum={museum} coarse={coarse} paused={Boolean(overlay) || helpOpen} />}
      {phase === 'museum' && overlay?.type === 'photo' && (
        <PhotoModal photos={photos} index={overlay.index} />
      )}
      {phase === 'museum' && overlay?.type === 'letter' && <LetterModal museum={museum} />}
    </ErrorBoundary>
  );
}

createRoot(document.getElementById('root')).render(<App />);

// A small, read-only handle for automated smoke tests and for the family to
// inspect the museum from the browser console. Nothing here changes content.
if (typeof window !== 'undefined') {
  window.__JARI_MUSEUM__ = {
    store: useMuseum,
    getPhotos: () => useMuseum.getState().photos,
    openPhoto: (index) => useMuseum.getState().openPhoto(index),
    openLetter: () => useMuseum.getState().openLetter(),
    closeOverlay: () => useMuseum.getState().closeOverlay()
  };
}

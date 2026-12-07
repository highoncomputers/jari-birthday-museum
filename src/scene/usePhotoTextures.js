import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

/**
 * Loads the wall-sized photographs one by one, with a gentle fallback if a
 * file is missing. The museum never breaks because of one unavailable image.
 */
export function usePhotoTextures(photos, onProgress) {
  const [textures, setTextures] = useState({});
  const [failed, setFailed] = useState([]);
  const progressRef = useRef({ loaded: 0, total: photos.length });
  const [ready, setReady] = useState(photos.length === 0);

  useEffect(() => {
    let alive = true;
    const loader = new THREE.TextureLoader();
    const loadedTextures = [];
    let loaded = 0;
    const total = photos.length;
    progressRef.current = { loaded: 0, total };
    if (total === 0) {
      setReady(true);
      return () => {};
    }
    setReady(false);
    setTextures({});
    setFailed([]);

    const finishOne = (id, texture) => {
      if (!alive) {
        texture?.dispose();
        return;
      }
      loaded++;
      if (texture) {
        loadedTextures.push(texture);
        setTextures((current) => ({ ...current, [id]: texture }));
      } else {
        setFailed((current) => [...current, id]);
      }
      onProgress?.(loaded, total);
      if (loaded >= total) setReady(true);
    };

    photos.forEach((photo) => {
      loader.load(
        photo.image,
        (texture) => {
          texture.colorSpace = THREE.SRGBColorSpace;
          texture.anisotropy = 4;
          texture.minFilter = THREE.LinearMipmapLinearFilter;
          texture.magFilter = THREE.LinearFilter;
          texture.generateMipmaps = true;
          finishOne(photo.id, texture);
        },
        undefined,
        () => finishOne(photo.id, null)
      );
    });

    return () => {
      alive = false;
      loadedTextures.forEach((texture) => texture.dispose());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [photos.map((p) => p.id).join('|')]);

  return { textures, failed, ready };
}

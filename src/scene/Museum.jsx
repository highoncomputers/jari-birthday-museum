import React from 'react';
import { Sparkles } from '@react-three/drei';
import { Architecture } from './Architecture.jsx';
import { Furniture } from './Furniture.jsx';
import { Gallery } from './Gallery.jsx';
import { LetterPedestal } from './LetterPedestal.jsx';
import { Celebration } from './Celebration.jsx';
import { Player } from './Player.jsx';
import { PointerLook } from './PointerLook.jsx';

export function Museum({ photos, onProgress }) {
  return (
    <>
      <fogExp2 attach="fog" args={['#cbb093', 0.015]} />
      <ambientLight intensity={0.2} color="#ffe6c8" />
      <hemisphereLight args={['#fff1dc', '#54382a', 0.32]} />
      <directionalLight position={[5, 9, 7]} intensity={0.8} color="#ffe0b8" />
      <directionalLight position={[-6, 7, -8]} intensity={0.22} color="#ffd2b2" />

      <Architecture />
      <Furniture />
      <Gallery photos={photos} onProgress={onProgress} />
      <LetterPedestal />
      <Celebration />

      <Sparkles
        count={54}
        scale={[14, 4.5, 21]}
        position={[0, 3.1, 1.5]}
        size={1.5}
        speed={0.14}
        opacity={0.32}
        color="#ffd8a4"
        noise={0.4}
      />

      <Player />
      <PointerLook />
    </>
  );
}

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useMuseum } from '../store.js';
import { registerInteractable, unregisterInteractable } from './interaction.js';
import { usePhotoTextures } from './usePhotoTextures.js';
import { assignPhotos } from '../museum/layout.js';
import { makeGlowTexture } from './textures.js';

const sharedPlane = new THREE.PlaneGeometry(1, 1);

function makeFallbackTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 640;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createLinearGradient(0, 0, 512, 640);
  gradient.addColorStop(0, '#e8d5bf');
  gradient.addColorStop(1, '#d8bca1');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 512, 640);
  ctx.strokeStyle = 'rgba(160,120,75,0.55)';
  ctx.lineWidth = 4;
  ctx.strokeRect(28, 28, 456, 584);
  ctx.fillStyle = 'rgba(90,60,40,0.65)';
  ctx.textAlign = 'center';
  ctx.font = '28px Georgia, serif';
  ctx.fillText('a memory', 256, 320);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function Photo({ photo, texture, fallback, glowTexture, isFocused, index }) {
  const meshRef = useRef();
  const glowRef = useRef();
  const prefetched = useRef(false);
  const { slot, frame } = photo;
  const normal = useMemo(
    () => [Math.sin(slot.rotationY), 0, Math.cos(slot.rotationY)],
    [slot.rotationY]
  );

  useEffect(() => {
    if (!meshRef.current) return;
    registerInteractable(photo.id, {
      id: photo.id,
      type: 'photo',
      index,
      photo,
      object: meshRef.current
    });
    return () => unregisterInteractable(photo.id);
  }, [photo, index]);

  useEffect(() => {
    if (isFocused && !prefetched.current) {
      prefetched.current = true;
      const image = new Image();
      image.src = photo.fullImage;
    }
  }, [isFocused, photo.fullImage]);

  useFrame(({ clock }) => {
    if (!isFocused || !glowRef.current) return;
    const pulse = 0.16 + Math.sin(clock.elapsedTime * 2.2) * 0.04;
    glowRef.current.material.opacity = pulse;
  });

  return (
    <group>
      <mesh
        ref={meshRef}
        position={slot.position}
        rotation={[0, slot.rotationY, 0]}
        scale={[frame.photoW, frame.photoH, 1]}
        geometry={sharedPlane}
      >
        <meshBasicMaterial map={texture || fallback} toneMapped={false} />
      </mesh>
      {isFocused && (
        <sprite
          ref={glowRef}
          position={[slot.position[0] + normal[0] * 0.03, slot.position[1], slot.position[2] + normal[2] * 0.03]}
          scale={[frame.frameW + 0.55, frame.frameH + 0.55, 1]}
        >
          <spriteMaterial
            map={glowTexture}
            color="#ffd39a"
            transparent
            opacity={0.16}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>
      )}
      {isFocused && (
        <lineSegments position={slot.position} rotation={[0, slot.rotationY, 0]}>
          <edgesGeometry args={[new THREE.BoxGeometry(frame.frameW + 0.08, frame.frameH + 0.08, 0.02)]} />
          <lineBasicMaterial color="#ffd9a0" transparent opacity={0.75} />
        </lineSegments>
      )}
    </group>
  );
}

export function Gallery({ photos, onProgress }) {
  const framedPhotos = useMemo(() => assignPhotos(photos), [photos]);
  const { textures, ready } = usePhotoTextures(photos, onProgress);
  const frames = framedPhotos;
  const goldRef = useRef();
  const matRef = useRef();
  const filletRef = useRef();
  const plaqueRef = useRef();
  const focus = useMuseum((state) => state.focus);
  const fallback = useMemo(makeFallbackTexture, []);
  const glowTexture = useMemo(makeGlowTexture, []);

  useEffect(() => () => {
    fallback.dispose();
    glowTexture.dispose();
  }, [fallback, glowTexture]);

  useLayoutEffect(() => {
    if (!goldRef.current || !frames.length) return;
    const dummy = new THREE.Object3D();
    const gold = goldRef.current;
    const mats = matRef.current;
    const fillets = filletRef.current;
    const plaques = plaqueRef.current;
    frames.forEach((photo, index) => {
      const { slot, frame } = photo;
      const angle = slot.rotationY;
      const nx = Math.sin(angle);
      const nz = Math.cos(angle);
      const x = slot.position[0];
      const y = slot.position[1];
      const z = slot.position[2];

      dummy.rotation.set(0, angle, 0);
      dummy.position.set(x - nx * 0.06, y, z - nz * 0.06);
      dummy.scale.set(frame.frameW, frame.frameH, 0.1);
      dummy.updateMatrix();
      gold.setMatrixAt(index, dummy.matrix);

      dummy.position.set(x - nx * 0.045, y, z - nz * 0.045);
      dummy.scale.set(frame.photoW + 0.14, frame.photoH + 0.14, 0.03);
      dummy.updateMatrix();
      mats.setMatrixAt(index, dummy.matrix);

      dummy.position.set(x - nx * 0.032, y, z - nz * 0.032);
      dummy.scale.set(frame.photoW + 0.075, frame.photoH + 0.075, 0.02);
      dummy.updateMatrix();
      fillets.setMatrixAt(index, dummy.matrix);

      dummy.position.set(x - nx * 0.035, y - frame.frameH / 2 - 0.1, z - nz * 0.035);
      dummy.scale.set(Math.max(0.3, frame.frameW * 0.42), 0.075, 0.02);
      dummy.updateMatrix();
      plaques.setMatrixAt(index, dummy.matrix);
    });
    gold.instanceMatrix.needsUpdate = true;
    mats.instanceMatrix.needsUpdate = true;
    fillets.instanceMatrix.needsUpdate = true;
    plaques.instanceMatrix.needsUpdate = true;
  }, [frames]);

  const setReady = useMuseum((state) => state.ready);
  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(() => setReady(), 450);
    return () => clearTimeout(timer);
  }, [ready, setReady]);

  return (
    <group>
      {frames.length > 0 && (
        <>
          <instancedMesh ref={goldRef} args={[undefined, undefined, frames.length]} frustumCulled={false}>
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial color="#c39a5f" metalness={0.62} roughness={0.34} emissive="#33220f" emissiveIntensity={0.2} />
          </instancedMesh>
          <instancedMesh ref={matRef} args={[undefined, undefined, frames.length]} frustumCulled={false}>
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial color="#f7edde" roughness={0.92} />
          </instancedMesh>
          <instancedMesh ref={filletRef} args={[undefined, undefined, frames.length]} frustumCulled={false}>
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial color="#d5b075" metalness={0.55} roughness={0.38} />
          </instancedMesh>
          <instancedMesh ref={plaqueRef} args={[undefined, undefined, frames.length]} frustumCulled={false}>
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial color="#c39a5f" metalness={0.6} roughness={0.35} />
          </instancedMesh>
        </>
      )}
      {frames.map((photo, index) => (
        <Photo
          key={photo.id}
          photo={photo}
          index={index}
          texture={textures[photo.id]}
          fallback={fallback}
          glowTexture={glowTexture}
          isFocused={focus?.type === 'photo' && focus.id === photo.id}
        />
      ))}
      {photos.length === 0 && (
        <mesh position={[0, 2.4, 11.5]}>
          <planeGeometry args={[3.6, 1.6]} />
          <meshBasicMaterial color="#f0dfc9" />
        </mesh>
      )}
    </group>
  );
}

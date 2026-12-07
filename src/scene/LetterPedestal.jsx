import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useMuseum } from '../store.js';
import { registerInteractable, unregisterInteractable } from './interaction.js';

export const LETTER_POSITION = [0, 1.22, -10.4];

export function LetterPedestal() {
  const hitRef = useRef();
  const ringRef = useRef();
  const envelopeRef = useRef();
  const focus = useMuseum((state) => state.focus);
  const isFocused = focus?.type === 'letter';

  useEffect(() => {
    if (!hitRef.current) return;
    registerInteractable('birthday-letter', {
      id: 'birthday-letter',
      type: 'letter',
      object: hitRef.current
    });
    return () => unregisterInteractable('birthday-letter');
  }, []);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (ringRef.current) ringRef.current.rotation.y = t * 0.25;
    if (envelopeRef.current) {
      envelopeRef.current.position.y = 1.16 + Math.sin(t * 1.4) * 0.012;
      const target = isFocused ? 1.04 : 1;
      envelopeRef.current.scale.setScalar(THREE.MathUtils.lerp(envelopeRef.current.scale.x, target, 0.08));
    }
  });

  return (
    <group position={[0, 0, -10.4]}>
      <mesh position={[0, 0.03, 0]}>
        <cylinderGeometry args={[0.62, 0.68, 0.06, 36]} />
        <meshStandardMaterial color="#c9a063" metalness={0.6} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.52, 0]}>
        <cylinderGeometry args={[0.36, 0.44, 0.96, 28]} />
        <meshStandardMaterial color="#f1e1ca" roughness={0.38} metalness={0.08} />
      </mesh>
      <mesh position={[0, 1.01, 0]}>
        <cylinderGeometry args={[0.48, 0.42, 0.08, 32]} />
        <meshStandardMaterial color="#d9b273" metalness={0.55} roughness={0.3} />
      </mesh>

      <mesh ref={ringRef} position={[0, 1.06, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.46, 0.012, 6, 48]} />
        <meshStandardMaterial color="#ffd9a0" emissive="#ffb45e" emissiveIntensity={1.6} toneMapped={false} />
      </mesh>

      <group ref={envelopeRef} position={[0, 1.16, 0]} rotation={[0, 0, 0]}>
        <mesh rotation={[-0.12, 0, 0]}>
          <boxGeometry args={[0.66, 0.44, 0.035]} />
          <meshStandardMaterial color="#f5e6cf" roughness={0.62} metalness={0.02} />
        </mesh>
        <mesh position={[0, 0.015, 0.03]} rotation={[-0.12, 0, 0]}>
          <boxGeometry args={[0.58, 0.36, 0.02]} />
          <meshStandardMaterial color="#ecd6b8" roughness={0.7} />
        </mesh>
        {[-1, 1].map((side) => (
          <mesh key={side} position={[side * 0.16, 0.02, 0.06]} rotation={[-0.12, 0, side * 0.62]}>
            <boxGeometry args={[0.32, 0.012, 0.25]} />
            <meshStandardMaterial color="#f7ead6" roughness={0.65} />
          </mesh>
        ))}
        <mesh position={[0, -0.02, 0.075]}>
          <cylinderGeometry args={[0.075, 0.075, 0.02, 20]} />
          <meshStandardMaterial color="#a9374b" roughness={0.4} metalness={0.1} />
        </mesh>
        <mesh position={[0, -0.02, 0.087]}>
          <torusGeometry args={[0.04, 0.009, 6, 16]} />
          <meshStandardMaterial color="#e8c17c" metalness={0.6} roughness={0.3} />
        </mesh>
        <mesh ref={hitRef} position={[0, 0, 0.02]}>
          <boxGeometry args={[0.95, 0.8, 0.32]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
        </mesh>
      </group>

      <mesh position={[0, 0.46, 0.44]}>
        <boxGeometry args={[0.5, 0.025, 0.3]} />
        <meshStandardMaterial color="#c39a5f" metalness={0.6} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.48, 0.44]}>
        <boxGeometry args={[0.42, 0.02, 0.22]} />
        <meshStandardMaterial color="#3b2418" roughness={0.55} />
      </mesh>
      <pointLight position={[0, 1.65, 0.2]} color="#ffcf9c" intensity={9} distance={4.5} decay={2} />
    </group>
  );
}

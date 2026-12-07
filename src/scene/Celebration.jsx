import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import { useMuseum } from '../store.js';
import { registerInteractable, unregisterInteractable } from './interaction.js';

const BALLOON_COLORS = ['#d78f9d', '#e9c9a4', '#c9a063', '#b96e7e', '#f1dcc7', '#c98f9b'];

function makeRandom(seed) {
  let value = seed;
  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}

/**
 * Soft balloon clusters, kept high enough to walk beneath. One instanced mesh
 * for every balloon and one line mesh for every string keeps this cheap on a
 * phone.
 */
function Balloons() {
  const group = useRef();
  const balloonRef = useRef();
  const stringRef = useRef();

  const data = useMemo(() => {
    const random = makeRandom(23.7);
    const clusters = [
      { center: [-2.2, 2.75, 9.9], count: 5, spread: 0.5 },
      { center: [2.2, 2.9, 9.8], count: 5, spread: 0.5 },
      { center: [-5.2, 3.1, 10.6], count: 4, spread: 0.55 },
      { center: [5.2, 3.2, 10.5], count: 4, spread: 0.55 },
      { center: [-6.4, 3.35, 7.4], count: 4, spread: 0.6 },
      { center: [6.4, 3.3, 7.3], count: 4, spread: 0.55 },
      { center: [-2.1, 3.6, 1.2], count: 3, spread: 0.45 },
      { center: [2.1, 3.7, 1.1], count: 3, spread: 0.45 },
      { center: [-3.6, 2.95, -8.2], count: 4, spread: 0.5 },
      { center: [3.6, 3.05, -8.1], count: 4, spread: 0.5 },
      { center: [0, 3.05, -12.0], count: 3, spread: 0.6 }
    ];
    const balloons = [];
    for (const cluster of clusters) {
      for (let i = 0; i < cluster.count; i++) {
        const angle = i * 2.399;
        const radius = cluster.spread * Math.sqrt((i + 0.4) / cluster.count);
        const s = 0.78 + random() * 0.35;
        balloons.push({
          x: cluster.center[0] + Math.cos(angle) * radius,
          y: cluster.center[1] + (random() - 0.5) * 0.55,
          z: cluster.center[2] + Math.sin(angle) * radius,
          scale: s,
          color: new THREE.Color(BALLOON_COLORS[i % BALLOON_COLORS.length]).offsetHSL(
            (random() - 0.5) * 0.015,
            0,
            (random() - 0.5) * 0.06
          ),
          phase: random() * Math.PI * 2,
          string: 1.15 + random() * 0.75
        });
      }
    }
    return balloons;
  }, []);

  useLayoutEffect(() => {
    if (!balloonRef.current || !stringRef.current) return;
    const dummy = new THREE.Object3D();
    data.forEach((balloon, index) => {
      dummy.position.set(balloon.x, balloon.y, balloon.z);
      dummy.rotation.set(0, balloon.phase * 0.1, 0);
      dummy.scale.set(0.19 * balloon.scale, 0.24 * balloon.scale, 0.19 * balloon.scale);
      dummy.updateMatrix();
      balloonRef.current.setMatrixAt(index, dummy.matrix);
      balloonRef.current.setColorAt(index, balloon.color);
    });
    balloonRef.current.instanceMatrix.needsUpdate = true;
    if (balloonRef.current.instanceColor) balloonRef.current.instanceColor.needsUpdate = true;

    const positions = [];
    data.forEach((balloon) => {
      const bottom = balloon.y - 0.24 * balloon.scale;
      positions.push(balloon.x, bottom, balloon.z);
      positions.push(balloon.x + 0.02, bottom - balloon.string, balloon.z + 0.01);
      positions.push(balloon.x, bottom, balloon.z);
      positions.push(balloon.x - 0.03, bottom - balloon.string * 0.5, balloon.z - 0.02);
      positions.push(balloon.x - 0.03, bottom - balloon.string * 0.5, balloon.z - 0.02);
      positions.push(balloon.x + 0.02, bottom - balloon.string, balloon.z + 0.01);
    });
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    stringRef.current.geometry.dispose();
    stringRef.current.geometry = geometry;
  }, [data]);

  useFrame(({ clock }) => {
    if (!group.current) return;
    const t = clock.elapsedTime;
    group.current.position.y = Math.sin(t * 0.55) * 0.055 + Math.sin(t * 0.21) * 0.025;
    group.current.rotation.z = Math.sin(t * 0.33) * 0.004;
  });

  return (
    <group ref={group} name="balloons">
      <instancedMesh ref={balloonRef} args={[undefined, undefined, data.length]} frustumCulled={false}>
        <sphereGeometry args={[1, 14, 10]} />
        <meshStandardMaterial roughness={0.38} metalness={0.12} emissive="#2a1710" emissiveIntensity={0.14} />
      </instancedMesh>
      <lineSegments ref={stringRef}>
        <lineBasicMaterial color="#d9c3a1" transparent opacity={0.42} />
      </lineSegments>
    </group>
  );
}

function Candle({ position, index, wished, seed }) {
  const flame = useRef();
  useFrame(({ clock }) => {
    if (!flame.current) return;
    const t = clock.elapsedTime;
    const alive = wished ? 0 : 1;
    const flicker = 1 + Math.sin(t * 6.2 + seed) * 0.09 + Math.sin(t * 11.3 + seed * 2) * 0.05;
    flame.current.scale.setScalar(alive * flicker);
    flame.current.position.y = 0.205 + (wished ? 0 : Math.sin(t * 4 + seed) * 0.004);
  });
  return (
    <group position={position}>
      <mesh position={[0, 0.085, 0]}>
        <cylinderGeometry args={[0.012, 0.014, 0.17, 8]} />
        <meshStandardMaterial color={index % 2 ? '#f4dfc6' : '#efd0cf'} roughness={0.7} />
      </mesh>
      <mesh ref={flame} position={[0, 0.205, 0]}>
        <sphereGeometry args={[0.022, 8, 7]} />
        <meshStandardMaterial color="#ffd9a0" emissive="#ff9d3d" emissiveIntensity={4} toneMapped={false} />
      </mesh>
    </group>
  );
}

function BirthdayCake() {
  const wished = useMuseum((state) => state.wish > 0);
  const wish = useMuseum((state) => state.wish);
  const [burst, setBurst] = useState(false);
  const hitRef = useRef();
  const lightRef = useRef();

  useEffect(() => {
    if (!wish) return undefined;
    setBurst(true);
    const timer = setTimeout(() => setBurst(false), 4600);
    return () => clearTimeout(timer);
  }, [wish]);

  useEffect(() => {
    if (!hitRef.current) return undefined;
    registerInteractable('birthday-cake', {
      id: 'birthday-cake',
      type: 'cake',
      title: 'Make a wish',
      object: hitRef.current
    });
    return () => unregisterInteractable('birthday-cake');
  }, []);

  useFrame(({ clock }) => {
    if (!lightRef.current) return;
    const t = clock.elapsedTime;
    lightRef.current.intensity = wished ? 0.6 : 4.2 + Math.sin(t * 7.1) * 0.55 + Math.sin(t * 12.7) * 0.25;
  });

  const candles = useMemo(() => {
    return Array.from({ length: 6 }, (_, i) => {
      const angle = (i / 6) * Math.PI * 2 + 0.35;
      return [Math.cos(angle) * 0.19, 0.31, Math.sin(angle) * 0.19];
    });
  }, []);

  return (
    <group position={[0, 0, 9.6]} name="birthday-cake">
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.021, 0]}>
        <circleGeometry args={[0.95, 32]} />
        <meshBasicMaterial color="#160c07" transparent opacity={0.42} depthWrite={false} />
      </mesh>

      {/* table */}
      <mesh position={[0, 0.83, 0]}>
        <cylinderGeometry args={[0.74, 0.68, 0.075, 32]} />
        <meshStandardMaterial color="#e9d7c0" roughness={0.34} metalness={0.08} />
      </mesh>
      <mesh position={[0, 0.78, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.7, 0.014, 8, 40]} />
        <meshStandardMaterial color="#c8a063" metalness={0.68} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.42, 0]}>
        <cylinderGeometry args={[0.075, 0.13, 0.74, 14]} />
        <meshStandardMaterial color="#c8a063" metalness={0.68} roughness={0.32} />
      </mesh>
      <mesh position={[0, 0.035, 0]}>
        <cylinderGeometry args={[0.34, 0.4, 0.07, 24]} />
        <meshStandardMaterial color="#c8a063" metalness={0.62} roughness={0.36} />
      </mesh>

      {/* cake */}
      <mesh position={[0, 1.08, 0]}>
        <cylinderGeometry args={[0.46, 0.48, 0.4, 36]} />
        <meshStandardMaterial color="#f6e9d8" roughness={0.78} />
      </mesh>
      <mesh position={[0, 1.29, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.465, 0.022, 8, 36]} />
        <meshStandardMaterial color="#e6c9a1" roughness={0.6} metalness={0.15} />
      </mesh>
      <mesh position={[0, 1.47, 0]}>
        <cylinderGeometry args={[0.3, 0.33, 0.36, 32]} />
        <meshStandardMaterial color="#fbefdf" roughness={0.8} />
      </mesh>
      <mesh position={[0, 1.64, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.305, 0.02, 8, 32]} />
        <meshStandardMaterial color="#e2c39a" roughness={0.58} metalness={0.18} />
      </mesh>
      <mesh position={[0, 1.665, 0]}>
        <cylinderGeometry args={[0.29, 0.29, 0.012, 32]} />
        <meshStandardMaterial color="#f7d9d5" roughness={0.86} />
      </mesh>

      {/* piped roses around the tiers */}
      {Array.from({ length: 10 }, (_, i) => {
        const angle = (i / 10) * Math.PI * 2;
        return (
          <mesh
            key={`rose-low-${i}`}
            position={[Math.cos(angle) * 0.43, 1.3, Math.sin(angle) * 0.43]}
            scale={[0.052, 0.036, 0.052]}
          >
            <sphereGeometry args={[1, 8, 6]} />
            <meshStandardMaterial color={i % 2 ? '#d99aa4' : '#f0c6cb'} roughness={0.85} />
          </mesh>
        );
      })}
      {Array.from({ length: 7 }, (_, i) => {
        const angle = (i / 7) * Math.PI * 2 + 0.3;
        return (
          <mesh
            key={`rose-high-${i}`}
            position={[Math.cos(angle) * 0.27, 1.68, Math.sin(angle) * 0.27]}
            scale={[0.038, 0.027, 0.038]}
          >
            <sphereGeometry args={[1, 8, 6]} />
            <meshStandardMaterial color={i % 2 ? '#d9919d' : '#f2d5cf'} roughness={0.85} />
          </mesh>
        );
      })}

      {candles.map((position, index) => (
        <Candle key={index} position={[position[0], 1.67, position[2]]} index={index} wished={wished} seed={index * 1.7} />
      ))}

      <pointLight ref={lightRef} position={[0, 1.95, 0]} color="#ffbe78" intensity={4.2} distance={3.4} decay={2} />

      {/* A generous, invisible target makes the cake easy to tap on a phone. */}
      <mesh ref={hitRef} position={[0, 1.0, 0]}>
        <cylinderGeometry args={[0.92, 0.92, 1.9, 16]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {burst && (
        <Sparkles
          count={90}
          scale={[3.4, 3.0, 3.4]}
          position={[0, 2.1, 0]}
          size={5}
          speed={1.6}
          opacity={0.9}
          color="#ffd9a0"
          noise={0.6}
        />
      )}
    </group>
  );
}

export function Celebration() {
  return (
    <group>
      <Balloons />
      <BirthdayCake />
    </group>
  );
}

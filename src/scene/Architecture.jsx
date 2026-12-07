import React, { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { makeMarbleTexture, makeRunnerTexture, makeRugTexture, makePlaqueTexture, makeGlowTexture } from './textures.js';

const WALLS = [
  { a: [-4, 11], b: [-4, 15], h: 4.4 },
  { a: [4, 11], b: [4, 15], h: 4.4 },
  { a: [-4, 15], b: [4, 15], h: 4.4 },
  { a: [-8, 11], b: [-2, 11], h: 5.6 },
  { a: [2, 11], b: [8, 11], h: 5.6 },
  { a: [-8, 11], b: [-8, -7], h: 5.6 },
  { a: [8, -7], b: [8, 11], h: 5.6 },
  { a: [-8, -7], b: [-2, -7], h: 5.6 },
  { a: [2, -7], b: [8, -7], h: 5.6 },
  { a: [-5, -7], b: [-5, -13], h: 4.8 },
  { a: [5, -13], b: [5, -7], h: 4.8 },
  { a: [-5, -13], b: [5, -13], h: 4.8 }
];

const HEADERS = [
  { a: [-2, 11], b: [2, 11], h: 5.6, y0: 3.8 },
  { a: [-2, -7], b: [2, -7], h: 5.6, y0: 3.8 }
];

// The central pavilion is a solid, closed gallery volume. Its four outer
// walls carry the first photographs, so it must be visible behind the frames.
export const PAVILION = { half: 3, height: 4.6 };
const PAVILION_WALLS = [
  { a: [-3, 3], b: [3, 3] },
  { a: [3, 3], b: [3, -3] },
  { a: [3, -3], b: [-3, -3] },
  { a: [-3, -3], b: [-3, 3] }
];

function boxGeometry(w, h, d, x, y, z, rotY = 0) {
  const geometry = new THREE.BoxGeometry(w, h, d);
  const matrix = new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rotY, 0)),
    new THREE.Vector3(1, 1, 1)
  );
  geometry.applyMatrix4(matrix);
  return geometry;
}

function wallGeometry(a, b, y0, y1, thickness = 0.28) {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const length = Math.hypot(dx, dz);
  const angle = Math.atan2(-dz, dx);
  return boxGeometry(length, y1 - y0, thickness, (a[0] + b[0]) / 2, (y0 + y1) / 2, (a[1] + b[1]) / 2, angle);
}

function wallPoint(a, b, along) {
  return [a[0] + (b[0] - a[0]) * along, a[1] + (b[1] - a[1]) * along];
}

function buildStatic() {
  const walls = [];
  const wainscot = [];
  const gold = [];
  const creamTrim = [];
  const floorTrim = [];
  const ceiling = [];
  const beams = [];
  const glowPanels = [];

  for (const wall of WALLS) {
    walls.push(wallGeometry(wall.a, wall.b, 0, wall.h));
    wainscot.push(wallGeometry(wall.a, wall.b, 0.1, 1.04, 0.36));
    gold.push(wallGeometry(wall.a, wall.b, 1.04, 1.1, 0.4));
    gold.push(wallGeometry(wall.a, wall.b, 0.02, 0.16, 0.4));
    creamTrim.push(wallGeometry(wall.a, wall.b, wall.h - 0.22, wall.h - 0.08, 0.38));
    // vertical panel ribs, every 1.6 m
    const length = Math.hypot(wall.b[0] - wall.a[0], wall.b[1] - wall.a[1]);
    const ribs = Math.max(1, Math.floor(length / 1.7));
    for (let i = 1; i < ribs; i++) {
      const [x, z] = wallPoint(wall.a, wall.b, i / ribs);
      const angle = Math.atan2(-(wall.b[1] - wall.a[1]), wall.b[0] - wall.a[0]);
      gold.push(boxGeometry(0.035, 0.86, 0.4, x, 0.59, z, angle));
    }
  }
  for (const header of HEADERS) {
    walls.push(wallGeometry(header.a, header.b, header.y0, header.h));
    creamTrim.push(wallGeometry(header.a, header.b, header.y0, header.y0 + 0.12, 0.38));
  }

  // Solid central pavilion with the same panelled finish as the hall.
  for (const wall of PAVILION_WALLS) {
    walls.push(wallGeometry(wall.a, wall.b, 0, PAVILION.height));
    wainscot.push(wallGeometry(wall.a, wall.b, 0.1, 1.04, 0.36));
    gold.push(wallGeometry(wall.a, wall.b, 1.04, 1.1, 0.4));
    gold.push(wallGeometry(wall.a, wall.b, 0.02, 0.16, 0.4));
    gold.push(wallGeometry(wall.a, wall.b, PAVILION.height - 0.16, PAVILION.height - 0.04, 0.4));
    creamTrim.push(wallGeometry(wall.a, wall.b, PAVILION.height - 0.34, PAVILION.height - 0.2, 0.4));
    const length = Math.hypot(wall.b[0] - wall.a[0], wall.b[1] - wall.a[1]);
    const ribs = Math.max(1, Math.floor(length / 1.7));
    for (let i = 1; i < ribs; i++) {
      const [x, z] = wallPoint(wall.a, wall.b, i / ribs);
      const angle = Math.atan2(-(wall.b[1] - wall.a[1]), wall.b[0] - wall.a[0]);
      gold.push(boxGeometry(0.035, 0.86, 0.4, x, 0.59, z, angle));
    }
  }
  // A pale capstone closes the pavilion, with a warm cove above it.
  ceiling.push(boxGeometry(6.32, 0.16, 6.32, 0, PAVILION.height + 0.02, 0));
  gold.push(boxGeometry(6.5, 0.06, 0.14, 0, PAVILION.height + 0.13, 3.18));
  gold.push(boxGeometry(6.5, 0.06, 0.14, 0, PAVILION.height + 0.13, -3.18));
  gold.push(boxGeometry(0.14, 0.06, 6.5, 3.18, PAVILION.height + 0.13, 0));
  gold.push(boxGeometry(0.14, 0.06, 6.5, -3.18, PAVILION.height + 0.13, 0));

  // Floor inlay around the grand hall and a runner from the doors.
  const inlay = (x, z, w, d) => {
    floorTrim.push(boxGeometry(w, 0.02, 0.035, x, 0.012, z + d / 2));
    floorTrim.push(boxGeometry(w, 0.02, 0.035, x, 0.012, z - d / 2));
    floorTrim.push(boxGeometry(0.035, 0.02, d, x - w / 2, 0.012, z));
    floorTrim.push(boxGeometry(0.035, 0.02, d, x + w / 2, 0.012, z));
  };
  inlay(0, 2, 15.2, 17.2);
  inlay(0, -10, 9.2, 5.2);
  inlay(0, 13, 7.2, 3.2);

  // Ceilings.
  ceiling.push(boxGeometry(16.3, 0.18, 18.3, 0, 5.69, 2));
  ceiling.push(boxGeometry(10.3, 0.18, 6.3, 0, 4.89, -10));
  ceiling.push(boxGeometry(8.3, 0.18, 4.3, 0, 4.49, 13));

  // Coffered beams above the hall.
  for (let z = -5; z <= 9; z += 3.5) {
    beams.push(boxGeometry(15.6, 0.12, 0.14, 0, 5.52, z));
  }
  for (let x = -6; x <= 6; x += 3) {
    beams.push(boxGeometry(0.14, 0.12, 17.6, x, 5.52, 2));
  }
  // Soft luminous ceiling panels, like hidden light coves.
  for (let x = -4.5; x <= 4.5; x += 3) {
    for (let z = -4.5; z <= 8.5; z += 3.5) {
      glowPanels.push(boxGeometry(2.2, 0.02, 2.6, x, 5.595, z));
    }
  }
  glowPanels.push(boxGeometry(2.4, 0.02, 3.6, 0, 4.79, -10));
  glowPanels.push(boxGeometry(2.2, 0.02, 2.4, 0, 4.39, 13));

  return {
    walls: mergeGeometries(walls),
    wainscot: mergeGeometries(wainscot),
    gold: mergeGeometries(gold),
    creamTrim: mergeGeometries(creamTrim),
    floorTrim: mergeGeometries(floorTrim),
    ceiling: mergeGeometries(ceiling),
    beams: mergeGeometries(beams),
    glowPanels: mergeGeometries(glowPanels)
  };
}

function Plaque({ text, subtext, position, rotation = [0, 0, 0], width = 3.2, height = 0.78, script = false, board = true }) {
  const [texture, setTexture] = useState(null);
  useEffect(() => {
    let alive = true;
    let created = null;
    makePlaqueTexture({ text, subtext, script, width: 1024, height: 256 })
      .then((result) => {
        created = result;
        if (alive) setTexture(result);
        else result.dispose();
      })
      .catch(() => {});
    return () => {
      alive = false;
      if (created) created.dispose();
    };
  }, [text, subtext, script]);

  return (
    <group position={position} rotation={rotation}>
      {board && (
        <>
          <mesh>
            <boxGeometry args={[width + 0.24, height + 0.2, 0.06]} />
            <meshStandardMaterial color="#3b2418" roughness={0.55} metalness={0.35} />
          </mesh>
          <mesh position={[0, 0, 0.032]}>
            <boxGeometry args={[width + 0.34, height + 0.3, 0.03]} />
            <meshStandardMaterial color="#c39a5e" roughness={0.3} metalness={0.7} emissive="#2a1b0b" emissiveIntensity={0.25} />
          </mesh>
          <mesh position={[0, 0, 0.05]}>
            <boxGeometry args={[width + 0.18, height + 0.14, 0.02]} />
            <meshStandardMaterial color="#2a1a10" roughness={0.6} />
          </mesh>
        </>
      )}
      {texture && (
        <mesh position={[0, 0, 0.065]}>
          <planeGeometry args={[width, height]} />
          <meshBasicMaterial map={texture} transparent toneMapped={false} depthWrite={false} />
        </mesh>
      )}
    </group>
  );
}

function Chandelier({ position, scale = 1, light = true }) {
  const candles = useMemo(() => {
    const list = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      list.push([Math.cos(a) * 0.98, 0, Math.sin(a) * 0.98]);
    }
    return list;
  }, []);

  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.95, 0]}>
        <cylinderGeometry args={[0.035, 0.035, 2.1, 8]} />
        <meshStandardMaterial color="#b98d4f" metalness={0.65} roughness={0.32} emissive="#2b1c0b" emissiveIntensity={0.2} />
      </mesh>
      <mesh position={[0, -0.15, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.0, 0.032, 8, 48]} />
        <meshStandardMaterial color="#c9a063" metalness={0.7} roughness={0.3} emissive="#2b1c0b" emissiveIntensity={0.18} />
      </mesh>
      <mesh position={[0, 0.18, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.68, 0.026, 8, 40]} />
        <meshStandardMaterial color="#c9a063" metalness={0.7} roughness={0.3} emissive="#2b1c0b" emissiveIntensity={0.18} />
      </mesh>
      {candles.map(([x, , z], index) => (
        <group key={index} position={[x, 0.03, z]}>
          <mesh position={[0, 0.12, 0]}>
            <cylinderGeometry args={[0.025, 0.028, 0.24, 6]} />
            <meshStandardMaterial color="#f5e8d2" roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.27, 0]}>
            <sphereGeometry args={[0.045, 8, 6]} />
            <meshStandardMaterial color="#ffd9a0" emissive="#ffb45e" emissiveIntensity={3.2} toneMapped={false} />
          </mesh>
        </group>
      ))}
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
        const a = (i / 8) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 1.0, -0.42 - (i % 3) * 0.12, Math.sin(a) * 1.0]}>
            <octahedronGeometry args={[0.055, 0]} />
            <meshStandardMaterial color="#f7e6c8" metalness={0.2} roughness={0.1} emissive="#ffd9a0" emissiveIntensity={0.35} transparent opacity={0.85} />
          </mesh>
        );
      })}
      {light && <pointLight color="#ffd2a0" intensity={26} distance={14} decay={2} position={[0, -0.15, 0]} />}
    </group>
  );
}

function Column({ x, z, height = 5.6 }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 0.14, 0]}>
        <boxGeometry args={[0.62, 0.28, 0.62]} />
        <meshStandardMaterial color="#d8b47c" metalness={0.5} roughness={0.4} />
      </mesh>
      <mesh position={[0, height / 2, 0]}>
        <cylinderGeometry args={[0.245, 0.27, height - 0.5, 20]} />
        <meshStandardMaterial color="#f0e3d2" roughness={0.72} metalness={0.05} />
      </mesh>
      <mesh position={[0, height - 0.24, 0]}>
        <boxGeometry args={[0.64, 0.24, 0.64]} />
        <meshStandardMaterial color="#d8b47c" metalness={0.5} roughness={0.4} />
      </mesh>
      <mesh position={[0, height - 0.42, 0]}>
        <cylinderGeometry args={[0.3, 0.24, 0.18, 20]} />
        <meshStandardMaterial color="#caa265" metalness={0.55} roughness={0.35} />
      </mesh>
    </group>
  );
}

export function Architecture() {
  const staticGeo = useMemo(buildStatic, []);
  const marble = useMemo(makeMarbleTexture, []);
  const runner = useMemo(makeRunnerTexture, []);
  const rug = useMemo(makeRugTexture, []);
  const glowTexture = useMemo(makeGlowTexture, []);

  useEffect(() => () => {
    marble.dispose();
    runner.dispose();
    rug.dispose();
    glowTexture.dispose();
  }, [marble, runner, rug, glowTexture]);

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 1]}>
        <planeGeometry args={[42, 44]} />
        <meshStandardMaterial map={marble} color="#f0ddc5" roughness={0.34} metalness={0.08} />
      </mesh>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.013, 8.1]}>
        <planeGeometry args={[3.3, 7.2]} />
        <meshStandardMaterial map={runner} roughness={0.92} />
      </mesh>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.014, 6.8]}>
        <circleGeometry args={[2.55, 56]} />
        <meshStandardMaterial map={rug} roughness={0.94} metalness={0.02} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.016, 6.8]}>
        <ringGeometry args={[2.42, 2.55, 56]} />
        <meshStandardMaterial color="#d4ad6d" metalness={0.55} roughness={0.4} />
      </mesh>

      <mesh geometry={staticGeo.walls}>
        <meshStandardMaterial color="#e8d2b8" roughness={0.86} metalness={0.02} />
      </mesh>
      <mesh geometry={staticGeo.wainscot}>
        <meshStandardMaterial color="#dcc3a6" roughness={0.72} metalness={0.04} />
      </mesh>
      <mesh geometry={staticGeo.gold}>
        <meshStandardMaterial color="#c69c5c" metalness={0.75} roughness={0.3} emissive="#34230f" emissiveIntensity={0.16} />
      </mesh>
      <mesh geometry={staticGeo.creamTrim}>
        <meshStandardMaterial color="#f2e3cf" roughness={0.82} />
      </mesh>
      <mesh geometry={staticGeo.floorTrim}>
        <meshStandardMaterial color="#c8a063" metalness={0.5} roughness={0.38} emissive="#2c1d0c" emissiveIntensity={0.2} />
      </mesh>
      <mesh geometry={staticGeo.ceiling}>
        <meshStandardMaterial color="#ead5bd" roughness={0.9} />
      </mesh>
      <mesh geometry={staticGeo.beams}>
        <meshStandardMaterial color="#cfae7e" roughness={0.68} metalness={0.1} />
      </mesh>
      <mesh geometry={staticGeo.glowPanels}>
        <meshStandardMaterial color="#f4ddbd" emissive="#ffc78b" emissiveIntensity={0.42} roughness={0.85} />
      </mesh>

      {/* Entrance doors on the back wall */}
      <group position={[0, 0, 14.8]}>
        <mesh position={[0, 1.55, 0]}>
          <boxGeometry args={[2.0, 3.1, 0.08]} />
          <meshStandardMaterial color="#4a2d1e" roughness={0.5} metalness={0.12} />
        </mesh>
        {[-0.5, 0, 0.5].map((x) => (
          <mesh key={x} position={[x, 1.55, 0.05]}>
            <boxGeometry args={[0.03, 3.1, 0.02]} />
            <meshStandardMaterial color="#c8a063" metalness={0.6} roughness={0.35} />
          </mesh>
        ))}
        <mesh position={[0, 3.22, 0.06]}>
          <boxGeometry args={[2.4, 0.18, 0.1]} />
          <meshStandardMaterial color="#c8a063" metalness={0.6} roughness={0.35} />
        </mesh>
        {[-0.16, 0.16].map((x) => (
          <mesh key={x} position={[x, 1.5, 0.1]}>
            <sphereGeometry args={[0.055, 12, 10]} />
            <meshStandardMaterial color="#e0bd7e" metalness={0.8} roughness={0.22} />
          </mesh>
        ))}
      </group>

      <Plaque text="For Jari" subtext="with all my love" script position={[0, 3.95, 14.72]} rotation={[0, Math.PI, 0]} width={2.7} height={0.8} />
      <Plaque text="The Birthday Letter" subtext="a letter for you" position={[0, 4.45, -6.8]} width={3.5} height={0.8} />

      {[[-3.55, -3.55], [3.55, -3.55], [-3.55, 3.55], [3.55, 3.55], [-4.0, 11.2], [4.0, 11.2]].map(([x, z]) => (
        <Column key={`${x}-${z}`} x={x} z={z} height={Math.abs(z) > 10 ? 5.3 : 5.6} />
      ))}

      <Chandelier position={[0, 4.55, 6.9]} scale={1.05} />
      <Chandelier position={[0, 4.55, -4.2]} scale={1.0} />
      <Chandelier position={[0, 3.75, -10.2]} scale={0.75} />

      {glowTexture && (
        <>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 6.9]}>
            <planeGeometry args={[7, 7]} />
            <meshBasicMaterial map={glowTexture} transparent opacity={0.55} depthWrite={false} blending={THREE.AdditiveBlending} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 13]}>
            <planeGeometry args={[5, 5]} />
            <meshBasicMaterial map={glowTexture} transparent opacity={0.4} depthWrite={false} blending={THREE.AdditiveBlending} />
          </mesh>
        </>
      )}
    </group>
  );
}

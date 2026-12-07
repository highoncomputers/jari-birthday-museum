import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { makeShadowTexture } from './textures.js';

const GOLD = { color: '#c8a063', metalness: 0.65, roughness: 0.32 };
const VELVET = { color: '#b06f7c', roughness: 0.95 };

function SoftShadow({ texture, position = [0, 0.022, 0], scale = [1, 1], opacity = 0.5 }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={position} scale={[scale[0], scale[1], 1]}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial map={texture} transparent opacity={opacity} depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

function Gold({ children, ...props }) {
  return (
    <meshStandardMaterial color="#c8a063" metalness={0.65} roughness={0.32} emissive="#2c1d0d" emissiveIntensity={0.18} {...props}>
      {children}
    </meshStandardMaterial>
  );
}

function Gift({ position, size = [0.45, 0.32, 0.45], color = '#e7b7c1', ribbon = '#d9b36c', rotation = 0 }) {
  const [w, h, d] = size;
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <mesh>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial color={color} roughness={0.55} metalness={0.05} />
      </mesh>
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[w * 0.14, h + 0.012, d + 0.012]} />
        <Gold />
      </mesh>
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[w + 0.012, h + 0.012, d * 0.14]} />
        <Gold />
      </mesh>
      <mesh position={[-w * 0.12, h / 2 + 0.03, 0]} rotation={[0, 0.5, 0.5]}>
        <torusGeometry args={[0.07, 0.022, 6, 12, Math.PI * 1.4]} />
        <Gold />
      </mesh>
      <mesh position={[w * 0.12, h / 2 + 0.03, 0]} rotation={[0, -0.5, -0.5]}>
        <torusGeometry args={[0.07, 0.022, 6, 12, Math.PI * 1.4]} />
        <Gold />
      </mesh>
    </group>
  );
}

function Vase({ position, height = 0.42, radius = 0.16, color = '#f0dfc8' }) {
  const points = useMemo(() => {
    const profile = [];
    const steps = 12;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const y = t * height;
      const flare = 0.6 + Math.sin(t * Math.PI) * 0.55;
      profile.push(new THREE.Vector2(radius * flare, y));
    }
    return profile;
  }, [height, radius]);

  return (
    <group position={position}>
      <mesh>
        <latheGeometry args={[points, 18]} />
        <meshStandardMaterial color={color} roughness={0.32} metalness={0.12} />
      </mesh>
      <mesh position={[0, height - 0.01, 0]}>
        <torusGeometry args={[radius * 0.6, 0.018, 6, 18]} />
        <Gold />
      </mesh>
    </group>
  );
}

function Bouquet({ position, scale = 1, roses = 8, palette = ['#c97f8c', '#f2ddcd', '#b56a7a'], vaseColor = '#efe0cb' }) {
  const petalRef = useRef();
  const leafRef = useRef();
  const stemRef = useRef();
  const budRef = useRef();
  const data = useMemo(() => {
    let seed = 7.3;
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const petals = [];
    const leaves = [];
    const stems = [];
    const buds = [];
    for (let i = 0; i < roses; i++) {
      const angle = i * 2.399;
      const radius = 0.23 * Math.sqrt(i / Math.max(1, roses));
      const cx = Math.cos(angle) * radius * (0.75 + random() * 0.3);
      const cz = Math.sin(angle) * radius * (0.75 + random() * 0.3);
      const cy = 0.07 + (1 - i / roses) * 0.13 + random() * 0.04;
      const color = new THREE.Color(palette[i % palette.length]);
      const spin = random() * Math.PI;
      for (let p = 0; p < 9; p++) {
        const a = (p / 9) * Math.PI * 2 + spin;
        const inner = p < 5;
        const rr = inner ? 0.042 : 0.068;
        petals.push({
          x: cx + Math.cos(a) * rr,
          y: cy + 0.008 + (p % 2) * 0.01,
          z: cz + Math.sin(a) * rr,
          rot: a,
          s: (inner ? 0.042 : 0.055) * (0.9 + random() * 0.2),
          color
        });
      }
      petals.push({ x: cx, y: cy + 0.038, z: cz, rot: 0, s: 0.034, color: color.clone().multiplyScalar(1.1) });
      stems.push({ x: cx * 0.55, y: 0.18, z: cz * 0.55, h: 0.24 + cy });
      // A single leaf per stem, drooping outward instead of standing up.
      const la = spin + random() * 2;
      leaves.push({
        x: cx + Math.cos(la) * 0.075,
        y: 0.27 + random() * 0.06,
        z: cz + Math.sin(la) * 0.075,
        rot: la,
        s: 0.045 + random() * 0.015
      });
      if (i % 3 === 0) {
        buds.push({
          x: Math.cos(angle + 0.7) * (radius + 0.12),
          y: 0.34 + random() * 0.12,
          z: Math.sin(angle + 0.7) * (radius + 0.12),
          s: 0.02 + random() * 0.012
        });
      }
    }
    return { petals, leaves, stems, buds };
  }, [roses, palette]);

  React.useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    const petalMesh = petalRef.current;
    const leafMesh = leafRef.current;
    const stemMesh = stemRef.current;
    const budMesh = budRef.current;
    data.petals.forEach((p, i) => {
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(0, p.rot, 0);
      dummy.scale.set(p.s * 1.35, p.s * 0.6, p.s);
      dummy.updateMatrix();
      petalMesh.setMatrixAt(i, dummy.matrix);
      petalMesh.setColorAt(i, p.color);
    });
    petalMesh.instanceMatrix.needsUpdate = true;
    if (petalMesh.instanceColor) petalMesh.instanceColor.needsUpdate = true;

    data.leaves.forEach((p, i) => {
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(0.95, p.rot, 0.35);
      dummy.scale.set(p.s * 2.1, p.s * 0.16, p.s * 0.72);
      dummy.updateMatrix();
      leafMesh.setMatrixAt(i, dummy.matrix);
    });
    leafMesh.instanceMatrix.needsUpdate = true;

    data.stems.forEach((p, i) => {
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, p.h / 0.32, 1);
      dummy.updateMatrix();
      stemMesh.setMatrixAt(i, dummy.matrix);
    });
    stemMesh.instanceMatrix.needsUpdate = true;

    data.buds.forEach((p, i) => {
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(p.s);
      dummy.updateMatrix();
      budMesh.setMatrixAt(i, dummy.matrix);
    });
    budMesh.instanceMatrix.needsUpdate = true;
  }, [data]);

  return (
    <group position={position} scale={scale}>
      <Vase position={[0, 0, 0]} height={0.48} radius={0.16} color={vaseColor} />
      <instancedMesh ref={petalRef} args={[undefined, undefined, data.petals.length]} position={[0, 0.42, 0]}>
        <sphereGeometry args={[1, 6, 5]} />
        <meshStandardMaterial roughness={0.72} metalness={0.02} />
      </instancedMesh>
      <instancedMesh ref={leafRef} args={[undefined, undefined, data.leaves.length]} position={[0, 0.42, 0]}>
        <sphereGeometry args={[1, 5, 4]} />
        <meshStandardMaterial color="#52704a" roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={stemRef} args={[undefined, undefined, data.stems.length]} position={[0, 0.42, 0]}>
        <cylinderGeometry args={[0.008, 0.01, 0.32, 5]} />
        <meshStandardMaterial color="#4e6a43" roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={budRef} args={[undefined, undefined, Math.max(1, data.buds.length)]} position={[0, 0.42, 0]}>
        <sphereGeometry args={[1, 5, 4]} />
        <meshStandardMaterial color="#f7ecd8" roughness={0.8} emissive="#3a2a18" emissiveIntensity={0.08} />
      </instancedMesh>
    </group>
  );
}

function CandleCluster({ position, count = 5, seed = 2 }) {
  const candleRef = useRef();
  const flameRef = useRef();
  const data = useMemo(() => {
    let s = seed;
    const random = () => {
      s = (s * 48271) % 2147483647;
      return s / 2147483647;
    };
    return Array.from({ length: count }, (_, i) => {
      const a = (i / count) * Math.PI * 2 + random();
      const r = 0.06 + random() * 0.24;
      return {
        x: Math.cos(a) * r,
        z: Math.sin(a) * r,
        h: 0.12 + random() * 0.2,
        w: 0.018 + random() * 0.012
      };
    });
  }, [count, seed]);

  React.useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    data.forEach((c, i) => {
      dummy.position.set(c.x, c.h / 2, c.z);
      dummy.scale.set(1, c.h / 0.2, 1);
      dummy.updateMatrix();
      candleRef.current.setMatrixAt(i, dummy.matrix);
      dummy.position.set(c.x, c.h + 0.035, c.z);
      dummy.scale.set(c.w * 55, c.w * 90, c.w * 55);
      dummy.updateMatrix();
      flameRef.current.setMatrixAt(i, dummy.matrix);
    });
    candleRef.current.instanceMatrix.needsUpdate = true;
    flameRef.current.instanceMatrix.needsUpdate = true;
  }, [data]);

  useFrame(({ clock }) => {
    if (!flameRef.current) return;
    const t = clock.elapsedTime;
    flameRef.current.scale.setScalar(1 + Math.sin(t * 5.1 + seed) * 0.035 + Math.sin(t * 8.7) * 0.02);
  });

  return (
    <group position={position}>
      <instancedMesh ref={candleRef} args={[undefined, undefined, data.length]}>
        <cylinderGeometry args={[0.032, 0.036, 0.2, 8]} />
        <meshStandardMaterial color="#f6e9d5" roughness={0.68} />
      </instancedMesh>
      <instancedMesh ref={flameRef} args={[undefined, undefined, data.length]}>
        <sphereGeometry args={[0.03, 7, 6]} />
        <meshStandardMaterial color="#ffdca6" emissive="#ffae4f" emissiveIntensity={3.4} toneMapped={false} />
      </instancedMesh>
      <pointLight color="#ffbe78" intensity={5} distance={3} decay={2} position={[0, 0.45, 0]} />
    </group>
  );
}

function Ottoman() {
  return (
    <group position={[0, 0, 6.8]}>
      <mesh position={[0, 0.17, 0]}>
        <cylinderGeometry args={[0.82, 0.78, 0.18, 32]} />
        <meshStandardMaterial color="#c9a063" metalness={0.55} roughness={0.35} />
      </mesh>
      {[-0.55, 0.55].map((x) => (
        <mesh key={x} position={[x, 0.06, 0]}>
          <cylinderGeometry args={[0.06, 0.08, 0.12, 10]} />
          <meshStandardMaterial color="#b08a52" metalness={0.6} roughness={0.3} />
        </mesh>
      ))}
      <mesh position={[0, 0.42, 0]}>
        <cylinderGeometry args={[1.18, 1.12, 0.36, 40]} />
        <meshStandardMaterial {...VELVET} />
      </mesh>
      <mesh position={[0, 0.6, 0]} rotation={[0, 0, 0]}>
        <torusGeometry args={[1.1, 0.055, 8, 40]} />
        <meshStandardMaterial color="#d7ab6b" metalness={0.6} roughness={0.36} />
      </mesh>
      <mesh position={[0, 0.615, 0]}>
        <cylinderGeometry args={[1.05, 1.05, 0.05, 40]} />
        <meshStandardMaterial color="#d59aa4" roughness={0.9} />
      </mesh>
    </group>
  );
}

function Bench({ position, rotation = 0 }) {
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <mesh position={[0, 0.46, 0]}>
        <boxGeometry args={[1.6, 0.16, 0.55]} />
        <meshStandardMaterial color="#c98f9b" roughness={0.92} />
      </mesh>
      <mesh position={[0, 0.37, 0]}>
        <boxGeometry args={[1.5, 0.06, 0.45]} />
        <Gold />
      </mesh>
      {[-0.65, 0.65].map((x) => (
        <mesh key={x} position={[x, 0.2, 0]}>
          <boxGeometry args={[0.05, 0.4, 0.45]} />
          <Gold />
        </mesh>
      ))}
    </group>
  );
}

function ConsoleTable({ x, z, rotation = 0, flowers = true, seed = 1 }) {
  return (
    <group position={[x, 0, z]} rotation={[0, rotation, 0]}>
      <mesh position={[0, 0.82, 0]}>
        <boxGeometry args={[0.45, 0.08, 2.0]} />
        <meshStandardMaterial color="#e6d2ba" roughness={0.35} metalness={0.08} />
      </mesh>
      <mesh position={[0, 0.92, 0]}>
        <boxGeometry args={[0.42, 0.03, 1.9]} />
        <meshStandardMaterial color="#dfc39a" roughness={0.55} metalness={0.15} />
      </mesh>
      {[-0.8, 0.8].map((q) => (
        <mesh key={q} position={[0, 0.4, q]}>
          <cylinderGeometry args={[0.04, 0.05, 0.78, 8]} />
          <Gold />
        </mesh>
      ))}
      {flowers && <Bouquet position={[0, 0.93, -0.45]} scale={0.8} roses={6} seed={seed} />}
      <CandleCluster position={[0, 0.94, 0.55]} count={3} seed={seed + 3} />
    </group>
  );
}

function GiftTable({ x, z, side = 1 }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 0.55, 0]}>
        <cylinderGeometry args={[0.52, 0.46, 0.06, 24]} />
        <meshStandardMaterial color="#e8d6bf" roughness={0.3} metalness={0.08} />
      </mesh>
      <mesh position={[0, 0.28, 0]}>
        <cylinderGeometry args={[0.06, 0.1, 0.52, 12]} />
        <Gold />
      </mesh>
      <mesh position={[0, 0.02, 0]}>
        <cylinderGeometry args={[0.3, 0.34, 0.05, 20]} />
        <Gold />
      </mesh>
      <Gift position={[-0.16, 0.72, -0.1]} size={[0.38, 0.26, 0.38]} color="#e8b9c3" rotation={0.2} />
      <Gift position={[0.18, 0.68, 0.16]} size={[0.28, 0.2, 0.28]} color="#f2e3cf" rotation={-0.25} />
      <Gift position={[0.02, 0.86, -0.24]} size={[0.22, 0.16, 0.22]} color="#d9a0ad" rotation={0.5} />
      {side > 0 && <Bouquet position={[0, 0.58, 0.1]} scale={0.62} roses={5} seed={4} />}
    </group>
  );
}

export function Furniture() {
  const shadow = useMemo(makeShadowTexture, []);
  React.useEffect(() => () => shadow.dispose(), [shadow]);

  return (
    <group>
      <SoftShadow texture={shadow} position={[0, 0.022, 6.8]} scale={[3.5, 3.5]} opacity={0.5} />
      <Ottoman />
      <SoftShadow texture={shadow} position={[-6.35, 0.022, 5.7]} scale={[1.4, 2.3]} opacity={0.42} />
      <SoftShadow texture={shadow} position={[6.35, 0.022, 5.7]} scale={[1.4, 2.3]} opacity={0.42} />
      <Bench position={[-6.35, 0, 5.7]} rotation={Math.PI / 2} />
      <Bench position={[6.35, 0, 5.7]} rotation={-Math.PI / 2} />
      <SoftShadow texture={shadow} position={[-7.5, 0.022, 1.0]} scale={[1.3, 2.5]} opacity={0.4} />
      <SoftShadow texture={shadow} position={[7.5, 0.022, 1.0]} scale={[1.3, 2.5]} opacity={0.4} />
      <ConsoleTable x={-7.5} z={1.0} seed={2} />
      <ConsoleTable x={7.5} z={1.0} seed={5} />
      <SoftShadow texture={shadow} position={[-3.0, 0.022, 12.15]} scale={[1.5, 1.5]} opacity={0.45} />
      <SoftShadow texture={shadow} position={[3.0, 0.022, 12.15]} scale={[1.5, 1.5]} opacity={0.45} />
      <GiftTable x={-3.0} z={12.15} side={1} />
      <GiftTable x={3.0} z={12.15} side={-1} />
      <Bouquet position={[0, 0.62, 6.8]} scale={1.25} roses={12} seed={9} vaseColor="#d9b98c" />
      <SoftShadow texture={shadow} position={[-2.3, 0.022, -6.2]} scale={[1.2, 1.2]} opacity={0.4} />
      <SoftShadow texture={shadow} position={[2.3, 0.022, -6.2]} scale={[1.2, 1.2]} opacity={0.4} />
      <Bouquet position={[-2.3, 0, -6.2]} scale={1.15} roses={10} seed={11} vaseColor="#ecd9bf" />
      <Bouquet position={[2.3, 0, -6.2]} scale={1.15} roses={10} seed={13} vaseColor="#ecd9bf" />
      <CandleCluster position={[-2.6, 0.02, 12.05]} count={4} seed={6} />
      <CandleCluster position={[2.6, 0.02, 12.05]} count={4} seed={8} />
      <CandleCluster position={[-7.5, 0.94, 0.45]} count={2} seed={12} />
      <CandleCluster position={[7.5, 0.94, 0.45]} count={2} seed={14} />
    </group>
  );
}

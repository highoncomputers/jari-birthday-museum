import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';
import { useMuseum } from '../store.js';
import { controls } from './controlState.js';
import { getInteractables } from './interaction.js';

export function PointerLook() {
  const { gl, camera } = useThree();
  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const pointer = useMemo(() => new THREE.Vector2(), []);

  useEffect(() => {
    const canvas = gl.domElement;
    let active = false;
    let pointerId = null;
    let startX = 0;
    let startY = 0;
    let lastX = 0;
    let lastY = 0;
    let moved = 0;
    let startTime = 0;
    let touch = false;

    const down = (event) => {
      const state = useMuseum.getState();
      if (state.phase !== 'museum' || state.overlay || state.helpOpen) return;
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      active = true;
      pointerId = event.pointerId;
      startX = lastX = event.clientX;
      startY = lastY = event.clientY;
      moved = 0;
      startTime = performance.now();
      touch = event.pointerType !== 'mouse';
      controls.dragging = true;
      controls.dragDistance = 0;
      try {
        canvas.setPointerCapture(event.pointerId);
      } catch {}
      canvas.style.cursor = 'grabbing';
    };

    const move = (event) => {
      if (!active || event.pointerId !== pointerId) return;
      const dx = event.clientX - lastX;
      const dy = event.clientY - lastY;
      lastX = event.clientX;
      lastY = event.clientY;
      moved += Math.abs(dx) + Math.abs(dy);
      controls.dragDistance = moved;
      const sensitivity = touch ? 0.0042 : 0.003;
      controls.yaw -= dx * sensitivity;
      controls.pitch -= dy * sensitivity;
      controls.pitch = Math.max(-1.15, Math.min(1.15, controls.pitch));
    };

    const up = (event) => {
      if (!active || event.pointerId !== pointerId) return;
      active = false;
      pointerId = null;
      controls.dragging = false;
      canvas.style.cursor = '';
      const duration = performance.now() - startTime;
      if (moved < 9 && duration < 650) {
        const rect = canvas.getBoundingClientRect();
        pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const entries = getInteractables();
        const objects = entries.map((entry) => entry.object).filter(Boolean);
        const hits = raycaster.intersectObjects(objects, false);
        if (hits.length) {
          const hit = hits[0];
          const entry = entries.find((item) => item.object === hit.object);
          if (entry) {
            const limit = entry.type === 'letter' ? 4.5 : 5.2;
            if (hit.distance <= limit) {
              const state = useMuseum.getState();
              if (entry.type === 'letter') state.openLetter();
              else if (entry.type === 'cake') state.celebrate();
              else state.openPhoto(entry.index);
            } else {
              useMuseum.getState().showToast('Step a little closer to this memory…');
            }
          }
        }
      }
      try {
        canvas.releasePointerCapture(event.pointerId);
      } catch {}
    };

    const cancel = () => {
      active = false;
      pointerId = null;
      controls.dragging = false;
      canvas.style.cursor = '';
    };

    const context = (event) => event.preventDefault();

    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', cancel);
    canvas.addEventListener('contextmenu', context);
    return () => {
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', cancel);
      canvas.removeEventListener('contextmenu', context);
    };
  }, [gl, camera, raycaster, pointer]);

  return null;
}

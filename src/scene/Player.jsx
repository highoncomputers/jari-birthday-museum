import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { useMuseum } from '../store.js';
import { controls } from './controlState.js';
import { EYE_HEIGHT, RUN_SPEED, START, WALK_SPEED, STATIC_COLLIDERS } from '../museum/layout.js';
import { resolveMovement } from '../utils/collision.js';
import { getInteractables } from './interaction.js';

const MOVE_KEYS = new Set(['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright']);

export function Player() {
  const { camera } = useThree();
  const position = useRef({ x: START.x, z: START.z });
  const velocity = useRef({ x: 0, z: 0 });
  const bob = useRef(0);
  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const gazeTimer = useRef(0);
  const center = useMemo(() => new THREE.Vector2(0, 0), []);

  useEffect(() => {
    camera.position.set(START.x, EYE_HEIGHT, START.z);
    camera.rotation.set(START.pitch, START.yaw, 0, 'YXZ');

    const onKeyDown = (event) => {
      const key = event.key.toLowerCase();
      const state = useMuseum.getState();
      if (key === 'escape') {
        if (state.overlay) state.closeOverlay();
        else if (state.helpOpen) state.setHelp(false);
        return;
      }
      if (state.phase !== 'museum' || state.overlay || state.helpOpen) return;
      if (MOVE_KEYS.has(key)) {
        controls.keyboard.add(key);
        if (key.startsWith('arrow')) event.preventDefault();
      }
      if (key === 'shift') controls.sprint = true;
      if ((key === 'e' || key === 'enter') && !event.repeat) {
        const focus = state.focus;
        if (!focus) return;
        if (focus.type === 'letter') state.openLetter();
        else if (focus.type === 'cake') state.celebrate();
        else state.openPhoto(focus.index);
      }
    };
    const onKeyUp = (event) => {
      const key = event.key.toLowerCase();
      controls.keyboard.delete(key);
      if (key === 'shift') controls.sprint = false;
    };
    const onBlur = () => controls.keyboard.clear();

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [camera]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const store = useMuseum.getState();
    const paused = Boolean(store.overlay) || store.helpOpen;

    let forward = 0;
    let strafe = 0;
    if (!paused) {
      const keys = controls.keyboard;
      if (keys.has('w') || keys.has('arrowup')) forward += 1;
      if (keys.has('s') || keys.has('arrowdown')) forward -= 1;
      if (keys.has('d') || keys.has('arrowright')) strafe += 1;
      if (keys.has('a') || keys.has('arrowleft')) strafe -= 1;
      forward += -controls.moveY;
      strafe += controls.moveX;
    }

    const length = Math.hypot(forward, strafe);
    if (length > 1) {
      forward /= length;
      strafe /= length;
    }

    const speed = controls.sprint ? RUN_SPEED : WALK_SPEED;
    const sin = Math.sin(controls.yaw);
    const cos = Math.cos(controls.yaw);
    const targetX = (-sin * forward + cos * strafe) * speed;
    const targetZ = (-cos * forward - sin * strafe) * speed;
    const smooth = 1 - Math.exp(-11 * dt);
    velocity.current.x += (targetX - velocity.current.x) * smooth;
    velocity.current.z += (targetZ - velocity.current.z) * smooth;

    if (Math.abs(velocity.current.x) < 0.002) velocity.current.x = 0;
    if (Math.abs(velocity.current.z) < 0.002) velocity.current.z = 0;

    if (!paused) {
      const moved = resolveMovement(
        position.current,
        velocity.current.x * dt,
        velocity.current.z * dt,
        STATIC_COLLIDERS
      );
      position.current = moved;
    }

    const moving = Math.hypot(velocity.current.x, velocity.current.z);
    bob.current += dt * (4.2 + moving * 0.9);
    const bobAmount = moving > 0.2 ? Math.sin(bob.current * 2.1) * 0.017 : 0;
    camera.position.set(position.current.x, EYE_HEIGHT + bobAmount, position.current.z);
    camera.rotation.set(controls.pitch, controls.yaw, 0, 'YXZ');

    gazeTimer.current += dt;
    if (gazeTimer.current > 0.16) {
      gazeTimer.current = 0;
      raycaster.setFromCamera(center, camera);
      const objects = getInteractables().map((entry) => entry.object).filter(Boolean);
      const hits = raycaster.intersectObjects(objects, false);
      const hit = hits.find((h) => h.distance < 6.5);
      if (hit) {
        const entry = getInteractables().find((item) => item.object === hit.object);
        const limit = entry?.type === 'letter' ? 4.2 : 5.0;
        if (entry && hit.distance <= limit) {
          store.setFocus({
            id: entry.id,
            type: entry.type,
            title:
              entry.type === 'letter'
                ? 'The Birthday Letter'
                : entry.type === 'cake'
                  ? 'Make a wish'
                  : entry.photo.title,
            index: entry.index
          });
          return;
        }
      }
      store.setFocus(null);
    }
  });

  return null;
}

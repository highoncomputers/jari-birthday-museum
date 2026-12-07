import React, { useRef, useState } from 'react';
import { controls } from '../scene/controlState.js';

export function Joystick() {
  const baseRef = useRef(null);
  const active = useRef(false);
  const pointerId = useRef(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });

  const updateFromEvent = (event) => {
    const base = baseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const radius = rect.width / 2 - 27;
    let dx = event.clientX - centerX;
    let dy = event.clientY - centerY;
    const distance = Math.hypot(dx, dy);
    if (distance > radius) {
      dx = (dx / distance) * radius;
      dy = (dy / distance) * radius;
    }
    setKnob({ x: dx, y: dy });
    const deadZone = 0.16;
    const nx = dx / radius;
    const ny = dy / radius;
    controls.moveX = Math.abs(nx) < deadZone ? 0 : nx;
    controls.moveY = Math.abs(ny) < deadZone ? 0 : ny;
  };

  const release = () => {
    active.current = false;
    pointerId.current = null;
    controls.moveX = 0;
    controls.moveY = 0;
    setKnob({ x: 0, y: 0 });
  };

  const onPointerDown = (event) => {
    event.preventDefault();
    active.current = true;
    pointerId.current = event.pointerId;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    updateFromEvent(event);
  };

  const onPointerMove = (event) => {
    if (!active.current || event.pointerId !== pointerId.current) return;
    event.preventDefault();
    updateFromEvent(event);
  };

  return (
    <div className="joystick-wrap">
      <div
        ref={baseRef}
        className="joystick"
        role="slider"
        aria-label="Walk"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(Math.hypot(knob.x, knob.y))}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={release}
        onPointerCancel={release}
        onLostPointerCapture={release}
      >
        <div className="joystick-ring" />
        <div className="joystick-knob" style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}>
          <span />
        </div>
      </div>
      <span className="joystick-label">walk</span>
    </div>
  );
}

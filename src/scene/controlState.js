import { START, WALK_SPEED } from '../museum/layout.js';

/** Live control values, read every frame without causing React renders. */
export const controls = {
  moveX: 0,
  moveY: 0,
  yaw: START.yaw,
  pitch: START.pitch,
  keyboard: new Set(),
  sprint: false,
  enabled: true,
  speed: WALK_SPEED,
  bob: 0,
  dragging: false,
  dragDistance: 0
};

export function resetControls() {
  controls.moveX = 0;
  controls.moveY = 0;
  controls.yaw = START.yaw;
  controls.pitch = START.pitch;
  controls.keyboard.clear();
  controls.sprint = false;
  controls.dragging = false;
  controls.dragDistance = 0;
}

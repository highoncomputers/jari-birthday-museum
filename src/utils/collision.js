/**
 * Simple, dependable collision for a first-person museum: a circle against
 * axis-aligned boxes, resolved one axis at a time so the visitor slides along
 * walls instead of sticking to them.
 */

export const PLAYER_RADIUS = 0.34;

function circleHitsBox(x, z, radius, box) {
  const nearestX = Math.max(box.minX, Math.min(x, box.maxX));
  const nearestZ = Math.max(box.minZ, Math.min(z, box.maxZ));
  const dx = x - nearestX;
  const dz = z - nearestZ;
  return dx * dx + dz * dz < radius * radius;
}

export function isBlocked(x, z, colliders, radius = PLAYER_RADIUS) {
  for (const box of colliders) {
    if (circleHitsBox(x, z, radius, box)) return true;
  }
  return false;
}

export function resolveMovement(position, dx, dz, colliders, radius = PLAYER_RADIUS) {
  let x = position.x;
  let z = position.z;
  if (dx !== 0 && !isBlocked(x + dx, z, colliders, radius)) x += dx;
  if (dz !== 0 && !isBlocked(x, z + dz, colliders, radius)) z += dz;
  return { x, z };
}

export function distanceToBox2D(x, z, box) {
  const nx = Math.max(box.minX, Math.min(x, box.maxX));
  const nz = Math.max(box.minZ, Math.min(z, box.maxZ));
  return Math.hypot(x - nx, z - nz);
}

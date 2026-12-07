import { describe, it, expect } from 'vitest';
import {
  PLAYER_RADIUS,
  distanceToBox2D,
  isBlocked,
  resolveMovement
} from '../src/utils/collision.js';

const wall = { minX: -1, maxX: 1, minZ: -0.15, maxZ: 0.15, name: 'test wall' };

describe('collision', () => {
  it('blocks a circle that touches a box', () => {
    expect(isBlocked(0, 0, [wall])).toBe(true);
    expect(isBlocked(0, 0.4, [wall])).toBe(true);
    expect(isBlocked(0, 1, [wall])).toBe(false);
  });

  it('slides along a wall instead of sticking to it', () => {
    const start = { x: 0, z: 1 };
    // Move diagonally into the wall: forward is blocked, sideways is kept.
    const result = resolveMovement(start, 0.5, -1.2, [wall]);
    expect(result.z).toBe(1);
    expect(result.x).toBeCloseTo(0.5);
    expect(isBlocked(result.x, result.z, [wall])).toBe(false);
  });

  it('keeps the visitor outside walls and furniture', () => {
    const box = { minX: 2, maxX: 3, minZ: 2, maxZ: 3 };
    let position = { x: 1, z: 2.5 };
    for (let i = 0; i < 100; i++) {
      position = resolveMovement(position, 0.1, 0, [box]);
    }
    expect(position.x).toBeLessThanOrEqual(2 - PLAYER_RADIUS);
    expect(distanceToBox2D(position.x, position.z, box)).toBeGreaterThanOrEqual(PLAYER_RADIUS - 1e-6);
  });

  it('moves freely in open space', () => {
    const result = resolveMovement({ x: 0, z: 0 }, 0.3, 0.3, []);
    expect(result).toEqual({ x: 0.3, z: 0.3 });
  });

  it('measures the distance to the nearest edge of a box', () => {
    expect(distanceToBox2D(0, 2, wall)).toBeCloseTo(1.85);
    expect(distanceToBox2D(0, 0, wall)).toBe(0);
  });
});

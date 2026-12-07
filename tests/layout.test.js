import { describe, it, expect } from 'vitest';
import {
  ROOMS,
  START,
  STATIC_COLLIDERS,
  assignPhotos,
  buildPhotoSlots,
  frameSizeFor
} from '../src/museum/layout.js';

const EXPECTED_WALL_SLOTS = 2 + 2 + 2 + 14 + 24 + 14 + 6 + 6 + 22 + 12; // 104

describe('museum floor plan', () => {
  it('builds the full set of wall slots', () => {
    const slots = buildPhotoSlots();
    expect(slots).toHaveLength(EXPECTED_WALL_SLOTS);
    expect(slots.filter((slot) => slot.room === 'vestibule')).toHaveLength(6);
    expect(slots.filter((slot) => slot.room === 'hall')).toHaveLength(76);
    expect(slots.filter((slot) => slot.room === 'salon')).toHaveLength(22);
  });

  it('leaves a little air between every frame', () => {
    const slots = buildPhotoSlots();
    const byWall = new Map();
    for (const slot of slots) {
      if (!byWall.has(slot.wallId)) byWall.set(slot.wallId, []);
      byWall.get(slot.wallId).push(slot);
    }
    for (const [wallId, wallSlots] of byWall) {
      const rows = new Map();
      for (const slot of wallSlots) {
        const row = slot.id.split('-').at(-2);
        if (!rows.has(row)) rows.set(row, []);
        rows.get(row).push(slot);
      }
      for (const rowSlots of rows.values()) {
        rowSlots.sort((a, b) => a.index - b.index);
        for (let i = 1; i < rowSlots.length; i++) {
          const a = rowSlots[i - 1];
          const b = rowSlots[i];
          const spacing = Math.hypot(
            b.position[0] - a.position[0],
            b.position[2] - a.position[2]
          );
          // frameW equals slot.maxW in the worst case
          expect(spacing, `${wallId} frames touch`).toBeGreaterThan(a.maxW + 0.02);
        }
      }
      const rowIds = [...rows.keys()].sort((a, b) => Number(a) - Number(b));
      for (let r = 1; r < rowIds.length; r++) {
        const lower = rows.get(rowIds[r - 1])[0];
        const upper = rows.get(rowIds[r])[0];
        expect(upper.position[1] - lower.position[1], `${wallId} rows touch`).toBeGreaterThan(
          lower.maxH + 0.02
        );
      }
    }
  });

  it('keeps every slot unique and indoors', () => {
    const slots = buildPhotoSlots();
    const ids = new Set(slots.map((slot) => slot.id));
    expect(ids.size).toBe(slots.length);
    for (const slot of slots) {
      const room = ROOMS[slot.room];
      expect(room).toBeTruthy();
      const [x, , z] = slot.position;
      expect(x).toBeGreaterThanOrEqual(room.minX - 0.5);
      expect(x).toBeLessThanOrEqual(room.maxX + 0.5);
      expect(z).toBeGreaterThanOrEqual(room.minZ - 0.5);
      expect(z).toBeLessThanOrEqual(room.maxZ + 0.5);
    }
  });

  it('starts the visitor inside the vestibule, facing the hall', () => {
    expect(START.x).toBeGreaterThan(ROOMS.vestibule.minX);
    expect(START.x).toBeLessThan(ROOMS.vestibule.maxX);
    expect(START.z).toBeGreaterThan(ROOMS.vestibule.minZ);
    expect(START.z).toBeLessThan(ROOMS.vestibule.maxZ);
    expect(START.yaw).toBe(0);
  });

  it('keeps collider boxes well formed', () => {
    for (const box of STATIC_COLLIDERS) {
      expect(box.minX).toBeLessThan(box.maxX);
      expect(box.minZ).toBeLessThan(box.maxZ);
      expect(box.name).toBeTruthy();
    }
  });
});

describe('photo framing', () => {
  it('never stretches a photo and never exceeds its slot', () => {
    const slot = { maxW: 1.5, maxH: 1.6 };
    for (const aspect of [0.2, 0.5, 0.75, 1, 1.33, 1.78, 2.5, 5]) {
      const frame = frameSizeFor(aspect, slot);
      const safeAspect = Math.max(0.35, Math.min(3.2, aspect));
      expect(frame.photoW / frame.photoH).toBeCloseTo(safeAspect, 4);
      expect(frame.photoW).toBeLessThanOrEqual(slot.maxW - 0.3 + 1e-9);
      expect(frame.photoH).toBeLessThanOrEqual(slot.maxH - 0.3 + 1e-9);
      expect(frame.frameW).toBeGreaterThan(frame.photoW);
      expect(frame.frameH).toBeGreaterThan(frame.photoH);
    }
  });

  it('gives every photo its own slot in order', () => {
    const photos = Array.from({ length: EXPECTED_WALL_SLOTS }, (_, index) => ({
      id: `memory-${index}`,
      width: 1200,
      height: index % 3 === 0 ? 1600 : 900
    }));
    const arranged = assignPhotos(photos);
    expect(arranged).toHaveLength(EXPECTED_WALL_SLOTS);
    expect(arranged[0].slot).toEqual(buildPhotoSlots()[0]);
    expect(new Set(arranged.map((item) => item.slot.id)).size).toBe(EXPECTED_WALL_SLOTS);
    for (const item of arranged) {
      expect(ROOMS[item.slot.room]).toBeTruthy();
      expect(Number.isFinite(item.frame.photoW)).toBe(true);
    }
  });

  it('fills the walls in order when the collection is smaller', () => {
    const photos = Array.from({ length: 5 }, (_, index) => ({
      id: `memory-${index}`,
      width: 1200,
      height: 1600
    }));
    const arranged = assignPhotos(photos);
    expect(arranged).toHaveLength(5);
    expect(arranged[0].slot).toEqual(buildPhotoSlots()[0]);
    expect(new Set(arranged.map((item) => item.slot.id)).size).toBe(5);
  });

  it('leaves room for the letter salon when more photographs arrive', () => {
    expect(EXPECTED_WALL_SLOTS).toBe(104);
    const slots = buildPhotoSlots();
    expect(slots.filter((slot) => slot.room === 'salon').length).toBeGreaterThan(0);
  });
});

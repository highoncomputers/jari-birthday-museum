/**
 * The floor plan and the hanging plan for the museum.
 * All measurements are in metres. x is right, z is towards the entrance, y is up.
 * The visitor starts near the entrance (positive z) and looks towards -z.
 */

export const ROOMS = {
  hall: { minX: -8, maxX: 8, minZ: -7, maxZ: 11, height: 5.6 },
  salon: { minX: -5, maxX: 5, minZ: -13, maxZ: -7, height: 4.8 },
  vestibule: { minX: -4, maxX: 4, minZ: 11, maxZ: 15, height: 4.4 },
  core: { minX: -3, maxX: 3, minZ: -3, maxZ: 3, height: 5.6 }
};

export const START = { x: 0, z: 13.35, yaw: 0, pitch: 0 };
export const EYE_HEIGHT = 1.62;
export const WALK_SPEED = 2.35;
export const RUN_SPEED = 3.5;

export const PHOTO_WALLS = [
  {
    id: 'vestibule-west',
    label: 'Entrance · west',
    a: [-4, 11.7], b: [-4, 14.3], normal: [1, 0], room: 'vestibule',
    cols: 2, rows: [2.35], maxW: 1.05, maxH: 1.6
  },
  {
    id: 'vestibule-east',
    label: 'Entrance · east',
    a: [4, 11.7], b: [4, 14.3], normal: [-1, 0], room: 'vestibule',
    cols: 2, rows: [2.35], maxW: 1.05, maxH: 1.6
  },
  {
    id: 'vestibule-back',
    label: 'Entrance · doors',
    a: [-3.4, 15], b: [3.4, 15], normal: [0, -1], room: 'vestibule',
    cols: 2, rows: [2.55], maxW: 1.1, maxH: 1.2
  },
  {
    id: 'hall-west',
    label: 'West gallery',
    a: [-8, 10.25], b: [-8, -6.25], normal: [1, 0], room: 'hall',
    cols: 7, rows: [2.3, 4.15], maxW: 1.85, maxH: 1.55
  },
  {
    id: 'hall-east',
    label: 'East gallery',
    a: [8, -6.25], b: [8, 10.25], normal: [-1, 0], room: 'hall',
    cols: 7, rows: [2.3, 4.15], maxW: 1.85, maxH: 1.55
  },
  {
    id: 'hall-north-left',
    label: 'North gallery · west',
    a: [-7.4, -7], b: [-2.6, -7], normal: [0, 1], room: 'hall',
    cols: 3, rows: [2.3, 4.0], maxW: 1.2, maxH: 1.55
  },
  {
    id: 'hall-north-right',
    label: 'North gallery · east',
    a: [2.6, -7], b: [7.4, -7], normal: [0, 1], room: 'hall',
    cols: 3, rows: [2.3, 4.0], maxW: 1.2, maxH: 1.55
  },
  {
    id: 'core-west',
    label: 'Central pavilion · west',
    a: [-3, 2.35], b: [-3, -2.35], normal: [-1, 0], room: 'hall',
    cols: 3, rows: [2.0, 3.65], maxW: 1.2, maxH: 1.4
  },
  {
    id: 'core-south',
    label: 'Central pavilion · south',
    a: [-2.35, 3], b: [2.35, 3], normal: [0, 1], room: 'hall',
    cols: 3, rows: [2.0, 3.65], maxW: 1.2, maxH: 1.4
  },
  {
    id: 'core-north',
    label: 'Central pavilion · north',
    a: [2.35, -3], b: [-2.35, -3], normal: [0, -1], room: 'hall',
    cols: 3, rows: [2.0, 3.65], maxW: 1.2, maxH: 1.4
  },
  {
    id: 'core-east',
    label: 'Central pavilion · east',
    a: [3, -2.35], b: [3, 2.35], normal: [1, 0], room: 'hall',
    cols: 3, rows: [2.0, 3.65], maxW: 1.2, maxH: 1.4
  },
  // These receive photographs only after the first 72: room to grow without redesigning.
  {
    id: 'salon-west',
    label: 'Letter salon · west',
    a: [-5, -7.6], b: [-5, -12.4], normal: [1, 0], room: 'salon',
    cols: 3, rows: [2.0, 3.45], maxW: 1.15, maxH: 1.0
  },
  {
    id: 'salon-east',
    label: 'Letter salon · east',
    a: [5, -12.4], b: [5, -7.6], normal: [-1, 0], room: 'salon',
    cols: 3, rows: [2.0, 3.45], maxW: 1.15, maxH: 1.0
  },
  {
    id: 'salon-north',
    label: 'Letter salon · north',
    a: [-4.3, -13], b: [4.3, -13], normal: [0, 1], room: 'salon',
    cols: 5, rows: [2.0, 3.45], maxW: 1.25, maxH: 1.0
  },
  // Extra walls that come into use when the collection grows past the first
  // ninety-two memories. They sit at the end of the order so every existing
  // photograph keeps the place it already has.
  {
    id: 'hall-south-left',
    label: 'Entrance hall · west',
    a: [-7.6, 11], b: [-4.2, 11], normal: [0, -1], room: 'hall',
    cols: 3, rows: [2.3, 4.15], maxW: 1.0, maxH: 1.55
  },
  {
    id: 'hall-south-right',
    label: 'Entrance hall · east',
    a: [4.2, 11], b: [7.6, 11], normal: [0, -1], room: 'hall',
    cols: 3, rows: [2.3, 4.15], maxW: 1.0, maxH: 1.55
  }
];

export const SLOT_ORDER = [
  'vestibule-west',
  'vestibule-east',
  'vestibule-back',
  'hall-west',
  'core-south',
  'core-west',
  'core-north',
  'core-east',
  'hall-east',
  'hall-north-left',
  'hall-north-right',
  'salon-west',
  'salon-east',
  'salon-north',
  'hall-south-left',
  'hall-south-right'
];

function slotPosition(wall, along, y) {
  const ax = wall.a[0];
  const az = wall.a[1];
  const bx = wall.b[0];
  const bz = wall.b[1];
  const x = ax + (bx - ax) * along + wall.normal[0] * 0.19;
  const z = az + (bz - az) * along + wall.normal[1] * 0.19;
  return [x, y, z];
}

export function buildPhotoSlots() {
  const byId = new Map(PHOTO_WALLS.map((wall) => [wall.id, wall]));
  const slots = [];
  for (const wallId of SLOT_ORDER) {
    const wall = byId.get(wallId);
    if (!wall) continue;
    const length = Math.hypot(wall.b[0] - wall.a[0], wall.b[1] - wall.a[1]);
    const slotSpacing = length / wall.cols;
    for (let row = 0; row < wall.rows.length; row++) {
      const rowY = wall.rows[row];
      const nextY = wall.rows[row + 1];
      // Frames are 30 cm wider and taller than the photograph, so leave that
      // much room between neighbours to keep every memory its own frame.
      const maxW = Math.max(0.6, Math.min(wall.maxW, slotSpacing - 0.38));
      const maxH = Math.max(
        0.6,
        Math.min(wall.maxH, nextY ? nextY - rowY - 0.42 : wall.maxH)
      );
      for (let col = 0; col < wall.cols; col++) {
        const along = (col + 0.5) / wall.cols;
        const [x, y, z] = slotPosition(wall, along, rowY);
        slots.push({
          id: `${wall.id}-${row}-${col}`,
          wallId: wall.id,
          room: wall.room,
          label: wall.label,
          position: [x, y, z],
          rotationY: Math.atan2(wall.normal[0], wall.normal[1]),
          maxW,
          maxH,
          index: slots.length
        });
      }
    }
  }
  return slots;
}

/** Fit a photograph inside its allotted space without ever stretching it. */
export function frameSizeFor(aspect, slot) {
  const safeAspect = Math.max(0.35, Math.min(3.2, Number(aspect) || 1));
  const maxPhotoW = Math.max(0.4, slot.maxW - 0.3);
  const maxPhotoH = Math.max(0.4, slot.maxH - 0.3);
  let photoW = maxPhotoW;
  let photoH = photoW / safeAspect;
  if (photoH > maxPhotoH) {
    photoH = maxPhotoH;
    photoW = photoH * safeAspect;
  }
  return {
    photoW,
    photoH,
    frameW: photoW + 0.3,
    frameH: photoH + 0.3
  };
}

export function assignPhotos(photos, slots = buildPhotoSlots()) {
  return photos.slice(0, slots.length).map((photo, index) => {
    const slot = slots[index];
    const aspect = (Number(photo.width) || 1) / (Number(photo.height) || 1);
    return { ...photo, slot, frame: frameSizeFor(aspect, slot) };
  });
}

/** Colliders are axis-aligned boxes in the x/z plane. */
export const STATIC_COLLIDERS = [
  // outer shell
  { minX: -8.15, maxX: -7.85, minZ: -7, maxZ: 11, name: 'west wall' },
  { minX: 7.85, maxX: 8.15, minZ: -7, maxZ: 11, name: 'east wall' },
  { minX: -8, maxX: -2, minZ: 10.86, maxZ: 11.14, name: 'south wall left' },
  { minX: 2, maxX: 8, minZ: 10.86, maxZ: 11.14, name: 'south wall right' },
  { minX: -8, maxX: -2, minZ: -7.14, maxZ: -6.86, name: 'north wall left' },
  { minX: 2, maxX: 8, minZ: -7.14, maxZ: -6.86, name: 'north wall right' },
  // vestibule
  { minX: -4.14, maxX: -3.86, minZ: 11, maxZ: 15, name: 'vestibule west' },
  { minX: 3.86, maxX: 4.14, minZ: 11, maxZ: 15, name: 'vestibule east' },
  { minX: -4, maxX: 4, minZ: 14.86, maxZ: 15.14, name: 'vestibule doors' },
  // letter salon
  { minX: -5.14, maxX: -4.86, minZ: -13, maxZ: -7, name: 'salon west' },
  { minX: 4.86, maxX: 5.14, minZ: -13, maxZ: -7, name: 'salon east' },
  { minX: -5, maxX: 5, minZ: -13.14, maxZ: -12.86, name: 'salon north' },
  // central pavilion
  { minX: -3, maxX: 3, minZ: -3, maxZ: 3, name: 'central pavilion' },
  // furniture
  { minX: -1.35, maxX: 1.35, minZ: 5.55, maxZ: 8.05, name: 'ottoman' },
  { minX: -0.9, maxX: 0.9, minZ: 8.7, maxZ: 10.5, name: 'birthday cake' },
  { minX: -7.2, maxX: -5.5, minZ: 5.1, maxZ: 6.3, name: 'west bench' },
  { minX: 5.5, maxX: 7.2, minZ: 5.1, maxZ: 6.3, name: 'east bench' },
  { minX: -3.6, maxX: -2.4, minZ: 11.55, maxZ: 12.75, name: 'gift table west' },
  { minX: 2.4, maxX: 3.6, minZ: 11.55, maxZ: 12.75, name: 'gift table east' },
  { minX: -0.75, maxX: 0.75, minZ: -10.95, maxZ: -9.85, name: 'letter pedestal' },
  { minX: -3.0, maxX: -1.6, minZ: -6.9, maxZ: -5.5, name: 'salon planter west' },
  { minX: 1.6, maxX: 3.0, minZ: -6.9, maxZ: -5.5, name: 'salon planter east' },
  // console tables against the long walls
  { minX: -7.75, maxX: -7.15, minZ: 0, maxZ: 2, name: 'west console' },
  { minX: 7.15, maxX: 7.75, minZ: 0, maxZ: 2, name: 'east console' },
  // columns around the central pavilion and at the entrance
  { minX: -3.85, maxX: -3.25, minZ: -3.85, maxZ: -3.25, name: 'column nw' },
  { minX: 3.25, maxX: 3.85, minZ: -3.85, maxZ: -3.25, name: 'column ne' },
  { minX: -3.85, maxX: -3.25, minZ: 3.25, maxZ: 3.85, name: 'column sw' },
  { minX: 3.25, maxX: 3.85, minZ: 3.25, maxZ: 3.85, name: 'column se' },
  { minX: -4.3, maxX: -3.7, minZ: 10.9, maxZ: 11.5, name: 'column entrance west' },
  { minX: 3.7, maxX: 4.3, minZ: 10.9, maxZ: 11.5, name: 'column entrance east' }
];

import * as THREE from 'three';

function mulberry32(seed) {
  return function random() {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeMarbleTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const random = mulberry32(41);

  const gradient = ctx.createLinearGradient(0, 0, size, size);
  gradient.addColorStop(0, '#f4e9db');
  gradient.addColorStop(0.45, '#eddfce');
  gradient.addColorStop(1, '#f6ecdf');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 18; i++) {
    const x = random() * size;
    const y = random() * size;
    const r = 40 + random() * 150;
    const glow = ctx.createRadialGradient(x, y, 0, x, y, r);
    glow.addColorStop(0, `rgba(255,255,255,${0.02 + random() * 0.05})`);
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  ctx.lineCap = 'round';
  for (let i = 0; i < 34; i++) {
    const startX = random() * size;
    const startY = random() * size;
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    let x = startX;
    let y = startY;
    const segments = 3 + Math.floor(random() * 4);
    for (let s = 0; s < segments; s++) {
      const cx1 = x + (random() - 0.5) * 120;
      const cy1 = y + (random() - 0.5) * 120;
      x += (random() - 0.35) * 150;
      y += (random() - 0.5) * 150;
      ctx.quadraticCurveTo(cx1, cy1, x, y);
    }
    ctx.strokeStyle = `rgba(176,150,124,${0.035 + random() * 0.09})`;
    ctx.lineWidth = 0.6 + random() * 2.2;
    ctx.stroke();
  }

  for (let i = 0; i < 2400; i++) {
    ctx.fillStyle = `rgba(160,135,110,${random() * 0.035})`;
    ctx.fillRect(random() * size, random() * size, 1, 1);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(4, 5);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export function makeRunnerTexture() {
  const width = 384;
  const height = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const random = mulberry32(7);

  ctx.fillStyle = '#e8d7c3';
  ctx.fillRect(0, 0, width, height);
  const shade = ctx.createLinearGradient(0, 0, width, 0);
  shade.addColorStop(0, 'rgba(160,120,90,0.16)');
  shade.addColorStop(0.2, 'rgba(255,255,255,0.06)');
  shade.addColorStop(0.8, 'rgba(255,255,255,0.06)');
  shade.addColorStop(1, 'rgba(160,120,90,0.16)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = '#b78a4f';
  ctx.lineWidth = 5;
  ctx.strokeRect(18, 18, width - 36, height - 36);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(34, 34, width - 68, height - 68);
  ctx.strokeStyle = 'rgba(160,100,80,0.35)';
  ctx.strokeRect(48, 48, width - 96, height - 96);

  ctx.save();
  ctx.translate(width / 2, height / 2);
  ctx.strokeStyle = 'rgba(183,138,79,0.5)';
  ctx.lineWidth = 2;
  for (let ring = 0; ring < 5; ring++) {
    ctx.beginPath();
    const radius = 60 + ring * 28;
    for (let a = 0; a <= Math.PI * 2 + 0.01; a += Math.PI / 32) {
      const wobble = 1 + Math.sin(a * (6 + ring)) * 0.08;
      const x = Math.cos(a) * radius * wobble;
      const y = Math.sin(a) * radius * 1.5 * wobble;
      if (a === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();

  for (let i = 0; i < 70; i++) {
    const x = 40 + random() * (width - 80);
    const y = 60 + random() * (height - 120);
    const r = 3 + random() * 9;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(196,145,120,${0.04 + random() * 0.07})`;
    ctx.fill();
  }
  for (let i = 0; i < 1800; i++) {
    ctx.fillStyle = `rgba(120,90,60,${random() * 0.05})`;
    ctx.fillRect(random() * width, random() * height, 1, 1);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export function makeGlowTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const glow = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  glow.addColorStop(0, 'rgba(255,214,160,0.75)');
  glow.addColorStop(0.35, 'rgba(255,194,130,0.28)');
  glow.addColorStop(1, 'rgba(255,180,110,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export async function makePlaqueTexture({
  text,
  subtext = '',
  width = 1024,
  height = 256,
  family = '"Cormorant Garamond", serif',
  script = false,
  color = '#f3d9a4'
} = {}) {
  if (document.fonts?.ready) await document.fonts.ready;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, width, height);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  if (script) {
    ctx.font = `600 ${Math.round(height * 0.52)}px "Great Vibes", cursive`;
    ctx.shadowColor = 'rgba(255,200,120,0.45)';
    ctx.shadowBlur = 24;
    ctx.fillText(text, width / 2, height * (subtext ? 0.42 : 0.52));
  } else {
    ctx.font = `600 ${Math.round(height * 0.3)}px ${family}`;
    ctx.letterSpacing = `${Math.round(height * 0.03)}px`;
    ctx.fillText(text.toUpperCase(), width / 2, height * (subtext ? 0.36 : 0.52));
    if (subtext) {
      ctx.font = `400 ${Math.round(height * 0.15)}px "Jost", sans-serif`;
      ctx.fillStyle = 'rgba(243,217,164,0.72)';
      ctx.fillText(subtext, width / 2, 0.7 * height);
    }
  }
  ctx.shadowBlur = 0;

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export function makeGiftTagTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#f4e7d6';
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = '#c79a5b';
  ctx.lineWidth = 3;
  ctx.strokeRect(7, 7, size - 14, size - 14);
  ctx.fillStyle = '#b07a4a';
  ctx.font = '600 44px "Great Vibes", cursive';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('J', size / 2, size / 2 + 4);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** A round, hand-woven rose rug with a golden medallion. */
export function makeRugTexture() {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const c = size / 2;
  const random = mulberry32(23);

  // Deep rose field, darker towards the edge like a real wool rug.
  const wash = ctx.createRadialGradient(c, c, size * 0.05, c, c, size * 0.5);
  wash.addColorStop(0, '#bd8790');
  wash.addColorStop(0.55, '#ae737e');
  wash.addColorStop(1, '#985f6c');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, size, size);

  // Woven grain.
  ctx.strokeStyle = 'rgba(90,45,52,0.10)';
  ctx.lineWidth = 1;
  for (let i = 0; i < size; i += 6) {
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
  }
  for (let i = 0; i < 16000; i++) {
    ctx.fillStyle = `rgba(70,34,40,${random() * 0.05})`;
    ctx.fillRect(random() * size, random() * size, 2, 2);
  }

  // Delicate cream sprigs over the visible field between the ottoman and border.
  const sprig = (x, y, scale, rotation) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.fillStyle = 'rgba(238,216,190,0.30)';
    ctx.strokeStyle = 'rgba(206,164,112,0.35)';
    ctx.lineWidth = 1.4;
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * 9 * scale, Math.sin(a) * 9 * scale, 7 * scale, 3.4 * scale, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 3.4 * scale, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(211,171,120,0.5)';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, 6 * scale);
    ctx.quadraticCurveTo(10 * scale, 26 * scale, -4 * scale, 44 * scale);
    ctx.stroke();
    ctx.restore();
  };
  for (let ring = 0; ring < 3; ring++) {
    const count = 10 + ring * 6;
    const radius = size * (0.24 + ring * 0.075);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + ring * 0.35;
      sprig(c + Math.cos(a) * radius, c + Math.sin(a) * radius, 0.8 + random() * 0.25, a + Math.PI / 2);
    }
  }

  // Cream border band with gold rules and rosettes.
  ctx.beginPath();
  ctx.arc(c, c, size * 0.452, 0, Math.PI * 2);
  ctx.arc(c, c, size * 0.408, 0, Math.PI * 2, true);
  ctx.fillStyle = 'rgba(233,209,179,0.55)';
  ctx.fill();

  ctx.strokeStyle = 'rgba(198,150,88,0.9)';
  for (const [radius, width] of [[0.49, 4], [0.465, 1.4], [0.442, 1], [0.418, 1.6], [0.39, 1]]) {
    ctx.beginPath();
    ctx.arc(c, c, size * radius, 0, Math.PI * 2);
    ctx.lineWidth = width;
    ctx.stroke();
  }

  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    const x = c + Math.cos(a) * size * 0.43;
    const y = c + Math.sin(a) * size * 0.43;
    ctx.beginPath();
    ctx.arc(x, y, size * 0.008, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(188,139,84,0.7)';
    ctx.fill();
  }

  // Central medallion (mostly under the ottoman, but beautiful from above).
  ctx.beginPath();
  ctx.arc(c, c, size * 0.3, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(206,164,112,0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    ctx.save();
    ctx.translate(c + Math.cos(a) * size * 0.12, c + Math.sin(a) * size * 0.12);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.ellipse(0, 0, size * 0.06, size * 0.022, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(238,215,185,0.42)';
    ctx.fill();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(c, c, size * 0.07, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(233,208,176,0.75)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(190,145,85,0.85)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(c, c, size * 0.032, 0, Math.PI * 2);
  ctx.fillStyle = '#c69a5c';
  ctx.fill();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** A soft contact shadow to seat furniture on the floor without real shadows. */
export function makeShadowTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, 'rgba(48,26,14,0.55)');
  gradient.addColorStop(0.45, 'rgba(48,26,14,0.32)');
  gradient.addColorStop(1, 'rgba(48,26,14,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

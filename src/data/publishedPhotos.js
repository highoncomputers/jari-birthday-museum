/**
 * Photographs can live in two places:
 *  - bundled inside the app (src/data/photos.json), so it always works offline
 *  - published with the public GitHub repository (photos.json + photos/), so
 *    adding or replacing a picture there updates the museum and the app
 *
 * This module fetches the published list, validates it and keeps a copy in
 * localStorage for the next offline visit. Any problem is silent: the bundled
 * collection simply stays on the walls.
 */
const CACHE_KEY = 'jari.museum.photos.v1';
const MAX_PHOTOS = 120; // a little more than the floor plan's wall slots, for growth

function isText(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function isValidList(value) {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.every(
      (photo) =>
        photo &&
        isText(photo.id) &&
        isText(photo.image) &&
        isText(photo.fullImage) &&
        isText(photo.title) &&
        isText(photo.message)
    )
  );
}

function withBase(photo, base) {
  const fix = (path) =>
    /^(https?:|data:|blob:|\/)/i.test(path) ? path : `${base}${path.replace(/^\.?\//, '')}`;
  return {
    ...photo,
    image: fix(photo.image),
    fullImage: fix(photo.fullImage),
    width: Number(photo.width) > 0 ? Number(photo.width) : 1200,
    height: Number(photo.height) > 0 ? Number(photo.height) : 1600,
    date: typeof photo.date === 'string' ? photo.date : '',
    description: typeof photo.description === 'string' ? photo.description : ''
  };
}

export function readCachedPhotos() {
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return isValidList(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function writeCache(photos) {
  try {
    window.localStorage.setItem(CACHE_KEY, JSON.stringify(photos));
  } catch {
    /* private mode or full storage: the bundled collection still works */
  }
}

export async function fetchPublishedPhotos(remoteBase) {
  if (!remoteBase) return null;
  const base = remoteBase.endsWith('/') ? remoteBase : `${remoteBase}/`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
  try {
    const url = `${base}photos.json?v=${Date.now()}`;
    const response = await fetch(url, { cache: 'no-store', signal: controller.signal });
    if (!response.ok) return null;
    const data = await response.json();
    if (!isValidList(data)) return null;
    const seen = new Set();
    const photos = [];
    for (const photo of data) {
      if (seen.has(photo.id)) continue;
      seen.add(photo.id);
      photos.push(withBase(photo, base));
      if (photos.length >= MAX_PHOTOS) break;
    }
    if (!photos.length) return null;
    writeCache(photos);
    return photos;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

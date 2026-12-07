#!/usr/bin/env node
/**
 * Put the museum's own words on every photograph.
 *
 * `content/quotes.json` holds the titles and messages in the order they should
 * appear. This script gives one quote to every active photograph, keeping the
 * last quote for the final photograph, and refreshes the list the app bundles.
 *
 * Usage:  npm run apply:quotes
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PHOTOS = path.join(ROOT, 'content', 'photos.json');
const QUOTES = path.join(ROOT, 'content', 'quotes.json');
const GENERATED = path.join(ROOT, 'src', 'data', 'photos.json');

const photos = JSON.parse(fs.readFileSync(PHOTOS, 'utf8'));
const quotes = JSON.parse(fs.readFileSync(QUOTES, 'utf8'));

if (!Array.isArray(photos) || !photos.length) {
  console.error('No photographs found. Import the pictures first.');
  process.exit(1);
}
if (!Array.isArray(quotes) || !quotes.length) {
  console.error('content/quotes.json is empty or unreadable.');
  process.exit(1);
}

const active = photos
  .filter((photo) => photo.active !== false)
  .sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0) || a.id.localeCompare(b.id));

if (active.length > quotes.length) {
  console.error(
    `There are ${active.length} photographs but only ${quotes.length} quotes. ` +
      'Add more quotes to content/quotes.json, then run this again.'
  );
  process.exit(1);
}

const finale = quotes[quotes.length - 1];
active.forEach((photo, index) => {
  const quote = index === active.length - 1 ? finale : quotes[index];
  photo.title = quote.title;
  photo.message = quote.message;
  photo.order = index + 1;
});

const titles = new Set(active.map((photo) => photo.title));
const messages = new Set(active.map((photo) => photo.message));
if (titles.size !== active.length || messages.size !== active.length) {
  console.error('Quotes are not unique. Every photograph needs its own title and message.');
  process.exit(1);
}

photos.sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0) || a.id.localeCompare(b.id));
fs.writeFileSync(PHOTOS, JSON.stringify(photos, null, 2) + '\n');

const display = photos
  .filter((photo) => photo.active !== false)
  .map(({ id, image, fullImage, title, message, date, description, width, height, originalName }) => ({
    id,
    image,
    fullImage,
    title,
    message,
    date: date || '',
    description: description || '',
    width,
    height,
    originalName
  }));
fs.writeFileSync(GENERATED, JSON.stringify(display, null, 2) + '\n');

console.log(`Applied ${active.length} unique quotes; the last photograph carries “${finale.title}”.`);

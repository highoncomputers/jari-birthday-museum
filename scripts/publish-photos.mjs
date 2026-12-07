#!/usr/bin/env node
/**
 * Copy the editable photograph list into the built site, next to photos/.
 * GitHub Pages (and the APK) can then refresh the collection without a rebuild.
 */
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const source = path.join(root, 'content', 'photos.json');
const target = path.join(root, 'dist', 'photos.json');

const photos = JSON.parse(fs.readFileSync(source, 'utf8'));
const published = photos.map(
  ({ id, image, fullImage, title, message, date, description, width, height, originalName }) => ({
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
  })
);
fs.writeFileSync(target, JSON.stringify(published, null, 2) + '\n');
console.log(`photos.json published with ${published.length} photographs`);

#!/usr/bin/env node
/**
 * Import photographs into Jari's Birthday Museum.
 *
 * Usage:
 *   npm run import:photos -- --source "/path/to/photos"
 *   PHOTO_SOURCE="/path/to/photos" npm run import:photos
 *
 * What it does:
 *  - reads JPG / JPEG / PNG / WEBP files (recursively)
 *  - detects duplicates by SHA-256
 *  - writes an optimized full image and a small wall thumbnail to public/photos
 *  - preserves titles, messages and order already present in content/photos.json
 *  - never modifies or deletes the original photographs
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import decodeHeic from 'heic-decode';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CONTENT = path.join(ROOT, 'content', 'photos.json');
const PUBLIC_PHOTOS = path.join(ROOT, 'public', 'photos');
const GENERATED = path.join(ROOT, 'src', 'data', 'photos.json');
const VALID = new Set(['.jpg', '.jpeg', '.png', '.webp', '.heic', '.heif']);

const PLACEHOLDER_TITLES = [
  'A Quiet Kind of Beautiful',
  'My Favourite Light',
  'A Memory in Bloom',
  'The Way You Smile',
  'Golden Hour',
  'Always You',
  'A Little Forever',
  'You, Unposed',
  'I Choose This',
  'Still Us',
  'My Person, Again',
  'Worth Staying For',
  'The One I Keep',
  'Every Day, You',
  'No One Else',
  'The Long Way Home',
  'Beside You',
  'Quietly, Forever',
  'My Favourite Future',
  'Together, Still'
];

const PLACEHOLDER_MESSAGES = [
  'Some moments don’t need a reason. They just feel like you.',
  'You have a way of making everything around you softer.',
  'Keep this one close — a little piece of us, preserved in gold.',
  'If I could frame a feeling, it would look a lot like this.',
  'Every day with you carries a little of this light.',
  'Of all the things I want to remember, you come first.',
  'Not a promise — just a feeling I keep coming back to.',
  'The loveliest things are the ones that aren’t arranged.',
  'Of every choice I have made, you are the one I would make again.',
  'Even on the difficult days, you are still my favourite person.',
  'I am not here for the easy version. I am here for us.',
  'There is no one else I would rather keep choosing.',
  'You are not my habit. You are my decision, made fresh each day.',
  'Whatever changes around us, this does not: I choose you.',
  'Some people are a chapter. You are the whole story.',
  'I would rather work through the hard thing with you than be easy with anyone else.',
  'You are the calm at the end of every loud day.',
  'Not because it is simple — because it is worth it.',
  'Every version of the future I imagine has you in it.',
  'After everything, we are still here. That is the miracle I keep.'
];

function parseArgs(argv) {
  const args = { source: process.env.PHOTO_SOURCE || '', add: false };
  for (let i = 0; i < argv.length; i++) {
    if ((argv[i] === '--source' || argv[i] === '-s') && argv[i + 1]) {
      args.source = argv[++i];
    } else if (argv[i].startsWith('--source=')) {
      args.source = argv[i].slice('--source='.length);
    } else if (argv[i] === '--add') {
      args.add = true;
    } else if (!argv[i].startsWith('-') && !args.source) {
      args.source = argv[i];
    }
  }
  return args;
}

function walk(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else if (entry.isFile() && VALID.has(path.extname(entry.name).toLowerCase())) out.push(full);
  }
  return out;
}

function sha256(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

function loadExisting() {
  if (!fs.existsSync(CONTENT)) return [];
  try {
    const parsed = JSON.parse(fs.readFileSync(CONTENT, 'utf8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error(`Could not read ${CONTENT}: ${error.message}`);
    console.error('Please fix the JSON, then run the import again. Existing files were left untouched.');
    process.exit(1);
  }
}

function naturalCompare(a, b) {
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
}

function nextId(existing) {
  let max = 0;
  for (const photo of existing) {
    const match = /^memory-(\d+)$/.exec(photo.id || '');
    if (match) max = Math.max(max, Number(match[1]));
  }
  return () => `memory-${String(++max).padStart(3, '0')}`;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.source) {
    console.error('\nNo photo folder given.\n');
    console.error('Run it like this (put your own folder path in the quotes):');
    console.error('  npm run import:photos -- --source "/path/to/your/photos"\n');
    process.exit(2);
  }
  const source = path.resolve(args.source.replace(/^~(?=$|\/)/, process.env.HOME || ''));
  if (!fs.existsSync(source) || !fs.statSync(source).isDirectory()) {
    console.error(`The folder does not exist: ${source}`);
    process.exit(2);
  }

  fs.mkdirSync(PUBLIC_PHOTOS, { recursive: true });
  fs.mkdirSync(path.dirname(GENERATED), { recursive: true });

  const existing = loadExisting();
  const byName = new Map(existing.map((p) => [p.originalName, p]));
  const byHash = new Map(existing.filter((p) => p.hash).map((p) => [p.hash, p]));
  const usedIds = new Set(existing.map((p) => p.id));
  const usedTitles = new Set(existing.map((p) => p.title).filter(Boolean));
  const usedMessages = new Set(existing.map((p) => p.message).filter(Boolean));
  let extra = 1;
  const pick = (bank, used, index) => {
    for (const value of bank) {
      if (!used.has(value)) {
        used.add(value);
        return value;
      }
    }
    // The bank ran out: keep the words unique with a quiet numeral.
    let value = `${bank[index % bank.length]} ${++extra}`;
    while (used.has(value)) value = `${bank[index % bank.length]} ${++extra}`;
    used.add(value);
    return value;
  };
  const makeId = nextId(existing);
  const seenHashes = new Map();
  const files = walk(source).sort((a, b) => naturalCompare(path.basename(a), path.basename(b)));
  if (!files.length) {
    console.error(`No JPG, JPEG, PNG, WebP or HEIC photographs found in ${source}`);
    process.exit(2);
  }

  const results = [];
  let order = args.add
    ? existing.reduce((max, photo) => Math.max(max, Number(photo.order) || 0), 0)
    : 0;
  let added = 0;
  let duplicates = 0;
  const skipped = [];

  for (const file of files) {
    const originalName = path.basename(file);
    const buffer = fs.readFileSync(file);
    const hash = sha256(buffer);

    if (seenHashes.has(hash)) {
      duplicates++;
      console.log(`  duplicate: ${originalName} (same image as ${seenHashes.get(hash)})`);
      continue;
    }
    seenHashes.set(hash, originalName);

    const previous = byName.get(originalName) || byHash.get(hash);
    let id = previous?.id;
    if (!id) {
      id = makeId();
      usedIds.add(id);
    }

    const fullName = `${id}.webp`;
    const thumbName = `${id}-thumb.webp`;
    const fullPath = path.join(PUBLIC_PHOTOS, fullName);
    const thumbPath = path.join(PUBLIC_PHOTOS, thumbName);

    try {
      const extension = path.extname(file).toLowerCase();
      let image;
      if (extension === '.heic' || extension === '.heif') {
        // sharp's bundled libheif has no HEVC decoder, so decode the phone's
        // HEIC file ourselves and hand sharp the raw pixels.
        const decoded = await decodeHeic({ buffer });
        image = sharp(Buffer.from(decoded.data), {
          raw: { width: decoded.width, height: decoded.height, channels: 4 }
        });
      } else {
        image = sharp(buffer, { failOn: 'none' }).rotate();
      }
      const fullInfo = await image
        .clone()
        .resize({ width: 1800, height: 1800, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 82, effort: 4 })
        .toFile(fullPath);
      await image
        .clone()
        .resize({ width: 512, height: 512, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 76, effort: 4 })
        .toFile(thumbPath);

      const width = fullInfo.width;
      const height = fullInfo.height;
      const index = order++;
      const entry = {
        id,
        image: `photos/${thumbName}`,
        fullImage: `photos/${fullName}`,
        title: previous?.title || pick(PLACEHOLDER_TITLES, usedTitles, index),
        message: previous?.message || pick(PLACEHOLDER_MESSAGES, usedMessages, index),
        date: previous?.date || '',
        description: previous?.description || '',
        order: Number.isFinite(previous?.order) ? previous.order : index + 1,
        width,
        height,
        originalName,
        source: file,
        hash,
        active: true
      };
      results.push(entry);
      byName.set(originalName, entry);
      byHash.set(hash, entry);
      if (!previous) added++;
      console.log(`  ${id}: ${originalName} → ${width}×${height}`);
    } catch (error) {
      skipped.push(originalName);
      console.error(`  could not read ${originalName}: ${error.message}`);
    }
  }

  // Keep metadata for photographs that are no longer in the folder.
  // In --add mode the folder only holds the new arrivals, so everything
  // already in the museum stays exactly as it is.
  for (const old of existing) {
    if (results.some((p) => p.id === old.id)) continue;
    results.push(args.add ? { ...old } : { ...old, active: false });
  }

  if (skipped.length) {
    console.warn(`\n${skipped.length} file(s) could not be imported: ${skipped.join(', ')}`);
  }

  results.sort((a, b) => (a.order - b.order) || a.id.localeCompare(b.id));
  fs.writeFileSync(CONTENT, JSON.stringify(results, null, 2) + '\n');

  const display = results
    .filter((p) => p.active !== false)
    .map(({ id, image, fullImage, title, message, date, description, width, height, originalName }) => ({
      id, image, fullImage, title, message, date: date || '', description: description || '', width, height, originalName
    }));
  fs.writeFileSync(GENERATED, JSON.stringify(display, null, 2) + '\n');

  const totalBytes = results.reduce((sum, p) => {
    const full = path.join(PUBLIC_PHOTOS, `${p.id}.webp`);
    const thumb = path.join(PUBLIC_PHOTOS, `${p.id}-thumb.webp`);
    return sum + (fs.existsSync(full) ? fs.statSync(full).size : 0) + (fs.existsSync(thumb) ? fs.statSync(thumb).size : 0);
  }, 0);

  console.log('\n──────────────────────────────────────────────');
  console.log(`  Imported:   ${results.filter((p) => p.active !== false).length} photographs`);
  console.log(`  New:        ${added}`);
  console.log(`  Duplicates: ${duplicates} skipped`);
  console.log(`  Metadata:   content/photos.json (edit titles and messages here)`);
  console.log(`  Images:     public/photos (${(totalBytes / 1024 / 1024).toFixed(1)} MB optimized)`);
  console.log('──────────────────────────────────────────────\n');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

import { describe, it, expect } from 'vitest';
import { existsSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import photos from '../src/data/photos.json';
import museum from '../content/museum.json';
import letter from '../content/letter.json';

const root = resolve(import.meta.dirname, '..');

describe('museum content', () => {
  it('shows exactly the requested welcome text', () => {
    expect(museum.welcomeMain).toBe('Welcome to your little world, Jari ❤️');
    expect(museum.welcomeSub).toBe('A museum of our memories, our smiles, and our forever.');
  });

  it('heads the birthday letter as requested', () => {
    expect(letter.heading).toBe('To My Favourite Person ❤️');
    expect(letter.heading).toBe(museum.letterHeading);
    expect(letter.paragraphs.length).toBeGreaterThan(0);
    expect(letter.signature).toBeTruthy();
  });

  it('does not ship invented personal memories in the letter', () => {
    const text = [letter.salutation, ...letter.paragraphs, letter.closing].join(' ').toLowerCase();
    expect(text).toContain('placeholder');
    expect(text).not.toMatch(/remember (the|that) (day|night|trip|time) we/);
  });

  it('has a valid, unique photograph manifest', () => {
    expect(photos.length).toBeGreaterThan(0);
    const ids = new Set(photos.map((photo) => photo.id));
    expect(ids.size).toBe(photos.length);
    for (const photo of photos) {
      expect(photo.id).toMatch(/^memory-\d{3}$/);
      expect(photo.title).toBeTruthy();
      expect(photo.width).toBeGreaterThan(0);
      expect(photo.height).toBeGreaterThan(0);
      for (const field of ['image', 'fullImage']) {
        const file = resolve(root, 'public', photo[field].replace(/^\//, ''));
        expect(existsSync(file), `${photo.id} ${field} missing: ${file}`).toBe(true);
        expect(statSync(file).size).toBeGreaterThan(1000);
      }
    }
  });

  it('gives every single photograph its own lovely words', () => {
    const titles = new Set();
    const messages = new Set();
    for (const photo of photos) {
      expect(photo.title.trim().length, `${photo.id} title too short`).toBeGreaterThan(3);
      expect(photo.message.trim().length, `${photo.id} message too short`).toBeGreaterThan(24);
      expect(photo.message.trim().split(/\s+/).length, `${photo.id} message too short`).toBeGreaterThan(5);
      expect(titles.has(photo.title), `duplicate title: ${photo.title}`).toBe(false);
      expect(messages.has(photo.message), `duplicate message: ${photo.message}`).toBe(false);
      titles.add(photo.title);
      messages.add(photo.message);
    }
    expect(titles.size).toBe(photos.length);
    expect(messages.size).toBe(photos.length);
  });

  it('keeps photos at sensible sizes for the web and the APK', () => {
    let total = 0;
    for (const photo of photos) {
      const full = resolve(root, 'public', photo.fullImage.replace(/^\//, ''));
      const thumb = resolve(root, 'public', photo.image.replace(/^\//, ''));
      const fullSize = statSync(full).size;
      const thumbSize = statSync(thumb).size;
      expect(photo.width).toBeLessThanOrEqual(1800);
      expect(photo.height).toBeLessThanOrEqual(1800);
      expect(fullSize).toBeLessThan(1.6 * 1024 * 1024);
      expect(thumbSize).toBeLessThan(220 * 1024);
      total += fullSize + thumbSize;
    }
    expect(total).toBeLessThan(80 * 1024 * 1024);
  });
});

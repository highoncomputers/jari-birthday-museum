# Jari's Birthday Museum

A private, 3D birthday museum of memories — made for Jari.

**Live museum:** https://highoncomputers.github.io/jari-birthday-museum/

## What is inside

- A warm, golden gallery you can walk through: joystick on a phone, WASD on a keyboard, drag to look.
- 72 photographs, each framed at its own proportions and each with its own title and message.
- A central pavilion, a letter salon, and the birthday letter headed *To My Favourite Person ❤️*.
- Gentle original piano music, with mute and volume controls.
- A simple, scrollable gallery for any device that cannot show 3D.

## Changing a title or a message

1. Open `content/photos.json` on GitHub and tap the pencil to edit.
2. Each photo has `title` and `message`. Change the words between the quotes, keep the commas.
3. Commit the change. GitHub rebuilds and publishes the museum in about a minute.
4. The Android app picks up the published list the next time it opens with a connection.

## Replacing a photograph, keeping its place

1. In `public/photos/`, open the file you want to replace (for example `memory-010.webp`).
2. Delete it, then upload the new picture **with the same file name** (`memory-010.webp`).
3. Commit. The museum rebuilds with the new picture in the same frame.

For a new photograph, the thumbnails and dimensions are prepared with the import
script (`npm run import:photos -- --source "/path/to/photos"`); ask Buddy and it will
import, optimize and place them for you.

## The letter

Edit `content/letter.json`. The heading is fixed as *To My Favourite Person ❤️*;
the paragraphs and signature can be anything you want to say.

## Running it locally

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests
npm run test:e2e   # screenshots and smoke test
npm run build      # dist/
```

## The Android app

The same museum is packaged as an APK (WebView, offline photographs). It reads the
published `photos.json` first, so the photographs stay in sync with this repository,
and falls back to the built-in collection when offline.

---

Made with love, roses and golden light.

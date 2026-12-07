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

Open `content/photos.json` and change that photo's `title` and `message`; the picture
stays where it is. To swap the picture itself, ask Buddy — send the new image in the
chat and it goes into the same frame.

## Adding more photographs

Send the new pictures to Buddy in the chat, as many as you like. Buddy optimises them,
gives each one its own title and message in the same voice as the rest, and the museum
and the app both pick them up.

On a computer you can also run it yourself:
`npm run import:photos -- --source "/path/to/photos" --add`.
`--add` keeps every photograph already in the museum and only adds the new ones;
without it, the folder is treated as the complete collection.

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

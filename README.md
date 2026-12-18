# Gamble — Try not to Handle

A physically simulated 3D dice roller that runs entirely in your browser. No files are ever uploaded to a server.

**Live at:** [gamble.michels.world](https://gamble.michels.world)

## Features

- Real 3D dice, rendered with Three.js and simulated with the Cannon-es physics engine — dice actually tumble, bounce off the tray walls, collide with each other, and settle
- The 3D tray sits at the very top of the page with the Throw button right below it, so rolling the default single die never requires scrolling
- Roll **1 to 20 dice at once** (default: 1) with a slider and −/+ buttons directly under the Throw button — the tray grows with the number of dice so they have room to roll
- With 7 or more dice the result in the tray is shortened to how often each number came up plus the sum, so it never covers the dice; every die is still listed in the result card
- Dice spawn on a spaced grid (never inside one another), and if one somehow flies off the tray it's automatically re-rolled with a short on-screen notice instead of getting lost
- **Roll speed**: Slow / Normal / Fast — changes both the throw strength and how fast the simulation plays out
- **Instant roll**: an option to skip the physics animation entirely and get a result immediately (still fair, still shown on the die visually)
- **Camera moves over the dice after the roll**: on by default, animates the camera to a top-down view centered on the dice once they settle, high enough to keep every die in view — this runs independently of the roll finishing, so it never delays being able to throw again
- The result is shown in the tray itself as well as in the result card
- **Shake the tray**: a die that leans against a wall or another die holds the roll; tap or click the tray's rim or shake your phone. The shake does not re-roll: dice hop a little and are pushed apart and away from the walls without spin, so flat dice keep their number (after 4 seconds the stuck dice get a nudge by themselves)
- **Stacked dice**: if a die ends up lying flat on another one, its top number is counted and a notice in the tray says so, with a *Roll again* button — the stacked throw is then taken out of the statistics
- **Cancel a throw**: while dice are rolling, the Throw button turns into an "Abort" button; tapping it pauses the roll and asks for confirmation before resetting
- **Pip mode** toggle:
  - **1–6**: standard die, each number appears once
  - **1–3 (doubled)**: each number 1–3 appears twice (physical roll shown in parentheses next to the counted value) — effectively a D3
- Automatic face-up detection: after the dice come to rest, the app compares each die's actual 3D orientation against the die model's known geometry to read off the correct number — no manual reading needed
- Sum of all rolled dice shown alongside the individual results
- **Statistics** (collapsible section): tracks every physical face rolled across the session (independent of pip mode and instant/animated mode), shown as a bar per number 1–6, persisted in `localStorage` so it survives reloads, with a reset button
- Placeholder section for **Players** (UI only for now — functionality comes in a later version)
- You're warned before an accidental reload/navigation discards unsaved statistics
- Dark mode by default, light mode in the menu; Help and About in the menu, fullscreen button
- Installable and works offline after the first visit
- Mobile-first layout
- 100% client-side: no backend, no analytics, nothing ever leaves the device

## How face detection works

The uploaded `D6.glb` model was analyzed directly (its pip geometry, not a texture) to determine which local axis of the 3D model corresponds to which number:

| Local axis | Pips |
|---|---|
| +X | 3 |
| −X | 4 |
| +Y | 2 |
| −Y | 5 |
| +Z | 6 |
| −Z | 1 |

All opposite faces correctly sum to 7, matching a real die. After each die's physics body comes to rest, the app rotates these six axis vectors by the body's current orientation (quaternion) and picks whichever one points closest to world "up" — that axis's mapped number is the result.

## Setup required before deploying (important)

To keep this app dependency-free at *runtime* (no CDN calls, fully offline-capable), Three.js and Cannon-es are imported as local ES modules rather than from a CDN. **These library files are included in this delivery, already patched and ready to use** — just keep the `vendor/` folder as-is:

```
vendor/
  three.module.js          <- unpkg.com/three@0.160.0/build/three.module.js (unmodified)
  GLTFLoader.js             <- unpkg.com/three@0.160.0/examples/jsm/loaders/GLTFLoader.js
                                (one line patched — see note below)
  BufferGeometryUtils.js    <- small local shim, written for this project (see note below)
  cannon-es.js              <- unpkg.com/cannon-es@0.20.0/dist/cannon-es.js (unmodified)
```

About these files: `GLTFLoader.js` and `BufferGeometryUtils.js` import Three.js from `./three.module.js` (the stock files use the bare name `'three'`, which would need an import map — an inline script that the Content Security Policy blocks). `GLTFLoader.js` also imports `./BufferGeometryUtils.js` (stock: `../utils/`), and that file is a minimal local shim of the one function it needs (`toTrianglesDrawMode`). If you ever re-download these files, apply the same changes.

All 3D model files (dice, and any future shapes) live in their own subfolder:

```
models/
  D6.glb
```

Once these are in place, the app works with zero build step — it's plain static files.

## Troubleshooting: dice not loading

The app shows a specific error message on-screen if either the library files or the model fail to load (rather than an endless "Loading dice model…"). If you still see it stuck:

1. Open the browser dev console (F12) and look for red errors — a `404` tells you exactly which file is missing or at the wrong path.
2. Confirm `vendor/` contains all 4 files listed above, flat (no subfolders).
3. Confirm `vendor/GLTFLoader.js` and `vendor/BufferGeometryUtils.js` import from `./three.module.js`, not from `'three'`.
4. Confirm the model is committed at exactly `models/D6.glb` — filenames are case-sensitive on Netlify's Linux servers, so `models/d6.glb` or `Models/D6.glb` will not be found.

## Files

- `index.html` — markup, UI, Help and About
- `style.css` — all styling
- `app.js` — menu, theme, Three.js scene, Cannon-es physics, dice pool, face detection
- `sw.js` — service worker (offline)
- `manifest.json`, `meta.json`, `_headers`, `netlify.toml` — app manifest, Michels Apps entry, headers
- `icons/`, `favicon.ico` — logo and icons
- `models/D6.glb` — 3D die model
- `vendor/` — Three.js, Cannon-es, GLTFLoader.js (patched), BufferGeometryUtils.js (shim) — all included, ready to deploy as-is

## Deployment (Netlify)

1. Push this repository to GitHub, including the `vendor/` folder and `models/D6.glb`.
2. In Netlify: **Add new site → Import an existing project**, and pick the repo.
3. Build settings: none needed — this is a static site.
   - Build command: *(leave empty)*
   - Publish directory: `/`
4. Deploy.
5. To use the `gamble.michels.world` subdomain:
   - In Netlify: **Site settings → Domain management → Add a domain** → enter `gamble.michels.world`.
   - In your DNS provider for `michels.world`, add a `CNAME` record:
     - Host: `gamble`
     - Value: `<your-site-name>.netlify.app`
   - Netlify provisions an HTTPS certificate automatically once DNS is verified.

## Icons and link preview

- `favicon.ico` at the root; `icons/` holds `favicon-16x16.png`, `favicon-32x32.png`, `apple-touch-icon.png`, `android-chrome-192x192.png`, `android-chrome-512x512.png`, `logo.svg` (the logo as a vector: header, About, manifest, `meta.json`) and `og-image.png` (1200 × 630, link preview)
- `manifest.json` makes the app installable; `sw.js` keeps it working offline
- `meta.json` describes the app for the Michels Apps overview (`apps.michels.world` may read it, see `_headers` / `netlify.toml`)

## Roadmap

- "Epic" camera mode: instead of only moving the camera after the dice settle, slow the dice down during their final tumble and have the camera swoop in and orbit above them as they finish
- More die types: D4, D10 (1–10 / 0–9 / 1–5 doubled), D12, D20, D50, D100
- Coin flip (heads/tails, 0/1 binary)
- Named players, each able to submit their own roll
- Richer statistics (roll history over time, per-player breakdown once players exist)

## Browser support

Requires WebGL. Works in all modern browsers (Chrome, Safari, Firefox, Edge). Physics performance on very old mobile devices may be reduced with 5 dice at once; reduce dice count if the frame rate feels low.

## Changelog

See [CHANGELOG.md](CHANGELOG.md).

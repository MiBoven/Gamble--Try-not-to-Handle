# Gamble — Try not to Handle

Physically simulated 3D dice, statistics of every throw and dice games — entirely in your browser. Nothing is ever uploaded to a server.

**Live at:** [gamble.michels.world](https://gamble.michels.world)

## Features

### Start page
- Three areas: **Roll dice**, **Statistics**, **Games**; the logo leads back, the browser's back button works between the pages
- **English and German**: *DE/EN* next to the menu (the bold one is active), key **T** switches; English is the default
- **Pin the tray**: the pin in the tray's corner keeps the tray and its buttons at the top of the screen while the page scrolls

### Roll dice
- Real 3D dice, rendered with Three.js and simulated with the Cannon-es physics engine — dice tumble, bounce off the tray walls, collide with each other, and settle
- **1 to 20 dice at once** (default: 1) with a slider and −/+ buttons — the tray grows with the number of dice
- With 7 or more dice the result in the tray is shortened to how often each number came up plus the sum; every die is still listed in the result card
- Dice spawn on a spaced grid; a die that flies off the tray is re-rolled with a short notice
- **Shake the tray**: tap or click the rim, or shake your phone, when a die leans against a wall or another die; dice that lie flat keep their number — for a moment they cannot tip at all (after 4 seconds the stuck dice get a nudge by themselves)
- **Stacked dice**: a die lying flat on another one is counted, a notice offers *Roll again* (the stacked throw then leaves the statistics)
- **Cancel a throw**: while rolling, the Throw button becomes *Abort*
- **Pip mode** 1–6 or 1–3 (doubled, like a D3)
- **Settings** (menu): roll speed Slow/Normal/Fast, instant roll without animation, camera moves over the dice after a free roll

### Statistics
- Every throw is saved with date and time (IndexedDB): free rolls and throws in games, with the number of dice, source, game and player
- Filters: period (all time, today, 7/30 days, this year, custom from–to), last 10/100/1000 throws, dice per throw (e.g. only 3× D6), source (free rolling / a game), player
- Key figures, how often each number came up against a fair die, sums of the dice against their exact chance, throws over time (hour/day/month), records
- **Is the die fair?** — χ² test (5 degrees of freedom, exact p-value) with a plain-language answer
- Every chart shows its numbers on hover/tap and as a table
- **JSON export** of the raw throws or a summary, for the filters chosen; **import** of a throws file (only new throws are added); delete all throws

### Games: Yacht
- The classic five-dice game: ones to sixes (bonus 35 from 63), three and four of a kind, full house (25), small (30) and large straight (40), Yacht (50, counts once — no extra bonus), chance; striking a row gives 0
- 1 to 6 players taking turns on one device; names are remembered
- Up to three throws per turn: tap dice in the tray, or their sorted numbers at the bottom of the tray, to choose them (they get a frame). *Settings → Games* decides whether tapped dice are thrown again (default) or kept. Dice not thrown again stand at the left edge behind a line and can still be chosen later
- Score sheet: points the dice would give in every free row, a box to **watch** rows, tap a number and *Enter* after any throw; with several players only the current one is shown, *All players* scrolls sideways with the row names fixed
- **Chances** for every watched row, computed exactly: next throw, by the end of the turn (current choice, then best play), best choice now (with the dice to keep), expected points; ones to sixes with "at least 1–5", three/four of a kind and Yacht for any number or the number kept; dice can be tapped in the window; tap any number to see how it is computed (formula with the numbers put in, binomial distribution where it applies, table of every result of the next throw)
- **Help → Yacht: worked chances**: nine worked examples with the formulas and the numbers put in (one number with 1/2/3 throws, one of two numbers, two of the same number, two different numbers, a pair, at least k of a number via the binomial distribution, one throw of five dice, several throws with the best choice, expected points), each with a button that opens it in the **calculator**: choose 1–5 dice, the ones already kept, a target (certain numbers, n the same, full house, straights) and 1–3 throws, and see the exact chance with its way of computing
- Every game is saved after each step and can be continued later; at the end a ranking and notes; **Played games** lists every game (opens to notes — editable any time —, the full sheet, continue, delete) and exports them as JSON

### General
- Dark mode by default, light mode in the menu; Help and About; fullscreen button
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

- `index.html` — markup: start page, pages, dialogs, Help and About (English and German)
- `style.css` — all styling
- `app.js` — entry: pages (hash routing), the tray moved into the page that shows it, pin
- `js/i18n.js` — English/German strings, *T* shortcut
- `js/ui.js` — menu, theme, language, modals, toast, settings
- `js/db.js` — IndexedDB storage of throws and games
- `js/dice.js` — the dice engine: Three.js scene, Cannon-es physics, face detection, shaking, game mode (kept dice, frames, tapping dice)
- `js/roll.js` — free rolling
- `js/stats.js` — statistics board, fairness test, export/import
- `js/games.js` — games page, new game, played games
- `js/yacht.js` — Yacht: turns, score sheet, end of game
- `js/yacht-rules.js` — Yacht rows and scoring
- `js/yacht-prob.js` — exact chances (dynamic programming over all kept dice and throws)
- `js/yacht-chances.js` — the *Chances* window
- `js/yacht-lab.js` — the dice calculator in the help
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

- More games
- "Epic" camera mode: slow the dice down during their final tumble and have the camera swoop in and orbit above them
- More die types: D4, D10 (1–10 / 0–9 / 1–5 doubled), D12, D20, D50, D100
- Coin flip (heads/tails, 0/1 binary)

## Browser support

Requires WebGL. Works in all modern browsers (Chrome, Safari, Firefox, Edge). Physics performance on very old mobile devices may be reduced with 5 dice at once; reduce dice count if the frame rate feels low.

## Changelog

See [CHANGELOG.md](CHANGELOG.md).

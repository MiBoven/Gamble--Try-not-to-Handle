# Changelog

### 0.14.0 — 2026-12-18 — Worked chances in the help
- Help → *Yacht: worked chances*: the basic rules (favourable / all orders, the opposite event, independent dice, several tries) and nine worked examples with the formula and the numbers put in: one certain number with 1, 2 and 3 throws (1/6, 11/36, 91/216), one of two numbers (open straight), two of the same number with two dice (1/36, 121/1296 — also by cases), two different numbers with two dice (2/36, 212/1296, 13112/46656 by cases), a pair, at least k of a number with five dice (binomial distribution with p = 1 − (5/6)^L), one throw of five dice (counted), several throws with the best choice (the step-by-step rule) and expected points
- Help → *Calculator*: 1 to 5 dice, tap which are kept already and what is wanted (certain numbers, n the same, full house, small or large straight), 1 to 3 throws; shows the exact chance for the next throw and with all throws, the table of how it is computed and, for one wanted number, the short way with the binomial distribution; every example has a button that sets it up there
- The exact chances work with any number of dice from 1 to 5

### 0.13.0 — 2026-12-18 — Gentler shake, how chances are computed
- Shaking the tray no longer turns dice that already lie flat: they only slide a little, and for a moment they can turn around the upright axis only, so a bump cannot tip them onto another number; only leaning or stacked dice get the full jolt
- *Chances*: tap any number (next throw, end of the turn, best choice, expected points) to see how it is computed — the formula with the numbers put in (favourable / all orders, the binomial distribution for ones to sixes and for a number already kept), and a table of every result of the next throw with its chance, the dice kept after it and its share of the total

### 0.12.0 — 2026-12-18 — Chances in Yacht
- *Chances* above the score sheet: for every watched row the exact chance (no simulation) of reaching it with the next throw and by the end of the turn — with the dice chosen now, then playing on as well as possible — and, when other dice would be better, the chance if those were kept now (and which ones); plus the points to expect
- Ones to sixes: choose how many are needed (at least 1 to 5); three/four of a kind and Yacht: any number, or the number you already keep
- The dice can be tapped right in the window; every change (a die back into the cup, another row watched) updates the chances at once
- Help covers statistics and Yacht, in English and German; README and the Michels Apps description updated

### 0.11.0 — 2026-12-18 — Played games
- *Played games* on the games page: every game with its date, players and points (★ for the winner, a pen when it has notes, *in progress* for games not finished yet)
- Tap a game to open it: the notes can be written or changed at any time (saved automatically), the full score sheet of all players, *Continue* for a game in progress, *Delete game* (its throws stay in the statistics)
- *Export games (JSON)*: every game with players, rows, totals and notes
- At the end of a game the score sheet shows every player

### 0.10.0 — 2026-12-18 — Games: Yacht
- *Games* page with the first game, **Yacht** (the classic five-dice game: ones to sixes with a 35 bonus from 63, three and four of a kind, full house, small and large straight, Yacht, chance; the Yacht counts once, a second one has to go elsewhere or a row is struck)
- New game with 1 to 6 players taking turns on this device; names are remembered
- Five dice in the tray, up to three throws per turn: tap dice in the tray, or their numbers at the bottom of the tray, to choose them (they get a frame); the dice that are not thrown again move to the left edge, behind a line, and can still be chosen later
- *Settings → Games*: tapped dice are rolled again (default) or kept
- The numbers at the bottom of the tray are sorted and never cover the dice (the camera stays above the whole tray)
- Score sheet under the tray: every free row shows the points the dice would give; the box in front of a row marks it to *watch*; tap a number to choose that row, then *Enter* (or *Strike* for 0 points) — after any throw, not only the third
- With several players only the player whose turn it is is shown; *All players* shows every column, scrolling sideways while the row names stay in place
- Every game is saved after each step and can be continued later, also after closing the browser; when it ends, the ranking and a text field for notes appear
- Overlays in the tray are no longer squeezed to half its width

### 0.9.0 — 2026-12-18 — Statistics board
- *Statistics* page: every saved throw, with filters for the period (all time, today, 7 days, 30 days, this year, or any custom from–to), the last 10/100/1000 throws, the number of dice per throw (e.g. only 3× D6), the source (free rolling or a game) and the player
- Key figures (throws, dice, average per die, period covered), how often each number came up compared to a fair die, sums of the dice when one number of dice is chosen (against the exact chance of each sum), throws over time (per hour, day or month), longest run of the same number, most frequent and rarest number
- *Is the die fair?*: a χ² test with a plain-language answer
- Every chart shows its numbers on hover or tap and can be shown as a table
- Export as JSON: the raw throws or a summary, both for the filters chosen; import a throws file (only new throws are added); delete all throws

### 0.8.0 — 2026-12-18 — Start page, German, every throw saved
- New start page with three areas: *Roll dice* (the free roller), *Statistics* and *Games*; the logo leads back to it, the browser's back button works between the pages
- German and English: *DE/EN* at the top next to the menu (the bold one is active), key *T* switches; English is the default
- Every throw is saved with date and time in the browser (IndexedDB) for the statistics board; the old counters without dates are dropped
- *Pin the tray*: the pin in its corner keeps the tray and the Throw button at the top of the screen while the page scrolls
- Roll speed, instant roll and camera moved to *Settings* in the menu, which also has a *Games* section
- Code split into modules (`js/`): languages, interface, storage, dice engine, free rolling
- The reload warning and the *Players* placeholder are gone (everything is saved at once now)

### 0.7.0 — 2026-12-18 — Gentle shake, stacked dice
- Shaking the tray no longer re-rolls the dice: each die hops a little and slides away from its neighbours and from the walls, without spin, so dice that lie flat keep their number; a leaning die loses its support and falls flat
- Dice lying on top of other dice: their top number is counted, and a notice in the tray says so, with *Roll again* — the stacked throw is then taken out of the statistics

### 0.6.0 — 2026-12-17 — Up to 20 dice
- *Number of dice*: 1 to 20, with a slider and −/+ buttons instead of five buttons
- The tray grows with the number of dice (6 × 6 up to 5 dice, 10.5 × 10.5 for 20), and the camera, the shadows and the off-the-tray check grow with it
- With 7 or more dice the result in the tray shows only how often each number came up and the sum, in one short line, so the dice stay visible; the result card lists every die and adds the counts
- The automatic shake for a stuck die now only nudges the stuck dice, so the others keep their numbers

### 0.5.0 — 2026-12-17 — Result in the tray, camera sees all dice, shake the tray
- The result is now also shown inside the tray, at the bottom of the 3D view (each die, and the sum when there are several)
- *Camera moves over dice*: the camera now goes high enough to see every die, and leaves room for the result at the bottom
- A die that ends up leaning against a wall or another die no longer gives a wrong number: the roll waits and a notice says the die is stuck
- Shake the tray to make the dice settle: tap or click the rim of the tray, or shake your phone (on iPhone, motion access is asked for on the first throw); after 4 seconds the tray shakes by itself

### 0.4.1 — 2026-12-17 — Logo as SVG
- `icons/logo.svg`: the logo drawn as a vector, like the other Michels Apps — sharp at every size; used in the header, in About, in the manifest and for the Michels Apps overview (`meta.json`)

### 0.4.0 — 2026-12-17 — Michels Apps look
- Header as in the other Michels Apps: logo, name and tagline, fullscreen button and a menu with Light/Dark mode, Help and About (version, licences, link to Michels Apps); the footer is gone
- Logo and icons (favicon, Apple touch icon, Android icons) in `icons/`, `favicon.ico` at the root
- Link preview: Open Graph / Twitter tags with a 1200 × 630 picture (`icons/og-image.png`) and description
- Installable app with offline support: `manifest.json` and a service worker (`sw.js`) — app files stay fresh, three.js, cannon-es and the die model are kept in a cache of their own; a bar offers *Reload* when a new version took over
- `meta.json` for the Michels Apps overview, `_headers` and `netlify.toml` (security headers, CSP: everything from this site only)
- `vendor/GLTFLoader.js` and `vendor/BufferGeometryUtils.js` now import `./three.module.js` directly, so the inline import map is no longer needed (it would be blocked by the CSP)
- Fixed: the *Statistics* header button had lost its style (broken CSS rule)

### 0.3.0
- "Number of dice" control moved directly below the Throw button
- Added **roll speed** option (Slow / Normal / Fast)
- Dice now spawn on a spaced grid so they never overlap on launch
- Dice that fly off the tray are automatically re-rolled with an on-screen notice, instead of being lost
- Added a **camera animation** option (on by default) that moves the camera above the dice after they settle, without delaying the next throw
- Added an **instant roll** option that skips the physics animation entirely
- Added the ability to **cancel a throw**: the Throw button becomes "Abort" while rolling, pauses the simulation, and asks for confirmation before resetting
- Roadmap note added for a future "epic" camera mode (slow-motion final tumble + orbiting camera)

### 0.2.1
- Fixed dice not loading: `vendor/` now uses a **flat** structure (matching what actually gets uploaded), with an import map in `index.html` so `GLTFLoader.js`'s `from 'three'` import resolves correctly
- Added `vendor/BufferGeometryUtils.js`, a small local shim for the one helper `GLTFLoader.js` needs — previously missing, which broke the module import entirely
- `vendor/GLTFLoader.js` now ships already patched to match the flat layout (one import line changed) — no manual editing needed
- All vendor library files are now included directly in this delivery, ready to deploy as-is

### 0.2.0
- Default number of dice is now **1** instead of 2
- 3D tray + Throw button moved to the very top of the page — rolling the default die never requires scrolling
- **Statistics** is now a real, working feature (not a placeholder): collapsible section tracking the physical face distribution across all rolls, persisted in `localStorage`, with a reset button
- Added a warning before an accidental reload/navigation, active once at least one roll has happened
- Fixed silent failure when `vendor/` files are missing or misplaced — Three.js/Cannon-es are now loaded via dynamic `import()` with a try/catch, so a missing file now shows a clear on-screen error instead of an endless "Loading dice model…"
- Clearer error message if `models/D6.glb` fails to load (path/case-sensitivity hint)

### 0.1.1
- Renamed the app to "Gamble - Try not to Handle"
- Button/accent colors now match the shared design system used across the app suite (blue accent instead of the earlier gold/green)
- 3D model files now live in a `models/` subfolder instead of the repo root (`models/D6.glb`)

### 0.1.0
- Initial release: D6 physics roller with Three.js + Cannon-es
- 1–5 dice, random start rotation/position, tray walls, die-die collisions
- Pip mode toggle (1–6 standard / 1–3 doubled)
- Automatic face-up detection from real die geometry (measured, not guessed)
- Placeholder UI for Players and Statistics

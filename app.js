// Gamble - Try not to Handle
// Home page with free rolling, statistics and games. 3D dice: Three.js + Cannon-es (see README.md).

import { t, onLangChange } from './js/i18n.js';
import { $, initUI, settings, setSetting } from './js/ui.js';
import { createEngine } from './js/dice.js';
import { initRoll } from './js/roll.js';
import { initStats } from './js/stats.js';
import { initGames } from './js/games.js';
import { initYacht } from './js/yacht.js';
import { initLab } from './js/yacht-lab.js';

export const VERSION = '0.14.0';
window.GAMBLE_VERSION = VERSION;

initUI(VERSION);

// The old statistics (counts without dates) are not taken over.
try { localStorage.removeItem('gamble-stats'); } catch (e) { /* private mode */ }

// ---------- The tray: one canvas, moved into the page that shows it ----------
const tray = $('tray');
const hintBanner = tray.querySelector('.hint-banner');
let hintTimer = null;
function showHint(text, duration = 3000) {
  hintBanner.textContent = text;
  hintBanner.hidden = false;
  hintBanner.style.opacity = '1';
  clearTimeout(hintTimer);
  hintTimer = setTimeout(() => {
    hintBanner.style.opacity = '0';
    setTimeout(() => { hintBanner.hidden = true; }, 250);
  }, duration);
}
const engine = createEngine({ tray, settings, showHint });

// Pinned: the tray (with the buttons under it) stays on top while the page scrolls.
const pinBtn = $('pinBtn');
function showPin() {
  document.body.classList.toggle('tray-pinned', !!settings.pinned);
  pinBtn.classList.toggle('active', !!settings.pinned);
  const label = settings.pinned ? t('tray.unpin') : t('tray.pin');
  pinBtn.title = label;
  pinBtn.setAttribute('aria-label', label);
  pinBtn.setAttribute('aria-pressed', settings.pinned ? 'true' : 'false');
}
pinBtn.onclick = () => { setSetting('pinned', !settings.pinned); showPin(); };
showPin();
onLangChange(showPin);

function mountTray(stageId) {
  const stage = $(stageId);
  if (tray.parentNode !== stage) stage.prepend(tray);
}

// ---------- Pages ----------
const views = {
  home: { el: $('view-home') },
  roll: { el: $('view-roll'), stage: 'stageRoll', ctl: initRoll({ engine, tray }) },
  stats: { el: $('view-stats'), ctl: initStats() },
  games: { el: $('view-games'), ctl: initGames() },
  yacht: { el: $('view-yacht'), stage: 'stageYacht', ctl: initYacht({ engine, tray }) },
};
// The calculator in the help; the "try it" buttons of the worked examples fill it in.
const lab = initLab();
$('helpModal').addEventListener('click', (e) => {
  const b = e.target.closest('[data-lab-preset]');
  if (!b) return;
  lab.preset(JSON.parse(b.dataset.labPreset));
  const box = $('labDetails');
  box.open = true;
  box.scrollIntoView({ behavior: 'smooth', block: 'start' });
});

const routes = { '': 'home', roll: 'roll', stats: 'stats', games: 'games' };
function parseHash() {
  const h = location.hash.replace(/^#\/?/, '');
  const m = h.match(/^games\/yacht\/([\w-]+)$/);
  if (m) return { key: 'yacht', arg: m[1] };
  return { key: routes[h] || 'home' };
}

let current = null;
let currentArg = null;
function route() {
  const { key, arg } = parseHash();
  if (current && (current !== key || currentArg !== arg)) views[current].ctl?.hide?.();
  Object.entries(views).forEach(([k, v]) => { v.el.hidden = k !== key; });
  const view = views[key];
  if (view.stage) mountTray(view.stage);
  else if (tray.parentNode.id !== 'trayPark') $('trayPark').append(tray);
  if (current !== key || currentArg !== arg) window.scrollTo(0, 0);
  current = key;
  currentArg = arg;
  view.ctl?.show?.(arg);
}
window.addEventListener('hashchange', route);
route();

const goHome = () => { location.hash = '#/'; };
$('brand').onclick = goHome;
$('brand').onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); goHome(); } };

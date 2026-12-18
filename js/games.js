// Gamble — games page: the list of games, new game with players, games in progress.
import { t, addStrings, onLangChange, fmtDate } from './i18n.js';
import { $, openModal, closeModal } from './ui.js';
import * as db from './db.js';
import { newYachtGame } from './yacht.js';
import { totals, isComplete, ROWS } from './yacht-rules.js';

addStrings({
  en: {
    'g.yachtSub': 'Five dice, three throws per turn, 13 rows to fill — with probabilities for every row.',
    'g.new': 'New game', 'g.continue': 'Continue', 'g.inProgress': 'In progress',
    'g.round': 'Round {n} of 13', 'g.players': 'Players', 'g.addPlayer': 'Add player', 'g.remove': 'Remove',
    'g.playerN': 'Player {n}', 'g.start': 'Start game', 'g.setupTitle': 'New game: Yacht',
    'g.setupHint': 'Up to 6 players take turns on this device. Names are kept for the statistics.',
    'g.moreSoon': 'More games are coming later.',
  },
  de: {
    'g.yachtSub': 'Fünf Würfel, drei Würfe pro Zug, 13 Zeilen zu füllen — mit Wahrscheinlichkeiten für jede Zeile.',
    'g.new': 'Neues Spiel', 'g.continue': 'Weiterspielen', 'g.inProgress': 'Laufende Spiele',
    'g.round': 'Runde {n} von 13', 'g.players': 'Spieler', 'g.addPlayer': 'Spieler hinzufügen', 'g.remove': 'Entfernen',
    'g.playerN': 'Spieler {n}', 'g.start': 'Spiel starten', 'g.setupTitle': 'Neues Spiel: Yacht',
    'g.setupHint': 'Bis zu 6 Spieler würfeln abwechselnd auf diesem Gerät. Die Namen werden für die Statistik gemerkt.',
    'g.moreSoon': 'Weitere Spiele kommen später.',
  },
});

const MAX_PLAYERS = 6;
const NAMES_KEY = 'gamble-players';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function knownNames() {
  try { return JSON.parse(localStorage.getItem(NAMES_KEY) || '[]'); } catch (e) { return []; }
}
function rememberNames(names) {
  const list = [...new Set([...names, ...knownNames()])].slice(0, 30);
  try { localStorage.setItem(NAMES_KEY, JSON.stringify(list)); } catch (e) { /* private mode */ }
}

export function initGames() {
  let active = false;
  let games = [];

  // ---------- Setup ----------
  const list = $('setupPlayers');
  function renderSetup(names) {
    list.innerHTML = names.map((n, i) => `<div class="player-row">
      <span class="player-no">${i + 1}</span>
      <input type="text" maxlength="24" value="${esc(n)}" placeholder="${esc(t('g.playerN', { n: i + 1 }))}" list="knownPlayers" autocomplete="off">
      <button type="button" class="icon small" data-remove="${i}" ${names.length <= 1 ? 'disabled' : ''} title="${esc(t('g.remove'))}" aria-label="${esc(t('g.remove'))}"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
    </div>`).join('');
    $('setupAdd').disabled = names.length >= MAX_PLAYERS;
    $('knownPlayers').innerHTML = knownNames().map((n) => `<option value="${esc(n)}">`).join('');
  }
  const currentNames = () => [...list.querySelectorAll('input')].map((i) => i.value);
  list.addEventListener('click', (e) => {
    const b = e.target.closest('[data-remove]');
    if (!b) return;
    const names = currentNames();
    names.splice(Number(b.dataset.remove), 1);
    renderSetup(names);
  });
  $('setupAdd').onclick = () => {
    const names = currentNames();
    if (names.length >= MAX_PLAYERS) return;
    names.push('');
    renderSetup(names);
    list.querySelector('.player-row:last-child input').focus();
  };
  $('setupForm').onsubmit = async (e) => {
    e.preventDefault();
    const names = currentNames().map((n, i) => n.trim() || t('g.playerN', { n: i + 1 }));
    // Same name twice: number them, so the sheet and the statistics can tell them apart.
    const seen = {};
    const unique = names.map((n) => { seen[n] = (seen[n] || 0) + 1; return seen[n] > 1 ? `${n} (${seen[n]})` : n; });
    rememberNames(currentNames().map((n) => n.trim()).filter(Boolean));
    const game = newYachtGame(unique);
    await db.putGame(game);
    closeModal('setupModal');
    location.hash = `#/games/yacht/${game.id}`;
  };
  $('yachtNew').onclick = () => {
    const last = games[0]?.players.map((p) => p.name) || [''];
    renderSetup(last);
    openModal('setupModal');
  };

  // ---------- Games in progress ----------
  function renderOpen() {
    const open = games.filter((g) => g.type === 'yacht' && !g.finishedAt);
    $('yachtOpen').innerHTML = open.length ? `<div class="sub-label">${t('g.inProgress')}</div>` + open.map((g) => {
      const filled = Math.min(...g.scores.map((s) => ROWS.filter((r) => s[r] != null).length));
      const who = g.players.map((p, i) => `${esc(p.name)} <small>${totals(g.scores[i]).total}</small>`).join(' · ');
      return `<a class="open-game" href="#/games/yacht/${g.id}">
        <span class="og-text"><span class="og-who">${who}</span><span class="og-when">${fmtDate(g.updatedAt || g.createdAt)} · ${t('g.round', { n: Math.min(13, filled + 1) })}</span></span>
        <span class="og-go">${t('g.continue')}</span></a>`;
    }).join('') : '';
  }

  async function reload() {
    games = await db.getAllGames();
    if (!active) return;
    renderOpen();
  }

  onLangChange(() => { if (active) renderOpen(); });

  return {
    show() { active = true; reload(); },
    hide() { active = false; },
    reload,
    get games() { return games; },
    isComplete,
  };
}

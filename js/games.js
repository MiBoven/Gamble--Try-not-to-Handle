// Gamble — games page: the list of games, new game with players, games in progress.
import { t, addStrings, onLangChange, fmtDate } from './i18n.js';
import { $, openModal, closeModal, toast } from './ui.js';
import * as db from './db.js';
import { newYachtGame, rowName } from './yacht.js';
import { totals, isComplete, ROWS, UPPER, LOWER } from './yacht-rules.js';

addStrings({
  en: {
    'g.yachtSub': 'Five dice, three throws per turn, 13 rows to fill — with probabilities for every row.',
    'g.new': 'New game', 'g.continue': 'Continue', 'g.inProgress': 'In progress',
    'g.round': 'Round {n} of 13', 'g.players': 'Players', 'g.addPlayer': 'Add player', 'g.remove': 'Remove',
    'g.playerN': 'Player {n}', 'g.start': 'Start game', 'g.setupTitle': 'New game: Yacht',
    'g.setupHint': 'Up to 6 players take turns on this device. Names are kept for the statistics.',
    'g.moreSoon': 'More games are coming later.',
    'g.history': 'Played games', 'g.historyEmpty': 'No games yet.', 'g.running': 'in progress',
    'g.note': 'Notes', 'g.notePh': 'Write something about this game … (saved automatically)', 'g.noNote': 'no notes',
    'g.delete': 'Delete game', 'g.deleteConfirm': 'Delete this game from {date}? Its throws stay in the statistics.',
    'g.export': 'Export games (JSON)', 'g.deleted': 'Game deleted.', 'g.sheet': 'Score sheet',
  },
  de: {
    'g.yachtSub': 'Fünf Würfel, drei Würfe pro Zug, 13 Zeilen zu füllen — mit Wahrscheinlichkeiten für jede Zeile.',
    'g.new': 'Neues Spiel', 'g.continue': 'Weiterspielen', 'g.inProgress': 'Laufende Spiele',
    'g.round': 'Runde {n} von 13', 'g.players': 'Spieler', 'g.addPlayer': 'Spieler hinzufügen', 'g.remove': 'Entfernen',
    'g.playerN': 'Spieler {n}', 'g.start': 'Spiel starten', 'g.setupTitle': 'Neues Spiel: Yacht',
    'g.setupHint': 'Bis zu 6 Spieler würfeln abwechselnd auf diesem Gerät. Die Namen werden für die Statistik gemerkt.',
    'g.moreSoon': 'Weitere Spiele kommen später.',
    'g.history': 'Gespielte Spiele', 'g.historyEmpty': 'Noch keine Spiele.', 'g.running': 'läuft noch',
    'g.note': 'Notizen', 'g.notePh': 'Schreib etwas zu diesem Spiel … (wird automatisch gespeichert)', 'g.noNote': 'keine Notizen',
    'g.delete': 'Spiel löschen', 'g.deleteConfirm': 'Das Spiel vom {date} löschen? Seine Würfe bleiben in der Statistik.',
    'g.export': 'Spiele exportieren (JSON)', 'g.deleted': 'Spiel gelöscht.', 'g.sheet': 'Spielblock',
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

  // ---------- All games: a list, each game opens to show the sheet and the notes ----------
  const openIds = new Set();
  function sheetTable(g) {
    const cell = (v) => (v == null ? '' : v === 0 ? '—' : v);
    const head = `<tr><th></th>${g.players.map((p) => `<th>${esc(p.name)}</th>`).join('')}</tr>`;
    const T = g.scores.map(totals);
    const rows = (list) => list.map((r) => `<tr><th>${esc(rowName(r))}</th>${g.scores.map((s) => `<td>${cell(s[r])}</td>`).join('')}</tr>`).join('');
    const sum = (key, f, cls = '') => `<tr class="${cls}"><th>${esc(t(key))}</th>${T.map((x) => `<td>${f(x)}</td>`).join('')}</tr>`;
    return `<div class="sheet-scroll"><table class="mini-sheet"><thead>${head}</thead><tbody>
      ${rows(UPPER)}${sum('y.bonus', (x) => x.bonus || '—', 'sub')}${sum('y.upperTotal', (x) => x.upperTotal, 'sub')}
      ${rows(LOWER)}${sum('y.lowerTotal', (x) => x.lower, 'sub')}${sum('y.total', (x) => x.total, 'grand')}
    </tbody></table></div>`;
  }
  function renderHistory() {
    const box = $('gamesHistory');
    const list = games.filter((g) => g.type === 'yacht');
    const items = list.map((g) => {
      const T = g.scores.map((s) => totals(s).total);
      const top = Math.max(...T);
      const who = g.players.map((p, i) => `<span class="${g.finishedAt && T[i] === top && g.players.length > 1 ? 'win' : ''}">${esc(p.name)} <small>${T[i]}</small></span>`).join('');
      const open = openIds.has(g.id);
      const state = g.finishedAt ? '' : `<span class="badge">${t('g.running')}</span>`;
      const noteMark = g.note ? '✎' : '';
      return `<li class="hist${open ? ' open' : ''}" data-id="${g.id}">
        <button type="button" class="hist-head" aria-expanded="${open}">
          <span class="hist-main"><span class="hist-date">${fmtDate(g.createdAt)} ${state}</span><span class="hist-who">${who}</span></span>
          <span class="hist-note" aria-hidden="true">${noteMark}</span><span class="chev${open ? ' open' : ''}">▾</span>
        </button>
        ${open ? `<div class="hist-body">
          ${g.finishedAt ? '' : `<a class="btn-primary wide link-as-btn" href="#/games/yacht/${g.id}">${t('g.continue')}</a>`}
          <label class="note-label" for="note-${g.id}">${t('g.note')}</label>
          <textarea id="note-${g.id}" rows="3" data-note="${g.id}" placeholder="${esc(t('g.notePh'))}">${esc(g.note || '')}</textarea>
          <div class="sub-label">${t('g.sheet')}</div>
          ${sheetTable(g)}
          <button type="button" class="ghost-btn danger" data-delete="${g.id}">${t('g.delete')}</button>
        </div>` : ''}
      </li>`;
    }).join('');
    box.innerHTML = `<div class="card">
      <div class="row-label">${t('g.history')}</div>
      ${list.length ? `<ul class="hist-list">${items}</ul>` : `<p class="hint">${t('g.historyEmpty')}</p>`}
      ${list.length ? `<button type="button" class="ghost-btn" id="gamesExport">${t('g.export')}</button>` : ''}
    </div>`;
  }
  const noteTimers = {};
  $('gamesHistory').addEventListener('click', async (e) => {
    const head = e.target.closest('.hist-head');
    if (head) {
      const id = head.closest('.hist').dataset.id;
      if (openIds.has(id)) openIds.delete(id); else openIds.add(id);
      renderHistory();
      return;
    }
    const del = e.target.closest('[data-delete]');
    if (del) {
      const g = games.find((x) => x.id === del.dataset.delete);
      if (!g || !confirm(t('g.deleteConfirm', { date: fmtDate(g.createdAt) }))) return;
      await db.deleteGame(g.id);
      toast(t('g.deleted'));
      reload();
      return;
    }
    if (e.target.id === 'gamesExport') exportGames();
  });
  $('gamesHistory').addEventListener('input', (e) => {
    const id = e.target.dataset.note;
    if (!id) return;
    const g = games.find((x) => x.id === id);
    if (!g) return;
    g.note = e.target.value;
    const mark = e.target.closest('.hist').querySelector('.hist-note');
    mark.textContent = g.note ? '✎' : '';
    clearTimeout(noteTimers[id]);
    noteTimers[id] = setTimeout(() => db.putGame(g), 400);
  });

  function exportGames() {
    const out = {
      app: 'Gamble', type: 'games', version: window.GAMBLE_VERSION, exportedAt: new Date().toISOString(),
      games: games.map((g) => ({
        id: g.id, game: g.type,
        started: new Date(g.createdAt).toISOString(),
        finished: g.finishedAt ? new Date(g.finishedAt).toISOString() : null,
        players: g.players.map((p, i) => ({ name: p.name, rows: g.scores[i], ...totals(g.scores[i]) })),
        note: g.note || '',
      })),
    };
    const blob = new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    a.href = url;
    a.download = `gamble-games_${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  async function reload() {
    games = await db.getAllGames();
    if (!active) return;
    renderOpen();
    renderHistory();
  }

  onLangChange(() => { if (active) { renderOpen(); renderHistory(); } });

  return {
    show() { active = true; reload(); },
    hide() { active = false; },
    reload,
    get games() { return games; },
    isComplete,
  };
}

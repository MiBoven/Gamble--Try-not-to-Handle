// Gamble — Yacht: five dice, up to three throws per turn, a score sheet for up to six players.
import { t, addStrings, onLangChange } from './i18n.js';
import { $, settings, onSettingChange, toast } from './ui.js';
import * as db from './db.js';
import { ROWS, UPPER, BONUS_AT, score, totals, isComplete } from './yacht-rules.js';
import { initChances } from './yacht-chances.js';

addStrings({
  en: {
    'y.name': 'Yacht',
    'y.ones': 'Ones', 'y.twos': 'Twos', 'y.threes': 'Threes', 'y.fours': 'Fours', 'y.fives': 'Fives', 'y.sixes': 'Sixes',
    'y.upperSum': 'Upper section', 'y.bonus': 'Bonus (63 or more)', 'y.upperTotal': 'Total upper',
    'y.three': 'Three of a kind', 'y.four': 'Four of a kind', 'y.full': 'Full house', 'y.small': 'Small straight',
    'y.large': 'Large straight', 'y.yacht': 'Yacht', 'y.chance': 'Chance',
    'y.lowerTotal': 'Total lower', 'y.total': 'Grand total',
    'y.ones.d': 'Count the ones', 'y.twos.d': 'Count the twos', 'y.threes.d': 'Count the threes', 'y.fours.d': 'Count the fours',
    'y.fives.d': 'Count the fives', 'y.sixes.d': 'Count the sixes',
    'y.three.d': '3 the same — all dice', 'y.four.d': '4 the same — all dice', 'y.full.d': '3 + 2 the same — 25',
    'y.small.d': '4 in a row — 30', 'y.large.d': '5 in a row — 40', 'y.yacht.d': '5 the same — 50', 'y.chance.d': 'All dice',
    'y.throw': 'Throw', 'y.throwAgain': 'Throw again', 'y.left': '{n} left', 'y.pickDice': 'Tap the dice to roll again',
    'y.allKept': 'All dice are kept', 'y.noThrows': 'No throws left — choose a row',
    'y.enter': 'Enter', 'y.strike': 'Strike', 'y.points': '{n} pts',
    'y.strikeConfirm': 'Strike “{row}” for {name}? It gets 0 points.',
    'y.turn': '{name}’s turn', 'y.roll': 'Throw {n} of 3', 'y.beforeRoll': 'Ready to throw',
    'y.watch': 'Watch this row', 'y.choose': 'Tap a number in the sheet to choose a row.',
    'y.showAll': 'All players', 'y.showOne': 'Only {name}',
    'y.next': 'Next: {name}',
    'y.over': 'Game over', 'y.winner': '{name} wins with {n} points!', 'y.draw': 'Draw with {n} points!',
    'y.place': '{n}.', 'y.newGame': 'New game', 'y.toGames': 'All games',
    'y.notFound': 'This game was not found.',
    'y.hintSelectReroll': 'Tap dice (or their numbers below) that should be rolled again.',
    'y.hintSelectKeep': 'Tap dice (or their numbers below) that should be kept.',
    'y.noteLabel': 'Notes on this game', 'y.notePlaceholder': 'What happened? Who was lucky? (saved automatically, can be changed later)',
  },
  de: {
    'y.name': 'Yacht',
    'y.ones': 'Einser', 'y.twos': 'Zweier', 'y.threes': 'Dreier', 'y.fours': 'Vierer', 'y.fives': 'Fünfer', 'y.sixes': 'Sechser',
    'y.upperSum': 'Summe oben', 'y.bonus': 'Bonus (ab 63)', 'y.upperTotal': 'Gesamt oben',
    'y.three': 'Dreierpasch', 'y.four': 'Viererpasch', 'y.full': 'Full House', 'y.small': 'Kleine Straße',
    'y.large': 'Große Straße', 'y.yacht': 'Yacht', 'y.chance': 'Chance',
    'y.lowerTotal': 'Gesamt unten', 'y.total': 'Endsumme',
    'y.ones.d': 'Nur Einser zählen', 'y.twos.d': 'Nur Zweier zählen', 'y.threes.d': 'Nur Dreier zählen', 'y.fours.d': 'Nur Vierer zählen',
    'y.fives.d': 'Nur Fünfer zählen', 'y.sixes.d': 'Nur Sechser zählen',
    'y.three.d': '3 gleiche — alle Augen', 'y.four.d': '4 gleiche — alle Augen', 'y.full.d': '3 + 2 gleiche — 25',
    'y.small.d': '4 in Folge — 30', 'y.large.d': '5 in Folge — 40', 'y.yacht.d': '5 gleiche — 50', 'y.chance.d': 'Alle Augen',
    'y.throw': 'Werfen', 'y.throwAgain': 'Nochmal werfen', 'y.left': 'noch {n}', 'y.pickDice': 'Würfel zum Neuwerfen antippen',
    'y.allKept': 'Alle Würfel werden behalten', 'y.noThrows': 'Keine Würfe mehr — wähle eine Zeile',
    'y.enter': 'Eintragen', 'y.strike': 'Streichen', 'y.points': '{n} Pkt.',
    'y.strikeConfirm': '„{row}“ für {name} streichen? Die Zeile bekommt 0 Punkte.',
    'y.turn': '{name} ist dran', 'y.roll': 'Wurf {n} von 3', 'y.beforeRoll': 'Bereit zum Werfen',
    'y.watch': 'Zeile beobachten', 'y.choose': 'Tippe im Spielblock auf eine Zahl, um eine Zeile zu wählen.',
    'y.showAll': 'Alle Spieler', 'y.showOne': 'Nur {name}',
    'y.next': 'Als Nächstes: {name}',
    'y.over': 'Spiel vorbei', 'y.winner': '{name} gewinnt mit {n} Punkten!', 'y.draw': 'Unentschieden mit {n} Punkten!',
    'y.place': '{n}.', 'y.newGame': 'Neues Spiel', 'y.toGames': 'Alle Spiele',
    'y.notFound': 'Dieses Spiel wurde nicht gefunden.',
    'y.hintSelectReroll': 'Tippe die Würfel (oder ihre Zahlen unten) an, die neu geworfen werden sollen.',
    'y.hintSelectKeep': 'Tippe die Würfel (oder ihre Zahlen unten) an, die behalten werden sollen.',
    'y.noteLabel': 'Notizen zum Spiel', 'y.notePlaceholder': 'Was ist passiert? Wer hatte Glück? (wird automatisch gespeichert, später änderbar)',
  },
});

export const rowName = (r) => t(`y.${r}`);

export function newYachtGame(players) {
  return {
    id: `y${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    type: 'yacht',
    createdAt: Date.now(),
    finishedAt: null,
    players: players.map((name) => ({ name })),
    scores: players.map(() => ({})),
    turn: freshTurn(0),
    note: '',
  };
}
function freshTurn(player) {
  return { player, rolls: 0, values: [1, 2, 3, 4, 5], kept: [false, false, false, false, false], watch: [], chosen: null };
}

export function initYacht({ engine, tray }) {
  const sceneResult = tray.querySelector('.scene-result');
  const throwBtn = $('yThrow');
  const enterBtn = $('yEnter');
  const sheetEl = $('ySheet');
  let game = null;
  let selected = new Set();
  let showAll = false;
  let active = false;
  let busy = false;

  const turn = () => game.turn;
  const openProbabilities = initChances({
    state: () => ({ game, turn: game?.turn, thrown: nextThrown(), sheet: game ? sheetOf() : {}, selected }),
    toggleDie: (i) => toggleDie(i),
    rowName,
  });
  $('yProbBtn').onclick = () => openProbabilities.open();
  const playerName = (i = turn().player) => game.players[i].name;
  const sheetOf = (i = turn().player) => game.scores[i];
  const save = () => db.putGame(game).catch((e) => console.error(e));

  // ---------- Which dice are thrown next ----------
  // tapMode 'reroll': tapped dice are thrown again. 'keep': tapped dice are kept, the others are thrown.
  function nextThrown() {
    if (!game || turn().rolls === 0) return [0, 1, 2, 3, 4];
    const all = [0, 1, 2, 3, 4];
    return settings.tapMode === 'keep' ? all.filter((i) => !selected.has(i)) : all.filter((i) => selected.has(i));
  }
  // In 'keep' mode the dice already on the left start out tapped (kept); in 'reroll' mode nothing is tapped.
  function resetSelection() {
    selected = new Set();
    if (settings.tapMode === 'keep' && game && turn().rolls > 0) turn().kept.forEach((k, i) => { if (k) selected.add(i); });
    engine.setSelected([...selected]);
  }
  function toggleDie(i) {
    if (!game || busy || engine.rolling || game.finishedAt) return;
    if (turn().rolls === 0 || turn().rolls >= 3) return;
    if (selected.has(i)) selected.delete(i); else selected.add(i);
    engine.setSelected([...selected]);
    renderResultChips();
    renderButtons();
    openProbabilities?.refresh?.();
  }
  engine.canTap = () => active && game && !game.finishedAt && turn().rolls > 0 && turn().rolls < 3 && !busy;

  // ---------- Dice numbers at the bottom of the tray (sorted, tappable) ----------
  function renderResultChips() {
    sceneResult.innerHTML = '';
    if (!game || turn().rolls === 0 || game.finishedAt) { sceneResult.hidden = true; return; }
    const tappable = turn().rolls < 3;
    sceneResult.classList.toggle('interactive', tappable);
    const order = [0, 1, 2, 3, 4].sort((a, b) => turn().values[a] - turn().values[b] || a - b);
    order.forEach((i) => {
      const chip = document.createElement(tappable ? 'button' : 'span');
      if (tappable) chip.type = 'button';
      chip.className = `sr-die${selected.has(i) ? ' selected' : ''}${turn().kept[i] ? ' kept' : ''}`;
      chip.textContent = turn().values[i];
      if (tappable) chip.onclick = () => toggleDie(i);
      sceneResult.appendChild(chip);
    });
    sceneResult.hidden = false;
  }

  // ---------- Buttons ----------
  function chosenRow() {
    const tu = turn();
    if (tu.chosen && sheetOf()[tu.chosen] == null) return tu.chosen;
    const open = tu.watch.filter((r) => sheetOf()[r] == null);
    return open.length === 1 ? open[0] : null;
  }
  function renderButtons() {
    if (!game) return;
    const tu = turn();
    const over = !!game.finishedAt;
    throwBtn.hidden = over;
    if (engine.rolling) {
      throwBtn.textContent = t('roll.abort');
      throwBtn.disabled = false;
      enterBtn.hidden = true;
      return;
    }
    const left = 3 - tu.rolls;
    if (tu.rolls >= 3) { throwBtn.textContent = t('y.noThrows'); throwBtn.disabled = true; }
    else if (tu.rolls === 0) { throwBtn.textContent = t('y.throw'); throwBtn.disabled = busy; }
    else {
      const n = nextThrown().length;
      if (n === 0) {
        throwBtn.textContent = settings.tapMode === 'keep' ? t('y.allKept') : t('y.pickDice');
        throwBtn.disabled = true;
      } else {
        throwBtn.textContent = `${t('y.throwAgain')} (${t('y.left', { n: left })})`;
        throwBtn.disabled = busy;
      }
    }
    const row = tu.rolls > 0 && !over ? chosenRow() : null;
    enterBtn.hidden = !row;
    if (row) {
      const pts = score(row, tu.values);
      enterBtn.textContent = `${pts ? t('y.enter') : t('y.strike')}: ${rowName(row)} · ${t('y.points', { n: pts })}`;
      enterBtn.classList.toggle('strike', pts === 0);
    }
    $('yStatus').textContent = over ? t('y.over')
      : `${game.players.length > 1 ? `${t('y.turn', { name: playerName() })} · ` : ''}${tu.rolls ? t('y.roll', { n: tu.rolls }) : t('y.beforeRoll')}`;
    $('yHint').textContent = over ? '' : tu.rolls === 0 ? ''
      : tu.rolls < 3 ? (settings.tapMode === 'keep' ? t('y.hintSelectKeep') : t('y.hintSelectReroll')) : (row ? '' : t('y.choose'));
  }

  // ---------- Score sheet ----------
  function renderSheet() {
    if (!game) return;
    const tu = turn();
    const cur = tu.player;
    const multi = game.players.length > 1;
    const cols = showAll || !multi || game.finishedAt ? game.players.map((p, i) => i) : [cur];
    $('ySheetToggle').hidden = !multi || !!game.finishedAt;
    $('ySheetToggle').textContent = showAll ? t('y.showOne', { name: playerName() }) : t('y.showAll');
    $('yProbBtn').hidden = !!game.finishedAt;
    const nWatch = tu.watch.filter((r) => sheetOf(cur)[r] == null).length;
    $('yProbBtn').textContent = `${t('c.btn')}${nWatch ? ` (${nWatch})` : ''}`;
    const live = !game.finishedAt && tu.rolls > 0 && !engine.rolling;
    const head = `<thead><tr><th class="c-row" colspan="2"></th>${cols.map((i) => `<th class="c-p${i === cur && !game.finishedAt ? ' current' : ''}">${esc(game.players[i].name)}</th>`).join('')}</tr></thead>`;
    const rowHtml = (r) => {
      const watched = tu.watch.includes(r);
      const chosen = tu.chosen === r;
      const cells = cols.map((i) => {
        const v = game.scores[i][r];
        if (v != null) return `<td class="c-p${v === 0 ? ' zero' : ''}">${v === 0 ? '—' : v}</td>`;
        if (i === cur && live) {
          const pts = score(r, tu.values);
          return `<td class="c-p"><button type="button" class="pick${chosen ? ' chosen' : ''}${pts ? '' : ' nil'}" data-pick="${r}">${pts}</button></td>`;
        }
        return '<td class="c-p"></td>';
      }).join('');
      const done = sheetOf(cur)[r] != null;
      return `<tr class="r${watched ? ' watched' : ''}${chosen ? ' chosen' : ''}${done ? ' done' : ''}" data-row="${r}">
        <td class="c-watch"><button type="button" class="watch" data-watch="${r}" aria-pressed="${watched}" title="${t('y.watch')}" ${done || game.finishedAt ? 'disabled' : ''}>${watched ? '✓' : ''}</button></td>
        <th class="c-row" scope="row" data-watch="${r}"><span>${rowName(r)}</span><small>${t(`y.${r}.d`)}</small></th>${cells}</tr>`;
    };
    const sumRow = (key, fn, cls = '') => `<tr class="sum ${cls}"><td class="c-watch"></td><th class="c-row" scope="row">${t(key)}</th>${cols.map((i) => `<td class="c-p">${fn(i)}</td>`).join('')}</tr>`;
    const T = cols.map((i) => totals(game.scores[i]));
    const tOf = (i) => T[cols.indexOf(i)];
    sheetEl.innerHTML = `${head}<tbody>
      ${UPPER.map(rowHtml).join('')}
      ${sumRow('y.upperSum', (i) => `${tOf(i).upper}<small> / ${BONUS_AT}</small>`)}
      ${sumRow('y.bonus', (i) => tOf(i).bonus || '—')}
      ${sumRow('y.upperTotal', (i) => tOf(i).upperTotal, 'strong')}
      </tbody><tbody>
      ${ROWS.slice(6).map(rowHtml).join('')}
      ${sumRow('y.lowerTotal', (i) => tOf(i).lower, 'strong')}
      ${sumRow('y.total', (i) => tOf(i).total, 'grand')}
      </tbody>`;
  }
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  sheetEl.addEventListener('click', (e) => {
    if (!game || game.finishedAt) return;
    const pick = e.target.closest('[data-pick]');
    if (pick) {
      if (engine.rolling || busy) return;
      const r = pick.dataset.pick;
      turn().chosen = turn().chosen === r ? null : r;
      save();
      renderAll();
      return;
    }
    const w = e.target.closest('[data-watch]');
    if (w) {
      const r = w.dataset.watch;
      if (sheetOf()[r] != null) return;
      const list = turn().watch;
      const k = list.indexOf(r);
      if (k >= 0) list.splice(k, 1); else list.push(r);
      save();
      renderAll();
      openProbabilities?.refresh?.();
    }
  });
  $('ySheetToggle').onclick = () => { showAll = !showAll; renderSheet(); };

  function renderAll() {
    renderButtons();
    renderSheet();
    renderResultChips();
    renderEnd();
  }

  // ---------- Throw ----------
  async function doThrow() {
    const thrown = nextThrown();
    if (!thrown.length || turn().rolls >= 3) return;
    engine.askForMotion();
    busy = true;
    selected = new Set();
    engine.setSelected([]);
    sceneResult.hidden = true;
    const res = await engine.throwDice(thrown);
    busy = false;
    if (!game || !active) return;
    if (res.aborted) {
      // The dice that flew show the old numbers again.
      if (turn().rolls > 0) engine.placeValues(turn().values, turn().kept); else engine.resetIdle();
      resetSelection();
      renderAll();
      return;
    }
    const tu = turn();
    tu.rolls += 1;
    tu.values = res.values;
    tu.kept = [0, 1, 2, 3, 4].map((i) => !thrown.includes(i));
    if (tu.chosen && tu.rolls < 3) tu.chosen = null; // a new throw: choose again
    resetSelection();
    renderAll();
    save();
    db.addRoll({ n: res.thrownValues.length, values: res.thrownValues, pip: 6, instant: !!settings.instant, source: 'yacht', gameId: game.id, player: playerName() });
    openProbabilities?.refresh?.();
  }
  throwBtn.addEventListener('click', () => {
    if (engine.rolling) {
      engine.pause(true);
      if (confirm(t('roll.abortConfirm'))) engine.abort(); else engine.pause(false);
      return;
    }
    doThrow();
    renderButtons();
  });

  // ---------- Enter a row ----------
  enterBtn.addEventListener('click', async () => {
    const row = chosenRow();
    if (!row || engine.rolling || busy) return;
    const pts = score(row, turn().values);
    if (pts === 0 && !confirm(t('y.strikeConfirm', { row: rowName(row), name: playerName() }))) return;
    sheetOf()[row] = pts;
    const n = game.players.length;
    if (game.scores.every(isComplete)) {
      game.finishedAt = Date.now();
      game.turn = freshTurn(0);
    } else {
      let next = (turn().player + 1) % n;
      while (isComplete(game.scores[next])) next = (next + 1) % n;
      game.turn = freshTurn(next);
      if (n > 1) toast(t('y.turn', { name: playerName(next) }), 1800);
    }
    await save();
    engine.resetIdle();
    resetSelection();
    renderAll();
    openProbabilities?.refresh?.();
  });

  // ---------- End of the game ----------
  function renderEnd() {
    const end = $('yEnd');
    if (!game || !game.finishedAt) { end.hidden = true; return; }
    const ranked = game.players.map((p, i) => ({ name: p.name, total: totals(game.scores[i]).total })).sort((a, b) => b.total - a.total);
    const top = ranked[0].total;
    const winners = ranked.filter((r) => r.total === top);
    $('yEndTitle').textContent = game.players.length === 1
      ? `${t('y.over')} — ${t('y.points', { n: top })}`
      : winners.length > 1 ? t('y.draw', { n: top }) : t('y.winner', { name: winners[0].name, n: top });
    let place = 0, prev = null;
    $('yRanking').innerHTML = ranked.map((r, i) => {
      if (r.total !== prev) { place = i + 1; prev = r.total; }
      return `<li><span class="rk">${t('y.place', { n: place })}</span><span class="nm">${esc(r.name)}</span><strong>${r.total}</strong></li>`;
    }).join('');
    $('yNote').value = game.note || '';
    end.hidden = false;
  }
  let noteTimer = 0;
  $('yNote').addEventListener('input', () => {
    if (!game) return;
    game.note = $('yNote').value;
    clearTimeout(noteTimer);
    noteTimer = setTimeout(save, 400);
  });

  onSettingChange((key) => { if (key === 'tapMode' && game && active) { resetSelection(); renderAll(); } });
  onLangChange(() => { if (active && game) renderAll(); });

  return {
    get game() { return game; },
    get selectedThrown() { return nextThrown(); },
    async show(id) {
      active = true;
      $('yThrow').disabled = true;
      const g = await db.getGame(id);
      if (!active) return;
      if (!g) { toast(t('y.notFound')); location.hash = '#/games'; return; }
      game = g;
      showAll = false;
      $('yTitle').textContent = t('y.name');
      renderAll();
      await engine.ready;
      if (!active) return;
      engine.onDieTap = toggleDie;
      engine.setMode('game', 5);
      if (turn().rolls > 0 && !game.finishedAt) engine.placeValues(turn().values, turn().kept);
      resetSelection();
      renderAll();
    },
    hide() {
      active = false;
      if (engine.rolling) engine.abort();
      engine.onDieTap = null;
      sceneResult.hidden = true;
      sceneResult.classList.remove('interactive');
      if (game) save();
    },
  };
}

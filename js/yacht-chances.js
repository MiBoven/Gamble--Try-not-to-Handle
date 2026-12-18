// Gamble — Yacht: the window with the chances for the watched rows.
import { t, addStrings, fmtNum } from './i18n.js';
import { $, openModal } from './ui.js';
import { UPPER, score } from './yacht-rules.js';
import { evaluate, countOf, maxCount, breakdown, choose } from './yacht-prob.js';

addStrings({
  en: {
    'c.btn': 'Chances', 'c.title': 'Chances',
    'c.none': 'Mark rows with the box in front of them (watch) to see their chances here.',
    'c.before': 'Before the first throw: all 5 dice are thrown, up to 3 times.',
    'c.throwing': 'Next throw: {n} dice, {k} kept — tap the numbers to change it.',
    'c.throwingNone': 'No dice chosen to throw again — tap the numbers to choose.',
    'c.last': 'No throws left: this is what the dice give now.',
    'c.atLeast': 'At least', 'c.any': 'Any number', 'c.ofKept': 'the {v}s',
    'c.next': 'Next throw', 'c.end': 'By the end of the turn', 'c.best': 'If the best dice are kept now',
    'c.endSub': 'with these dice, then playing on as well as possible', 'c.bestSub': 'for this row: {dice}',
    'c.exp': 'Expected points', 'c.expSub': 'with this choice and the best play after it',
    'c.now': 'Now', 'c.reached': 'reached', 'c.notReached': 'not reached', 'c.pointsNow': 'Points now',
    'c.what.upper': '{k}× or more the {v}', 'c.what.three': '3 the same', 'c.what.four': '4 the same', 'c.what.yacht': '5 the same',
    'c.what.threeV': '3 or more {v}s', 'c.what.fourV': '4 or more {v}s', 'c.what.yachtV': '5 times the {v}',
    'c.what.full': 'Full house', 'c.what.small': '4 in a row', 'c.what.large': '5 in a row',
    'c.chanceInfo': 'Chance always counts — here only the points matter.',
    'c.foot': 'Exact chances for fair dice, no simulation. “The best play” keeps, at every throw, the dice that give this row the most. Tap a number to see how it is computed.',
    'x.how': 'How is this computed?',
    'x.setup': 'Kept: <b>{k}</b> · thrown: <b>{r}</b> dice → 6<sup>{r}</sup> = {total} possible orders, grouped into {n} different results w.',
    'x.noThrow': 'No die is thrown — the dice stay as they are.',
    'x.fav': 'favourable orders', 'x.all': 'all orders',
    'x.binom': 'At least {m} of the {r} thrown dice must show a {v} ({c} kept already). That is a binomial distribution:',
    'x.binomC': 'C(n, k) = number of ways to choose which k of the n dice show the {v}; each die shows a {v} with 1/6, anything else with 5/6.',
    'x.done': 'Already reached with the kept dice: P = 100 %.',
    'x.never': 'Not possible: more {v}s are needed than dice are thrown.',
    'x.favList': 'Favourable results:',
    'x.endStar1': 'P*(H) is the chance with the dice H when one more throw follows and the dice that are best for this row are kept (found by trying every choice); after the last throw it is 1 if reached, else 0.',
    'x.endStar': 'P*(H) is the chance with the dice H when {L} more throws follow and each time the dice that are best for this row are kept (found by trying every choice); after the last throw it is 1 if reached, else 0.',
    'x.endLast': 'No throw follows the next one, so P*(H) is 1 if reached, else 0.',
    'x.expStar': 'E*(H) is the number of points to expect with the dice H when the best dice are kept at every throw that follows; after the last throw it is simply the points of the row.',
    'x.best': 'The same computation with <b>{k}</b> kept instead:',
    'x.colW': 'Throw w', 'x.colWays': 'Orders', 'x.colP': 'P(w)', 'x.colKeep': 'then keep', 'x.colContrib': 'Share',
    'x.sum': 'Sum', 'x.hidden': '{n} results that add nothing are not listed.', 'x.stop': 'stop',
  },
  de: {
    'c.btn': 'Chancen', 'c.title': 'Chancen',
    'c.none': 'Markiere Zeilen mit dem Kästchen davor (beobachten), um hier ihre Chancen zu sehen.',
    'c.before': 'Vor dem ersten Wurf: Alle 5 Würfel werden geworfen, bis zu 3-mal.',
    'c.throwing': 'Nächster Wurf: {n} Würfel, {k} behalten — tippe die Zahlen an, um das zu ändern.',
    'c.throwingNone': 'Noch keine Würfel zum Neuwerfen gewählt — tippe die Zahlen an.',
    'c.last': 'Keine Würfe mehr: So stehen die Würfel jetzt.',
    'c.atLeast': 'Mindestens', 'c.any': 'Beliebige Zahl', 'c.ofKept': 'die {v}er',
    'c.next': 'Nächster Wurf', 'c.end': 'Bis zum Ende des Zuges', 'c.best': 'Wenn jetzt die besten Würfel bleiben',
    'c.endSub': 'mit dieser Auswahl, danach bestmöglich weitergespielt', 'c.bestSub': 'für diese Zeile: {dice}',
    'c.exp': 'Erwartete Punkte', 'c.expSub': 'mit dieser Auswahl und bestem Spiel danach',
    'c.now': 'Jetzt', 'c.reached': 'erreicht', 'c.notReached': 'nicht erreicht', 'c.pointsNow': 'Punkte jetzt',
    'c.what.upper': '{k}× oder öfter die {v}', 'c.what.three': '3 gleiche', 'c.what.four': '4 gleiche', 'c.what.yacht': '5 gleiche',
    'c.what.threeV': '3 oder mehr {v}er', 'c.what.fourV': '4 oder mehr {v}er', 'c.what.yachtV': '5-mal die {v}',
    'c.what.full': 'Full House', 'c.what.small': '4 in Folge', 'c.what.large': '5 in Folge',
    'c.chanceInfo': 'Chance zählt immer — hier geht es nur um die Punkte.',
    'c.foot': 'Genaue Chancen für faire Würfel, ohne Simulation. „Bestes Spiel“ behält bei jedem Wurf die Würfel, die dieser Zeile am meisten bringen. Tippe auf eine Zahl, um den Rechenweg zu sehen.',
    'x.how': 'Wie wird das berechnet?',
    'x.setup': 'Behalten: <b>{k}</b> · geworfen: <b>{r}</b> Würfel → 6<sup>{r}</sup> = {total} mögliche Reihenfolgen, zusammengefasst zu {n} verschiedenen Ergebnissen w.',
    'x.noThrow': 'Es wird kein Würfel geworfen — die Würfel bleiben, wie sie sind.',
    'x.fav': 'günstige Reihenfolgen', 'x.all': 'alle Reihenfolgen',
    'x.binom': 'Mindestens {m} der {r} geworfenen Würfel müssen eine {v} zeigen ({c} schon behalten). Das ist eine Binomialverteilung:',
    'x.binomC': 'C(n, k) = Anzahl der Möglichkeiten, welche k der n Würfel die {v} zeigen; jeder Würfel zeigt die {v} mit 1/6, etwas anderes mit 5/6.',
    'x.done': 'Mit den behaltenen Würfeln schon erreicht: P = 100 %.',
    'x.never': 'Nicht möglich: Es werden mehr {v}er gebraucht, als Würfel geworfen werden.',
    'x.favList': 'Günstige Ergebnisse:',
    'x.endStar1': 'P*(H) ist die Chance mit den Würfeln H, wenn noch ein Wurf folgt und die Würfel behalten werden, die für diese Zeile am besten sind (durch Ausprobieren jeder Auswahl gefunden); nach dem letzten Wurf ist sie 1, wenn erreicht, sonst 0.',
    'x.endStar': 'P*(H) ist die Chance mit den Würfeln H, wenn noch {L} Würfe folgen und jedes Mal die Würfel behalten werden, die für diese Zeile am besten sind (durch Ausprobieren jeder Auswahl gefunden); nach dem letzten Wurf ist sie 1, wenn erreicht, sonst 0.',
    'x.endLast': 'Nach dem nächsten Wurf folgt keiner mehr, also ist P*(H) = 1, wenn erreicht, sonst 0.',
    'x.expStar': 'E*(H) sind die erwarteten Punkte mit den Würfeln H, wenn bei jedem folgenden Wurf die besten Würfel behalten werden; nach dem letzten Wurf einfach die Punkte der Zeile.',
    'x.best': 'Dieselbe Rechnung, wenn stattdessen <b>{k}</b> behalten werden:',
    'x.colW': 'Wurf w', 'x.colWays': 'Reihenf.', 'x.colP': 'P(w)', 'x.colKeep': 'dann behalten', 'x.colContrib': 'Anteil',
    'x.sum': 'Summe', 'x.hidden': '{n} Ergebnisse, die nichts beitragen, sind nicht aufgeführt.', 'x.stop': 'aufhören',
  },
});

const ORDER = ['ones', 'twos', 'threes', 'fours', 'fives', 'sixes', 'three', 'four', 'full', 'small', 'large', 'yacht', 'chance'];
const KIND = { three: 3, four: 4, yacht: 5 };

function pct(x) {
  if (x >= 0.99995) return '100 %';
  if (x <= 0) return '0 %';
  if (x < 0.001) return `< ${fmtNum(0.1, 1)} %`;
  return `${fmtNum(x * 100, 1)} %`;
}

// state(): { game, turn, thrown (indices thrown next), sheet }, toggleDie(i), rowName(r)
export function initChances({ state, toggleDie, rowName }) {
  const body = $('chancesBody');
  const options = {}; // row -> chosen option ('any', a number for a value, or k for the upper rows)
  let isOpen = false;
  let explainOpen = null; // 'row|kind' whose way of computing is shown

  const dice = (d) => (d && d.length ? d.join(' ') : '—');
  const pct2 = (x) => `${fmtNum(x * 100, 2)} %`;
  const num2 = (x) => fmtNum(x, 2);

  // The way to one number: kind 'next' | 'end' | 'best' | 'exp'.
  function explainHtml(kind, { tg, expF, kept, rollsLeft, bk }) {
    const isExp = kind === 'exp';
    const f = isExp ? expF : tg.f;
    const K = [...(kind === 'best' ? bk : kept)].sort();
    const b = breakdown(f, { kept: K, rollsLeft: kind === 'next' ? 1 : rollsLeft });
    const out = [`<div class="x-box"><div class="x-title">${t('x.how')}</div>`];
    if (kind === 'best') out.push(`<p>${t('x.best', { k: dice(K) })}</p>`);
    if (b.r === 0) out.push(`<p>${t('x.noThrow')}</p>`);
    else out.push(`<p>${t('x.setup', { k: dice(K), r: b.r, total: fmtNum(b.total), n: b.rows.length })}</p>`);
    const fmtVal = isExp ? num2 : pct2;
    const fmtShort = isExp ? num2 : (x) => (x === 1 ? '1' : x === 0 ? '0' : fmtNum(x, 4));

    if (kind === 'next') {
      const fav = b.rows.filter((r) => r.now);
      const N = fav.reduce((a, r) => a + r.ways, 0);
      out.push(`<div class="x-formula">P = ${t('x.fav')} / ${t('x.all')}<br>= ${fmtNum(N)} / 6<sup>${b.r}</sup> = ${fmtNum(N)} / ${fmtNum(b.total)} = <b>${pct2(N / b.total)}</b></div>`);
      if (tg.v) {
        const c = countOf(K, tg.v);
        const m = Math.max(0, tg.n - c);
        if (m === 0) out.push(`<p>${t('x.done')}</p>`);
        else if (m > b.r) out.push(`<p>${t('x.never', { v: tg.v })}</p>`);
        else {
          const terms = [];
          let sum = 0;
          for (let j = m; j <= b.r; j++) {
            const v = choose(b.r, j) * (1 / 6) ** j * (5 / 6) ** (b.r - j);
            sum += v;
            terms.push(`C(${b.r},${j}) · (1/6)<sup>${j}</sup> · (5/6)<sup>${b.r - j}</sup> = ${choose(b.r, j)} · ${fmtNum(1 / 6 ** j, 5)} · ${fmtNum((5 / 6) ** (b.r - j), 4)} = ${fmtNum(v, 5)}`);
          }
          out.push(`<p>${t('x.binom', { m, r: b.r, v: tg.v, c })}</p>`);
          out.push(`<div class="x-formula">P = Σ<sub>k=${m}…${b.r}</sub> C(${b.r},k) · (1/6)<sup>k</sup> · (5/6)<sup>${b.r}−k</sup><br>${terms.map((x) => `+ ${x}`).join('<br>')}<br>= <b>${pct2(sum)}</b></div>`);
          out.push(`<p class="x-note">${t('x.binomC', { v: tg.v })}</p>`);
        }
      }
      if (fav.length && b.r > 0) {
        fav.sort((x, y) => y.ways - x.ways || x.add.join('').localeCompare(y.add.join('')));
        out.push(`<p>${t('x.favList')}</p><div class="x-table-wrap"><table class="x-table"><thead><tr><th>${t('x.colW')}</th><th>${t('x.colWays')}</th><th>${t('x.colP')}</th></tr></thead><tbody>${
          fav.map((r) => `<tr><td>${dice(r.add)}</td><td>${r.ways}</td><td>${r.ways}/${b.total}</td></tr>`).join('')}</tbody>
          <tfoot><tr><th>${t('x.sum')}</th><th>${fmtNum(N)}</th><th>${pct2(N / b.total)}</th></tr></tfoot></table></div>`);
      }
    } else {
      const star = isExp ? 'E*' : 'P*';
      const lhs = isExp ? 'E' : 'P';
      out.push(`<div class="x-formula">${lhs} = Σ<sub>w</sub> P(w) · ${star}(${dice(K) === '—' ? '' : `${dice(K)} ∪ `}w)<br>P(w) = ${t('x.colWays')} / 6<sup>${b.r}</sup></div>`);
      out.push(`<p class="x-note">${isExp ? t('x.expStar') : b.L > 0 ? t(b.L === 1 ? 'x.endStar1' : 'x.endStar', { L: b.L }) : t('x.endLast')}</p>`);
      const rows = b.rows.map((r) => ({ ...r, contrib: r.p * r.after }));
      const total = rows.reduce((a, r) => a + r.contrib, 0);
      const shown = rows.filter((r) => r.contrib > 1e-12).sort((x, y) => y.contrib - x.contrib);
      const hidden = rows.length - shown.length;
      const keepCol = b.L > 0;
      out.push(`<div class="x-table-wrap"><table class="x-table"><thead><tr><th>${t('x.colW')}</th><th>${t('x.colP')}</th>${keepCol ? `<th>${t('x.colKeep')}</th>` : ''}<th>${star}</th><th>${t('x.colContrib')}</th></tr></thead><tbody>${
        shown.map((r) => `<tr><td>${dice(r.add)}</td><td>${r.ways}/${b.total}</td>${keepCol ? `<td>${r.keep && r.keep.length === 5 ? `${dice(r.keep)} (${t('x.stop')})` : dice(r.keep)}</td>` : ''}<td>${fmtShort(r.after)}</td><td>${fmtVal(r.contrib)}</td></tr>`).join('')}</tbody>
        <tfoot><tr><th colspan="${keepCol ? 4 : 3}">${t('x.sum')} = ${lhs}</th><th>${fmtVal(total)}</th></tr></tfoot></table></div>`);
      if (hidden) out.push(`<p class="x-note">${t('x.hidden', { n: hidden })}</p>`);
    }
    out.push('</div>');
    return out.join('');
  }

  function target(row, opt) {
    const ui = UPPER.indexOf(row);
    if (ui >= 0) { const v = ui + 1; return { f: (d) => (countOf(d, v) >= opt ? 1 : 0), what: t('c.what.upper', { k: opt, v }), v, n: opt }; }
    if (KIND[row]) {
      const n = KIND[row];
      if (opt === 'any') return { f: (d) => (maxCount(d) >= n ? 1 : 0), what: t(`c.what.${row}`) };
      return { f: (d) => (countOf(d, opt) >= n ? 1 : 0), what: t(`c.what.${row}V`, { v: opt }), v: opt, n };
    }
    if (row === 'chance') return null;
    return { f: (d) => (score(row, d) > 0 ? 1 : 0), what: t(`c.what.${row}`) };
  }

  // The dice kept on the best play right now, for this target (to show which ones).
  function bestKeep(f, hand, rollsLeft) {
    const sorted = [...hand].sort();
    let best = null, bestV = -1;
    const seen = new Set();
    for (let m = 0; m < 32; m++) {
      const K = sorted.filter((_, i) => m & (1 << i));
      const k = K.join('');
      if (seen.has(k)) continue;
      seen.add(k);
      const v = evaluate(f, { hand, kept: K, rollsLeft }).end;
      if (v > bestV + 1e-12 || (Math.abs(v - bestV) < 1e-12 && K.length > (best?.length ?? -1))) { bestV = v; best = K; }
    }
    return best;
  }

  function render() {
    const s = state();
    if (!s.game) return;
    const tu = s.turn;
    const rollsLeft = 3 - tu.rolls;
    const hand = tu.rolls > 0 ? tu.values : null;
    const thrownSet = new Set(s.thrown);
    const kept = tu.rolls > 0 ? tu.values.filter((_, i) => !thrownSet.has(i)) : [];
    const parts = [];

    // The dice, tappable as in the tray.
    if (tu.rolls > 0) {
      const order = [0, 1, 2, 3, 4].sort((a, b) => tu.values[a] - tu.values[b] || a - b);
      const tappable = tu.rolls < 3;
      parts.push(`<div class="c-dice">${order.map((i) => `<button type="button" class="c-die${thrownSet.has(i) ? ' thrown' : ''}${s.selected.has(i) ? ' selected' : ''}" data-die="${i}" ${tappable ? '' : 'disabled'}>${tu.values[i]}</button>`).join('')}</div>`);
      parts.push(`<p class="hint center">${rollsLeft === 0 ? t('c.last') : s.thrown.length ? t('c.throwing', { n: s.thrown.length, k: 5 - s.thrown.length }) : t('c.throwingNone')}</p>`);
    } else {
      parts.push(`<p class="hint center">${t('c.before')}</p>`);
    }

    const rows = ORDER.filter((r) => tu.watch.includes(r) && s.sheet[r] == null);
    if (!rows.length) parts.push(`<p class="c-none">${t('c.none')}</p>`);

    rows.forEach((row) => {
      const ui = UPPER.indexOf(row);
      let opts = null;
      if (ui >= 0) {
        if (options[row] == null) options[row] = 3;
        opts = [1, 2, 3, 4, 5].map((k) => ({ v: k, label: String(k) }));
      } else if (KIND[row]) {
        const vals = [...new Set(kept)].sort((a, b) => countOf(kept, b) - countOf(kept, a) || b - a);
        opts = [{ v: 'any', label: t('c.any') }, ...vals.map((v) => ({ v, label: t('c.ofKept', { v }) }))];
        if (options[row] !== 'any' && !vals.includes(options[row])) options[row] = 'any';
      }
      const opt = options[row];
      const tg = target(row, opt);
      const cell = (kind, cls, label, value, sub = '') => {
        const open = explainOpen === `${row}|${kind}`;
        return `<button type="button" class="${cls}${open ? ' open' : ''}" data-explain="${row}|${kind}" aria-expanded="${open}"><span>${label}</span><strong>${value}</strong>${sub ? `<small>${sub}</small>` : ''}</button>`;
      };
      const expF = (d) => score(row, d);
      const exp = evaluate(expF, { hand, kept, rollsLeft });
      let html = `<div class="ch-row"><div class="ch-row-head"><strong>${rowName(row)}</strong>${hand ? `<span>${t('c.pointsNow')}: <b>${score(row, hand)}</b></span>` : ''}</div>`;
      if (opts && opts.length > 1 && rollsLeft > 0) {
        html += `<div class="c-opts">${ui >= 0 ? `<span class="c-opts-label">${t('c.atLeast')}</span>` : ''}<div class="segment small">${
          opts.map((o) => `<button type="button" class="seg-btn${o.v === opt ? ' active' : ''}" data-row="${row}" data-opt="${o.v}">${o.label}</button>`).join('')}</div></div>`;
      }
      if (!tg) {
        html += `<p class="hint">${t('c.chanceInfo')}</p>`;
      } else if (rollsLeft === 0) {
        const v = tg.f([...hand].sort());
        html += `<div class="c-what">${tg.what}</div><div class="c-grid"><div class="c-cell"><span>${t('c.now')}</span><strong class="${v ? 'ok' : ''}">${v ? t('c.reached') : t('c.notReached')}</strong></div></div>`;
      } else {
        const r = evaluate(tg.f, { hand, kept, rollsLeft });
        let bestHtml = '';
        let bk = null;
        if (r.best != null && r.best > r.end + 0.0005) {
          bk = bestKeep(tg.f, hand, rollsLeft);
          bestHtml = cell('best', 'c-cell better', t('c.best'), pct(r.best), t('c.bestSub', { dice: bk.length ? bk.join(' ') : '—' }));
        }
        html += `<div class="c-what">${tg.what}</div><div class="c-grid">
          ${cell('next', 'c-cell', t('c.next'), pct(r.next))}
          ${cell('end', 'c-cell', t('c.end'), pct(r.end), t('c.endSub'))}
          ${bestHtml}</div>`;
        const ex = explainOpen?.startsWith(`${row}|`) ? explainOpen.split('|')[1] : null;
        if (ex && ex !== 'exp' && (ex !== 'best' || bk)) html += explainHtml(ex, { tg, expF, kept, rollsLeft, bk });
      }
      if (rollsLeft > 0) {
        const open = explainOpen === `${row}|exp`;
        html += `<button type="button" class="c-exp${open ? ' open' : ''}" data-explain="${row}|exp" aria-expanded="${open}"><span>${t('c.exp')}</span><strong>${fmtNum(exp.end, 1)}</strong><small>${t('c.expSub')}</small></button>`;
        if (open) html += explainHtml('exp', { tg, expF, kept, rollsLeft, bk: null });
      }
      html += '</div>';
      parts.push(html);
    });
    parts.push(`<p class="hint">${t('c.foot')}</p>`);
    body.innerHTML = parts.join('');
  }

  body.addEventListener('click', (e) => {
    const d = e.target.closest('[data-die]');
    if (d) { toggleDie(Number(d.dataset.die)); return; }
    const x = e.target.closest('[data-explain]');
    if (x) { explainOpen = explainOpen === x.dataset.explain ? null : x.dataset.explain; render(); return; }
    const o = e.target.closest('[data-opt]');
    if (o) {
      const v = o.dataset.opt;
      options[o.dataset.row] = v === 'any' ? 'any' : Number(v);
      render();
    }
  });
  const modal = $('chancesModal');
  new MutationObserver(() => { isOpen = !modal.hidden; }).observe(modal, { attributes: true, attributeFilter: ['hidden'] });

  return {
    open() { render(); openModal('chancesModal'); isOpen = true; },
    refresh() { if (isOpen && !modal.hidden) render(); },
  };
}

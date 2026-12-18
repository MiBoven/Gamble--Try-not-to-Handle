// Gamble — Yacht: the window with the chances for the watched rows.
import { t, addStrings, fmtNum } from './i18n.js';
import { $, openModal } from './ui.js';
import { UPPER, score } from './yacht-rules.js';
import { evaluate, countOf, maxCount } from './yacht-prob.js';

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
    'c.foot': 'Exact chances for fair dice, no simulation. “The best play” keeps, at every throw, the dice that give this row the most.',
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
    'c.foot': 'Genaue Chancen für faire Würfel, ohne Simulation. „Bestes Spiel“ behält bei jedem Wurf die Würfel, die dieser Zeile am meisten bringen.',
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

  function target(row, opt) {
    const ui = UPPER.indexOf(row);
    if (ui >= 0) { const v = ui + 1; return { f: (d) => (countOf(d, v) >= opt ? 1 : 0), what: t('c.what.upper', { k: opt, v }) }; }
    if (KIND[row]) {
      const n = KIND[row];
      if (opt === 'any') return { f: (d) => (maxCount(d) >= n ? 1 : 0), what: t(`c.what.${row}`) };
      return { f: (d) => (countOf(d, opt) >= n ? 1 : 0), what: t(`c.what.${row}V`, { v: opt }) };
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
        if (r.best != null && r.best > r.end + 0.0005) {
          const bk = bestKeep(tg.f, hand, rollsLeft);
          bestHtml = `<div class="c-cell better"><span>${t('c.best')}</span><strong>${pct(r.best)}</strong><small>${t('c.bestSub', { dice: bk.length ? bk.join(' ') : '—' })}</small></div>`;
        }
        html += `<div class="c-what">${tg.what}</div><div class="c-grid">
          <div class="c-cell"><span>${t('c.next')}</span><strong>${pct(r.next)}</strong></div>
          <div class="c-cell"><span>${t('c.end')}</span><strong>${pct(r.end)}</strong><small>${t('c.endSub')}</small></div>
          ${bestHtml}</div>`;
      }
      if (rollsLeft > 0) {
        html += `<div class="c-exp"><span>${t('c.exp')}</span><strong>${fmtNum(exp.end, 1)}</strong><small>${t('c.expSub')}</small></div>`;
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

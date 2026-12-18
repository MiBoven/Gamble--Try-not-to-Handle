// Gamble — the dice calculator in the help: choose dice, a target and the throws left,
// and see the exact chance with the way it is computed.
import { t, addStrings, onLangChange, fmtNum } from './i18n.js';
import { $ } from './ui.js';
import { score } from './yacht-rules.js';
import { evaluate, countOf, maxCount, choose } from './yacht-prob.js';
import { explainHtml, pct } from './yacht-chances.js';

addStrings({
  en: {
    'lab.title': 'Calculator: try it yourself',
    'lab.intro': 'Set up a situation and see its exact chance. Tap a number to see how it is computed.',
    'lab.n': 'Dice in play', 'lab.kept': 'Already kept', 'lab.keptHint': 'Tap a die: ? = it is thrown, 1–6 = it is kept with this number.',
    'lab.goal': 'Target', 'lab.need': 'These numbers', 'lab.same': 'Same numbers', 'lab.full': 'Full house', 'lab.small': 'Small straight', 'lab.large': 'Large straight',
    'lab.needLabel': 'Wanted', 'lab.needHint': 'Tap: – = no matter, 1–6 = this number must be there.',
    'lab.sameLabel': 'At least', 'lab.sameOf': 'the same (any number)',
    'lab.rolls': 'Throws left',
    'lab.what.need': 'The dice must show {d}', 'lab.what.same': '{k} or more the same', 'lab.needNone': 'Choose the wanted numbers above.',
    'lab.onlyFive': 'only with 5 dice',
    'lab.next': 'Next throw', 'lab.end': 'With {L} throws', 'lab.endSub': 'keeping the best dice each time',
    'lab.short': 'The short way',
    'lab.shortText': 'Every {v} is kept, so each of the {r} thrown dice has {L} tries, and each shows a {v} in the end with p = 1 − (5/6)<sup>{L}</sup>, independently of the others. {m} of them are needed:',
    'lab.shortP': 'p = 1 − (5/6)<sup>{L}</sup> = 1 − {a}/{b} = {c}/{b} ≈ {p}',
    'lab.try': 'Try it in the calculator',
  },
  de: {
    'lab.title': 'Rechner: selbst ausprobieren',
    'lab.intro': 'Stelle eine Lage ein und sieh ihre genaue Chance. Tippe auf eine Zahl, um den Rechenweg zu sehen.',
    'lab.n': 'Würfel im Spiel', 'lab.kept': 'Schon behalten', 'lab.keptHint': 'Tippe einen Würfel an: ? = wird geworfen, 1–6 = bleibt mit dieser Zahl liegen.',
    'lab.goal': 'Ziel', 'lab.need': 'Diese Zahlen', 'lab.same': 'Gleiche Zahlen', 'lab.full': 'Full House', 'lab.small': 'Kleine Straße', 'lab.large': 'Große Straße',
    'lab.needLabel': 'Gesucht', 'lab.needHint': 'Tippe: – = egal, 1–6 = diese Zahl muss dabei sein.',
    'lab.sameLabel': 'Mindestens', 'lab.sameOf': 'gleiche (beliebige Zahl)',
    'lab.rolls': 'Würfe übrig',
    'lab.what.need': 'Die Würfel müssen {d} zeigen', 'lab.what.same': '{k} oder mehr gleiche', 'lab.needNone': 'Wähle oben die gesuchten Zahlen.',
    'lab.onlyFive': 'nur mit 5 Würfeln',
    'lab.next': 'Nächster Wurf', 'lab.end': 'Mit {L} Würfen', 'lab.endSub': 'jedes Mal die besten Würfel behalten',
    'lab.short': 'Der kurze Weg',
    'lab.shortText': 'Jede {v} wird behalten, also hat jeder der {r} geworfenen Würfel {L} Versuche und zeigt am Ende unabhängig von den anderen mit p = 1 − (5/6)<sup>{L}</sup> eine {v}. Gebraucht werden {m} davon:',
    'lab.shortP': 'p = 1 − (5/6)<sup>{L}</sup> = 1 − {a}/{b} = {c}/{b} ≈ {p}',
    'lab.try': 'Im Rechner ausprobieren',
  },
});

const int = (x) => (x < 10000 ? String(x) : fmtNum(x));
const MODES = ['need', 'same', 'full', 'small', 'large'];

// Does the hand d contain every number of `need` (as often as it is listed)?
const contains = (need) => (d) => {
  const c = [...d];
  for (const v of need) { const i = c.indexOf(v); if (i < 0) return 0; c.splice(i, 1); }
  return 1;
};

export function initLab() {
  const root = $('yachtLab');
  if (!root) return { preset() {} };
  const st = { n: 2, dice: [0, 0, 0, 0, 0], need: [6, 6, 0, 0, 0], mode: 'need', k: 2, rolls: 2, open: null };

  const seg = (name, items, active, disabled = () => false) => `<div class="segment small">${
    items.map((it) => `<button type="button" class="seg-btn${it.v === active ? ' active' : ''}" data-lab="${name}" data-v="${it.v}"${disabled(it.v) ? ' disabled' : ''}>${it.label}</button>`).join('')}</div>`;

  function target() {
    const n = st.n;
    if (st.mode === 'need') {
      const need = st.need.slice(0, n).filter(Boolean).sort();
      if (!need.length) return null;
      const one = need.every((v) => v === need[0]);
      return { f: contains(need), what: t('lab.what.need', { d: need.join(' ') }), v: one ? need[0] : undefined, n: one ? need.length : undefined, need };
    }
    if (st.mode === 'same') return { f: (d) => (maxCount(d) >= st.k ? 1 : 0), what: t('lab.what.same', { k: st.k }) };
    return { f: (d) => (score(st.mode, d) > 0 ? 1 : 0), what: t(`c.what.${st.mode}`) };
  }

  // The binomial way, when only one number is wanted and no other number is kept.
  function shortWay(tg, kept, L) {
    if (!tg.v || kept.some((x) => x !== tg.v)) return '';
    const r = st.n - kept.length;
    const m = tg.n - countOf(kept, tg.v);
    if (m <= 0 || m > r || r === 0) return '';
    const b = 6 ** L, a = 5 ** L, c = b - a, p = c / b;
    const terms = [];
    let sum = 0;
    for (let j = m; j <= r; j++) {
      const v = choose(r, j) * p ** j * (1 - p) ** (r - j);
      sum += v;
      terms.push(`C(${r},${j}) · p<sup>${j}</sup> · (1−p)<sup>${r - j}</sup> = ${fmtNum(v, 5)}`);
    }
    const formula = m === r && r > 1
      ? `P = p<sup>${r}</sup> = (${c}/${b})<sup>${r}</sup> = ${int(c ** r)}/${int(b ** r)} ≈ <b>${fmtNum(sum * 100, 2)} %</b>`
      : r === 1 ? `P = p = <b>${fmtNum(sum * 100, 2)} %</b>`
        : `P = Σ<sub>j=${m}…${r}</sub> C(${r},j) · p<sup>j</sup> · (1−p)<sup>${r}−j</sup><br>${terms.map((x) => `+ ${x}`).join('<br>')}<br>= <b>${fmtNum(sum * 100, 2)} %</b>`;
    return `<div class="x-box"><div class="x-title">${t('lab.short')}</div><p>${t('lab.shortText', { v: tg.v, r, L, m })}</p>
      <div class="x-formula">${t('lab.shortP', { L, a, b, c, p: fmtNum(p, 4) })}<br>${formula}</div></div>`;
  }

  function render() {
    const n = st.n;
    if (n < 5 && !['need', 'same'].includes(st.mode)) st.mode = 'need';
    if (st.mode === 'same' && n < 2) st.mode = 'need';
    st.k = Math.min(Math.max(st.k, 2), Math.max(n, 2));
    const kept = st.dice.slice(0, n).filter(Boolean);
    const L = st.rolls;
    const parts = [`<p class="hint">${t('lab.intro')}</p>`];
    parts.push(`<div class="lab-line"><span>${t('lab.n')}</span>${seg('n', [1, 2, 3, 4, 5].map((v) => ({ v, label: v })), n)}</div>`);
    parts.push(`<div class="lab-line"><span>${t('lab.kept')}</span><div class="c-dice">${st.dice.slice(0, n).map((v, i) =>
      `<button type="button" class="c-die${v ? '' : ' thrown'}" data-lab="die" data-v="${i}">${v || '?'}</button>`).join('')}</div></div>`);
    parts.push(`<p class="x-note">${t('lab.keptHint')}</p>`);
    parts.push(`<div class="lab-line"><span>${t('lab.goal')}</span>${seg('mode', MODES.map((v) => ({ v, label: t(`lab.${v}`) })), st.mode,
      (v) => (v === 'same' ? n < 2 : v !== 'need' && n < 5))}</div>`);
    if (n < 5) parts.push(`<p class="x-note">${t('lab.full')}, ${t('lab.small')}, ${t('lab.large')}: ${t('lab.onlyFive')}</p>`);
    if (st.mode === 'need') {
      parts.push(`<div class="lab-line"><span>${t('lab.needLabel')}</span><div class="c-dice">${st.need.slice(0, n).map((v, i) =>
        `<button type="button" class="c-die${v ? ' wanted' : ' thrown'}" data-lab="need" data-v="${i}">${v || '–'}</button>`).join('')}</div></div>`);
      parts.push(`<p class="x-note">${t('lab.needHint')}</p>`);
    } else if (st.mode === 'same') {
      const ks = [];
      for (let k = 2; k <= n; k++) ks.push({ v: k, label: k });
      parts.push(`<div class="lab-line"><span>${t('lab.sameLabel')}</span>${seg('k', ks, st.k)}<span class="lab-after">${t('lab.sameOf')}</span></div>`);
    }
    parts.push(`<div class="lab-line"><span>${t('lab.rolls')}</span>${seg('rolls', [1, 2, 3].map((v) => ({ v, label: v })), L)}</div>`);

    const tg = target();
    if (!tg) {
      parts.push(`<p class="c-none">${t('lab.needNone')}</p>`);
    } else {
      const r = evaluate(tg.f, { hand: null, kept, rollsLeft: L, n });
      const cell = (kind, label, value, sub = '') => {
        const open = st.open === kind;
        return `<button type="button" class="c-cell${open ? ' open' : ''}" data-lab="explain" data-v="${kind}" aria-expanded="${open}"><span>${label}</span><strong>${value}</strong>${sub ? `<small>${sub}</small>` : ''}</button>`;
      };
      parts.push(`<div class="ch-row"><div class="c-what">${tg.what}</div><div class="c-grid">${cell('next', t('c.next'), pct(r.next))}${
        L > 1 ? cell('end', t('lab.end', { L }), pct(r.end), t('lab.endSub')) : ''}</div>`);
      const ex = st.open === 'end' && L === 1 ? 'next' : st.open;
      if (ex) parts.push(explainHtml(ex, { tg, kept, rollsLeft: L, n }));
      if (ex === 'end' || (ex === 'next' && L === 1)) parts.push(shortWay(tg, kept, ex === 'end' ? L : 1));
      parts.push('</div>');
    }
    root.innerHTML = parts.join('');
  }

  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-lab]');
    if (!b || b.disabled) return;
    const v = Number(b.dataset.v);
    switch (b.dataset.lab) {
      case 'n': st.n = v; break;
      case 'die': st.dice[v] = (st.dice[v] + 1) % 7; break;
      case 'need': st.need[v] = (st.need[v] + 1) % 7; break;
      case 'mode': st.mode = b.dataset.v; break;
      case 'k': st.k = v; break;
      case 'rolls': st.rolls = v; break;
      case 'explain': st.open = st.open === b.dataset.v ? null : b.dataset.v; break;
      default: return;
    }
    render();
  });
  onLangChange(render);
  render();

  return {
    // p: { n, dice, need, mode, k, rolls, open } — missing parts get the defaults.
    preset(p) {
      const pad = (a) => [...(a || []), 0, 0, 0, 0, 0].slice(0, 5);
      Object.assign(st, { n: 5, mode: 'need', k: 2, rolls: 2, open: 'end', ...p, dice: pad(p.dice), need: pad(p.need) });
      if (st.rolls === 1 && st.open === 'end') st.open = 'next';
      render();
    },
  };
}

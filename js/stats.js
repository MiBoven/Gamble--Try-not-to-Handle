// Gamble — statistics board: every saved throw, filtered, with fairness test and JSON export.
import { t, addStrings, onLangChange, fmtNum, fmtDate, locale } from './i18n.js';
import { $, toast } from './ui.js';
import * as db from './db.js';

addStrings({
  en: {
    'st.period': 'Period', 'st.all': 'All time', 'st.today': 'Today', 'st.7d': 'Last 7 days', 'st.30d': 'Last 30 days',
    'st.year': 'This year', 'st.custom': 'Custom…', 'st.from': 'From', 'st.to': 'To',
    'st.last': 'Throws', 'st.lastAll': 'All throws', 'st.lastN': 'Last {n}',
    'st.dice': 'Dice per throw', 'st.diceAny': 'Any number', 'st.diceN': '{n}× D6',
    'st.source': 'Source', 'st.sourceAll': 'Everything', 'st.free': 'Free rolling', 'st.game.yacht': 'Game “Yacht”',
    'st.player': 'Player', 'st.playerAll': 'All players',
    'st.reset': 'Reset filters',
    'st.empty': 'No throws match these filters yet.',
    'st.throws': 'Throws', 'st.diceTotal': 'Dice', 'st.avg': 'Average per die', 'st.avgSub': 'fair: 3.5',
    'st.span': 'Period covered',
    'st.faces': 'How often each number came up', 'st.facesSub': 'The dashed line is what a fair die gives on average.',
    'st.fair': 'Is the die fair?',
    'st.fairFew': 'Too few dice for a meaningful test — at least 30 are needed ({n} so far).',
    'st.fairOk': 'Nothing unusual: a fair die gives a spread like this or a bigger one in {p} of cases.',
    'st.fairHm': 'Slightly unusual: a fair die gives a spread like this only in {p} of cases. Keep rolling and watch it.',
    'st.fairBad': 'Unusual: a fair die gives a spread like this only in {p} of cases. The die (or the hand) may not be fair.',
    'st.chi': 'χ² = {x} with 5 degrees of freedom, p = {p}',
    'st.sums': 'Sums of {n} dice', 'st.sumsSub': 'The dashed marks show the exact chance for each sum with fair dice.',
    'st.sumsHint': 'Choose a number of dice (2 or more) above to see the distribution of sums.',
    'st.time': 'Throws over time', 'st.perHour': 'per hour', 'st.perDay': 'per day', 'st.perMonth': 'per month',
    'st.records': 'Records', 'st.streak': 'Longest run of the same number', 'st.streakVal': '{n}× the {v}',
    'st.most': 'Most frequent', 'st.least': 'Rarest',
    'st.table': 'Show as table', 'st.number': 'Number', 'st.count': 'Count', 'st.share': 'Share', 'st.expected': 'Expected',
    'st.when': 'When',
    'st.data': 'Data', 'st.exportRaw': 'Export throws (JSON)', 'st.exportSum': 'Export summary (JSON)',
    'st.import': 'Import throws (JSON)', 'st.clear': 'Delete all throws',
    'st.exportHint': 'Exports use the filters above. An import adds throws that are not here yet (for a backup or another device).',
    'st.clearConfirm': 'Delete all {n} saved throws? This cannot be undone.',
    'st.imported': '{n} throws imported.', 'st.importNone': 'No new throws in this file.', 'st.importBad': 'This file has no throws Gamble can read.',
    'st.tipFace': '{v}: {c} times ({p})', 'st.tipSum': 'Sum {v}: {c} times, expected {e}', 'st.tipTime': '{d}: {c} throws',
  },
  de: {
    'st.period': 'Zeitraum', 'st.all': 'Gesamte Zeit', 'st.today': 'Heute', 'st.7d': 'Letzte 7 Tage', 'st.30d': 'Letzte 30 Tage',
    'st.year': 'Dieses Jahr', 'st.custom': 'Eigener …', 'st.from': 'Von', 'st.to': 'Bis',
    'st.last': 'Würfe', 'st.lastAll': 'Alle Würfe', 'st.lastN': 'Letzte {n}',
    'st.dice': 'Würfel pro Wurf', 'st.diceAny': 'Beliebig viele', 'st.diceN': '{n}× D6',
    'st.source': 'Herkunft', 'st.sourceAll': 'Alles', 'st.free': 'Freies Würfeln', 'st.game.yacht': 'Spiel „Yacht“',
    'st.player': 'Spieler', 'st.playerAll': 'Alle Spieler',
    'st.reset': 'Filter zurücksetzen',
    'st.empty': 'Zu diesen Filtern gibt es noch keine Würfe.',
    'st.throws': 'Würfe', 'st.diceTotal': 'Würfel', 'st.avg': 'Schnitt pro Würfel', 'st.avgSub': 'fair: 3,5',
    'st.span': 'Zeitraum der Daten',
    'st.faces': 'Wie oft jede Zahl kam', 'st.facesSub': 'Die gestrichelte Linie zeigt, was ein fairer Würfel im Schnitt bringt.',
    'st.fair': 'Ist der Würfel fair?',
    'st.fairFew': 'Zu wenige Würfel für einen aussagekräftigen Test — es braucht mindestens 30 (bisher {n}).',
    'st.fairOk': 'Nichts Auffälliges: Ein fairer Würfel ergibt so eine oder eine größere Streuung in {p} der Fälle.',
    'st.fairHm': 'Etwas ungewöhnlich: Ein fairer Würfel ergibt so eine Streuung nur in {p} der Fälle. Weiter würfeln und beobachten.',
    'st.fairBad': 'Auffällig: Ein fairer Würfel ergibt so eine Streuung nur in {p} der Fälle. Der Würfel (oder die Hand) ist vielleicht nicht fair.',
    'st.chi': 'χ² = {x} bei 5 Freiheitsgraden, p = {p}',
    'st.sums': 'Summen von {n} Würfeln', 'st.sumsSub': 'Die gestrichelten Marken zeigen die genaue Chance jeder Summe bei fairen Würfeln.',
    'st.sumsHint': 'Wähle oben eine Anzahl Würfel (2 oder mehr), um die Verteilung der Summen zu sehen.',
    'st.time': 'Würfe im Zeitverlauf', 'st.perHour': 'pro Stunde', 'st.perDay': 'pro Tag', 'st.perMonth': 'pro Monat',
    'st.records': 'Rekorde', 'st.streak': 'Längste Serie derselben Zahl', 'st.streakVal': '{n}× die {v}',
    'st.most': 'Am häufigsten', 'st.least': 'Am seltensten',
    'st.table': 'Als Tabelle zeigen', 'st.number': 'Zahl', 'st.count': 'Anzahl', 'st.share': 'Anteil', 'st.expected': 'Erwartet',
    'st.when': 'Wann',
    'st.data': 'Daten', 'st.exportRaw': 'Würfe exportieren (JSON)', 'st.exportSum': 'Auswertung exportieren (JSON)',
    'st.import': 'Würfe importieren (JSON)', 'st.clear': 'Alle Würfe löschen',
    'st.exportHint': 'Der Export nutzt die Filter oben. Ein Import fügt Würfe hinzu, die noch nicht da sind (als Sicherung oder für ein anderes Gerät).',
    'st.clearConfirm': 'Alle {n} gespeicherten Würfe löschen? Das lässt sich nicht rückgängig machen.',
    'st.imported': '{n} Würfe importiert.', 'st.importNone': 'In dieser Datei sind keine neuen Würfe.', 'st.importBad': 'In dieser Datei sind keine Würfe, die Gamble lesen kann.',
    'st.tipFace': '{v}: {c}-mal ({p})', 'st.tipSum': 'Summe {v}: {c}-mal, erwartet {e}', 'st.tipTime': '{d}: {c} Würfe',
  },
});

// ---------- Maths ----------
// Complementary error function (Numerical Recipes erfcc, relative error < 1.2e-7).
function erfc(x) {
  const z = Math.abs(x);
  const tt = 1 / (1 + 0.5 * z);
  const r = tt * Math.exp(-z * z - 1.26551223 + tt * (1.00002368 + tt * (0.37409196 + tt * (0.09678418 +
    tt * (-0.18628806 + tt * (0.27886807 + tt * (-1.13520398 + tt * (1.48851587 + tt * (-0.82215223 + tt * 0.17087277)))))))));
  return x >= 0 ? r : 2 - r;
}
// P(χ² with 5 degrees of freedom ≥ x), exact closed form for odd degrees of freedom.
export function chiSquareP5(x) {
  if (x <= 0) return 1;
  return Math.min(1, erfc(Math.sqrt(x / 2)) + Math.sqrt((2 * x) / Math.PI) * Math.exp(-x / 2) * (1 + x / 3));
}
// Exact chance of each sum of n fair dice.
export function sumDistribution(n) {
  let dist = [1];
  for (let i = 0; i < n; i++) {
    const next = new Array(dist.length + 6).fill(0);
    dist.forEach((p, s) => { for (let f = 1; f <= 6; f++) next[s + f] += p / 6; });
    dist = next;
  }
  return dist; // index = sum
}

function analyse(rolls) {
  const faces = [0, 0, 0, 0, 0, 0, 0];
  let dice = 0, total = 0, streak = 0, best = { n: 0, v: null }, prev = null;
  rolls.forEach((r) => r.values.forEach((v) => {
    faces[v]++; dice++; total += v;
    streak = v === prev ? streak + 1 : 1;
    prev = v;
    if (streak > best.n) best = { n: streak, v };
  }));
  const expected = dice / 6;
  let chi = 0;
  for (let f = 1; f <= 6; f++) chi += expected ? (faces[f] - expected) ** 2 / expected : 0;
  return { throws: rolls.length, dice, faces, avg: dice ? total / dice : 0, chi, p: chiSquareP5(chi), streak: best };
}

// ---------- Page ----------
export function initStats() {
  const el = {
    period: $('stPeriod'), from: $('stFrom'), to: $('stTo'), custom: $('stCustom'),
    last: $('stLast'), dice: $('stDice'), source: $('stSource'), player: $('stPlayer'), playerWrap: $('stPlayerWrap'),
    out: $('stOut'), empty: $('stEmpty'),
  };
  let all = [];
  let current = [];
  let active = false;
  let dirty = true;

  const pad = (n) => String(n).padStart(2, '0');
  const toLocalInput = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;

  function periodRange() {
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    switch (el.period.value) {
      case 'today': return [startOfDay, Infinity];
      case '7d': return [startOfDay - 6 * 864e5, Infinity];
      case '30d': return [startOfDay - 29 * 864e5, Infinity];
      case 'year': return [new Date(now.getFullYear(), 0, 1).getTime(), Infinity];
      case 'custom': {
        const f = el.from.value ? new Date(el.from.value).getTime() : -Infinity;
        const to = el.to.value ? new Date(el.to.value).getTime() + 59999 : Infinity;
        return [f, to];
      }
      default: return [-Infinity, Infinity];
    }
  }

  function filterDescription() {
    const [f, to] = periodRange();
    return {
      period: el.period.value,
      from: Number.isFinite(f) ? new Date(f).toISOString() : null,
      to: Number.isFinite(to) ? new Date(to).toISOString() : null,
      lastThrows: el.last.value === 'all' ? null : Number(el.last.value),
      dicePerThrow: el.dice.value === 'any' ? null : Number(el.dice.value),
      source: el.source.value === 'all' ? null : el.source.value,
      player: el.player.value === 'all' ? null : el.player.value,
    };
  }

  function applyFilters() {
    const [f, to] = periodRange();
    let list = all.filter((r) => r.ts >= f && r.ts <= to);
    if (el.dice.value !== 'any') list = list.filter((r) => r.n === Number(el.dice.value));
    if (el.source.value !== 'all') list = list.filter((r) => (r.source || 'free') === el.source.value);
    if (el.player.value !== 'all') list = list.filter((r) => r.player === el.player.value);
    if (el.last.value !== 'all') list = list.slice(-Number(el.last.value));
    return list;
  }

  // Options that exist in the data (dice counts, sources, players).
  function fillOptions() {
    const keep = (sel) => sel.value;
    const setOpts = (sel, opts) => {
      const was = keep(sel);
      sel.innerHTML = '';
      opts.forEach(([v, label]) => { const o = document.createElement('option'); o.value = v; o.textContent = label; sel.appendChild(o); });
      sel.value = opts.some(([v]) => v === was) ? was : opts[0][0];
    };
    setOpts(el.period, [['all', t('st.all')], ['today', t('st.today')], ['7d', t('st.7d')], ['30d', t('st.30d')], ['year', t('st.year')], ['custom', t('st.custom')]]);
    setOpts(el.last, [['all', t('st.lastAll')], ...[10, 100, 1000].map((n) => [String(n), t('st.lastN', { n: fmtNum(n) })])]);
    const counts = [...new Set(all.map((r) => r.n))].sort((a, b) => a - b);
    setOpts(el.dice, [['any', t('st.diceAny')], ...counts.map((n) => [String(n), t('st.diceN', { n })])]);
    const sources = [...new Set(all.map((r) => r.source || 'free'))];
    setOpts(el.source, [['all', t('st.sourceAll')], ...sources.map((s) => [s, s === 'free' ? t('st.free') : t(`st.game.${s}`)])]);
    const players = [...new Set(all.map((r) => r.player).filter(Boolean))].sort((a, b) => a.localeCompare(b));
    setOpts(el.player, [['all', t('st.playerAll')], ...players.map((p) => [p, p])]);
    el.playerWrap.hidden = players.length === 0;
    el.custom.hidden = el.period.value !== 'custom';
  }

  // ---------- Charts (plain HTML/SVG) ----------
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const pct = (x, d = 1) => `${fmtNum(x * 100, d)} %`;

  function barChart(items, { expected, labelEvery = 1 } = {}) {
    // items: [{ label, value, tip }]; expected: per item value for a dashed reference mark.
    const max = Math.max(1, ...items.map((i) => i.value), ...(expected || []).map((e) => e || 0));
    const cols = items.map((it, i) => {
      const h = (it.value / max) * 100;
      const e = expected ? `<span class="vbar-exp" style="bottom:${(expected[i] / max) * 100}%"></span>` : '';
      const lab = i % labelEvery === 0 ? esc(it.label) : '';
      return `<div class="vbar" data-tip="${esc(it.tip)}" tabindex="0"><div class="vbar-plot"><span class="vbar-fill" style="height:${h}%"></span>${e}</div><span class="vbar-label">${lab}</span></div>`;
    }).join('');
    return `<div class="vchart" style="--cols:${items.length}">${cols}</div>`;
  }

  function table(headers, rows) {
    return `<details class="st-table"><summary>${t('st.table')}</summary><table><thead><tr>${headers.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${
      rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></details>`;
  }

  function timeBins(list) {
    const [f, to] = periodRange();
    const first = Number.isFinite(f) ? f : list[0].ts;
    const last = Number.isFinite(to) ? Math.min(to, Date.now()) : list[list.length - 1].ts;
    const span = last - first;
    const unit = span <= 2 * 864e5 ? 'hour' : span <= 120 * 864e5 ? 'day' : 'month';
    const keyOf = (ts) => {
      const d = new Date(ts);
      if (unit === 'hour') return new Date(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours()).getTime();
      if (unit === 'day') return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
      return new Date(d.getFullYear(), d.getMonth(), 1).getTime();
    };
    const step = (k) => {
      const d = new Date(k);
      if (unit === 'hour') return new Date(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours() + 1).getTime();
      if (unit === 'day') return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime();
      return new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime();
    };
    const counts = new Map();
    list.forEach((r) => { const k = keyOf(r.ts); counts.set(k, (counts.get(k) || 0) + 1); });
    const bins = [];
    for (let k = keyOf(first); k <= keyOf(last) && bins.length < 400; k = step(k)) bins.push({ k, c: counts.get(k) || 0 });
    const fmt = (k) => {
      const d = new Date(k);
      if (unit === 'hour') return d.toLocaleString(locale(), { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
      if (unit === 'day') return d.toLocaleDateString(locale(), { day: '2-digit', month: '2-digit' });
      return d.toLocaleDateString(locale(), { month: 'short', year: '2-digit' });
    };
    return { unit, bins, fmt };
  }

  function render() {
    if (!active) return;
    el.custom.hidden = el.period.value !== 'custom';
    current = applyFilters();
    el.empty.hidden = current.length > 0;
    el.out.hidden = current.length === 0;
    if (!current.length) return;
    const a = analyse(current);
    const parts = [];

    // Key figures
    const spanText = `${fmtDate(current[0].ts, false)} – ${fmtDate(current[current.length - 1].ts, false)}`;
    parts.push(`<div class="kpis">
      <div class="kpi"><span>${t('st.throws')}</span><strong>${fmtNum(a.throws)}</strong></div>
      <div class="kpi"><span>${t('st.diceTotal')}</span><strong>${fmtNum(a.dice)}</strong></div>
      <div class="kpi"><span>${t('st.avg')}</span><strong>${fmtNum(a.avg, 2)}</strong><small>${t('st.avgSub')}</small></div>
      <div class="kpi"><span>${t('st.span')}</span><strong class="kpi-small">${spanText}</strong></div>
    </div>`);

    // Faces
    const expFace = a.dice / 6;
    const faceItems = [1, 2, 3, 4, 5, 6].map((v) => ({ label: String(v), value: a.faces[v], tip: t('st.tipFace', { v, c: fmtNum(a.faces[v]), p: pct(a.faces[v] / a.dice) }) }));
    const faceLabels = [1, 2, 3, 4, 5, 6].map((v) => `<span>${fmtNum(a.faces[v])}<small>${pct(a.faces[v] / a.dice)}</small></span>`).join('');
    parts.push(`<div class="card"><div class="row-label">${t('st.faces')}</div>
      ${barChart(faceItems, { expected: new Array(6).fill(expFace) })}
      <div class="vchart-values" style="--cols:6">${faceLabels}</div>
      <p class="hint">${t('st.facesSub')}</p>
      ${table([t('st.number'), t('st.count'), t('st.share'), t('st.expected')], [1, 2, 3, 4, 5, 6].map((v) => [v, fmtNum(a.faces[v]), pct(a.faces[v] / a.dice), fmtNum(expFace, 1)]))}
    </div>`);

    // Fairness
    let fair;
    if (a.dice < 30) fair = `<p class="fair">${t('st.fairFew', { n: a.dice })}</p>`;
    else {
      const p = pct(a.p, a.p < 0.01 ? 2 : 1);
      const key = a.p >= 0.05 ? 'st.fairOk' : a.p >= 0.01 ? 'st.fairHm' : 'st.fairBad';
      const cls = a.p >= 0.05 ? 'ok' : a.p >= 0.01 ? 'hm' : 'bad';
      fair = `<p class="fair fair-${cls}"><span class="fair-dot" aria-hidden="true">${cls === 'ok' ? '✓' : '!'}</span>${t(key, { p })}</p>
        <p class="hint">${t('st.chi', { x: fmtNum(a.chi, 2), p: fmtNum(a.p, 4) })}</p>`;
    }
    parts.push(`<div class="card"><div class="row-label">${t('st.fair')}</div>${fair}</div>`);

    // Sums
    const n = el.dice.value === 'any' ? null : Number(el.dice.value);
    if (n && n >= 2) {
      const dist = sumDistribution(n);
      const sums = new Array(dist.length).fill(0);
      current.forEach((r) => { sums[r.values.reduce((s, v) => s + v, 0)]++; });
      const items = [];
      const exp = [];
      for (let s = n; s <= 6 * n; s++) {
        const e = dist[s] * current.length;
        items.push({ label: String(s), value: sums[s], tip: t('st.tipSum', { v: s, c: fmtNum(sums[s]), e: fmtNum(e, 1) }) });
        exp.push(e);
      }
      parts.push(`<div class="card"><div class="row-label">${t('st.sums', { n })}</div>
        ${barChart(items, { expected: exp, labelEvery: items.length > 16 ? Math.ceil(items.length / 12) : 1 })}
        <p class="hint">${t('st.sumsSub')}</p>
        ${table([t('roll.sum'), t('st.count'), t('st.expected')], items.map((it, i) => [it.label, fmtNum(it.value), fmtNum(exp[i], 1)]))}
      </div>`);
    } else {
      parts.push(`<p class="hint center">${t('st.sumsHint')}</p>`);
    }

    // Over time
    const tb = timeBins(current);
    const unitLabel = { hour: t('st.perHour'), day: t('st.perDay'), month: t('st.perMonth') }[tb.unit];
    const timeItems = tb.bins.map((b) => ({ label: tb.fmt(b.k), value: b.c, tip: t('st.tipTime', { d: tb.fmt(b.k), c: fmtNum(b.c) }) }));
    parts.push(`<div class="card"><div class="row-label">${t('st.time')} <span class="hint-inline">${unitLabel}</span></div>
      ${barChart(timeItems, { labelEvery: Math.max(1, Math.ceil(timeItems.length / 6)) })}
      ${table([t('st.when'), t('st.throws')], tb.bins.filter((b) => b.c).map((b) => [tb.fmt(b.k), fmtNum(b.c)]))}
    </div>`);

    // Records
    const order = [1, 2, 3, 4, 5, 6].sort((x, y) => a.faces[y] - a.faces[x]);
    parts.push(`<div class="card"><div class="row-label">${t('st.records')}</div>
      <div class="records">
        <div><span>${t('st.streak')}</span><strong>${t('st.streakVal', { n: a.streak.n, v: a.streak.v })}</strong></div>
        <div><span>${t('st.most')}</span><strong>${order[0]} <small>(${fmtNum(a.faces[order[0]])})</small></strong></div>
        <div><span>${t('st.least')}</span><strong>${order[5]} <small>(${fmtNum(a.faces[order[5]])})</small></strong></div>
      </div></div>`);

    el.out.innerHTML = parts.join('');
  }

  async function reload() {
    all = await db.getAllRolls();
    all.sort((x, y) => x.ts - y.ts);
    dirty = false;
    fillOptions();
    render();
  }

  // ---------- Filters ----------
  el.period.addEventListener('change', () => {
    if (el.period.value === 'custom' && !el.from.value) {
      const d = new Date(); d.setHours(0, 0, 0, 0);
      el.from.value = toLocalInput(new Date(d.getTime() - 6 * 864e5));
      el.to.value = toLocalInput(new Date());
    }
    render();
  });
  [el.from, el.to, el.last, el.dice, el.source, el.player].forEach((s) => s.addEventListener('change', render));
  $('stReset').onclick = () => {
    [el.period, el.last].forEach((s) => { s.value = 'all'; });
    el.dice.value = 'any'; el.source.value = 'all'; el.player.value = 'all';
    render();
  };

  // ---------- Tooltip for bars (hover, focus or tap) ----------
  const tip = $('chartTip');
  function showTip(target) {
    tip.textContent = target.dataset.tip;
    tip.hidden = false;
    const r = target.getBoundingClientRect();
    const w = tip.offsetWidth;
    tip.style.left = `${Math.min(window.innerWidth - w - 8, Math.max(8, r.left + r.width / 2 - w / 2))}px`;
    tip.style.top = `${r.top + window.scrollY - tip.offsetHeight - 6}px`;
  }
  el.out.addEventListener('pointerover', (e) => { const b = e.target.closest('[data-tip]'); if (b) showTip(b); });
  el.out.addEventListener('pointerout', (e) => { if (e.target.closest('[data-tip]')) tip.hidden = true; });
  el.out.addEventListener('focusin', (e) => { const b = e.target.closest('[data-tip]'); if (b) showTip(b); });
  el.out.addEventListener('focusout', () => { tip.hidden = true; });
  window.addEventListener('scroll', () => { tip.hidden = true; }, { passive: true });

  // ---------- Export / import ----------
  function download(name, data) {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  const stamp = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}`; };
  const header = (type) => ({ app: 'Gamble', type, version: window.GAMBLE_VERSION, exportedAt: new Date().toISOString(), filter: filterDescription() });

  $('stExportRaw').onclick = () => {
    const list = applyFilters();
    download(`gamble-throws_${stamp()}.json`, {
      ...header('throws'),
      count: list.length,
      throws: list.map((r) => {
        const o = { time: new Date(r.ts).toISOString(), ts: r.ts, n: r.n, values: r.values, pip: r.pip ?? 6, instant: !!r.instant, source: r.source || 'free' };
        if (r.gameId) o.gameId = r.gameId;
        if (r.player) o.player = r.player;
        return o;
      }),
    });
  };
  $('stExportSum').onclick = () => {
    const list = applyFilters();
    const a = analyse(list);
    const faces = {}, shares = {};
    for (let v = 1; v <= 6; v++) { faces[v] = a.faces[v]; shares[v] = a.dice ? +(a.faces[v] / a.dice).toFixed(4) : 0; }
    const out = {
      ...header('summary'),
      throws: a.throws, dice: a.dice,
      first: list.length ? new Date(list[0].ts).toISOString() : null,
      last: list.length ? new Date(list[list.length - 1].ts).toISOString() : null,
      averagePerDie: +a.avg.toFixed(4), faces, shares,
      fairness: { chiSquare: +a.chi.toFixed(4), degreesOfFreedom: 5, pValue: +a.p.toFixed(6), enoughData: a.dice >= 30 },
      longestRun: { length: a.streak.n, value: a.streak.v },
    };
    const n = el.dice.value === 'any' ? null : Number(el.dice.value);
    if (n && n >= 2) {
      const sums = {};
      list.forEach((r) => { const s = r.values.reduce((x, y) => x + y, 0); sums[s] = (sums[s] || 0) + 1; });
      out.sums = sums;
    }
    if (list.length) {
      const tb = timeBins(list);
      out.overTime = { unit: tb.unit, bins: tb.bins.filter((b) => b.c).map((b) => ({ start: new Date(b.k).toISOString(), throws: b.c })) };
    }
    download(`gamble-summary_${stamp()}.json`, out);
  };
  $('stImport').onclick = () => $('stImportFile').click();
  $('stImportFile').onchange = async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      const raw = Array.isArray(data) ? data : data.throws;
      const ok = (raw || []).map((r) => {
        const ts = typeof r.ts === 'number' ? r.ts : Date.parse(r.time);
        const values = Array.isArray(r.values) ? r.values.map(Number) : null;
        if (!Number.isFinite(ts) || !values || !values.length || values.some((v) => !(v >= 1 && v <= 6 && Number.isInteger(v)))) return null;
        const o = { ts, n: values.length, values, pip: r.pip === 3 ? 3 : 6, instant: !!r.instant, source: typeof r.source === 'string' ? r.source : 'free' };
        if (r.gameId) o.gameId = String(r.gameId);
        if (r.player) o.player = String(r.player);
        return o;
      }).filter(Boolean);
      if (!ok.length) { toast(t('st.importBad')); return; }
      const added = await db.importRolls(ok);
      toast(added ? t('st.imported', { n: fmtNum(added) }) : t('st.importNone'));
    } catch (err) {
      toast(t('st.importBad'));
    }
  };
  $('stClear').onclick = async () => {
    if (!all.length) return;
    if (!confirm(t('st.clearConfirm', { n: fmtNum(all.length) }))) return;
    await db.clearRolls();
  };

  db.onRollsChanged(() => { dirty = true; if (active) reload(); });
  onLangChange(() => { if (active) { fillOptions(); render(); } else dirty = true; });

  return {
    show() { active = true; if (dirty) reload(); else render(); },
    hide() { active = false; tip.hidden = true; },
  };
}

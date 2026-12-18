// Gamble — free rolling: 1–20 dice, pip mode, every throw saved.
import { t, onLangChange } from './i18n.js';
import { $, settings, setSetting, bindSegment } from './ui.js';
import { MAX_DICE } from './dice.js';
import * as db from './db.js';

const COMPACT_RESULT_FROM = 7; // from this many dice the tray shows counts per number instead of every die

export function initRoll({ engine, tray }) {
  const throwBtn = $('throwBtn');
  const range = $('diceCountRange');
  const countValue = $('diceCountValue');
  const minus = $('diceCountMinus');
  const plus = $('diceCountPlus');
  const resultCard = $('resultCard');
  const diceValuesEl = $('diceValues');
  const diceSumEl = $('diceSum');
  const sceneResult = tray.querySelector('.scene-result');
  const stackNotice = tray.querySelector('.scene-notice');
  const stackNoticeText = stackNotice.querySelector('span');
  const stackRerollBtn = stackNotice.querySelector('button');

  let diceCount = Math.min(MAX_DICE, Math.max(1, settings.diceCount | 0 || 1));
  let pipMode = settings.pipMode === 3 ? 3 : 6;
  let last = null;        // { values, stacked }
  let lastRollId = null;  // so a stacked throw can be taken out again
  let active = false;

  const remap = (pv) => (pipMode === 6 ? pv : ((pv - 1) % 3) + 1);

  function hideResults() {
    resultCard.hidden = true;
    sceneResult.hidden = true;
    stackNotice.hidden = true;
  }

  function renderResults() {
    if (!last) { hideResults(); return; }
    const pv = last.values;
    diceValuesEl.innerHTML = '';
    let sum = 0;
    const counts = {};
    pv.forEach((p) => {
      const l = remap(p);
      sum += l;
      counts[l] = (counts[l] || 0) + 1;
      const chip = document.createElement('div');
      chip.className = 'die-value';
      chip.textContent = pipMode === 6 ? `${l}` : `${l} (${p})`;
      diceValuesEl.appendChild(chip);
    });
    const compact = pv.length >= COMPACT_RESULT_FROM;
    const keys = Object.keys(counts).sort((a, b) => a - b);
    const countText = keys.map((k) => `${counts[k]}× ${k}`).join(' · ');
    diceSumEl.innerHTML = `${t('roll.sum')}: <strong>${sum}</strong>${compact ? ` &nbsp;·&nbsp; ${countText}` : ''}`;
    resultCard.hidden = false;

    sceneResult.innerHTML = '';
    sceneResult.classList.remove('interactive');
    const chip = (text, small, cls = '') => {
      const c = document.createElement('span');
      c.className = `sr-die ${cls}`;
      c.textContent = text;
      if (small) { const s = document.createElement('small'); s.textContent = small; c.appendChild(s); }
      sceneResult.appendChild(c);
    };
    if (compact) keys.forEach((k) => chip(k, `×${counts[k]}`, 'sr-count'));
    else pv.forEach((p) => chip(`${remap(p)}`, pipMode !== 6 ? `(${p})` : ''));
    if (pv.length > 1) {
      const total = document.createElement('span');
      total.className = 'sr-sum';
      total.textContent = `= ${sum}`;
      sceneResult.appendChild(total);
    }
    sceneResult.hidden = false;

    if (last.stacked) {
      stackNoticeText.textContent = last.stacked === 1 ? t('tray.stackedOne') : t('tray.stackedMany', { n: last.stacked });
      stackNotice.hidden = false;
    } else stackNotice.hidden = true;
  }

  // ---------- Number of dice ----------
  function showDiceCount() {
    range.value = diceCount;
    countValue.textContent = diceCount;
    minus.disabled = diceCount <= 1;
    plus.disabled = diceCount >= MAX_DICE;
  }
  function changeDiceCount(n) {
    n = Math.min(MAX_DICE, Math.max(1, n));
    if (engine.rolling || n === diceCount) { showDiceCount(); return; }
    diceCount = n;
    setSetting('diceCount', n);
    showDiceCount();
    engine.setDiceCount(n);
    last = null;
    hideResults();
  }
  range.addEventListener('input', () => changeDiceCount(parseInt(range.value, 10)));
  minus.addEventListener('click', () => changeDiceCount(diceCount - 1));
  plus.addEventListener('click', () => changeDiceCount(diceCount + 1));
  showDiceCount();

  // ---------- Pip mode ----------
  const showPipHint = () => { $('pipModeHint').textContent = pipMode === 6 ? t('roll.pip6Hint') : t('roll.pip3Hint'); };
  bindSegment($('pipModeToggle'), pipMode, (val) => {
    pipMode = parseInt(val, 10);
    setSetting('pipMode', pipMode);
    showPipHint();
    if (active) renderResults();
  });
  showPipHint();

  // ---------- Throw ----------
  async function doThrow() {
    hideResults();
    last = null;
    if (!settings.instant) throwBtn.textContent = t('roll.abort');
    const res = await engine.throwDice();
    throwBtn.textContent = t('roll.throw');
    if (res.aborted) return;
    last = { values: res.values, stacked: res.stacked };
    if (active) renderResults();
    lastRollId = await db.addRoll({ n: res.values.length, values: res.values, pip: pipMode, instant: !!settings.instant, source: 'free' });
  }
  throwBtn.addEventListener('click', () => {
    engine.askForMotion();
    if (engine.rolling) {
      engine.pause(true);
      if (confirm(t('roll.abortConfirm'))) { engine.abort(); hideResults(); } else engine.pause(false);
      return;
    }
    doThrow();
  });
  // A new throw after dice landed on top of each other: the stacked throw leaves the statistics.
  stackRerollBtn.addEventListener('click', async () => {
    if (engine.rolling || !active) return;
    if (lastRollId != null) { await db.deleteRoll(lastRollId); lastRollId = null; }
    doThrow();
  });

  onLangChange(() => {
    throwBtn.textContent = engine.rolling ? t('roll.abort') : t('roll.throw');
    showPipHint();
    if (active) renderResults();
  });

  engine.ready.then(() => { throwBtn.disabled = false; });

  return {
    show() {
      active = true;
      throwBtn.textContent = t('roll.throw');
      renderResults();
      engine.ready.then(() => {
        if (!active) return;
        engine.onDieTap = null;
        engine.canTap = null;
        if (engine.mode !== 'free' || engine.count !== diceCount) { engine.setMode('free', diceCount); last = null; renderResults(); }
      });
    },
    hide() {
      active = false;
      if (engine.rolling) engine.abort();
      hideResults();
    },
  };
}

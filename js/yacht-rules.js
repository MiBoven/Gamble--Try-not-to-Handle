// Gamble — Yacht: rows and scoring (classic five-dice rules; the Yacht counts once, no extra bonus).

export const UPPER = ['ones', 'twos', 'threes', 'fours', 'fives', 'sixes'];
export const LOWER = ['three', 'four', 'full', 'small', 'large', 'yacht', 'chance'];
export const ROWS = [...UPPER, ...LOWER];
export const BONUS_AT = 63;
export const BONUS = 35;
export const FIXED = { full: 25, small: 30, large: 40, yacht: 50 };

export function counts(dice) {
  const c = [0, 0, 0, 0, 0, 0, 0];
  dice.forEach((v) => { c[v]++; });
  return c;
}
const sum = (dice) => dice.reduce((s, v) => s + v, 0);
function longestRun(c) {
  let best = 0, run = 0;
  for (let v = 1; v <= 6; v++) { run = c[v] ? run + 1 : 0; best = Math.max(best, run); }
  return best;
}

// Points the five dice give in a row.
export function score(row, dice) {
  const c = counts(dice);
  const ui = UPPER.indexOf(row);
  if (ui >= 0) return c[ui + 1] * (ui + 1);
  const max = Math.max(...c);
  switch (row) {
    case 'three': return max >= 3 ? sum(dice) : 0;
    case 'four': return max >= 4 ? sum(dice) : 0;
    case 'full': return c.includes(3) && c.includes(2) ? FIXED.full : 0;
    case 'small': return longestRun(c) >= 4 ? FIXED.small : 0;
    case 'large': return longestRun(c) >= 5 ? FIXED.large : 0;
    case 'yacht': return max === 5 ? FIXED.yacht : 0;
    case 'chance': return sum(dice);
    default: return 0;
  }
}

// Totals of one player's sheet ({ row: points }).
export function totals(sheet) {
  const upper = UPPER.reduce((s, r) => s + (sheet[r] ?? 0), 0);
  const bonus = upper >= BONUS_AT ? BONUS : 0;
  const lower = LOWER.reduce((s, r) => s + (sheet[r] ?? 0), 0);
  return { upper, bonus, upperTotal: upper + bonus, lower, total: upper + bonus + lower };
}

export const isComplete = (sheet) => ROWS.every((r) => sheet[r] != null);

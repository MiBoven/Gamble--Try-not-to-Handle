// Gamble — Yacht probabilities, computed exactly (no simulation).
// A target is a function of the five dice: 1/0 for "reached", or the points of a row.
// W(K, L): expected value when the dice K are kept, the others are thrown, and L more throws follow,
//          each time keeping the dice that are best for the target.
// V(H, L): expected value of the hand H with L throws left, choosing the best dice to keep.
// n: the number of dice in play (5 in Yacht; fewer for the examples in the help).

const key = (a) => a.join('');

// All results of throwing r dice, as sorted lists with their chance.
const OUT = [];
function outcomes(r) {
  if (OUT[r]) return OUT[r];
  const map = new Map();
  const total = 6 ** r;
  for (let i = 0; i < total; i++) {
    const d = [];
    let x = i;
    for (let j = 0; j < r; j++) { d.push((x % 6) + 1); x = Math.floor(x / 6); }
    d.sort();
    const k = key(d);
    const e = map.get(k);
    if (e) e.p += 1 / total; else map.set(k, { add: d, p: 1 / total });
  }
  OUT[r] = [...map.values()];
  return OUT[r];
}

// The different sets of dice that can be kept from a hand.
const SUBS = new Map();
function keeps(hand) {
  const k = key(hand);
  if (SUBS.has(k)) return SUBS.get(k);
  const seen = new Map();
  for (let m = 0; m < 1 << hand.length; m++) {
    const s = hand.filter((_, i) => m & (1 << i));
    seen.set(key(s), s);
  }
  const list = [...seen.values()];
  SUBS.set(k, list);
  return list;
}

const merge = (a, b) => [...a, ...b].sort();

export function solver(f, n = 5) {
  const memoV = new Map();
  const memoW = new Map();
  function V(hand, L) {
    if (L === 0) return f(hand);
    const k = `${L}|${key(hand)}`;
    if (memoV.has(k)) return memoV.get(k);
    let best = -Infinity;
    for (const K of keeps(hand)) best = Math.max(best, W(K, L - 1));
    memoV.set(k, best);
    return best;
  }
  function W(K, L) {
    const k = `${L}|${key(K)}`;
    if (memoW.has(k)) return memoW.get(k);
    let sum = 0;
    for (const o of outcomes(n - K.length)) sum += o.p * V(merge(K, o.add), L);
    memoW.set(k, sum);
    return sum;
  }
  return { V, W };
}

// For one target: the chance (or expected points)
//   next: after the next throw, keeping `kept`;
//   end:  by the end of the turn, keeping `kept` now and playing on as well as possible;
//   best: by the end of the turn when the best dice are kept now (null before the first throw).
// rollsLeft: throws still allowed in this turn (3 before the first throw). hand: the five dice now.
export function evaluate(f, { hand, kept, rollsLeft, n = 5 }) {
  if (rollsLeft <= 0) { const v = f([...hand].sort()); return { now: v, next: v, end: v, best: v }; }
  const s = solver(f, n);
  const K = [...kept].sort();
  const next = s.W(K, 0);
  const end = s.W(K, rollsLeft - 1);
  const best = rollsLeft < 3 && hand ? s.V([...hand].sort(), rollsLeft) : null;
  return { now: hand && rollsLeft < 3 ? f([...hand].sort()) : null, next, end, best };
}

// ---------- Targets ----------
export const countOf = (d, v) => d.reduce((n, x) => n + (x === v), 0);
export const maxCount = (d) => Math.max(...[1, 2, 3, 4, 5, 6].map((v) => countOf(d, v)));

// ---------- The way to the result (for the "how is this computed" view) ----------
// Every possible result w of the next throw (the dice not kept), with
//   ways: how many of the 6^r orders give it, p = ways / 6^r,
//   now: target right after this throw,
//   after: the value from there on with the best play (= now when no throw follows), keep: the dice kept then.
export function breakdown(f, { kept, rollsLeft, n = 5 }) {
  const K = [...kept].sort();
  const r = n - K.length;
  const total = 6 ** r;
  const L = rollsLeft - 1; // throws left after the next one
  const s = solver(f, n);
  const rows = outcomes(r).map((o) => {
    const hand = merge(K, o.add);
    const now = f(hand);
    let after = now, keep = null;
    if (L > 0) {
      let best = -Infinity;
      for (const Kk of keeps(hand)) {
        const v = s.W(Kk, L - 1);
        if (v > best + 1e-12 || (Math.abs(v - best) < 1e-12 && Kk.length > (keep ? keep.length : -1))) { best = v; keep = Kk; }
      }
      after = best;
    }
    return { add: o.add, ways: Math.round(o.p * total), p: o.p, hand, now, after, keep };
  });
  return { K, r, total, L, rows };
}

export function choose(n, k) {
  let c = 1;
  for (let i = 1; i <= k; i++) c = (c * (n - k + i)) / i;
  return Math.round(c);
}

// Picks the problems for a level and makes believable wrong answers.

import { PLANETS, LEVELS, ALWAYS_MIXED } from './data.js';
import { weakness } from './progress.js';

export const rand = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const shuffle = (arr) => {
  for (let i = arr.length - 1; i > 0; i--) { const j = rand(0, i); [arr[i], arr[j]] = [arr[j], arr[i]]; }
  return arr;
};

// Weighted pick: weaker facts come up more often.
function weighted(pool) {
  const total = pool.reduce((s, f) => s + f.w, 0);
  let r = Math.random() * total;
  for (const f of pool) { r -= f.w; if (r <= 0) return f; }
  return pool[pool.length - 1];
}

const allWith = (t) => Array.from({ length: 13 }, (_, b) => [t, b]);

// Returns [[a, b], ...] for planet p, level l.
export function buildFacts(p, l) {
  const t = PLANETS[p].n;
  const lv = LEVELS[l];
  // Tables already learned, plus the 0s and 1s, which only ever show up mixed in.
  const known = [...ALWAYS_MIXED, ...PLANETS.slice(0, p).map((pl) => pl.n)];
  const count = lv.count;
  let out;

  if (lv.id === 'meet') {
    // Every fact of this table once (in random order), then repeats.
    out = [];
    while (out.length < count) out.push(...shuffle(allWith(t)));
    out = out.slice(0, count);
  } else {
    // Mix: about 60% the new table, 40% tables already learned, weak facts more often.
    const newPool = allWith(t).map(([a, b]) => ({ a, b, w: weakness(a, b) }));
    const oldPool = known.flatMap((k) => allWith(k)).map(([a, b]) => ({ a, b, w: weakness(a, b) }));
    out = [];
    let guard = 0;
    while (out.length < count && guard++ < 500) {
      const f = weighted(Math.random() < 0.6 ? newPool : oldPool);
      const prev = out[out.length - 1];
      if (prev && prev[0] * prev[1] === f.a * f.b) continue;
      out.push([f.a, f.b]);
    }
  }
  // Show half of them flipped (7 × 3 as 3 × 7).
  return out.map(([a, b]) => (Math.random() < 0.5 ? [a, b] : [b, a]));
}

// Wrong answers that are close enough to need real thinking (3 by default).
export function distractors(a, b, count = 3) {
  const n = a * b;
  const near = [a * (b + 1), a * (b - 1), (a + 1) * b, (a - 1) * b, a * (b + 2), (a + 2) * b, n + 1, n - 1, n + 10, n - 10, n + 2];
  if (n > 9) near.push(+String(n).split('').reverse().join(''));
  if (n === 0) near.push(a, b, 1, 10, a + b);
  const set = [...new Set(near.filter((v) => v >= 0 && v !== n && Number.isInteger(v)))];
  shuffle(set);
  const out = set.slice(0, count);
  while (out.length < count) {
    const v = rand(0, Math.max(20, n + 15));
    if (v !== n && !out.includes(v)) out.push(v);
  }
  return out;
}

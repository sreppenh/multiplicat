// Saved progress: stars, rank, time boosts, stickers and how well each fact is known.
// Everything lives in localStorage on the iPad, tied to the web address.

import {
  PLANETS, LEVELS, RANKS, GAMES, gameFor, PROMOTE_STREAK, KING_GOLD_LEVELS,
  BOOST_AFTER, BOOST_MS, BOOST_MAX,
} from './data.js';

const KEY = 'multiplicat';
const VERSION = 3; // level progress is keyed by planet id, so reordering planets keeps his stars
// Planet order in save version 2 (levels were saved by position then).
const V2_ORDER = ['cat', 'car', 'candy', 'robot', 'ocean', 'western', 'lava', 'junk', 'dino', 'snake', 'core'];

const fresh = () => ({
  v: VERSION,
  rank: 0,          // index into RANKS
  streak: 0,        // 3-star levels in a row
  ready: null,      // rank index he has earned but not taken yet (he chose "Not yet")
  levels: {},       // "planet-level" -> { stars, rank, tries, boost }
  facts: {},        // "3x7" -> { seen, wrong, ms }
  stickers: {},     // planet id -> date earned
  settings: { sound: true },
  unlockAll: false,
});

let state = load();

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved && saved.v === 2) {
      // Move version 2 saves (keyed by planet position) to planet ids.
      const levels = {};
      for (const [k, rec] of Object.entries(saved.levels || {})) {
        const [i, l] = k.split('-');
        if (V2_ORDER[+i]) levels[`${V2_ORDER[+i]}-${l}`] = rec;
      }
      saved.levels = levels;
      saved.v = VERSION;
      try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) { /* private mode */ }
    }
    if (!saved || saved.v !== VERSION) return fresh();
    const base = fresh();
    return { ...base, ...saved, settings: { ...base.settings, ...(saved.settings || {}) } };
  } catch (e) {
    return fresh();
  }
}

export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* private mode */ }
}

export const get = () => state;
export const rank = () => RANKS[state.rank];

export function resetAll() { state = fresh(); save(); }
export function setRank(i) { state.rank = Math.max(0, Math.min(RANKS.length - 1, i)); state.streak = 0; state.ready = null; save(); }

// A rank he has earned but not taken yet, or null.
export const readyRank = () => (state.ready != null && state.ready > state.rank ? RANKS[state.ready] : null);
// He tapped RANK UP!
export function acceptRank() {
  if (!readyRank()) return null;
  state.rank = state.ready; state.ready = null; state.streak = 0; save();
  return RANKS[state.rank];
}
export function setUnlockAll(on) { state.unlockAll = on; save(); }
export function setSound(on) { state.settings.sound = on; save(); }

const key = (p, l) => `${PLANETS[p].id}-${l}`;
export const level = (p, l) => state.levels[key(p, l)] || { stars: 0, rank: 0, tries: 0, boost: 0 };

// A planet is reached when the previous planet's boss has 3 stars.
export const planetOpen = (p) => state.unlockAll || p === 0 || level(p - 1, LEVELS.length - 1).stars >= 3;

// "Meet it" (just one table) is always open, so he can practice any table early.
// The mixed levels open in order: the planet must be reached, then 2 stars on the level before.
export function isUnlocked(p, l) {
  if (state.unlockAll || l === 0) return true;
  return planetOpen(p) && level(p, l - 1).stars >= 2;
}

export const planetCleared = (p) => level(p, LEVELS.length - 1).stars >= 3;

// The level the UFO sits on: on the furthest planet reached, the first level without 3 stars.
export function currentSpot() {
  let last = { p: 0, l: 0 };
  for (let p = 0; p < PLANETS.length; p++) {
    if (!planetOpen(p)) return last;
    for (let l = 0; l < LEVELS.length; l++) {
      if (!isUnlocked(p, l)) return last;
      last = { p, l };
      if (level(p, l).stars < 3 && !state.unlockAll) return last;
    }
  }
  return last;
}

// Speed goal for this level: the rank's pace, plus any time boost, plus extra for slower games.
export const paceFor = (p, l) => RANKS[state.rank].pace + level(p, l).boost * BOOST_MS + GAMES[gameFor(p, l)].bonus;
export const choices = () => RANKS[state.rank].choices;
export const accuracyGoal = () => RANKS[state.rank].accuracy;

export function starsFor(right, total, avgMs, pace) {
  const acc = total ? right / total : 0;
  const two = acc >= RANKS[state.rank].accuracy - 1e-9;
  const three = two && right > 0 && avgMs <= pace;
  return 1 + (two ? 1 : 0) + (three ? 1 : 0);
}

export const totalStars = () => Object.values(state.levels).reduce((s, r) => s + r.stars, 0);
export const goldLevels = () => Object.values(state.levels).filter((r) => r.stars === 3 && r.rank >= 2).length;

// Saves a finished level and works out what it unlocked.
export function recordResult(p, l, { right, total, avgMs }) {
  const pace = paceFor(p, l);
  const stars = starsFor(right, total, avgMs, pace);
  const k = key(p, l);
  const old = level(p, l);
  const wasCleared = planetCleared(p);
  const nextWasOpen = p + 1 < PLANETS.length && planetOpen(p + 1);
  const levelNextWasOpen = l + 1 < LEVELS.length && isUnlocked(p, l + 1);

  const rec = { ...old, tries: old.tries + 1 };
  if (stars > old.stars || (stars === old.stars && state.rank > old.rank)) {
    rec.stars = stars;
    rec.rank = state.rank;
  } else if (stars === old.stars) {
    rec.rank = Math.max(old.rank, state.rank);
  }

  // Time boost: after a few tries without 3 stars, give a little more time.
  let boosted = false;
  if (stars === 3) {
    rec.boost = 0;
    rec.tries = 0;
  } else if (rec.tries >= BOOST_AFTER && rec.boost < BOOST_MAX) {
    rec.boost += 1;
    rec.tries = 0;
    boosted = true;
  }
  state.levels[k] = rec;

  // Earning the next rank. He chooses whether to take it (RANK UP! or Not yet).
  // If he already has one waiting, he isn't asked again: the map button stays.
  state.streak = stars === 3 ? state.streak + 1 : 0;
  let earned = null;
  if (state.streak >= PROMOTE_STREAK && !readyRank()) {
    const canKing = state.rank === 2 && goldLevels() >= KING_GOLD_LEVELS;
    if (state.rank < 2 || canKing) {
      state.ready = state.rank + 1; state.streak = 0; earned = RANKS[state.ready];
    }
  }

  // Sticker for clearing a planet.
  let sticker = null;
  if (!wasCleared && planetCleared(p) && !state.stickers[PLANETS[p].id]) {
    state.stickers[PLANETS[p].id] = new Date().toISOString();
    sticker = PLANETS[p];
  }

  save();
  return {
    stars,
    best: rec.stars,
    pace,
    boosted,
    boost: rec.boost,
    earned,
    sticker,
    newPlanet: !nextWasOpen && p + 1 < PLANETS.length && planetOpen(p + 1) ? PLANETS[p + 1] : null,
    nextLevelOpened: !levelNextWasOpen && l + 1 < LEVELS.length && isUnlocked(p, l + 1),
  };
}

// --- How well each fact is known (used to bring weak facts back more often) ---
export const factKey = (a, b) => `${Math.min(a, b)}x${Math.max(a, b)}`;

export function noteFact(a, b, ok, ms) {
  const k = factKey(a, b);
  const f = state.facts[k] || { seen: 0, wrong: 0, ms: 0 };
  f.seen += 1;
  if (!ok) f.wrong += 1;
  else f.ms = f.ms ? Math.round(f.ms * 0.7 + ms * 0.3) : Math.round(ms);
  state.facts[k] = f;
}

export function weakness(a, b) {
  const f = state.facts[factKey(a, b)];
  if (!f) return 1;
  const wrongRate = f.wrong / f.seen;
  const slow = f.ms > RANKS[state.rank].pace ? 1 : 0;
  return 1 + wrongRate * 4 + slow;
}

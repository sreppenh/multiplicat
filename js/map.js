// The level map: planets stacked from Home Moon (bottom) upward, four levels each.

import { PLANETS, LEVELS, RANKS, GAMES, gameFor } from './data.js';
import * as P from './progress.js';
import { img, planetImg } from './sprites.js';
import { $, show, starImg, paint } from './ui.js';
import { sfx, unlockAudio } from './sound.js';
import { openStickers, openGrownups, rankEarned } from './overlays.js';

let onPlay = () => {};
export const setOnPlay = (fn) => { onPlay = fn; };

let onHome = () => {};
export const setOnHome = (fn) => { onHome = fn; };

export function renderMap() {
  paint(PLANETS[0]);
  const st = P.get();
  const here = P.currentSpot();
  const rank = P.rank();
  const rankStar = starImg(st.rank, 3);
  const stickers = Object.keys(st.stickers).length;

  const planets = PLANETS.map((pl, p) => {
    const open = P.planetOpen(p);
    const lvls = LEVELS.map((lv, l) => {
      const rec = P.level(p, l);
      const ok = P.isUnlocked(p, l);
      const isHere = here.p === p && here.l === l;
      const stars = [0, 1, 2].map((i) => starImg(rec.rank, 2, i < rec.stars)).join('');
      const practice = !open && l === 0;
      return `<button class="lv ${lv.id === 'boss' ? 'boss' : ''} ${isHere ? 'here' : ''} ${practice ? 'practice' : ''}" data-p="${p}" data-l="${l}" ${ok ? '' : 'disabled'}
          aria-label="${pl.name}, ${lv.name}${ok ? `, ${rec.stars} stars` : ', locked'}">
        ${isHere ? `<span class="ufo-here">${img('ufo', 3)}</span>` : ''}
        ${rec.boost ? `<span class="boost-tag">+${rec.boost}s</span>` : ''}
        <span class="ln">${practice ? 'PRACTICE' : lv.name.toUpperCase()}</span>
        ${ok ? `<span class="mode">${GAMES[gameFor(p, l)].label}</span>` : img('lock', 4)}
        <span class="stars">${stars}</span>
      </button>`;
    }).join('');
    return `<section class="planet ${open ? '' : 'locked'}" style="--psky:${pl.sky2};--pacc:${pl.accent}" id="planet-${p}">
      <div class="pinfo">${planetImg(pl, 5)}<div><div class="pnum">×${pl.n}</div><div class="pname">${pl.name}</div></div></div>
      <div class="levels">${lvls}</div>
    </section>`;
  }).join('');

  $('#map').innerHTML = `
    <header class="top box">
      <button class="logo" id="homeBtn" aria-label="Back to start">${img('ufo', 3)}${img('cat', 3)}<h1>MULTIPLICAT</h1></button>
      <div class="chip box" title="Your rank">${rankStar}<span>${rank.name.toUpperCase()}</span></div>
      ${P.readyRank() ? `<button class="chip box ready" id="readyBtn">${starImg(st.rank + 1, 3)}<span>${P.readyRank().name.toUpperCase()} READY!</span></button>` : ''}
      <div class="chip box">${starImg(st.rank, 2)}<span>${P.totalStars()}</span></div>
      <button class="chip box" id="stickersBtn">STICKERS ${stickers}/${PLANETS.length}</button>
      <button class="gear box" id="gear" aria-label="Grown-ups: press and hold">⚙<span class="ring"></span></button>
    </header>
    <div class="path">${planets}</div>`;

  $('#map').onclick = (e) => {
    const b = e.target.closest('.lv');
    if (!b || b.disabled) return;
    unlockAudio(); sfx.tap();
    onPlay(+b.dataset.p, +b.dataset.l);
  };
  const rb = $('#readyBtn');
  if (rb) rb.onclick = async () => { unlockAudio(); sfx.tap(); if (await rankEarned(P.readyRank())) renderMap(); };
  $('#homeBtn').onclick = () => { sfx.tap(); onHome(); };
  $('#stickersBtn').onclick = () => { unlockAudio(); sfx.tap(); openStickers(); };

  // Grown-ups button: press and hold for 2 seconds.
  const gear = $('#gear');
  let timer = null;
  const start = (e) => { e.preventDefault(); gear.classList.add('holding'); timer = setTimeout(() => { gear.classList.remove('holding'); openGrownups(renderMap); }, 2000); };
  const stop = () => { clearTimeout(timer); gear.classList.remove('holding'); };
  gear.addEventListener('pointerdown', start);
  gear.addEventListener('pointerup', stop);
  gear.addEventListener('pointerleave', stop);
  gear.addEventListener('pointercancel', stop);

  show('map');
  // Scroll so the current planet is in view.
  requestAnimationFrame(() => {
    const el = $(`#planet-${here.p}`);
    if (el) el.scrollIntoView({ block: 'center' });
  });
}

export const rankName = (i) => RANKS[i].name;

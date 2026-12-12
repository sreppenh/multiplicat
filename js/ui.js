// Small helpers shared by the screens.

import { img } from './sprites.js';
import { RANKS } from './data.js';

export const $ = (s, root = document) => root.querySelector(s);
export const $$ = (s, root = document) => [...root.querySelectorAll(s)];

export function show(id) {
  $$('.screen').forEach((s) => s.classList.toggle('on', s.id === id));
  window.scrollTo(0, 0);
}

// Sets the planet's colors as CSS variables on an element (or the whole page).
export function paint(pl, el = document.documentElement) {
  el.style.setProperty('--sky', pl.sky);
  el.style.setProperty('--sky2', pl.sky2);
  el.style.setProperty('--ground', pl.ground);
  el.style.setProperty('--ground2', pl.ground2);
  el.style.setProperty('--accent', pl.accent);
}

// Pixel hills along the bottom of the screen, drawn as blocks.
export function hillsSVG(pl, width = 1600) {
  const step = 16;
  const back = []; const front = [];
  let h1 = 60; let h2 = 110;
  const seed = pl.n + 1;
  for (let i = 0, x = 0; x < width; i++, x += step) {
    h1 += ((i * seed * 7) % 5) - 2; h1 = Math.max(30, Math.min(90, h1));
    h2 += ((i * seed * 11 + 3) % 5) - 2; h2 = Math.max(90, Math.min(140, h2));
    back.push(`<rect x="${x}" y="${h1}" width="${step}" height="${240 - h1}"/>`);
    front.push(`<rect x="${x}" y="${h2}" width="${step}" height="${240 - h2}"/>`);
  }
  return `<svg class="hills" viewBox="0 0 ${width} 240" preserveAspectRatio="xMidYMax slice" shape-rendering="crispEdges" aria-hidden="true">
    <g fill="${pl.ground}">${back.join('')}</g><g fill="${pl.ground2}">${front.join('')}</g></svg>`;
}

// Starfield behind everything. speed() makes the stars rush past for a moment.
let stars = []; let warp = 0;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
export function startSky() {
  const cv = $('#sky'); const g = cv.getContext('2d');
  const size = () => {
    cv.width = innerWidth; cv.height = innerHeight;
    stars = Array.from({ length: Math.round(innerWidth * innerHeight / 6000) }, () => ({
      x: Math.random() * innerWidth, y: Math.random() * innerHeight,
      s: Math.random() < 0.2 ? 4 : 2, t: Math.random() * 10,
      c: ['#fff', '#fff', '#fff', '#7FE7FF', '#FF7BAC', '#FFD800'][Math.floor(Math.random() * 6)],
    }));
  };
  addEventListener('resize', size); size();
  const loop = () => {
    g.clearRect(0, 0, cv.width, cv.height);
    for (const s of stars) {
      if (!reduce) { s.y += 0.15 * s.s + warp; if (s.y > cv.height) { s.y = 0; s.x = Math.random() * cv.width; } }
      s.t += 0.05;
      if (Math.sin(s.t) > -0.6) { g.fillStyle = s.c; g.fillRect(Math.round(s.x), Math.round(s.y), s.s, s.s + warp * 2); }
    }
    warp *= 0.92;
    requestAnimationFrame(loop);
  };
  loop();
}
export const speed = () => { warp = 10; };

// Rank-colored star image. Gold and better shine.
export function starImg(rankIndex, px, on = true) {
  if (!on) return img('star', px, { Y: '#333333' });
  const r = RANKS[rankIndex];
  if (r.star === 'rainbow') return img('star', px, { Y: '#FF3B3B' }, 'sparkle');
  return img('star', px, { Y: r.star });
}

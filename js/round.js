// One level: blast the asteroid, type the answer, or fight the boss.

import { PLANETS, LEVELS } from './data.js';
import * as P from './progress.js';
import { buildFacts, distractors, shuffle, pick, rand } from './facts.js';
import { img, rockPal, bossPal, bossSprite } from './sprites.js';
import { $, $$, show, paint, hillsSVG, speed } from './ui.js';
import { sfx } from './sound.js';

let R = null;            // the round in progress
let onDone = () => {};
let onQuit = () => {};
export const setRoundHandlers = (done, quit) => { onDone = done; onQuit = quit; };

const CAT = {
  start: ['Let\'s go!', 'You got this!', 'Meow! Ready?', 'Zap those rocks!'],
  right: ['Nice shot!', 'Purr-fect!', 'Meow-velous!', 'Zap!', 'Wow!', 'Yes!'],
  fast: ['So fast!', 'Lightning paws!', 'Speedy!'],
  streak: ['You\'re on fire!', 'Unstoppable!', 'Combo!'],
  wrong: ['Oops! Remember this one.', 'Almost!', 'Shake it off!', 'You\'ll get it!'],
  boss: ['Take that!', 'The boss is wobbling!', 'Hit it again!'],
};

export function startRound(p, l) {
  const pl = PLANETS[p];
  const lv = LEVELS[l];
  const rec = P.level(p, l);
  R = {
    p, l, pl, lv,
    mode: lv.mode,
    facts: buildFacts(p, l),
    pace: P.paceFor(p, l),
    i: 0, log: [], again: new Set(), lock: false, typed: '', streak: 0, t0: 0,
  };
  paint(pl);
  const root = $('#round');
  root.dataset.mode = R.mode;
  root.innerHTML = `
    ${hillsSVG(pl)}
    <div class="hud">
      <button class="x box" id="quit" aria-label="Back to map">✕</button>
      <div class="where">${pl.name.toUpperCase()}<br><span style="color:var(--accent)">${lv.name.toUpperCase()}</span></div>
      <div class="pips">${R.facts.map(() => '<span class="pip"></span>').join('')}</div>
    </div>
    <div class="speed"><span>SPEED</span><span class="bar"><i id="paceBar"></i></span>${rec.boost ? `<span class="boost">⚡+${rec.boost}s</span>` : ''}</div>
    <div class="question box p" id="q" ${R.mode === 'pad' ? 'hidden' : ''}></div>
    ${R.mode === 'boss' ? `<div class="bossbox" id="boss"><span class="bname">${pl.boss.toUpperCase()}</span>${img(bossSprite(pl), 8, bossPal(pl), '', pl.boss)}<span class="hp"><i id="hp" style="width:100%"></i></span></div>` : ''}
    <div class="field" id="field"></div>
    ${R.mode === 'pad' ? `<div class="padwrap" id="pad"><div class="slots" id="slots"></div><div class="keys">
      ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button class="k" data-k="${n}">${n}</button>`).join('')}
      <button class="k zero" data-k="0">0</button><button class="k del" data-k="del" aria-label="Delete">◀</button></div></div>` : ''}
    <div class="ufo" id="ufo">${img('ufo', 5, {}, '', 'Your purple UFO')}</div>
    <div class="buddy" id="buddy"><span id="cat">${img('cat', 6, {}, '', 'Cat buddy')}</span><div class="say box" id="say" aria-live="polite"></div></div>`;
  show('round');
  layout();

  $('#quit').onclick = () => { sfx.tap(); R = null; onQuit(); };
  if (R.mode === 'pad') {
    $('#pad').addEventListener('pointerdown', (e) => {
      const b = e.target.closest('.k'); if (!b) return;
      e.preventDefault(); b.classList.add('hit'); setTimeout(() => b.classList.remove('hit'), 110);
      press(b.dataset.k);
    });
  }
  $('#field').addEventListener('pointerdown', (e) => {
    const r = e.target.closest('.rock.tap'); if (!r || !R || R.lock) return;
    e.preventDefault(); answer(+r.dataset.v, r);
  });

  if (rec.boost) say(`⚡ Time boost! +${rec.boost}s on this level.`, 2600);
  else say(pick(CAT.start), 1600);
  setTimeout(next, 450);
}

// Places things for the screen size. Runs again when the iPad turns.
function layout() {
  if (!R) return;
  const W = innerWidth; const H = innerHeight;
  const land = W > H * 1.1 && W >= 700;
  R.land = land;
  const ufo = $('#ufo'); const buddy = $('#buddy'); const pad = $('#pad');
  ufo.style.left = '50%'; ufo.style.bottom = ''; buddy.style.cssText = '';
  if (R.mode === 'pad') {
    if (land) {
      pad.style.cssText = 'right:5%;top:50%;transform:translateY(-40%)';
      const leftW = W - pad.offsetWidth - W * 0.05;
      ufo.style.left = `${leftW / 2}px`;
    } else {
      pad.style.cssText = 'left:50%;bottom:calc(var(--safe-b) + 28px);transform:translateX(-50%)';
      ufo.style.bottom = `${pad.offsetHeight + 46}px`;
      buddy.style.cssText = 'left:auto;right:20px;bottom:auto;top:calc(var(--safe-t) + 130px);flex-direction:row-reverse';
    }
  }
}
addEventListener('resize', () => { if (R && !R.lock) { layout(); placeTargets(); } });

function say(text, ms = 1400) {
  const s = $('#say'); if (!s) return;
  s.textContent = text; s.classList.add('on');
  clearTimeout(say.t); say.t = setTimeout(() => s.classList.remove('on'), ms);
}
function catFace(name) {
  const c = $('#cat'); if (!c) return;
  c.innerHTML = img(name, 6, {}, '', 'Cat buddy');
  clearTimeout(catFace.t); catFace.t = setTimeout(() => { c.innerHTML = img('cat', 6, {}, '', 'Cat buddy'); }, 1300);
}

function next() {
  if (!R) return;
  if (R.i >= R.facts.length) return finish();
  R.lock = false; R.typed = '';
  const [a, b] = R.facts[R.i];
  $$('.pip').forEach((el, i) => el.classList.toggle('now', i === R.i));
  $('#field').innerHTML = '';
  if (R.mode !== 'pad') $('#q').textContent = `${a} × ${b}`;
  if (R.again.has(R.i)) say('Back again!', 1200);

  const bar = $('#paceBar');
  bar.style.transition = 'none'; bar.style.transform = 'scaleX(1)'; void bar.offsetWidth;
  bar.style.transition = `transform ${R.pace}ms steps(${Math.round(R.pace / 250)})`; bar.style.transform = 'scaleX(0)';

  if (R.mode === 'pad') {
    const ans = String(a * b);
    $('#slots').innerHTML = [...ans].map((_, i) => `<div class="slot ${i ? '' : 'cur'}"></div>`).join('');
    $('#slots').className = 'slots';
    $('#field').innerHTML = `<div class="rock enter" id="target"><div class="bob" style="--d:1.6s">${img('rock', 1, rockPal(R.pl))}</div><span class="n"></span></div>`;
    $('#target .n').textContent = `${a}×${b}`;
  } else {
    const opts = shuffle([a * b, ...distractors(a, b)]);
    $('#field').innerHTML = opts.map((v, k) => `<button class="rock tap enter" data-v="${v}" style="animation-delay:${k * 50}ms" aria-label="${v}">
      <div class="bob" style="--d:${(1.4 + Math.random()).toFixed(1)}s;--dl:-${(Math.random() * 2).toFixed(1)}s">${img('rock', 1, rockPal(R.pl))}</div><span class="n">${v}</span></button>`).join('');
  }
  placeTargets();
  R.t0 = performance.now();
}

// Puts the asteroids in the open space between the question and the UFO.
function placeTargets() {
  if (!R) return;
  const W = innerWidth; const H = innerHeight;
  const field = $('#field');
  const ufoTop = $('#ufo').getBoundingClientRect().top;
  if (R.mode === 'pad') {
    const t = $('#target'); if (!t) return;
    const top = $('.speed').getBoundingClientRect().bottom + 20;
    const bottom = ufoTop - 20;
    const areaW = R.land ? W - $('#pad').offsetWidth - W * 0.08 : W;
    const size = Math.max(140, Math.min(300, areaW * 0.55, (bottom - top) * 1.2));
    t.style.width = `${size}px`; t.style.height = `${size * 0.75}px`;
    t.style.left = `${areaW / 2 - size / 2}px`;
    t.style.top = `${top + (bottom - top) / 2 - size * 0.375}px`;
    t.querySelector('.n').style.fontSize = `${Math.round(size * 0.16)}px`;
    return;
  }
  let top = $('#q').getBoundingClientRect().bottom + 16;
  if (R.mode === 'boss') top = Math.max(top, $('#boss').getBoundingClientRect().bottom + 10);
  const bottom = ufoTop - 16;
  const rocks = $$('.rock', field);
  let size = Math.max(96, Math.min(180, W / 4.6, (bottom - top) / 2.1));
  const rowH = (bottom - top) / 2;
  const cells = [[0.27, 0], [0.73, 0], [0.3, 1], [0.7, 1]];
  rocks.forEach((r, k) => {
    const [cx, row] = cells[k];
    const x = cx * W - size / 2 + rand(-16, 16);
    const y = top + row * rowH + (rowH - size * 0.75) / 2 + rand(-8, 8);
    Object.assign(r.style, { left: `${x}px`, top: `${y}px`, width: `${size}px`, height: `${size * 0.75}px` });
    r.querySelector('.n').style.fontSize = `${Math.round(size * 0.2)}px`;
  });
}

// --- Number pad ---
function press(k) {
  if (!R || R.lock || R.mode !== 'pad') return;
  const [a, b] = R.facts[R.i]; const len = String(a * b).length;
  if (k === 'del') R.typed = R.typed.slice(0, -1);
  else { if (R.typed.length >= len) return; R.typed += k; sfx.key(R.typed.length); }
  $$('.slot').forEach((s, i) => { s.textContent = R.typed[i] || ''; s.classList.toggle('cur', i === R.typed.length); });
  if (R.typed.length === len) { R.lock = true; setTimeout(() => answer(+R.typed, $('#target'), true), 90); }
}
addEventListener('keydown', (e) => {
  if (!R || !$('#round').classList.contains('on')) return;
  if (R.mode === 'pad') {
    if (/^[0-9]$/.test(e.key)) press(e.key);
    else if (e.key === 'Backspace') press('del');
  } else if (/^[1-4]$/.test(e.key) && !R.lock) {
    const r = $$('.rock.tap')[+e.key - 1]; if (r) answer(+r.dataset.v, r);
  }
});

// --- Checking an answer ---
function answer(v, el, fromPad = false) {
  if (!R || (R.lock && !fromPad)) return;
  R.lock = true;
  const [a, b] = R.facts[R.i]; const ans = a * b;
  const ms = performance.now() - R.t0; const ok = v === ans;
  R.log.push({ a, b, ans, ok, ms });
  P.noteFact(a, b, ok, ms);
  $$('.pip')[R.i].classList.add(ok ? 'ok' : 'no');
  $('#paceBar').style.transition = 'none';

  if (ok) {
    R.streak += 1;
    if (R.mode === 'pad') $('#slots').classList.add('good');
    fire(el);
    if (R.mode === 'boss') setTimeout(hitBoss, 420);
    if (R.mode === 'boss') say(pick(CAT.boss));
    else if (R.streak >= 5 && R.streak % 5 === 0) say(pick(CAT.streak));
    else if (ms <= R.pace * 0.6) say(pick(CAT.fast));
    else if (Math.random() < 0.5) say(pick(CAT.right));
    catFace('catHappy');
    setTimeout(() => { R && (R.i += 1); next(); }, 700);
  } else {
    R.streak = 0;
    sfx.miss();
    catFace('catSad');
    say(pick(CAT.wrong), 1800);
    // A missed fact comes back 3 problems later.
    if (R.i + 3 < R.facts.length && !R.again.has(R.i)) { R.facts[R.i + 3] = [a, b]; R.again.add(R.i + 3); }
    if (R.mode === 'pad') {
      const s = $('#slots'); s.classList.add('bad');
      setTimeout(() => { s.className = 'slots'; s.innerHTML = [...String(ans)].map((d) => `<div class="slot" style="color:var(--gold)">${d}</div>`).join(''); }, 450);
    } else {
      el.classList.add('wrong');
      const right = $(`.rock.tap[data-v="${ans}"]`); if (right) right.classList.add('right');
    }
    const rv = document.createElement('div');
    rv.className = 'reveal box'; rv.textContent = `${a} × ${b} = ${ans}`;
    setTimeout(() => $('#round').appendChild(rv), 450);
    setTimeout(() => { rv.remove(); if (R) { R.i += 1; next(); } }, 2300);
  }
}

function fire(el) {
  const root = $('#round');
  const u = $('#ufo').getBoundingClientRect(); const t = el.getBoundingClientRect();
  const x0 = u.left + u.width / 2; const y0 = u.top + 6;
  const x1 = t.left + t.width / 2; const y1 = t.top + t.height / 2;
  const len = Math.hypot(x1 - x0, y1 - y0); const ang = Math.atan2(x1 - x0, y0 - y1);
  const L = document.createElement('div');
  L.className = 'laser';
  Object.assign(L.style, { left: `${x0 - 4}px`, top: `${y0 - len}px`, height: `${len}px`, transform: `rotate(${ang}rad)` });
  root.appendChild(L); setTimeout(() => L.remove(), 300);
  $('#ufo').classList.add('boost'); setTimeout(() => $('#ufo')?.classList.remove('boost'), 200);
  sfx.zap();
  setTimeout(() => {
    sfx.boom(); sfx.coin();
    el.style.visibility = 'hidden';
    root.classList.remove('shake'); void root.offsetWidth; root.classList.add('shake');
    const cols = ['#FFD800', '#FF9F43', '#FFFFFF', '#FF3B3B', R ? R.pl.rock : '#888'];
    for (let i = 0; i < 18; i++) {
      const d = document.createElement('i'); d.className = 'bit';
      const a = Math.random() * Math.PI * 2; const r = 50 + Math.random() * 110;
      const s = [8, 12, 16][i % 3];
      d.style.cssText = `left:${x1}px;top:${y1}px;--s:${s}px;--c:${cols[i % cols.length]};--x:${Math.round(Math.cos(a) * r / 4) * 4}px;--y:${Math.round(Math.sin(a) * r / 4) * 4}px`;
      root.appendChild(d); setTimeout(() => d.remove(), 650);
    }
    const pop = document.createElement('div'); pop.className = 'pop'; pop.textContent = '+10';
    pop.style.left = `${x1 - 20}px`; pop.style.top = `${y1 - 50}px`;
    root.appendChild(pop); setTimeout(() => pop.remove(), 820);
    speed();
  }, 110);
}

function hitBoss() {
  if (!R) return;
  const right = R.log.filter((x) => x.ok).length;
  $('#hp').style.width = `${Math.max(0, 100 - (right / R.facts.length) * 100)}%`;
  const b = $('#boss'); b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit');
  sfx.bossHit();
}

function finish() {
  const log = R.log;
  const right = log.filter((x) => x.ok);
  const avgMs = right.length ? right.reduce((s, x) => s + x.ms, 0) / right.length : 0;
  const summary = { right: right.length, total: log.length, avgMs, log, p: R.p, l: R.l, mode: R.mode };
  const res = P.recordResult(R.p, R.l, summary);
  const wasBoss = R.mode === 'boss';
  R = null;
  if (wasBoss && res.stars >= 2) {
    // Boss blows up before the results.
    const b = $('#boss');
    if (b) { b.classList.add('hit'); sfx.bossHit(); setTimeout(() => { sfx.boom(); b.style.visibility = 'hidden'; speed(); }, 500); }
    setTimeout(() => onDone(summary, res), 1300);
  } else {
    setTimeout(() => onDone(summary, res), 400);
  }
}

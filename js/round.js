// One level. Five tap games (blast, highway, quick-draw, snake cage, hatch the egg)
// and the boss, which is typed on the number pad.

import { PLANETS, LEVELS, gameFor } from './data.js';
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
  start: ['Let\'s go!', 'You got this!', 'Meow! Ready?'],
  right: ['Nice!', 'Purr-fect!', 'Meow-velous!', 'Wow!', 'Yes!'],
  fast: ['So fast!', 'Lightning paws!', 'Speedy!'],
  streak: ['You\'re on fire!', 'Unstoppable!', 'Combo!'],
  wrong: ['Oops! Remember this one.', 'Almost!', 'Shake it off!', 'You\'ll get it!'],
  boss: ['Take that!', 'The boss is wobbling!', 'Hit it again!'],
};
const HELLO = {
  blast: 'Zap the right rock!',
  lanes: 'Tap a lane! Drive through the right sign.',
  draw: 'Wait for DRAW, then shoot the right robot!',
  cage: 'Drag the snake into the right cage!',
  egg: 'Tap the egg with the right answer!',
  pad: 'Type to zap the boss!',
};
const UFO_GAMES = new Set(['blast', 'lanes', 'pad']);

export function startRound(p, l) {
  const pl = PLANETS[p];
  const lv = LEVELS[l];
  const rec = P.level(p, l);
  const mode = gameFor(p, l);
  R = {
    p, l, pl, lv, mode, boss: lv.id === 'boss',
    facts: buildFacts(p, l),
    pace: P.paceFor(p, l),
    i: 0, log: [], again: new Set(), lock: true, typed: '', streak: 0, t0: 0, gen: 0,
  };
  paint(pl);
  const root = $('#round');
  root.dataset.mode = mode;
  root.innerHTML = `
    ${hillsSVG(pl)}
    <div class="hud">
      <button class="x box" id="quit" aria-label="Back to map">✕</button>
      <div class="where">${pl.name.toUpperCase()}<br><span style="color:var(--accent)">${lv.name.toUpperCase()}</span></div>
      <div class="pips">${R.facts.map(() => '<span class="pip"></span>').join('')}</div>
    </div>
    <div class="speed"><span>SPEED</span><span class="bar"><i id="paceBar"></i></span>${rec.boost ? `<span class="boost">⚡+${rec.boost}s</span>` : ''}</div>
    <div class="question box p" id="q"></div>
    ${R.boss ? `<div class="bossbox" id="boss"><span class="bname">${pl.boss.toUpperCase()}</span>${img(bossSprite(pl), 9, bossPal(pl), '', pl.boss)}<span class="hp"><i id="hp" style="width:100%"></i></span></div>` : ''}
    <div class="field" id="field"></div>
    ${mode === 'pad' ? `<div class="padwrap" id="pad"><div class="slots" id="slots"></div><div class="keys">
      ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button class="k" data-k="${n}">${n}</button>`).join('')}
      <button class="k zero" data-k="0">0</button><button class="k del" data-k="del" aria-label="Delete">◀</button></div></div>` : ''}
    <div class="ufo" id="ufo" ${UFO_GAMES.has(mode) ? '' : 'hidden'}>${img('ufo', 5, {}, '', 'Your purple UFO')}</div>
    <div class="buddy" id="buddy"><span id="cat">${img('cat', 6, {}, '', 'Cat buddy')}</span><div class="say box" id="say" aria-live="polite"></div></div>`;
  show('round');
  layout();

  $('#quit').onclick = () => { sfx.tap(); R = null; onQuit(); };
  if (mode === 'pad') {
    $('#pad').addEventListener('pointerdown', (e) => {
      const b = e.target.closest('.k'); if (!b) return;
      e.preventDefault(); b.classList.add('hit'); setTimeout(() => b.classList.remove('hit'), 110);
      press(b.dataset.k);
    });
  }
  GAME[mode].bind?.($('#field'));

  if (rec.boost) say(`⚡ Time boost! +${rec.boost}s on this level.`, 2600);
  else say(HELLO[mode], 2200);
  setTimeout(next, 500);
}

// --- Layout: where the open play space is, for this screen size ---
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
      R.areaW = W - pad.offsetWidth - W * 0.08;
      ufo.style.left = `${R.areaW / 2}px`;
    } else {
      pad.style.cssText = 'left:50%;bottom:calc(var(--safe-b) + 28px);transform:translateX(-50%)';
      R.areaW = W;
      ufo.style.bottom = `${pad.offsetHeight + 46}px`;
      buddy.style.cssText = 'left:auto;right:20px;bottom:auto;top:calc(var(--safe-t) + 200px);flex-direction:row-reverse';
    }
    const q = $('#q');
    q.style.left = `${R.areaW / 2}px`;
    const boss = $('#boss');
    const top = q.getBoundingClientRect().bottom + 16;
    const bottom = ufo.getBoundingClientRect().top - 16;
    boss.style.left = `${R.areaW / 2 - boss.offsetWidth / 2}px`;
    boss.style.right = 'auto';
    boss.style.top = `${Math.max(top, top + (bottom - top - boss.offsetHeight) / 2)}px`;
  }
}
// The open area between the question and the bottom of the screen.
function zone() {
  const W = innerWidth; const H = innerHeight;
  const top = $('#q').getBoundingClientRect().bottom + 16;
  const ufoShown = !$('#ufo').hidden;
  const bottom = ufoShown ? $('#ufo').getBoundingClientRect().top - 16 : H - 130;
  return { W, H, top, bottom, h: bottom - top };
}
addEventListener('resize', () => { if (R && !R.lock) { layout(); GAME[R.mode].place?.(); } });

function say(text, ms = 1400) {
  const s = $('#say'); if (!s) return;
  s.textContent = text; s.classList.add('on');
  clearTimeout(say.t); say.t = setTimeout(() => s.classList.remove('on'), ms);
}
function catFace(name) {
  const c = $('#cat'); if (!c) return;
  c.innerHTML = img(name, 6, {}, '', 'Cat buddy');
  clearTimeout(catFace.t); catFace.t = setTimeout(() => { const c2 = $('#cat'); if (c2) c2.innerHTML = img('cat', 6, {}, '', 'Cat buddy'); }, 1300);
}
function ready() { if (!R) return; R.lock = false; R.t0 = performance.now(); startPace(); }
function startPace() {
  const bar = $('#paceBar');
  bar.style.transition = 'none'; bar.style.transform = 'scaleX(1)'; void bar.offsetWidth;
  bar.style.transition = `transform ${R.pace}ms steps(${Math.round(R.pace / 250)})`; bar.style.transform = 'scaleX(0)';
}

function next() {
  if (!R) return;
  if (R.i >= R.facts.length) return finish();
  R.lock = true; R.typed = ''; R.gen += 1;
  const [a, b] = R.facts[R.i];
  $$('.pip').forEach((el, i) => el.classList.toggle('now', i === R.i));
  $('#field').innerHTML = '';
  $('#q').textContent = `${a} × ${b}`;
  const bar = $('#paceBar'); bar.style.transition = 'none'; bar.style.transform = 'scaleX(1)';
  if (R.again.has(R.i)) say('Back again!', 1200);
  GAME[R.mode].setup(a, b, R.gen);
}

// ======================= The games =======================
// Each game: setup(a, b) builds the targets and calls ready() when he can answer;
// right(el) and wrong(el, ans) show what happened; place() lays out again.

const optionsFor = (a, b, n) => shuffle([a * b, ...distractors(a, b).slice(0, n - 1)]);

const GAME = {
  // --- Blast the asteroid ---
  blast: {
    setup(a, b) {
      $('#field').innerHTML = optionsFor(a, b, 4).map((v, k) => `<button class="rock tap enter" data-v="${v}" style="animation-delay:${k * 50}ms" aria-label="${v}">
        <div class="bob" style="--d:${(1.4 + Math.random()).toFixed(1)}s;--dl:-${(Math.random() * 2).toFixed(1)}s">${img('rock', 1, rockPal(R.pl))}</div><span class="n">${v}</span></button>`).join('');
      this.place();
      setTimeout(ready, 350);
    },
    bind(field) {
      field.addEventListener('pointerdown', (e) => {
        const r = e.target.closest('.rock.tap'); if (!r || !R || R.lock) return;
        e.preventDefault(); answer(+r.dataset.v, r);
      });
    },
    place() {
      const { W, top, h } = zone();
      const size = Math.max(96, Math.min(180, W / 4.6, h / 2.1));
      const rowH = h / 2;
      const cells = [[0.27, 0], [0.73, 0], [0.3, 1], [0.7, 1]];
      $$('#field .rock').forEach((r, k) => {
        const [cx, row] = cells[k];
        Object.assign(r.style, {
          left: `${cx * W - size / 2 + rand(-16, 16)}px`, top: `${top + row * rowH + (rowH - size * 0.75) / 2 + rand(-8, 8)}px`,
          width: `${size}px`, height: `${size * 0.75}px`,
        });
        r.querySelector('.n').style.fontSize = `${Math.round(size * 0.2)}px`;
      });
    },
    right(el) { laser(el); setTimeout(() => burst(el), 110); },
    wrong(el, ans) {
      el.classList.add('wrong');
      $(`.rock.tap[data-v="${ans}"]`)?.classList.add('right');
    },
  },

  // --- Highway lanes: tap a lane, drive through the sign with the right answer ---
  lanes: {
    setup(a, b, gen) {
      const opts = optionsFor(a, b, 3);
      $('#field').innerHTML = `<div class="road" id="road">${[0, 1, 2].map((i) => `<button class="lane" data-i="${i}" aria-label="Lane ${i + 1}"></button>`).join('')}</div>
        ${opts.map((v, i) => `<div class="gate box p" data-v="${v}" data-i="${i}">${v}</div>`).join('')}`;
      R.lane = 1;
      this.place(true);
      ready(); // he can pick a lane while the signs are still rolling in
      requestAnimationFrame(() => requestAnimationFrame(() => {
        if (!R || R.gen !== gen || R.lock) return;
        $$('.gate').forEach((g) => { g.style.transition = 'top .6s steps(6)'; g.style.top = `${R.gateStop}px`; });
      }));
    },
    bind(field) {
      field.addEventListener('pointerdown', (e) => {
        const lane = e.target.closest('.lane, .gate'); if (!lane || !R || R.lock) return;
        e.preventDefault();
        const i = +lane.dataset.i;
        R.lock = true;
        R.lane = i; this.moveUfo();
        sfx.tap();
        const gate = $(`.gate[data-i="${i}"]`);
        const ufoY = $('#ufo').getBoundingClientRect().top;
        setTimeout(() => {
          $$('.gate').forEach((g) => { g.style.transition = 'top .25s steps(4)'; g.style.top = `${ufoY - g.offsetHeight / 2}px`; });
          setTimeout(() => answer(+gate.dataset.v, gate, true), 260);
        }, 130);
      });
    },
    place(initial) {
      const { W, top, bottom } = zone();
      const rw = Math.min(W * 0.8, 640);
      const left = (W - rw) / 2;
      const road = $('#road'); if (!road) return;
      Object.assign(road.style, { left: `${left}px`, width: `${rw}px`, top: `${top}px` });
      R.laneX = [0, 1, 2].map((i) => left + rw * (i * 2 + 1) / 6);
      R.gateStop = top + (bottom - top) * 0.25;
      $$('.gate').forEach((g) => {
        const gw = Math.min(150, rw / 3 - 20);
        g.style.width = `${gw}px`;
        g.style.left = `${R.laneX[+g.dataset.i] - gw / 2}px`;
        if (initial) g.style.top = `${top - 90}px`;
      });
      this.moveUfo();
    },
    moveUfo() { const u = $('#ufo'); if (R && R.laneX) u.style.left = `${R.laneX[R.lane]}px`; },
    right(el) { burst(el); },
    wrong(el, ans) {
      el.classList.add('bad');
      $(`.gate[data-v="${ans}"]`)?.classList.add('good');
      const u = $('#ufo'); u.classList.add('spin'); setTimeout(() => u.classList.remove('spin'), 600);
    },
  },

  // --- Quick-draw: wait for DRAW!, then shoot the robot cowboy with the right answer ---
  draw: {
    setup(a, b, gen) {
      const opts = optionsFor(a, b, 3);
      $('#field').innerHTML = `${img('cactus', 7, { G: '#3DDC84' }, 'cactus c1')}${img('cactus', 5, { G: '#2FB36B' }, 'cactus c2')}
        ${opts.map((v, i) => `<button class="duel" data-v="${v}" data-i="${i}" aria-label="${v}">
          <span class="robo">${img('robo', 6, { G: '#B7BDD0' })}</span><span class="crate box p">?</span></button>`).join('')}
        <div class="drawcall p" id="drawcall">READY…</div>`;
      this.place();
      const wait = 600 + Math.random() * 700;
      setTimeout(() => {
        if (!R || R.gen !== gen) return;
        $('#drawcall').textContent = 'DRAW!'; $('#drawcall').classList.add('go');
        sfx.draw();
        $$('.duel').forEach((d) => { d.classList.add('up'); d.querySelector('.crate').textContent = d.dataset.v; });
        ready();
        setTimeout(() => $('#drawcall')?.classList.add('gone'), 500);
      }, wait);
    },
    bind(field) {
      field.addEventListener('pointerdown', (e) => {
        const d = e.target.closest('.duel.up'); if (!d || !R || R.lock) return;
        e.preventDefault(); answer(+d.dataset.v, d);
      });
    },
    place() {
      const { W, top, h } = zone();
      const cells = [0.2, 0.5, 0.8];
      $$('.duel').forEach((d, i) => {
        d.style.left = `${cells[i] * W - 60}px`;
        d.style.top = `${top + h * 0.5 - 100 + (i === 1 ? -h * 0.12 : 0)}px`;
      });
      const c1 = $('.cactus.c1'); if (c1) Object.assign(c1.style, { left: `${W * 0.04}px`, top: `${top + h * 0.45}px` });
      const c2 = $('.cactus.c2'); if (c2) Object.assign(c2.style, { left: `${W * 0.9}px`, top: `${top + h * 0.25}px` });
      const dc = $('#drawcall'); if (dc) dc.style.top = `${top + 10}px`;
    },
    right(el) {
      sfx.bang(); flash(el);
      setTimeout(() => el.classList.add('down'), 80);
      shake();
    },
    wrong(el, ans) {
      el.classList.add('dodge');
      $(`.duel[data-v="${ans}"]`)?.classList.add('right');
    },
  },

  // --- Snake cage: drag the snake (or tap a cage) to put it in the right cage ---
  cage: {
    setup(a, b) {
      const opts = optionsFor(a, b, 3);
      $('#field').innerHTML = `${opts.map((v, i) => `<button class="cage" data-v="${v}" data-i="${i}" aria-label="Cage ${v}"><span class="tag box p">${v}</span><span class="bars"></span></button>`).join('')}
        <div class="snake" id="snake">${img('snake', 6, { S: R.pl.accent === '#3DDC84' ? '#FFD800' : '#3DDC84' }, '', 'snake')}</div>
        <div class="basket"></div>`;
      this.place();
      setTimeout(ready, 250);
    },
    bind(field) {
      let drag = null;
      field.addEventListener('pointerdown', (e) => {
        if (!R || R.lock) return;
        const s = e.target.closest('#snake');
        if (s) {
          e.preventDefault();
          const r = s.getBoundingClientRect();
          drag = { dx: e.clientX - r.left, dy: e.clientY - r.top, id: e.pointerId };
          s.classList.add('held'); s.setPointerCapture?.(e.pointerId);
          return;
        }
        const c = e.target.closest('.cage');
        if (c) { e.preventDefault(); this.slither(c); }
      });
      field.addEventListener('pointermove', (e) => {
        if (!drag || e.pointerId !== drag.id) return;
        const s = $('#snake'); if (!s) return;
        s.style.transition = 'none';
        s.style.left = `${e.clientX - drag.dx}px`; s.style.top = `${e.clientY - drag.dy}px`;
        $$('.cage').forEach((c) => c.classList.toggle('over', inside(e, c)));
      });
      const end = (e) => {
        if (!drag || e.pointerId !== drag.id) return;
        drag = null;
        const s = $('#snake'); if (!s) return;
        s.classList.remove('held');
        const c = $$('.cage').find((cg) => inside(e, cg));
        $$('.cage').forEach((cg) => cg.classList.remove('over'));
        if (c && R && !R.lock) this.slither(c);
        else { s.style.transition = 'left .2s steps(3), top .2s steps(3)'; this.home(); }
      };
      field.addEventListener('pointerup', end);
      field.addEventListener('pointercancel', end);
    },
    slither(c) {
      R.lock = true;
      const s = $('#snake'); const r = c.getBoundingClientRect();
      s.style.transition = 'left .25s steps(4), top .25s steps(4)';
      s.style.left = `${r.left + r.width / 2 - s.offsetWidth / 2}px`;
      s.style.top = `${r.top + r.height / 2 - s.offsetHeight / 2}px`;
      sfx.tap();
      setTimeout(() => answer(+c.dataset.v, c, true), 270);
    },
    home() {
      const s = $('#snake'); const { W, bottom } = zone();
      s.style.left = `${W / 2 - s.offsetWidth / 2}px`;
      s.style.top = `${bottom - s.offsetHeight - 10}px`;
    },
    place() {
      const { W, top, h } = zone();
      const cw = Math.min(170, W / 4.2);
      $$('.cage').forEach((c, i) => {
        Object.assign(c.style, { width: `${cw}px`, height: `${cw * 0.9}px`, left: `${[0.2, 0.5, 0.8][i] * W - cw / 2}px`, top: `${top + h * 0.08}px` });
      });
      const bk = $('.basket'); const { bottom } = zone();
      if (bk) Object.assign(bk.style, { left: `${W / 2 - 90}px`, top: `${bottom - 30}px` });
      this.home();
    },
    right(el) {
      const s = $('#snake'); s.classList.add('caged');
      el.classList.add('locked'); sfx.coin(); sparkle(el);
    },
    wrong(el, ans) {
      el.classList.add('rattle');
      $(`.cage[data-v="${ans}"]`)?.classList.add('right');
      const s = $('#snake'); s.style.transition = 'left .3s steps(4), top .3s steps(4)'; setTimeout(() => this.home(), 150);
    },
  },

  // --- Hatch the egg: tap the egg with the right answer ---
  egg: {
    setup(a, b) {
      const opts = optionsFor(a, b, 4);
      $('#field').innerHTML = `<div class="nest"></div>${opts.map((v, i) => `<button class="egg enter" data-v="${v}" style="animation-delay:${i * 60}ms" aria-label="${v}">
        <span class="shell">${img('egg', 1, { S: R.pl.accent })}</span><span class="n p">${v}</span></button>`).join('')}`;
      this.place();
      setTimeout(ready, 350);
    },
    bind(field) {
      field.addEventListener('pointerdown', (e) => {
        const g = e.target.closest('.egg'); if (!g || !R || R.lock) return;
        e.preventDefault(); answer(+g.dataset.v, g);
      });
    },
    place() {
      const { W, top, h } = zone();
      const ew = Math.max(90, Math.min(150, W / 6, h / 2.4));
      const y = top + h * 0.5 - ew * 0.6;
      $$('.egg').forEach((g, i) => {
        Object.assign(g.style, { width: `${ew}px`, height: `${ew * 1.2}px`, left: `${[0.17, 0.39, 0.61, 0.83][i] * W - ew / 2}px`, top: `${y + (i % 2 ? -14 : 8)}px` });
        g.querySelector('.n').style.fontSize = `${Math.round(ew * 0.2)}px`;
      });
      const n = $('.nest'); if (n) Object.assign(n.style, { left: `${W * 0.08}px`, width: `${W * 0.84}px`, top: `${y + ew * 1.1}px` });
    },
    right(el) {
      el.querySelector('.shell').innerHTML = img('hatched', 1, { G: '#3DDC84', S: R.pl.accent });
      el.classList.add('hatch'); sfx.hatch(); sparkle(el);
    },
    wrong(el, ans) {
      el.classList.add('wobble');
      $(`.egg[data-v="${ans}"]`)?.classList.add('right');
    },
  },

  // --- Boss: type the answer on the number pad ---
  pad: {
    setup(a, b) {
      $('#slots').innerHTML = [...String(a * b)].map((_, i) => `<div class="slot ${i ? '' : 'cur'}"></div>`).join('');
      $('#slots').className = 'slots';
      ready();
    },
    right() { laser($('#boss img')); setTimeout(hitBoss, 120); $('#slots').classList.add('good'); },
    wrong(el, ans) {
      const s = $('#slots'); s.classList.add('bad');
      setTimeout(() => { s.className = 'slots'; s.innerHTML = [...String(ans)].map((d) => `<div class="slot" style="color:var(--gold)">${d}</div>`).join(''); }, 450);
    },
  },
};

const inside = (e, el) => { const r = el.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; };

// --- Number pad ---
function press(k) {
  if (!R || R.lock || R.mode !== 'pad') return;
  const [a, b] = R.facts[R.i]; const len = String(a * b).length;
  if (k === 'del') R.typed = R.typed.slice(0, -1);
  else { if (R.typed.length >= len) return; R.typed += k; sfx.key(R.typed.length); }
  $$('.slot').forEach((s, i) => { s.textContent = R.typed[i] || ''; s.classList.toggle('cur', i === R.typed.length); });
  if (R.typed.length === len) { R.lock = true; setTimeout(() => answer(+R.typed, null, true), 90); }
}
addEventListener('keydown', (e) => {
  if (!R || !$('#round').classList.contains('on')) return;
  if (R.mode === 'pad') {
    if (/^[0-9]$/.test(e.key)) press(e.key);
    else if (e.key === 'Backspace') press('del');
  }
});

// --- Checking an answer ---
function answer(v, el, already = false) {
  if (!R || (R.lock && !already)) return;
  R.lock = true;
  const [a, b] = R.facts[R.i]; const ans = a * b;
  const ms = performance.now() - R.t0; const ok = v === ans;
  R.log.push({ a, b, ans, ok, ms });
  P.noteFact(a, b, ok, ms);
  $$('.pip')[R.i].classList.add(ok ? 'ok' : 'no');
  $('#paceBar').style.transition = 'none';
  const game = GAME[R.mode];

  if (ok) {
    R.streak += 1;
    game.right(el);
    if (R.boss) say(pick(CAT.boss));
    else if (R.streak >= 5 && R.streak % 5 === 0) say(pick(CAT.streak));
    else if (ms <= R.pace * 0.6) say(pick(CAT.fast));
    else if (Math.random() < 0.5) say(pick(CAT.right));
    catFace('catHappy');
    setTimeout(() => { if (R) { R.i += 1; next(); } }, 800);
  } else {
    R.streak = 0;
    sfx.miss(); catFace('catSad'); say(pick(CAT.wrong), 1800);
    game.wrong(el, ans);
    // A missed fact comes back 3 problems later.
    if (R.i + 3 < R.facts.length && !R.again.has(R.i)) { R.facts[R.i + 3] = [a, b]; R.again.add(R.i + 3); }
    const rv = document.createElement('div');
    rv.className = 'reveal box'; rv.textContent = `${a} × ${b} = ${ans}`;
    setTimeout(() => $('#round').appendChild(rv), 450);
    setTimeout(() => { rv.remove(); if (R) { R.i += 1; next(); } }, 2400);
  }
}

// --- Effects ---
function shake() { const root = $('#round'); root.classList.remove('shake'); void root.offsetWidth; root.classList.add('shake'); }
function center(el) { const t = el.getBoundingClientRect(); return [t.left + t.width / 2, t.top + t.height / 2]; }

function laser(el) {
  const root = $('#round');
  const u = $('#ufo').getBoundingClientRect();
  const x0 = u.left + u.width / 2; const y0 = u.top + 6;
  const [x1, y1] = center(el);
  const len = Math.hypot(x1 - x0, y1 - y0); const ang = Math.atan2(x1 - x0, y0 - y1);
  const L = document.createElement('div');
  L.className = 'laser';
  Object.assign(L.style, { left: `${x0 - 4}px`, top: `${y0 - len}px`, height: `${len}px`, transform: `rotate(${ang}rad)` });
  root.appendChild(L); setTimeout(() => L.remove(), 300);
  $('#ufo').classList.add('boost'); setTimeout(() => $('#ufo')?.classList.remove('boost'), 200);
  sfx.zap();
}

function particles(x, y, cols, n = 18, reach = 110) {
  const root = $('#round');
  for (let i = 0; i < n; i++) {
    const d = document.createElement('i'); d.className = 'bit';
    const a = Math.random() * Math.PI * 2; const r = 40 + Math.random() * reach;
    d.style.cssText = `left:${x}px;top:${y}px;--s:${[8, 12, 16][i % 3]}px;--c:${cols[i % cols.length]};--x:${Math.round(Math.cos(a) * r / 4) * 4}px;--y:${Math.round(Math.sin(a) * r / 4) * 4}px`;
    root.appendChild(d); setTimeout(() => d.remove(), 650);
  }
}
function popText(x, y, text) {
  const pop = document.createElement('div'); pop.className = 'pop'; pop.textContent = text;
  pop.style.left = `${x - 20}px`; pop.style.top = `${y - 50}px`;
  $('#round').appendChild(pop); setTimeout(() => pop.remove(), 820);
}
function burst(el) {
  const [x, y] = center(el);
  sfx.boom(); sfx.coin();
  el.style.visibility = 'hidden';
  shake();
  particles(x, y, ['#FFD800', '#FF9F43', '#FFFFFF', '#FF3B3B', R ? R.pl.rock : '#888']);
  popText(x, y, '+10'); speed();
}
function flash(el) {
  const [x, y] = center(el);
  particles(x, y - 40, ['#FFD800', '#FFFFFF', '#FF9F43'], 12, 70);
  popText(x, y - 80, 'BANG!');
}
function sparkle(el) {
  const [x, y] = center(el);
  particles(x, y, ['#FFD800', '#FFFFFF', R ? R.pl.accent : '#fff'], 14, 90);
  popText(x, y - 40, '+10');
}

function hitBoss() {
  if (!R) return;
  const right = R.log.filter((x) => x.ok).length;
  $('#hp').style.width = `${Math.max(0, 100 - (right / R.facts.length) * 100)}%`;
  const b = $('#boss'); b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit');
  sfx.bossHit(); shake();
}

function finish() {
  const log = R.log;
  const right = log.filter((x) => x.ok);
  const avgMs = right.length ? right.reduce((s, x) => s + x.ms, 0) / right.length : 0;
  const summary = { right: right.length, total: log.length, avgMs, log, p: R.p, l: R.l, mode: R.mode };
  const res = P.recordResult(R.p, R.l, summary);
  const wasBoss = R.boss;
  R = null;
  if (wasBoss && res.stars >= 2) {
    const b = $('#boss');
    if (b) { b.classList.add('hit'); sfx.bossHit(); setTimeout(() => { sfx.boom(); b.style.visibility = 'hidden'; speed(); }, 500); }
    setTimeout(() => onDone(summary, res), 1300);
  } else {
    setTimeout(() => onDone(summary, res), 400);
  }
}

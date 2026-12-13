// Pop-up cards: rank up, new sticker, new planet, sticker sheet, grown-ups settings.

import { PLANETS, RANKS } from './data.js';
import * as P from './progress.js';
import { img, planetImg } from './sprites.js';
import { $, starImg, speed } from './ui.js';
import { sfx, setSoundEnabled } from './sound.js';

const overlay = () => $('#overlay');

// Shows a card and resolves when it is closed.
function card(html, button = 'OK!') {
  return new Promise((resolve) => {
    const o = overlay();
    o.innerHTML = `<div class="card box" role="dialog" aria-modal="true">${html}<button class="btn main" id="ovOk">${button}</button></div>`;
    o.hidden = false;
    const ok = $('#ovOk');
    ok.focus();
    ok.onclick = () => { sfx.tap(); o.hidden = true; o.innerHTML = ''; resolve(); };
  });
}

// He earned a new rank: he picks RANK UP! or Not yet. Resolves true if he ranked up.
export function rankEarned(rank) {
  const i = RANKS.indexOf(rank);
  sfx.unlock(); speed();
  const stars = [0, 1, 2].map(() => starImg(i, 6)).join('');
  return new Promise((resolve) => {
    const o = overlay();
    o.innerHTML = `<div class="card box" role="dialog" aria-modal="true">
      <h2>YOU EARNED</h2>
      <h2 style="font-size:clamp(22px,5vw,36px)">${rank.name.toUpperCase()}!</h2>
      <div class="row">${img('ufo', 6)}${img('catHappy', 6)}</div>
      <div class="row">${stars}</div>
      <p>${rank.name}: ${rank.choices} choices, ${rank.pace / 1000}-second speed goal, new star color.</p>
      <div class="btns"><button class="btn main" id="rkUp">RANK UP!</button><button class="btn" id="rkWait">NOT YET</button></div>
      <p style="font-size:22px;color:#BDBDBD">Not ready? You can rank up any time from the map.</p>
    </div>`;
    o.hidden = false;
    $('#rkUp').focus();
    $('#rkUp').onclick = () => {
      P.acceptRank(); sfx.fanfare(); speed();
      o.hidden = true; o.innerHTML = '';
      resolve(true);
    };
    $('#rkWait').onclick = () => { sfx.tap(); o.hidden = true; o.innerHTML = ''; resolve(false); };
  });
}

export function stickerEarned(pl) {
  sfx.unlock();
  return card(`
    <h2>NEW STICKER!</h2>
    ${planetImg(pl, 9)}
    <p>You cleared <b>${pl.name}</b>.</p>`, 'COLLECT');
}

export function newPlanet(pl) {
  sfx.unlock(); speed();
  return card(`
    <h2>NEW PLANET!</h2>
    <div class="row">${img('ufo', 5)}${planetImg(pl, 7)}</div>
    <p>Next stop: <b>${pl.name}</b>, the ×${pl.n} table.</p>`, 'FLY THERE');
}

export function openStickers() {
  const st = P.get();
  const list = PLANETS.map((pl) => {
    const got = !!st.stickers[pl.id];
    return `<div class="${got ? '' : 'no'}">${planetImg(pl, 5)}<span>${got ? pl.name : '???'}</span></div>`;
  }).join('');
  return card(`<h2>STICKERS</h2><p>Beat a planet's boss with 3 stars to earn its sticker.</p><div class="stickers">${list}</div>`, 'CLOSE');
}

// Grown-ups settings. Opened by pressing and holding the gear on the map.
export function openGrownups(onChange) {
  const o = overlay();
  const draw = () => {
    const st = P.get();
    o.innerHTML = `<div class="card box" role="dialog" aria-modal="true">
      <h2>GROWN-UPS</h2>
      <div class="gw">
        <div><h3>SOUND</h3><div class="opts">
          <button class="opt ${st.settings.sound ? 'on' : ''}" data-sound="1">On</button>
          <button class="opt ${st.settings.sound ? '' : 'on'}" data-sound="0">Off</button></div></div>
        <div><h3>RANK</h3><div class="opts">${RANKS.map((r, i) => `<button class="opt ${st.rank === i ? 'on' : ''}" data-rank="${i}">${r.name}</button>`).join('')}</div>
          <small>He earns the next rank with 3 stars on 5 levels in a row, then chooses whether to take it.</small></div>
        <div><h3>OPEN EVERY PLANET</h3><div class="opts">
          <button class="opt ${st.unlockAll ? 'on' : ''}" data-all="1">Yes</button>
          <button class="opt ${st.unlockAll ? '' : 'on'}" data-all="0">No</button></div>
          <small>For trying things out. Stars still count.</small></div>
        <div><h3>RESET ALL PROGRESS</h3>
          <div class="opts"><input id="resetWord" placeholder="type RESET" autocomplete="off" autocapitalize="characters" aria-label="Type RESET to confirm"><button class="opt" id="resetBtn">Reset</button></div>
          <small>Erases every star, sticker and rank on this iPad.</small></div>
      </div>
      <button class="btn main" id="gwClose">DONE</button></div>`;
    o.hidden = false;
  };
  draw();
  o.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.sound) { P.setSound(b.dataset.sound === '1'); setSoundEnabled(b.dataset.sound === '1'); draw(); }
    else if (b.dataset.rank) { P.setRank(+b.dataset.rank); draw(); }
    else if (b.dataset.all) { P.setUnlockAll(b.dataset.all === '1'); draw(); }
    else if (b.id === 'resetBtn') {
      if ($('#resetWord').value.trim().toUpperCase() === 'RESET') { P.resetAll(); setSoundEnabled(true); draw(); }
      else { $('#resetWord').focus(); }
    } else if (b.id === 'gwClose') { o.hidden = true; o.innerHTML = ''; o.onclick = null; onChange(); }
  };
}

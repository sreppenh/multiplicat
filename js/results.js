// After a level: stars, what each star needed, facts to practice, then any rank up or new planet.

import { PLANETS, LEVELS, RANKS, PROMOTE_STREAK } from './data.js';
import * as P from './progress.js';
import { img } from './sprites.js';
import { $, show, starImg } from './ui.js';
import { sfx } from './sound.js';
import { rankEarned, stickerEarned, newPlanet } from './overlays.js';

let go = { map: () => {}, play: () => {} };
export const setResultHandlers = (h) => { go = h; };

const TITLES = ['', 'Level done!', 'Great job!', 'Perfect run!'];

export async function showResults(sum, res) {
  const { p, l } = sum;
  const pl = PLANETS[p]; const lv = LEVELS[l];
  const st = P.get();
  const rank = RANKS[st.rank];
  const n = res.stars;
  const need = Math.ceil(rank.accuracy * sum.total - 1e-9);
  const avg = sum.right ? (sum.avgMs / 1000).toFixed(1) : '–';

  const missed = [...new Map(sum.log.filter((x) => !x.ok).map((x) => [P.factKey(x.a, x.b), x])).values()];
  const nextOpen = l + 1 < LEVELS.length ? P.isUnlocked(p, l + 1) : (p + 1 < PLANETS.length && P.planetOpen(p + 1));
  const nextSpot = l + 1 < LEVELS.length ? { p, l: l + 1 } : { p: p + 1, l: 0 };
  const isBoss = lv.id === 'boss';

  let hint = '';
  if (!P.planetOpen(p)) hint = `Practice round! Reach ${pl.name} to open its other levels.`;
  else if (res.boosted) hint = `⚡ Time boost! You get ${res.boost} extra second${res.boost > 1 ? 's' : ''} on this level now.`;
  else if (isBoss && n < 3) hint = 'Get 3 stars on the boss to fly to the next planet!';
  else if (!nextOpen && n < 2) hint = 'Get 2 stars to open the next level.';
  else if (st.streak > 0 && st.rank < 3 && !P.readyRank()) hint = `3-star streak: ${st.streak} of ${PROMOTE_STREAK} for a rank up!`;

  $('#results').innerHTML = `<div class="res">
    <h2>${isBoss && n >= 2 ? `${pl.boss.toUpperCase()} DEFEATED!` : TITLES[n].toUpperCase()}</h2>
    <div class="bigstars">${[0, 1, 2].map((i) => `<span class="s ${i < n ? '' : 'off'}">${starImg(st.rank, i === 1 ? 11 : 9, true)}</span>`).join('')}</div>
    <div class="rules box">
      <div class="got"><b>1</b>Finish the level</div>
      <div class="${n >= 2 ? 'got' : ''}"><b>2</b>Get ${need} of ${sum.total} right&nbsp;<span style="color:#8A8A8A">(you got ${sum.right})</span></div>
      <div class="${n >= 3 ? 'got' : ''}"><b>3</b>…and average under ${res.pace / 1000}s&nbsp;<span style="color:#8A8A8A">(${avg}s)</span></div>
    </div>
    ${missed.length ? `<div class="missed">${missed.map((x) => `<span>${x.a} × ${x.b} = ${x.ans}</span>`).join('')}</div>` : ''}
    ${hint ? `<div class="note">${hint}</div>` : ''}
    <div style="display:flex;align-items:flex-end;gap:12px">${img(n >= 2 ? 'catHappy' : 'cat', 5)}<span style="font-size:22px;color:#BDBDBD">${rank.name} · ${pl.name} · ${lv.name}</span></div>
    <div class="btns">
      ${nextOpen && nextSpot.p < PLANETS.length ? '<button class="btn main" id="rNext">NEXT LEVEL</button>' : ''}
      <button class="btn ${nextOpen ? '' : 'main'}" id="rAgain">PLAY AGAIN</button>
      <button class="btn" id="rMap">MAP</button>
    </div></div>`;
  show('results');

  [...document.querySelectorAll('.bigstars .s')].forEach((s, i) => setTimeout(() => {
    s.classList.add('in'); if (i < n) sfx.star(i);
  }, 250 + i * 330));

  $('#rAgain').onclick = () => { sfx.tap(); go.play(p, l); };
  $('#rMap').onclick = () => { sfx.tap(); go.map(); };
  const nb = $('#rNext'); if (nb) nb.onclick = () => { sfx.tap(); go.play(nextSpot.p, nextSpot.l); };

  // Celebrations, one after another, after the stars land.
  await new Promise((r) => setTimeout(r, 1400));
  if (res.sticker) await stickerEarned(res.sticker);
  if (res.earned) await rankEarned(res.earned);
  if (res.newPlanet) await newPlanet(res.newPlanet);
}

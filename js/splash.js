// The title screen: PLAY jumps to his next level, MAP opens the level map.

import { PLANETS } from './data.js';
import * as P from './progress.js';
import { img } from './sprites.js';
import { $, show, paint, speed } from './ui.js';
import { sfx, unlockAudio } from './sound.js';

export function renderSplash({ play, map }) {
  const here = P.currentSpot();
  const pl = PLANETS[here.p];
  paint(PLANETS[0]);
  const fresh = Object.keys(P.get().levels).length === 0;
  $('#splash').innerHTML = `<div class="splash">
    <h1>MULTIPLICAT</h1>
    <div class="beamscene"><span class="u">${img('ufo', 9, {}, '', 'Purple UFO')}</span><span class="beam"></span><span class="c">${img('catHappy', 8, {}, '', 'Cat buddy')}</span></div>
    <div class="sub">${fresh ? 'Times tables in space!' : `Next stop: ${pl.name}`}</div>
    <div class="btns">
      <button class="btn main" id="sPlay">PLAY</button>
      <button class="btn" id="sMap">MAP</button>
    </div>
  </div>`;
  show('splash');
  $('#sPlay').onclick = () => { unlockAudio(); sfx.unlock(); speed(); play(here.p, here.l); };
  $('#sMap').onclick = () => { unlockAudio(); sfx.tap(); map(); };
}

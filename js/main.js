// Multiplicat: starts the game and moves between the map, a level and the results.

import * as P from './progress.js';
import { setSoundEnabled, unlockAudio } from './sound.js';
import { startSky } from './ui.js';
import { renderMap, setOnPlay, setOnHome } from './map.js';
import { renderSplash } from './splash.js';
import { startRound, setRoundHandlers } from './round.js';
import { showResults, setResultHandlers } from './results.js';

setSoundEnabled(P.get().settings.sound);
startSky();

const play = (p, l) => { unlockAudio(); startRound(p, l); };

setOnPlay(play);
setOnHome(() => renderSplash({ play, map: renderMap }));
setRoundHandlers((summary, res) => showResults(summary, res), renderMap);
setResultHandlers({ map: renderMap, play });

renderSplash({ play, map: renderMap });

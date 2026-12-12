// Pixel art, drawn from little text grids. Each letter is a color from the palette.
// sprite('ufo') returns an image URL; img() wraps it in an <img> tag.

const GRIDS = {
  ufo: `
......CCCC......
.....CWCCCC.....
....CWCCCCCC....
..PPPPPPPPPPPP..
.PPYPPYPPYPPYPP.
PPPPPPPPPPPPPPPP
..pppppppppppp..
....YY....YY....`,
  cat: `
.O........O.
.OO......OO.
.OiOOOOOOiO.
OOOOOOOOOOOO
OOWKOOOOWKOO
OOOOOPPOOOOO
OOOO.OO.OOOO
.OOOOOOOOOO.
..OOOOOOOO..
..OO....OO..`,
  catHappy: `
.O........O.
.OO......OO.
.OiOOOOOOiO.
OOOOOOOOOOOO
OOK.KOOK.KOO
OOOOOPPOOOOO
OOOO.OO.OOOO
.OOOOOOOOOO.
..OOOOOOOO..
..OO....OO..`,
  catSad: `
............
.O........O.
.OOOOOOOOOO.
OOOOOOOOOOOO
OOKKOOOOKKOO
OOOOOPPOOOOO
OOOOOOOOOOOO
.OOO.OO.OOO.
..OOOOOOOO..
..OO....OO..`,
  rock: `
...RRRRRR...
.RRRRRRRRRR.
RRDRRRRRRRRR
RRRRRRRDDRRR
RRRRRRRRRRRR
RDDRRRRRRRRR
RRRRRRRRRDRR
.RRRRRRRRRR.
...RRRRRR...`,
  monster: `
..A..........A..
..AA........AA..
...BBBBBBBBBB...
..BBBBBBBBBBBB..
.BBWWWBBBBWWWBB.
.BBWKWBBBBWKWBB.
.BBBBBBBBBBBBBB.
.BBBBMMMMMMBBBB.
.BBBBMWMMWMBBBB.
..BBBBBBBBBBBB..
..BB.BBBBBB.BB..
.BBB.BB..BB.BBB.`,
  ratbot: `
.....GGGGGG.....
....GBBBBBBG....
....GBrrrrBG....
....GBrKrKBG....
....GBrrPrBG....
....GGGGGGGG....
..GGGGRRRRGGGG..
.GGGGGRRRRGGGGG.
.GG.GGGGGGGG.GG.
.GG.GGGGGGGG.GG.
.YY.GGG..GGG.YY.
....GGG..GGG....
...GGGG..GGGG...`,
  star: `
....Y....
....Y....
...YYY...
YYYYYYYYY
.YYYYYYY.
..YYYYY..
..YY.YY..
.YY...YY.`,
  lock: `
..WWWW..
.W....W.
.W....W.
WWWWWWWW
WWWKKWWW
WWWKKWWW
WWWWWWWW`,
  robo: `
...HHHHHH...
..HHHHHHHH..
HHHHHHHHHHHH
...GGGGGG...
...GRGGRG...
...GGGGGG...
...GKKKKG...
....GGGG....
..GGGGGGGG..
.GG.GGGG.GG.
.GG.GYYG.GG.
.WW.GGGG.WW.
....G..G....
....G..G....
...HH..HH...`,
  cactus: `
...GG...
..GGGG..
G.GGGG..
G.GGGG.G
GGGGGG.G
.GGGGGGG
..GGGG..
..GGGG..
..GGGG..
..GGGG..`,
  egg: `
...EEEE...
..EEEEEE..
.EEESEEEE.
.EEEEEEEE.
EEEEEESEEE
EESEEEEEEE
EEEEEEEEEE
EEEEESEEEE
.EEEEEEEE.
..EEEEEE..`,
  hatched: `
...GGGG...
..GGWKGG..
..GGGGGGG.
..GGGGRRR.
.EGGGGGGE.
EEEGGGGEEE
EE.EGGE.EE
EEEEEEEEEE
.EEEEEEEE.
..EEEEEE..`,
  snake: `
..........SSSS..
.........SSWKS..
...SSS...SSSSSRR
..SSSSS..SSSS..R
.SS...SSSSSS....
SS.....SSSS.....`,
  coin: `
.YYYY.
YYWYYY
YWYYYY
YYYYYY
YYYYYY
.YYYY.`,
  heart: `
.RR.RR.
RRRRRRR
RRRRRRR
.RRRRR.
..RRR..
...R...`,
};

const BASE = {
  C: '#7FE7FF', W: '#FFFFFF', P: '#9B5CFF', p: '#6A35D0', Y: '#FFD800', K: '#000000',
  O: '#FF9F43', i: '#FF7BAC', R: '#8C8FA8', D: '#5A5E7A', G: '#9AA0B5', B: '#7FE7FF',
  r: '#A67B5B', A: '#FFD800', M: '#3A0F12',
  H: '#8B4513', E: '#F4ECD0', S: '#3DDC84',
};

const cache = new Map();

export function sprite(name, pal = {}, scale = 1) {
  const k = name + JSON.stringify(pal) + scale;
  if (cache.has(k)) return cache.get(k);
  const rows = GRIDS[name].trim().split('\n');
  const w = Math.max(...rows.map((r) => r.length));
  const h = rows.length;
  const c = document.createElement('canvas');
  c.width = w * scale; c.height = h * scale;
  const g = c.getContext('2d');
  const colors = { ...BASE, ...pal };
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === '.' || !colors[ch]) return;
    g.fillStyle = colors[ch];
    g.fillRect(x * scale, y * scale, scale, scale);
  }));
  const url = { src: c.toDataURL(), w: w * scale, h: h * scale };
  cache.set(k, url);
  return url;
}

// An <img> for a sprite at a given pixel size per grid cell.
export function img(name, px, pal = {}, cls = '', label = '') {
  const s = sprite(name, pal, 1);
  const alt = label ? `alt="${label}"` : 'alt="" aria-hidden="true"';
  return `<img class="px ${cls}" src="${s.src}" width="${s.w * px}" height="${s.h * px}" ${alt}>`;
}

// A round pixel planet, drawn from the planet's colors, with a feature per theme.
export function planetImg(pl, px, cls = '') {
  const k = 'planet-' + pl.id + px;
  if (!cache.has(k)) {
    const N = 18;
    const c = document.createElement('canvas');
    c.width = N; c.height = N;
    const g = c.getContext('2d');
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const dx = x - 8.5, dy = y - 8.5, d = Math.hypot(dx, dy);
      if (d > 8.6) continue;
      let col = pl.ground;
      if (dx + dy > 6) col = pl.ground2;          // shadow
      if (dx + dy < -9) col = '#FFFFFF55';        // shine
      if (d > 7.8) col = '#000000';               // outline
      g.fillStyle = col; g.fillRect(x, y, 1, 1);
    }
    // Theme dots so every planet looks a bit different.
    g.fillStyle = pl.accent;
    const seed = pl.n * 7 + 3;
    for (let i = 0; i < 6; i++) {
      const x = 4 + ((seed * (i + 3)) % 10), y = 4 + ((seed * (i + 5) * 3) % 10);
      if (Math.hypot(x - 8.5, y - 8.5) < 6.5) g.fillRect(x, y, 2, 1);
    }
    cache.set(k, c.toDataURL());
  }
  return `<img class="px ${cls}" src="${cache.get(k)}" width="${18 * px}" height="${18 * px}" alt="" aria-hidden="true">`;
}

export const rockPal = (pl) => ({ R: pl.rock, D: pl.rockDark });
export const bossPal = (pl) => ({ B: pl.rock, A: pl.accent, M: pl.sky });
export const bossSprite = (pl) => (pl.id === 'snake' ? 'ratbot' : 'monster');

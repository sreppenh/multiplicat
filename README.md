# Multiplicat

A pixel-art times tables game for iPad. Fly a purple UFO from planet to planet with your cat buddy, blasting the asteroid that has the right answer.

## How it plays

- **Splash page:** PLAY jumps to his next level, and MAP opens the level map.
- **11 planets, one per times table,** in this order: 2, 10, 5, 3, 4, 6, 7, 8, 9, 11, 12. The 0s and 1s don't get planets: they show up in every mixed level.
- **Four levels per planet:**
  1. **Meet it:** just the new table
  2. **Mix it:** new and old tables, plus 0s and 1s
  3. **Speed it:** more mixing
  4. **Boss:** 15 problems, typed on the number pad. Each right answer zaps the boss. Snake Planet's boss is Rat-Bot.
- **Three tap games:** Blast the asteroid, Quick-draw and Snake cage (drag the snake or tap a cage). Every planet plays all three on its first three levels, in its own order (set in `js/data.js`).
- **Answer choices grow with rank:** Cadet 3, Pilot 4, Commander and King of Cobras 5.
- **Snake cage gets +1.5 seconds** on its speed goal, because dragging takes longer than tapping.
- **Stars:**
  - 1 star for finishing
  - 2 stars for the accuracy goal
  - 3 stars for the accuracy goal *and* the speed goal
  - 2 stars opens the next level. 3 stars on a boss opens the next planet and earns its sticker.
  - **Meet it is always open on every planet** (shown as PRACTICE on planets he hasn't reached), so he can practice any single table early. Mix it, Speed it and the boss still open in order.
- **Ranks:** Cadet → Pilot → Commander → King of Cobras.
  - He earns the next rank after 3 stars on 5 levels in a row (King of Cobras also needs 12 levels with gold stars). Then he chooses: **RANK UP!** or **Not yet**. If he waits, a blinking "PILOT READY!" button on the map lets him rank up whenever he wants. He isn't asked again on his own.
  - Stars are colored by the rank they were earned at: bronze, silver, gold, then rainbow.
  - Ranks never go down.
- **Time boost:** after 3 tries on a level without 3 stars, that level gets +1 second (up to +3s). It goes away once he gets 3 stars there.
- **Missed facts come back** three problems later, and weak facts show up more often in mixed levels.
- **Grown-ups:** press and hold the ⚙ on the map for 2 seconds. You can turn sound on or off, set the rank, open every planet, or reset (type RESET).

## Files

- `index.html`: the page
- `css/style.css`: the look
- `js/data.js`: **planets, levels and ranks.** Change names, colors, the order of tables or goals here.
- `js/progress.js`: stars, unlocking, ranks and time boosts, saved in the browser
- `js/facts.js`: picks problems and near-miss wrong answers
- `js/round.js`: a level, with the three tap games and the typed boss
- `js/splash.js`, `js/map.js`, `js/results.js`, `js/overlays.js`: the other screens
- `js/sprites.js`: pixel art, drawn from little text grids
- `js/sound.js`: synth sound effects

There's no build step: it's plain HTML, CSS and JavaScript modules.

## Run it locally

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. Opening `index.html` straight from disk won't work, because JavaScript modules need a web server.

## Deploy

Import this repository in Vercel (**Add New → Project**). Choose the "Other" framework preset, with no build command and no output directory. Every push to `main` deploys.

## Where progress lives

Progress is saved in the iPad's browser storage and is tied to the web address. Always open the game from the same address (ideally from the Home Screen icon) so his stars stay in one place.

## Fonts

Press Start 2P and VT323 load from Google Fonts.

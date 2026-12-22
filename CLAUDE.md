# Kringspel

Static game in the Enterprise HUB. Read `BRIEF.md` for the goal, rules and roadmap.

## Files
- `data.js`: all content and balance values
- `engine.js`: pure rules, no DOM, storage or `Math.random`; randomness comes in as `rng`
- `iso.js`: isometric drawing kit (blocks, roofs, cylinders, extruded outlines, shadows, textures)
- `art.js`: every illustration, drawn with `iso.js`; the id of a card is the id of its drawing
- `board.js`: the business-model map as an isometric town
- `app.js`: screens, actions, saving to localStorage
- `hub.css`, `hub-auth.js`, `logo.svg`, `fonts/`: copies from the HUB. Do not edit them here; put styling in `app.css`
- `test/`: rule tests, run in Node and in the browser

## Rules for working here
- No build step, no framework, no external scripts, fonts or trackers. It must run on GitHub Pages.
- Everything the player sees is in Dutch (Flemish, "je" form). Code and comments are in English.
- Change numbers and texts in `data.js`, never in `app.js`.
- Escape anything a player typed with `esc()`.
- Use relative paths (the app lives in `/kringspel/`). Only the HUB link and `hubUrl` use `/`.
- Colours: petrol #19545E, turquoise #77C4CD, pink #F395C7, yellow #FFF200, black, white. Font: Poppins.
- Illustrations: isometric, thin black outline, flat brand colours only, hard black shadow to the right, at most one texture per face (dots, lines, bits). Draw them in `art.js`; no image files, no icon packs, no emoji. A new card needs a drawing and a place in `NODES` in `board.js`.
- Check drawings on `/test/art.html`, which shows all of them plus the map and podium.
- Must work at 375 px wide, by keyboard, and with reduced motion.

## Before you finish
1. Run the tests: `node --test`, or `python3 -m http.server 4178` and open `/test/`. Both reference games (scores 20 and 22) must pass unless the balance was changed on purpose; then update them and say so.
2. Play one full game in the browser with 2 teams, and check one screen at phone width.

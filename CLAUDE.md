# Kringspel

Static game in the Enterprise HUB. Read `BRIEF.md` for the goal, rules and roadmap.

## Files
- `data.js`: all content and balance values, including card types (`GROUPS`), circular roads (`WAYS`), lessons (`LEER`), bills for shortcuts (`REKENING`), the explanation (`UITLEG`) and voices on the map (`STEMMEN`)
- `engine.js`: pure rules, no DOM, storage or `Math.random`; randomness comes in as `rng`
- `iso.js`: isometric drawing kit (blocks, roofs, cylinders, extruded outlines, shadows, textures)
- `art.js`: every illustration, drawn with `iso.js`; the id of a card is the id of its drawing
- `board.js`: the business-model map as an isometric town
- `fx.js`: confetti, flying coins, messages, sounds
- `online.js`: sessions over the Firebase REST interface; `online-config.js` holds the project values
- `database.rules.json`: who may write what. A change here only counts after publishing it in the Firebase console (project `kringspel`). `tools/server.py` imitates Firebase locally and mirrors these rules in `allowed()`: change both together
- `modal.js`: pop-ups in the style of the game. Use `ask()`; never `confirm()` or `alert()`
- `qr.js`: QR code generator (up to 106 characters)
- `app.js`: screens, actions, saving to sessionStorage (this tab) and localStorage (last game)
- `hub.css`, `hub-auth.js`, `logo.svg`, `fonts/`: copies from the HUB. Do not edit them here; put styling in `app.css`
- `test/`: rule tests, run in Node and in the browser

## Rules for working here
- No build step, no framework, no external scripts, fonts or trackers. It must run on GitHub Pages.
- Everything the player sees is in Dutch (Flemish). Always address the player as "je", never "jullie": it has to fit teams and individuals. Code and comments are in English.
- Change numbers and texts in `data.js`, never in `app.js`.
- Say "coins" and "circulariteit" to players, never "munten" or "punten". In the code they are `coins` and `points`.
- Never announce that a shortcut gets a bill, or when. Only raise the question whether it is worth it. The bill itself explains everything once it arrives. A locked card names the card it needs on its button; the explanation and the key card itself do not say which cards belong together.
- Escape anything a player typed with `esc()`. Read another team only through `clean()`: it comes from another device.
- One master leads a session (`meta.host`), with `MASTER_PASSWORD` from `data.js`, and does not play. After every round come the standings: `meta.round` is then x.5, so read it through `roundNow()` and `isStanding()`.
- Messages live in the team's own entry (`msgs`, last 6), so the database rules stay the same. The master can read but not send. Emoji are allowed there and nowhere else. They only work in the standings and at the end (`chatOpen()`). The master switches them off with the word `stil` after the events in `meta.events`.
- For a final score, always use `finish(team)`: it pays open bills and settles coins below zero.
- A device writes only its own team. The host writes only `meta`. News from others goes through `refresh()`, not `render()`, so hovering and typing go on.
- A card, its road and its plot always share the colour of the card type. The black road is the linear chain.
- Use relative paths (the app lives in `/kringspel/`). Only the HUB link and `hubUrl` use `/`.
- Colours: petrol #19545E, turquoise #77C4CD, pink #F395C7, yellow #FFF200, black, white. Font: Poppins.
- Illustrations: isometric, thin black outline, flat brand colours only, hard black shadow to the right, at most one texture per face (dots, lines, bits). Draw them in `art.js`; no image files, no icon packs, no emoji. A new card needs a drawing and a place in `MAP` in `board.js`, a road in `WAYS` and a lesson in `LEER`. A shortcut (group `lineair`, with `bill`) has no road: it needs a place in `SHORTCUTS` in `board.js` and a text in `REKENING`.
- Check drawings on `/test/art.html`, which shows all of them plus the map and podium.
- Must work at 375 px wide, by keyboard, and with reduced motion.

## Before you finish
1. Run the tests: `node --test`, or `python3 tools/server.py` and open `/test/`. Both reference games (scores 20 and 22) must pass unless the balance was changed on purpose; then update them and say so.
2. Play one full session with a host and 2 teams (three local addresses, see `README.md`), one game on one device, and check one screen at phone width.

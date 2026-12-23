# Kringspel · The Enterprise (Howest)

A Dutch-language strategy game about circular business. Teams run a shoe workshop for 5 rounds and try to turn a straight line from raw material to waste into loops. A master starts a session with a password (`MASTER_PASSWORD` in `data.js`). Up to 10 teams join with a code or QR code, each on its own computer or phone. Up to 6 teams can also take turns on one device.

It is a static site without a build step. Sessions on several devices need a free Firebase database: **see `SESSIES.md`** (in Dutch). Without it, only the one-device game works. It is an app in the [Enterprise HUB](https://oskarenterprise.github.io/) and uses the same login.

## Put it online

1. Sign in to GitHub as **OskarEnterprise** and create a **public** repository named exactly **`kringspel`**.
2. Upload everything in this folder (**Add file → Upload files**), including the `fonts`, `test` and `tools` folders.
3. Go to **Settings → Pages**. Set *Source: Deploy from a branch*, branch `main`, folder `/ (root)`.
4. After 1 to 2 minutes the game is at **https://oskarenterprise.github.io/kringspel/**.
5. Add the card to the HUB: open `apps.json` in the `OskarEnterprise.github.io` repository and add this block after the last app (put a comma after the previous `}`):

```json
{
  "naam": "Kringspel",
  "beschrijving": "Speel in teams een schoenenatelier circulair: vijf rondes investeren, tegenslag opvangen en kringen sluiten.",
  "url": "/kringspel/",
  "kleur": "#F395C7",
  "icoon": "KS",
  "status": "In ontwikkeling",
  "tags": ["Circulair", "Spel", "Workshop"]
}
```

## Change the game

All texts, cards, prices, events and quiz questions are in `data.js`. In a quiz question, the first answer is the correct one; the app shuffles them.

## Continue with Claude Code

Open this repository in Claude Code and say, for example: *"Read BRIEF.md and build the next milestone."* `CLAUDE.md` holds the working rules and is read automatically.

## Try it and test it on your own computer

```bash
python3 tools/server.py
```

Then open http://localhost:4178/ to play (the login is skipped there) or http://localhost:4178/test/ to run the tests. With empty values in `online-config.js` this server also handles sessions itself; with the values filled in, local sessions use the real Firebase database. To play several teams on one computer, open http://localhost:4178, http://127.0.0.1:4178 and http://team2.localhost:4178: each address counts as another device.

> The login keeps casual visitors out, but every file on GitHub Pages can be read publicly. Do not put confidential or personal data in this repository. In a session, team names, choices and messages are stored in the Firebase database until the host closes the session; in the one-device game they stay in the browser.

# Kringspel · The Enterprise (Howest)

A Dutch-language strategy game about circular business. Teams run a shoe workshop for 5 rounds and try to turn a straight line from raw material to waste into loops. It takes 1 to 6 teams, taking turns on one device.

It is a static site: no build step and no server. It is an app in the [Enterprise HUB](https://oskarenterprise.github.io/) and uses the same login.

## Put it online

1. Sign in to GitHub as **OskarEnterprise** and create a **public** repository named exactly **`kringspel`**.
2. Upload everything in this folder (**Add file → Upload files**), including the `fonts` and `test` folders.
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
python3 -m http.server 4178 --bind 127.0.0.1
```

Then open http://localhost:4178/ to play (the login is skipped there) or http://localhost:4178/test/ to run the tests.

> The login keeps casual visitors out, but every file on GitHub Pages can be read publicly. Do not put confidential or personal data in this repository. Game progress and team names stay in the player's own browser.

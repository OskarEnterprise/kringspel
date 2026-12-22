# Design brief: Kringspel

## Goal
A workshop game for The Enterprise that lets people feel the trade-off between short-term money and circular choices. A game fits in 20 to 30 minutes and ends in a conversation.

**Players:** students and staff with no prior knowledge, in up to 10 teams, each on its own computer, with a host.
**Success:** a group can start without explanation, finish in half an hour, and name one choice that helped both money and circularity.

## What exists (version 2)
- **Sessions:** one master starts a session with a password, gets a code and controls the rounds, the teams and the end. After every round everyone sees the standings. Teams join from their own computer and can only play their own workshop; the database enforces this.
- **Watching:** a carousel shows every workshop live, with messages when another team opens a road, and short cheers.
- **Own workshop:** each team picks a shoe, roof and flag that come back on its map, cards and podium. Ranks follow the number of open roads and do not change the score.
- **Learning:** every card explains why it is circular, its downside and a question to discuss. People on the map react to what a team built. After each round, a team sees what its choices taught.
- **Clear roads:** five card types with a colour, ten named circular roads. Hovering a card shows its road; hovering a road shows its cards.
- Quiz, 5 rounds, 15 investments, 4 events, subsidy, loans, undo, sound, saving, tests, and a one-device game.

## Rules
- Start: 1 coin, income 2, 0 circulariteit. The quiz has 5 questions; 4 or more correct gives 1 extra coin.
- Each round: receive income, get the subsidy result, face the event, then make at most 2 investments.
- Circulariteit ("points" in the code) counts once. Income counts every round. The very first investment gives 1 bonus point.
- "Schoen als dienst" costs the round number. Four cards need "Slim herontwerp" first; "Biolabel" needs "Hernieuwbare grondstoffen".
- Events come in rounds 3 to 5, never repeat, and are the same for all teams.
- Subsidy: 2 coins to apply, 50% chance, result next round, 2 tries at most, not in round 5.
- Loan: once per game, only when a round starts with 0 coins: borrow 3, lose 3 points. Going below zero triggers a loan for the shortfall.
- Final score = points + 1 per 3 coins (rounded down) − loans. Ties share a place.

Card values are in `data.js`.

## Design
HUB look: turquoise header with the yellow line, white cards with black outlines, Poppins. The **map is the hero**: a black straight line runs from raw material to waste, and each investment lights up a loop. Keep the rest quiet. Short sentences, no jargon without explanation. Every blocked button says why.

### Illustration
The look comes from isometric posters: one world, thin black lines, flat colour, hard black shadows, and a road that ties everything together.
- Every card, event, quiz question and place has its own drawing, all in code (`art.js`), so they stay sharp and recolour with the brand.
- The map is a town. The black road is the linear chain; every investment adds a building and opens a road in the colour of its card type. What you have not bought yet is a dashed empty plot.
- Picture panels are turquoise, yellow or pink. An investment you cannot make now has a pale panel.
- All drawings are original. Do not trace reference images or illustration kits.

## Origin
The game model is based on a study of the serious game Circonopoly. The name, texts, quiz, map and code here are new, but **the card values and event types follow the original closely**. Before using this widely or commercially, ask its makers for permission or do milestone 1. Never copy their texts, images or code.

## Roadmap
Build one milestone at a time.

**1. Own balance and theme**
The best opening is always "Slim herontwerp" + "Schoen als dienst" in round 1 (about 21.5 points on average with perfect play). Change values and cards until at least three openings score within 1 point of the best.
*Done when:* a script in `tools/` plays thousands of games and reports the averages per opening, and the tests are updated.

**2. More scenarios**
Move the shoe workshop to `scenarios/schoenen.js` and add one other business. The start screen lets you choose.
*Done when:* a new scenario needs only one new file and one line in a list.

**3. Facilitator tools**
Printable card set, printable result per team, and a mode with a large screen layout.
*Done when:* both prints fit on A4 and the big-screen mode is readable from the back of a classroom.

**4. Every team on its own device**
Built with Firebase Realtime Database. Tested on the real project with a host and 2 teams on one computer. Still to do: test with 6 real devices, clean up sessions that were never closed, and check the choice with Howest IT.
*Done when:* 6 devices finish a game together, and a device that loses connection can rejoin.

## Out of scope
Accounts, personal data, tracking, and public high scores.

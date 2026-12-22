// All game content and balance values live here. The rules are in engine.js.
// cost 'R' = the cost equals the round number. income counts every round.
export const SETTINGS = {
  rounds: 5, buysPerRound: 2,
  startCoins: 1, startIncome: 2,
  quizBonus: 1, quizBonusFrom: 4,      // bonus coin from 4 correct answers out of 5
  firstBuyBonus: 1,                    // point for the first investment
  coinsPerPoint: 3,                    // at the end, 3 coins = 1 point
  eventsFrom: 3,
  subsidyChance: 0.5, subsidyTries: 2, subsidyCoins: 4,
  loan: 3,                             // borrow 3 coins, lose 3 points at the end
};

export const CARDS = [
  { id: 'redesign', naam: 'Slim herontwerp', group: 'ontwerp', cost: 3, points: 2, income: 1, tekst: 'Teken je schoen opnieuw, zodat hij makkelijk uit elkaar kan. Opent andere investeringen.' },
  { id: 'extra', naam: 'Tweede product', group: 'ontwerp', cost: 6, points: 3, income: 2, tekst: 'Breng naast je schoen een tweede circulair product uit.' },
  { id: 'renewable', naam: 'Hernieuwbare grondstoffen', group: 'materiaal', cost: 3, points: 3, income: -1, tekst: 'Kies materialen die opnieuw aangroeien. Beter, maar duurder in aankoop.' },
  { id: 'bio', naam: 'Biolabel', group: 'materiaal', cost: 1, points: 1, income: -1, needs: 'renewable', tekst: 'Laat je hernieuwbare materialen certificeren.' },
  { id: 'residual', naam: 'Reststromen inkopen', group: 'materiaal', cost: 1, points: 1, income: 0, tekst: 'Wat voor een ander afval is, wordt jouw grondstof.' },
  { id: 'waste', naam: 'Afval verkopen', group: 'materiaal', cost: 2, points: 1, income: 1, tekst: 'Verkoop je snijresten aan een bedrijf dat er iets van maakt.' },
  { id: 'takeback', naam: 'Terugnameactie', group: 'gebruik', cost: 3, points: 1, income: 1, needs: 'redesign', tekst: 'Klanten brengen versleten schoenen terug. Jij haalt er materiaal uit.' },
  { id: 'green', naam: 'Groene stroom', group: 'energie', cost: 2, points: 1, income: 0, tekst: 'Stap over op stroom uit wind, zon en water.' },
  { id: 'solar', naam: 'Eigen zonnepanelen', group: 'energie', cost: 2, points: 2, income: 1, tekst: 'Wek zelf stroom op. Beschermt je bij een energiecrisis.' },
  { id: 'service', naam: 'Schoen als dienst', group: 'gebruik', cost: 'R', points: 3, income: 1, needs: 'redesign', tekst: 'Klanten betalen per maand. De schoen blijft van jou.' },
  { id: 'reuse', naam: 'Tweedehands stimuleren', group: 'gebruik', cost: 1, points: 1, income: -1, tekst: 'Help klanten hun oude paar door te geven.' },
  { id: 'local', naam: 'Lokaal maken', group: 'ontwerp', cost: 2, points: 1, income: -1, tekst: 'Produceer dichtbij. Duurder, maar sterk bij een handelsconflict.' },
  { id: 'repair', naam: 'Hersteldienst', group: 'gebruik', cost: 3, points: 1, income: 1, needs: 'redesign', tekst: 'Herstel schoenen in plaats van ze te vervangen.' },
  { id: 'parts', naam: 'Losse onderdelen', group: 'gebruik', cost: 2, points: 1, income: 1, needs: 'redesign', tekst: 'Verkoop zolen en veters apart, zodat klanten zelf herstellen.' },
  { id: 'subsidy', naam: 'Subsidie aanvragen', group: 'steun', cost: 2, points: 1, income: 0, tekst: 'Volgende ronde weet je of je 4 munten en 1 punt krijgt. De kans is 50%.' },
];

export const EVENTS = {
  energy: { naam: 'Energiecrisis', tekst: 'Je verliest 1 munt per product. Met eigen zonnepanelen verlies je niets.', perProduct: -1 },
  tax: { naam: 'CO₂-heffing', tekst: 'Hoe minder circulaire punten, hoe meer je betaalt: 0–2 punten 3 munten, 3–5 punten 2 munten, 6–10 punten 1 munt, vanaf 11 niets.', brackets: [[3, -3], [6, -2], [11, -1], [Infinity, 0]] },
  trade: { naam: 'Handelsconflict', tekst: 'Import wordt duur: je verliest 1 munt per product. Wie lokaal maakt, wint 1 munt per product.', perProduct: -1, local: 1 },
  support: { naam: 'Innovatiesteun', tekst: 'Slim herontwerp en Tweede product kosten deze ronde 2 munten minder.', discount: 2, cards: ['redesign', 'extra'] },
};

// The first answer is the correct one; the app shuffles them.
export const QUIZ = [
  { beeld: 'takeback', vraag: 'Wat is het doel van een circulaire economie?', antwoorden: ['Producten en materialen zo lang mogelijk in gebruik houden', 'Zoveel mogelijk nieuwe producten verkopen'], uitleg: 'Hoe langer iets in gebruik blijft, hoe minder nieuwe grondstoffen je nodig hebt.' },
  { beeld: 'repair', vraag: 'Waarmee behoud je meestal het meeste waarde?', antwoorden: ['Een product herstellen', 'Een product recycleren'], uitleg: 'Bij herstel blijft het hele product bestaan. Bij recyclage hou je enkel materiaal over.' },
  { beeld: 'residual', vraag: 'Welke jas is het makkelijkst te recycleren?', antwoorden: ['Een jas uit één materiaal', 'Een jas uit vijf verlijmde materialen'], uitleg: 'Gemengde en verlijmde materialen zijn moeilijk te scheiden.' },
  { beeld: 'service', vraag: 'Wat betekent “product als dienst”?', antwoorden: ['Je betaalt voor het gebruik, niet voor het bezit', 'Je krijgt gratis levering bij aankoop'], uitleg: 'De maker blijft eigenaar en heeft er dus baat bij dat het product lang meegaat.' },
  { beeld: 'place-waste', vraag: 'Wat staat het hoogst op de R-ladder?', antwoorden: ['Weigeren wat je niet nodig hebt', 'Recycleren wat je weggooit'], uitleg: 'Wat je niet maakt of koopt, kost ook geen grondstoffen.' },
];

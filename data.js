// All game content and balance values live here. The rules are in engine.js.
// cost 'R' = the cost equals the round number. income counts every round.
export const SETTINGS = {
  rounds: 5, buysPerRound: 2,
  startCoins: 1, startIncome: 2,
  quizBonus: 1, quizBonusFrom: 4,      // bonus coin from 4 correct answers out of 5
  firstBuyBonus: 1,                    // point for the first investment
  coinsPerPoint: 3,                    // at the end, 3 coins = 1 point
  eventsFrom: 3,
  subsidyChance: 0.67, subsidyTries: 2, subsidyCoins: 4,
  loan: 3, loanInterest: 1,            // borrow 3 coins, owe 4; every coin still owed at the end costs 1 point
  sellPart: 0.5,                       // selling an investment gives back half of what you paid, rounded down
  billAfter: 2,                        // the bill for a shortcut comes 2 rounds later, or at the end of the game
};

// The password for the master, who hosts and controls a session. It is only a threshold: this file
// is public, so anyone who opens the source can read it.
export const MASTER_PASSWORD = 'master';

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
  { id: 'subsidy', naam: 'Subsidie aanvragen', group: 'steun', cost: 2, points: 1, income: 0, tekst: 'Volgende ronde weet je of je 4 coins en 1 circulariteit krijgt. De kans is 67%.' },
  // Shortcuts: a quick gain now (now / points / income), and a bill later that costs more than it gave.
  { id: 'dump', naam: 'Afval goedkoop dumpen', group: 'lineair', cost: 0, now: 3, points: 0, income: 0, bill: { coins: -3, points: -2, income: 0 }, tekst: 'Stort je afval waar niemand kijkt. Je spaart meteen coins uit.' },
  { id: 'fast', naam: 'Wegwerpschoen', group: 'lineair', cost: 1, points: 0, income: 2, bill: { coins: -2, points: -2, income: -2 }, tekst: 'Verlijmd, spotgoedkoop en na één seizoen stuk. Hij verkoopt als zoete broodjes.' },
  { id: 'greenwash', naam: 'Groen etiket zonder bewijs', group: 'lineair', cost: 1, points: 3, income: 0, bill: { coins: -2, points: -4, income: 0 }, tekst: 'Zet “100% eco” op de doos. Niemand controleert dat toch?' },
];

// Card types. The same colour is used for the card, its road and its place on the map.
export const GROUPS = {
  ontwerp: { naam: 'Ontwerp', kleur: '#FFFFFF', tekst: '#000', uitleg: 'Wat je maakt, en waar' },
  materiaal: { naam: 'Materiaal', kleur: '#19545E', tekst: '#fff', uitleg: 'Wat erin gaat en wat overblijft' },
  energie: { naam: 'Energie', kleur: '#FFF200', tekst: '#000', uitleg: 'Waar je stroom vandaan komt' },
  gebruik: { naam: 'Gebruik', kleur: '#F395C7', tekst: '#000', uitleg: 'Hoe je schoen langer meegaat' },
  steun: { naam: 'Steun', kleur: '#77C4CD', tekst: '#000', uitleg: 'Geld van buitenaf' },
  lineair: { naam: 'Shortcuts', kleur: '#000000', tekst: '#fff', uitleg: 'Snel voordeel. De rekening komt later.' },
};

// Every circular road on the map, and the cards that open it. The route itself is in board.js.
export const WAYS = [
  { id: 'energie', naam: 'Energiekring', group: 'energie', cards: ['solar', 'green'], uitleg: 'Je atelier draait op zon en wind.' },
  { id: 'natuur', naam: 'Natuurkring', group: 'materiaal', cards: ['renewable', 'bio'], uitleg: 'Je grondstoffen groeien opnieuw aan.' },
  { id: 'rest', naam: 'Reststromenkring', group: 'materiaal', cards: ['residual'], uitleg: 'Afval van anderen komt terug als grondstof.' },
  { id: 'snij', naam: 'Snijrestenweg', group: 'materiaal', cards: ['waste'], uitleg: 'Je snijresten gaan naar een ander bedrijf.' },
  { id: 'product', naam: 'Tweede productlijn', group: 'ontwerp', cards: ['extra'], uitleg: 'Een tweede circulair product naast je schoen.' },
  { id: 'kort', naam: 'Korte keten', group: 'ontwerp', cards: ['local'], uitleg: 'Je maakt je schoenen dicht bij de klant.' },
  { id: 'terug', naam: 'Terugnamekring', group: 'gebruik', cards: ['takeback'], uitleg: 'Oude schoenen keren terug naar je atelier.' },
  { id: 'dienst', naam: 'Dienstkring', group: 'gebruik', cards: ['service'], uitleg: 'De klant gebruikt de schoen, jij blijft eigenaar.' },
  { id: 'herstel', naam: 'Herstelkring', group: 'gebruik', cards: ['repair', 'parts'], uitleg: 'Een kapotte schoen gaat terug naar de klant, niet naar de afvalberg.' },
  { id: 'tweede', naam: 'Tweedehandskring', group: 'gebruik', cards: ['reuse'], uitleg: 'Een andere klant draagt de schoen verder.' },
];

export const EVENTS = {
  energy: { naam: 'Energiecrisis', tekst: 'Je verliest 1 coin per product. Met eigen zonnepanelen verlies je niets.', perProduct: -1 },
  tax: { naam: 'CO₂-heffing', tekst: 'Hoe minder circulariteit, hoe meer je betaalt. Tot en met 2: 3 coins. Van 3 tot 5: 2 coins. Van 6 tot 10: 1 coin. Vanaf 11: niets.', brackets: [[3, -3], [6, -2], [11, -1], [Infinity, 0]] },
  trade: { naam: 'Handelsconflict', tekst: 'Import wordt duur: je verliest 1 coin per product. Wie lokaal maakt, wint 1 coin per product.', perProduct: -1, local: 1 },
  support: { naam: 'Innovatiesteun', tekst: 'Slim herontwerp en Tweede product kosten deze ronde 2 coins minder.', discount: 2, cards: ['redesign', 'extra'] },
};

// The first answer is the correct one; the app shuffles them.
export const QUIZ = [
  { beeld: 'takeback', vraag: 'Wat is het doel van een circulaire economie?', antwoorden: ['Producten en materialen zo lang mogelijk in gebruik houden', 'Zoveel mogelijk nieuwe producten verkopen'], uitleg: 'Hoe langer iets in gebruik blijft, hoe minder nieuwe grondstoffen je nodig hebt.' },
  { beeld: 'repair', vraag: 'Waarmee behoud je meestal het meeste waarde?', antwoorden: ['Een product herstellen', 'Een product recycleren'], uitleg: 'Bij herstel blijft het hele product bestaan. Bij recyclage hou je enkel materiaal over.' },
  { beeld: 'residual', vraag: 'Welke jas is het makkelijkst te recycleren?', antwoorden: ['Een jas uit één materiaal', 'Een jas uit vijf verlijmde materialen'], uitleg: 'Gemengde en verlijmde materialen zijn moeilijk te scheiden.' },
  { beeld: 'service', vraag: 'Wat betekent “product als dienst”?', antwoorden: ['Je betaalt voor het gebruik, niet voor het bezit', 'Je krijgt gratis levering bij aankoop'], uitleg: 'De maker blijft eigenaar en heeft er dus baat bij dat het product lang meegaat.' },
  { beeld: 'place-waste', vraag: 'Wat staat het hoogst op de R-ladder?', antwoorden: ['Weigeren wat je niet nodig hebt', 'Recycleren wat je weggooit'], uitleg: 'Wat je niet maakt of koopt, kost ook geen grondstoffen.' },
];

// What a card teaches. r = strategy, waarom = why it is circular, keerzijde = the catch, vraag = to discuss.
export const LEER = {
  redesign: { r: 'Heroverwegen', waarom: 'In het ontwerp beslis je al wat later kan. Een schoen met stiksels in plaats van lijm kan je openmaken, herstellen en sorteren.', keerzijde: 'Je investeert nu in iets wat pas later rendeert.', vraag: 'Welk voorwerp in deze ruimte kan je niet uit elkaar halen?' },
  extra: { r: 'Opschalen', waarom: 'Wat je leerde bij je eerste schoen, gebruik je opnieuw. Zo wordt circulair werken de gewoonte van je bedrijf.', keerzijde: 'Twee producten zijn ook twee keer zo kwetsbaar bij een crisis.', vraag: 'Is een extra product altijd circulair, ook als het goed gemaakt is?' },
  renewable: { r: 'Biologische kringloop', waarom: 'Kurk, hennep en natuurrubber groeien opnieuw aan. Olie en metaal niet.', keerzijde: 'Ze kosten vaak meer, en ze hebben land en water nodig.', vraag: 'Wanneer is een natuurlijk materiaal toch geen goede keuze?' },
  bio: { r: 'Aantonen', waarom: 'Een label laat zien dat een onafhankelijke partij je materiaal controleerde. Klanten hoeven je niet op je woord te geloven.', keerzijde: 'De controle kost elk jaar geld en maakt de schoen zelf niet beter.', vraag: 'Welk label vertrouw jij, en waarom?' },
  residual: { r: 'Recycleren', waarom: 'Resten van een andere fabriek worden jouw grondstof. Er hoeft minder nieuw materiaal gemaakt te worden.', keerzijde: 'Je hangt af van wat een ander overhoudt.', vraag: 'Welk afval van jouw organisatie kan een ander gebruiken?' },
  waste: { r: 'Recycleren', waarom: 'Je snijresten krijgen een tweede leven en leveren geld op.', keerzijde: 'Minder snijafval maken is nog beter dan afval verkopen.', vraag: 'Wat doe je als afval verkopen meer opbrengt dan afval vermijden?' },
  takeback: { r: 'Recycleren', waarom: 'Oude schoenen komen terug, dus het materiaal blijft in je eigen kring.', keerzijde: 'Je moet inzamelen, sorteren en vervoeren.', vraag: 'Wat zou jou overtuigen om je oude schoenen terug te brengen?' },
  green: { r: 'Hernieuwbare energie', waarom: 'Je machines draaien op bronnen die niet opraken.', keerzijde: 'Je blijft stroom kopen, dus een energiecrisis voel je nog altijd.', vraag: 'Waarom beschermt groene stroom je hier niet, en zonnepanelen wel?' },
  solar: { r: 'Hernieuwbare energie', waarom: 'Je wekt stroom op waar je hem gebruikt. Dat maakt je minder afhankelijk.', keerzijde: 'Panelen kosten eerst geld en bevatten zelf ook grondstoffen.', vraag: 'Waar kan jouw organisatie minder afhankelijk worden?' },
  service: { r: 'Heroverwegen', waarom: 'De schoen blijft van jou. Hoe langer hij meegaat, hoe meer jij eraan verdient.', keerzijde: 'Je krijgt je geld gespreid binnen, en klanten moeten eraan wennen.', vraag: 'Wat zou jij liever gebruiken dan bezitten?' },
  reuse: { r: 'Hergebruiken', waarom: 'Een schoen die een tweede eigenaar vindt, vraagt bijna geen nieuw materiaal.', keerzijde: 'Je verkoopt misschien minder nieuwe paren.', vraag: 'Wat kochten jullie laatst tweedehands?' },
  local: { r: 'Kortere keten', waarom: 'Wie dichtbij maakt, kan sneller herstellen, terugnemen en bijsturen.', keerzijde: 'Produceren kost hier meer.', vraag: 'Wat wil jij van dichtbij kopen, ook al is het duurder?' },
  repair: { r: 'Herstellen', waarom: 'Bij herstel blijft bijna het hele product bestaan. Dat is meer waard dan het materiaal alleen.', keerzijde: 'Herstellen is handwerk en vraagt vakmensen.', vraag: 'Wat heb jij weggegooid dat nog te herstellen was?' },
  parts: { r: 'Herstellen', waarom: 'Met een nieuwe zool of veter herstelt de klant de schoen zelf.', keerzijde: 'Je moet onderdelen jarenlang in voorraad houden.', vraag: 'Welk toestel zou jij zelf herstellen als je het onderdeel kon kopen?' },
  subsidy: { r: 'Hefboom', waarom: 'Steun kan een stap mogelijk maken die je zelf nog niet kan betalen.', keerzijde: 'Je bent niet zeker dat je ze krijgt.', vraag: 'Is een plan sterk genoeg als het alleen met subsidie werkt?' },
  // for a shortcut, waarom = why it is tempting
  dump: { r: 'Lineair', waarom: 'Afval laten verwerken kost geld. Dumpen lijkt gratis.', keerzijde: 'Iemand ruimt het op, en dat ben jij: je betaalt de sanering en verliest vertrouwen.', vraag: 'Wie betaalt vandaag voor afval dat vroeger gedumpt werd?' },
  fast: { r: 'Lineair', waarom: 'Goedkoop maken en veel verkopen brengt snel geld binnen.', keerzijde: 'Kapotte schoenen komen terug als klachten. Klanten haken af en je extra inkomen verdwijnt.', vraag: 'Wat kostte jou uiteindelijk meer omdat het eerst goedkoop was?' },
  greenwash: { r: 'Lineair', waarom: 'Een groen imago is sneller gedrukt dan een groene schoen gemaakt.', keerzijde: 'Een claim moet je kunnen bewijzen. Kan je dat niet, dan volgen een boete en verloren vertrouwen.', vraag: 'Hoe herken jij een groene belofte zonder bewijs?' },
};
export const EVENT_LEER = {
  energy: 'Wie zelf stroom opwekt, voelt een prijsschok minder.',
  tax: 'Vervuilen krijgt een prijs. Wat eerst duur leek, wordt zo voordelig.',
  trade: 'Hoe langer je keten, hoe meer er onderweg kan mislopen.',
  support: 'Steun verlaagt de drempel, maar jij moet wel klaarstaan.',
};
// The moment the bill for a shortcut arrives.
export const REKENING = {
  dump: { titel: 'Je dumpplek is ontdekt', tekst: 'De buurt vond jullie afval. Jullie betalen de sanering.' },
  fast: { titel: 'De wegwerpschoen valt uit elkaar', tekst: 'Klanten brengen hun kapotte schoenen terug en kopen niets meer. Het extra inkomen is weg.' },
  greenwash: { titel: 'Betrapt op greenwashing', tekst: 'Een journalist vroeg bewijs voor “100% eco”. Dat was er niet. Jullie krijgen een boete.' },
};

// The explanation before the game, one step per pop-up. demo adds something to try.
const s = SETTINGS;
export const UITLEG = [
  { beeld: 'event-shoe', titel: 'Welkom in jullie atelier', tekst: ['Jullie maken schoenen. Nu nog lineair: grondstof erin, schoen verkopen, afval eruit.', '<b>Jullie doel:</b> maak van die rechte lijn een kring. Het atelier met de hoogste eindscore wint.'] },
  { beeld: 'solar', titel: 'Coins en circulariteit', tekst: ['Met <b>coins</b> investeer je. Elke ronde krijg je nieuwe coins: jullie inkomen.', `<b>Circulariteit</b> verdien je met goede keuzes. Ze bepaalt wie wint. Op het einde tellen ${s.coinsPerPoint} coins ook nog als 1 circulariteit.`] },
  { beeld: 'redesign', titel: `Zo speel je ${s.rounds} rondes`, tekst: [`Elke ronde doen jullie hoogstens <b>${s.buysPerRound} investeringen</b>. Overleg eerst samen.`, 'Bekijk een kaart en je ziet op de stadskaart welke weg opengaat. Sommige kaarten kan je pas kopen na <b>Slim herontwerp</b>.', 'Na elke ronde volgt een tussenstand.'] },
  { beeld: 'subsidy', titel: 'Een subsidie is een gok', tekst: [`Aanvragen kost ${s.subsidyCoins / 2} coins, en die krijg je nooit terug. De kans is <b>${Math.round(s.subsidyChance * 100)}%</b>.`, `Goedgekeurd? Dan krijg je volgende ronde ${s.subsidyCoins} coins. Je mag het ${s.subsidyTries} keer proberen.`], demo: 'subsidie' },
  { beeld: 'event-energy', titel: 'Reken op het onverwachte', tekst: [`Vanaf ronde ${s.eventsFrom} gebeurt er elke ronde iets: een energiecrisis, een CO₂-heffing, een handelsconflict of steun.`, 'Wie weinig circulair is, betaalt het meest. Zonnepanelen en lokaal maken beschermen jullie.'], demo: 'event' },
  { beeld: 'dump', titel: 'Pas op voor shortcuts', tekst: ['Zwarte kaarten geven <b>meteen voordeel</b>, maar ze zijn niet circulair.', `Na ${s.billAfter} rondes, of op het einde, komt de rekening. En die is hoger dan wat je won.`] },
  { beeld: 'waste', titel: 'Coins op? Je speelt verder', tekst: [`<b>Lenen</b> kan alleen als je op nul of onder nul staat. Je krijgt ${s.loan} coins en betaalt er ${s.loan + s.loanInterest} terug. Elke coin die je op het einde nog schuldig bent, kost 1 circulariteit.`, '<b>Verkopen</b> kan altijd. Je krijgt de helft van je prijs terug, maar je verliest de circulariteit, het inkomen en soms de weg.'] },
  { beeld: 'event-support', titel: 'Klaar om te beginnen', tekst: [`Eerst volgt een korte quiz. Met ${s.quizBonusFrom} van de ${QUIZ.length} vragen juist krijg je een extra coin.`, 'Iets vergeten? Klik bovenaan op <b>Uitleg</b>.'] },
];

// Ranks of a workshop, by the number of open circular roads. They do not change the score.
export const RANKS = [[0, 'Lineair atelier'], [1, 'Eerste bocht'], [3, 'Kringzoeker'], [5, 'Kringloper'], [7, 'Circulaire koploper'], [9, 'Kringmeester']];

// Tap a place on the map to hear someone. The first lines always apply; the others need a card.
export const STEMMEN = {
  finite: { wie: 'Leverancier', altijd: ['Zolang jij bestelt, blijf ik pompen.', 'Mijn voorraad is niet oneindig. Mijn factuur wel.'], met: { renewable: 'Je bestelt minder bij mij. Groeit jouw materiaal nu gewoon aan?', residual: 'Reststromen? Daar verdien ik niets aan.' } },
  factory: { wie: 'Schoenmaker', altijd: ['Welkom in ons atelier! Wat pakken we eerst aan?', 'Die lijm krijg ik nooit meer los.'], met: { redesign: 'Geen lijm meer! Deze schoen haal ik in enkele minuten uit elkaar.', solar: 'De zon schijnt, de machines draaien.', fast: 'Dit plak ik in één minuut vast. En in één maand is het los.', takeback: 'Kijk, deze zool herken ik nog.', green: 'Zelfs het koffieapparaat draait nu op wind.' } },
  shop: { wie: 'Verkoper', altijd: ['Klanten vragen steeds vaker waar hun schoenen vandaan komen.', 'Verkopen gaat goed. Maar wat gebeurt er daarna?'], met: { service: 'Ik verkoop geen schoenen meer, ik verkoop lopen.', bio: 'Dat label op de doos scheelt me veel uitleg.', extra: 'Twee producten in de etalage. Dat trekt volk!', greenwash: 'Een klant vroeg wat “100% eco” betekent. Ik wist het niet.', reuse: 'Het tweedehandsrek is het populairste van de winkel.' } },
  user: { wie: 'Klant', altijd: ['Mijn zool is los. Moet ik nu echt een nieuw paar kopen?', 'Mooie schoenen! Hoe lang gaan ze mee?'], met: { repair: 'Hersteld en weer als nieuw. Hier kom ik terug.', parts: 'Ik heb zelf mijn zool vervangen. Trots!', local: 'Ik ken de mensen die mijn schoenen maken.', takeback: 'Mijn oude paar gaf ik gewoon terug.', service: 'Ik betaal per maand en ze houden mijn schoenen in orde.' } },
  waste: { wie: 'Afvalverwerker', altijd: ['Elke dag een nieuwe lading. En wat hier ligt, is waardevol.', 'Die berg groeit sneller dan ik kan sorteren.'], met: { residual: 'Hé, je haalt hier materiaal weg in plaats van het te brengen!', repair: 'Ik zie minder schoenen van jou. Goed zo.', waste: 'Snijresten krijg ik van jou niet meer.', dump: 'Vreemd, van jou krijg ik geen afval meer. Waar is dat naartoe?' } },
};

// Choices for a team's own workshop.
export const STIJL = {
  schoen: ['#F395C7', '#77C4CD', '#FFF200', '#FFFFFF', '#19545E'],
  dak: ['#19545E', '#F395C7', '#FFF200', '#77C4CD', '#FFFFFF'],
  vorm: { laag: 'Sneaker', hoog: 'Laars' },
  vlag: { ster: 'Ster', hart: 'Hart', blad: 'Blad', ring: 'Kring' },
};
export const KLEURNAAM = { '#F395C7': 'Roze', '#77C4CD': 'Turquoise', '#FFF200': 'Geel', '#FFFFFF': 'Wit', '#19545E': 'Petrol' };

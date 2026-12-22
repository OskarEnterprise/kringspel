import { requireLogin, logout } from './hub-auth.js';
import { SETTINGS as S, CARDS, EVENTS, QUIZ } from './data.js';
import * as E from './engine.js';
import { boardSvg } from './board.js';
import { TEXTURES } from './iso.js';
import { art, heroArt, podiumArt } from './art.js';

const app = document.getElementById('app');
const KEY = 'enterprise.kringspel.v1';
const MAX_TEAMS = 6;
const rng = Math.random;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sign = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');
const coins = (n) => `${n} ${n === 1 ? 'munt' : 'munten'}`;
const pts = (n) => `${n} ${n === 1 ? 'punt' : 'punten'}`;
const GROUPS = { ontwerp: 'Ontwerp', materiaal: 'Materiaal', energie: 'Energie', gebruik: 'Gebruik', steun: 'Steun' };

// view: start | quiz | quizdone | ready | round | between | end
const fresh = () => ({ view: 'start', names: [''], game: null, turn: 0, quiz: null, undo: [], filter: 'all' });
let st = fresh();
let justBought = []; // cards that drop onto the map in the next render only

function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* private mode: play on without saving */ } }
function load() { try { const s = JSON.parse(localStorage.getItem(KEY)); return s && s.game ? s : null; } catch { return null; } }
const team = () => st.game.teams[st.turn];
const setTeam = (t) => { st.game.teams[st.turn] = t; };
const multi = () => st.game.teams.length > 1;

const newQuiz = () => ({ i: 0, right: 0, picked: null, order: QUIZ.map((q) => E.shuffle(q.antwoorden.map((_, i) => i), rng)) });

/* ---------- views ---------- */
function shell(body, status = '') {
  return `<header class="top">
    <a class="brand" href="/"><img src="logo.svg" alt="Terug naar de HUB"><span>The Enterprise<br><b>Kringspel</b></span></a>
    <div class="who">${status}${st.game ? '<button class="ghost" data-do="restart">Stop spel</button>' : '<button class="ghost" data-do="logout">Afmelden</button>'}</div>
    <div class="wave" aria-hidden="true"></div></header>
    <main>${body}</main>`;
}

function vStart() {
  const saved = load();
  return shell(`<section class="intro">
    <div class="lead"><h1>Maak van je lijn een <span class="hl">kring</span></h1>
      <p>Je leidt een schoenenatelier. In ${S.rounds} rondes kies je investeringen die je bedrijf circulair én gezond maken. Het team met de meeste punten wint.</p>
      </div>
    <div class="scene heroscene">${heroArt()}</div>
      <ul class="rules facts">
        <li>Je doet hoogstens ${S.buysPerRound} investeringen per ronde.</li>
        <li>Punten krijg je één keer. Inkomen krijg je elke ronde.</li>
        <li>Vanaf ronde ${S.eventsFrom} gebeurt er telkens iets onverwachts.</li>
        <li>Op het einde zijn ${S.coinsPerPoint} munten samen 1 punt waard.</li>
      </ul>
    <form class="panel" id="startForm">
      <h2>Wie speelt er?</h2>
      ${st.names.map((n, i) => `<div class="teamrow"><label>Team ${i + 1}<input name="t${i}" maxlength="20" value="${esc(n)}" autocomplete="off"></label>${st.names.length > 1 ? `<button type="button" class="ghost small" data-do="delteam" data-i="${i}" aria-label="Verwijder team ${i + 1}">✕</button>` : ''}</div>`).join('')}
      ${st.names.length < MAX_TEAMS ? '<button type="button" class="ghost" data-do="addteam">Team toevoegen</button>' : ''}
      <p class="err" id="startErr" role="alert"></p>
      <button type="submit">Start het spel</button>
      ${saved ? '<button type="button" class="ghost" data-do="resume">Ga verder met het vorige spel</button>' : ''}
      <p class="hint">Meerdere teams spelen om de beurt op dit toestel.</p>
    </form></section>`);
}

function vQuiz() {
  const q = st.quiz, item = QUIZ[q.i], done = q.picked !== null;
  return shell(`<section class="duo"><div class="scene q${q.i % 3}">${art(item.beeld)}</div><div><p class="eyebrow">${esc(team().naam)} · vraag ${q.i + 1} van ${QUIZ.length}</p>
    <h1>${esc(item.vraag)}</h1>
    <div class="answers">${q.order[q.i].map((a) => `<button class="answer ${done ? (a === 0 ? 'right' : a === q.picked ? 'wrong' : '') : ''}" data-do="answer" data-a="${a}" ${done ? 'disabled' : ''}>${done && a === 0 ? '✓ ' : done && a === q.picked ? '✕ ' : ''}${esc(item.antwoorden[a])}</button>`).join('')}</div>
    ${done ? `<p class="explain" role="status"><b>${q.picked === 0 ? 'Juist.' : 'Niet juist.'}</b> ${esc(item.uitleg)}</p><button data-do="nextq">${q.i + 1 < QUIZ.length ? 'Volgende vraag' : 'Bekijk je startkapitaal'}</button>` : `<p class="hint">Vanaf ${S.quizBonusFrom} juiste antwoorden krijg je een extra munt.</p>`}</div></section>`);
}

function vQuizDone() {
  const t = team(), bonus = t.quiz >= S.quizBonusFrom, last = st.turn + 1 >= st.game.teams.length;
  return shell(`<section class="duo"><div class="scene ${bonus ? 'q1' : 'q0'}">${art(bonus ? 'event-support' : 'place-factory')}</div><div><p class="eyebrow">${esc(t.naam)}</p><h1>${t.quiz} van ${QUIZ.length} juist</h1>
    <p>${bonus ? 'Je verdient een extra munt.' : `Geen extra munt deze keer. Je had er ${S.quizBonusFrom} juist nodig.`} Je start ronde 1 met ${coins(t.coins + t.income)}.</p>
    <button data-do="quiznext">${last ? 'Start ronde 1' : `Geef door aan ${esc(st.game.teams[st.turn + 1].naam)}`}</button></div></section>`);
}

function vReady() {
  return shell(`<section class="duo"><div class="scene q${(st.turn + 1) % 3}">${art(team().owned.at(-1) || 'place-factory')}</div><div><p class="eyebrow">Ronde ${st.game.round}</p><h1>${esc(team().naam)} is aan de beurt</h1><button data-do="go">Bekijk ons bedrijf</button></div></section>`, pips());
}

const pips = () => `<span class="pips" role="img" aria-label="Ronde ${st.game.round} van ${S.rounds}">${Array.from({ length: S.rounds }, (_, i) => `<i class="${i + 1 === st.game.round ? 'now' : i + 1 < st.game.round ? 'past' : ''}">${i + 1}</i>`).join('')}</span>`;

function newsHtml(t) {
  return t.news.map((n) => {
    if (n.type === 'subsidy') return `<div class="news ${n.ok ? 'good' : 'bad'}"><i class="pic">${art('subsidy')}</i><b>${n.ok ? 'Subsidie goedgekeurd' : 'Subsidie afgekeurd'}</b><span>${n.ok ? `Je krijgt ${coins(S.subsidyCoins)} en 1 punt.` : t.tries < S.subsidyTries ? 'Je mag nog één keer aanvragen.' : 'Je kan niet opnieuw aanvragen.'}</span></div>`;
    if (n.type === 'autoloan') return `<div class="news bad"><b>Je zat onder nul</b><span>De bank betaalt ${coins(n.value)}. Dat kost je op het einde ${pts(n.value)}.</span></div>`;
    if (n.type === 'event') { const e = EVENTS[n.id]; const good = n.value > 0 || n.id === 'support'; return `<div class="news event ${n.value < 0 ? 'bad' : good ? 'good' : ''}"><i class="pic">${art(`event-${n.id}`)}</i><b>${esc(e.naam)}</b><span>${esc(e.tekst)}</span>${n.id === 'support' ? '' : `<strong>${n.value ? `${sign(n.value)} ${Math.abs(n.value) === 1 ? 'munt' : 'munten'}` : 'Geen effect'}</strong>`}</div>`; }
    return '';
  }).join('');
}

const WHY = { owned: 'In bezit', pending: 'Aangevraagd', limit: 'Maximum bereikt', tries: 'Al twee keer aangevraagd', late: 'Te laat dit spel', coins: 'Te weinig munten' };

function cardHtml(c) {
  const t = team(), g = st.game, ev = E.eventFor(g), why = E.blocked(t, c.id, g.round, ev), cost = E.costOf(c.id, g.round, ev);
  const full = c.cost === 'R' ? g.round : c.cost, sub = c.id === 'subsidy';
  const label = why === 'needs' ? `Eerst ${E.card(c.needs).naam.toLowerCase()}` : why ? WHY[why] : sub ? 'Aanvragen' : 'Investeer';
  return `<article class="inv g-${c.group} ${why ? 'no' : ''} ${why === 'owned' ? 'mine' : ''}">
    <div class="pic">${art(c.id)}<span class="grp">${GROUPS[c.group]}</span></div><h3>${esc(c.naam)}</h3><p>${esc(c.tekst)}</p>
    <dl><div><dt>Kost</dt><dd>${cost < full ? `<s>${full}</s> ` : ''}${cost}</dd></div><div><dt>Punten</dt><dd>${sub ? `${c.points}?` : `+${c.points}`}</dd></div><div><dt>${sub ? 'Munten' : 'Per ronde'}</dt><dd>${sub ? `${S.subsidyCoins}?` : sign(c.income)}</dd></div></dl>
    ${c.cost === 'R' ? '<p class="hint">De kost stijgt elke ronde met 1.</p>' : ''}
    <button data-do="buy" data-id="${c.id}" ${why ? 'disabled' : ''} aria-label="${esc(`${label}: ${c.naam}`)}">${label}</button></article>`;
}

function vRound() {
  const t = team(), g = st.game, left = S.buysPerRound - t.bought.length;
  const ev = E.eventFor(g), list = CARDS.filter((c) => st.filter === 'all' || !E.blocked(t, c.id, g.round, ev));
  return shell(`
    <section class="hud"><div><p class="eyebrow">Ronde ${g.round} van ${S.rounds}</p><h1>${esc(t.naam)}</h1></div>
      <div class="stats"><div class="stat coin"><b>${t.coins}</b><span>munten</span></div><div class="stat"><b>${sign(t.income)}</b><span>per ronde</span></div><div class="stat pt"><b>${t.points}</b><span>punten</span></div>${t.debt ? `<div class="stat debt"><b>−${t.debt}</b><span>lening</span></div>` : ''}</div></section>
    ${newsHtml(t)}
    ${t.canLoan ? `<div class="news"><b>Geen munten meer?</b><span>Je kan één keer per spel ${coins(S.loan)} lenen. Dat kost je op het einde ${pts(S.loan)}.</span><button class="ghost small" data-do="loan">Leen ${coins(S.loan)}</button></div>` : ''}
    <div class="boardwrap" tabindex="0" role="region" aria-label="Bedrijfsmodel">${boardSvg(t.owned, justBought)}</div>
    <div class="cardhead"><h2>${left ? `Nog ${left} ${left === 1 ? 'investering' : 'investeringen'}` : 'Klaar met investeren'}</h2>
      <div class="seg" role="group" aria-label="Filter"><button data-do="filter" data-f="all" aria-pressed="${st.filter === 'all'}">Alle</button><button data-do="filter" data-f="can" aria-pressed="${st.filter === 'can'}">Mogelijk</button></div></div>
    <section class="invs">${list.map(cardHtml).join('') || '<p class="empty">Er is nu geen investering mogelijk.</p>'}</section>
    <div class="actionbar"><button class="ghost" data-do="undo" ${st.undo.length ? '' : 'disabled'}>Maak ongedaan</button><button data-do="close">Sluit ronde ${g.round} af</button></div>`, pips());
}

const table = (rows, final) => `<ol class="rank">${rows.map((r) => `<li class="${r.place === 1 ? 'first' : ''}"><b>${r.place}</b><span>${esc(r.team.naam)}</span><small>${pts(r.team.points)} · ${coins(r.team.coins)}${r.team.debt ? ` · lening −${r.team.debt}` : ''}</small><strong>${final ? r.score : `${r.score}`}</strong></li>`).join('')}</ol>`;

function vBetween() {
  return shell(`<section class="narrow"><p class="eyebrow">Einde van ronde ${st.game.round}</p><h1>Tussenstand</h1><div class="scene flat">${podiumArt(E.ranking(st.game.teams))}</div>${table(E.ranking(st.game.teams))}
    <button data-do="nextround">Start ronde ${st.game.round + 1}</button></section>`, pips());
}

function vEnd() {
  const rows = E.ranking(st.game.teams), win = rows.filter((r) => r.place === 1);
  return shell(`<section class="narrow wide"><p class="eyebrow">Eindscore</p>
    <h1>${!multi() ? `Je haalt <span class="hl">${pts(rows[0].score)}</span>` : win.length > 1 ? 'Gelijke stand' : `<span class="hl">${esc(win[0].team.naam)}</span> wint`}</h1>
    <div class="scene flat">${podiumArt(rows)}</div>
    ${table(rows, true)}
    <p class="hint">Score = punten + 1 punt per ${S.coinsPerPoint} munten, min je lening.</p>
    ${rows.map(({ team: t }) => `<details ${multi() ? '' : 'open'}><summary>Het bedrijf van ${esc(t.naam)}</summary><div class="boardwrap">${boardSvg(t.owned)}</div>
      <ol class="recap">${Array.from({ length: S.rounds }, (_, i) => { const l = t.log.filter((x) => x.round === i + 1).map((x) => esc(E.card(x.id).naam)); return `<li>${l.join(' + ') || 'Niets gekocht'}</li>`; }).join('')}</ol></details>`).join('')}
    <h2>Praat erover</h2><ul class="rules"><li>Welke investering hielp zowel je punten als je inkomen?</li><li>Wat zou je in ronde 1 anders doen?</li><li>Welke kring zou jullie eigen organisatie als eerste kunnen sluiten?</li></ul>
    <button data-do="again">Speel opnieuw</button></section>`);
}

const VIEWS = { start: vStart, quiz: vQuiz, quizdone: vQuizDone, ready: vReady, round: vRound, between: vBetween, end: vEnd };
function render(top = true) {
  const y = window.scrollY;
  app.innerHTML = VIEWS[st.view]();
  if (st.game) save();
  justBought = [];
  window.scrollTo(0, top ? 0 : y);
}

/* ---------- actions ---------- */
function beginRound() { st.game = E.startRound(st.game, rng); st.turn = 0; st.undo = []; st.filter = 'all'; st.view = multi() ? 'ready' : 'round'; }
const readNames = () => { const f = document.getElementById('startForm'); if (f) st.names = st.names.map((_, i) => f[`t${i}`].value); };

const DO = {
  logout() { logout(); location.reload(); },
  addteam() { readNames(); st.names.push(''); render(false); document.querySelector(`[name=t${st.names.length - 1}]`).focus(); },
  delteam(d) { readNames(); st.names.splice(+d.i, 1); render(false); },
  resume() { st = load() || st; render(); },
  restart() { if (confirm('Het spel stoppen? Je kan het later hervatten via het startscherm.')) { st = fresh(); render(); } },
  again() { const names = st.game.teams.map((t) => t.naam); localStorage.removeItem(KEY); st = { ...fresh(), names }; render(); },
  answer(d) { if (st.quiz.picked !== null) return; st.quiz.picked = +d.a; if (st.quiz.picked === 0) st.quiz.right += 1; render(false); },
  nextq() {
    if (st.quiz.i + 1 < QUIZ.length) { st.quiz.i += 1; st.quiz.picked = null; } else { setTeam(E.applyQuiz(team(), st.quiz.right)); st.view = 'quizdone'; }
    render();
  },
  quiznext() { if (st.turn + 1 < st.game.teams.length) { st.turn += 1; st.quiz = newQuiz(); st.view = 'quiz'; } else beginRound(); render(); },
  go() { st.view = 'round'; render(); },
  buy(d) { justBought = [d.id]; st.undo.push(team()); setTeam(E.buy(team(), d.id, st.game.round, E.eventFor(st.game))); render(false); },
  loan() { st.undo.push(team()); setTeam(E.takeLoan(team())); render(false); },
  undo() { if (st.undo.length) setTeam(st.undo.pop()); render(false); },
  filter(d) { st.filter = d.f; render(false); },
  close() {
    const t = team(), ev = E.eventFor(st.game);
    const can = t.bought.length < S.buysPerRound && CARDS.some((c) => !E.blocked(t, c.id, st.game.round, ev));
    if (can && !confirm('Je kan nog investeren. Toch afsluiten?')) return;
    st.undo = [];
    if (st.turn + 1 < st.game.teams.length) { st.turn += 1; st.filter = 'all'; st.view = 'ready'; }
    else if (st.game.round >= S.rounds) st.view = 'end';
    else if (multi()) st.view = 'between';
    else beginRound();
    render();
  },
  nextround() { beginRound(); render(); },
};

document.addEventListener('click', (e) => { const b = e.target.closest('[data-do]'); if (b && !b.disabled) DO[b.dataset.do](b.dataset); });
document.addEventListener('submit', (e) => {
  if (e.target.id !== 'startForm') return;
  e.preventDefault(); readNames();
  const names = st.names.map((n, i) => n.trim() || (st.names.length > 1 ? `Team ${i + 1}` : 'Mijn atelier'));
  if (new Set(names.map((n) => n.toLowerCase())).size < names.length) { document.getElementById('startErr').textContent = 'Geef elk team een andere naam.'; return; }
  st = { ...fresh(), names, game: E.newGame(names, rng), quiz: newQuiz(), view: 'quiz' };
  render();
});

document.body.insertAdjacentHTML('afterbegin', TEXTURES);

// The shared HUB login. It is skipped on your own computer, so the app can be tried without the password.
if (!['localhost', '127.0.0.1'].includes(location.hostname)) await requireLogin(app, { hubUrl: '/', logo: 'logo.svg', title: 'Kringspel', subtitle: 'Meld je aan met de login van de Enterprise HUB.' });
render();

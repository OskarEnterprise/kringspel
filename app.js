// Screens and actions. A game runs either on one device (teams take turns) or as a session with a
// code, where every device plays its own team and only watches the others. See online.js.
import { requireLogin, logout, SESSION_KEY } from './hub-auth.js';
import { SETTINGS as S, MASTER_PASSWORD, CARDS, EVENTS, QUIZ, GROUPS, WAYS, LEER, EVENT_LEER, RANKS, STEMMEN, STIJL, KLEURNAAM } from './data.js';
import * as E from './engine.js';
import * as net from './online.js';
import { boardSvg, preview } from './board.js';
import { TEXTURES } from './iso.js';
import { art, heroArt, podiumArt } from './art.js';
import * as fx from './fx.js';

const app = document.getElementById('app');
const KEY = 'enterprise.kringspel.v2', MASTER = 'enterprise.kringspel.master'; // MASTER: code of the session this device leads
const MAX_TEAMS = 6, MAX_ONLINE = 10;
const LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname);
const rng = Math.random;
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sign = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');
const coins = (n) => `${n} ${n === 1 ? 'coin' : 'coins'}`;
const circ = (n) => `${n} circulariteit`;
const pick = (list) => list[Math.floor(rng() * list.length)];

// view: start | lobby | style | quiz | quizdone | ready | round | wait | between | end
const fresh = () => ({ view: 'start', names: [''], game: null, turn: 0, ready: -1, quiz: null, undo: [], filter: 'all', on: null });
let st = fresh();
let sess = null;          // online: the live session { meta, teams }
let uid = null, stop = null, linked = true;
let look = null;          // key of the team whose map is shown; null = your own
let justBought = [];      // cards that drop onto the map in the next render only
let form = { code: net.cleanCode(new URLSearchParams(location.search).get('code')), naam: '', error: '', busy: false, more: false, master: false, merror: '' };

function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* private mode: play on without saving */ } }
function load() { try { const s = JSON.parse(localStorage.getItem(KEY)); return s && (s.game || s.on) ? s : null; } catch { return null; } }
const forget = () => localStorage.removeItem(KEY);
const team = () => st.game.teams[st.turn];
const setTeam = (t) => { st.game.teams[st.turn] = t; };
const multi = () => st.game.teams.length > 1;
const isHost = () => !!(st.on && sess?.meta && sess.meta.host === uid);
const newQuiz = () => ({ i: 0, right: 0, picked: null, order: QUIZ.map((q) => E.shuffle(q.antwoorden.map((_, i) => i), rng)) });
const newStyle = () => ({ schoen: pick(STIJL.schoen), dak: pick(STIJL.dak), vorm: pick(Object.keys(STIJL.vorm)), vlag: pick(Object.keys(STIJL.vlag)) });

/* ---------- teams, on this device or another one ---------- */
const num = (v) => (Number.isFinite(v) ? v : 0);
/** Another device wrote this, so keep only what we know and expect. */
function clean(entry) {
  let raw = {}; try { raw = JSON.parse(entry.state) ?? {}; } catch { /* unreadable: show an empty workshop */ }
  const s = raw.stijl ?? {}, ok = (v, list, d) => (list.includes(v) ? v : d), list = (v) => (Array.isArray(v) ? v : []);
  return {
    naam: String(entry.naam).slice(0, 20), coins: num(raw.coins), income: num(raw.income), points: num(raw.points), debt: num(raw.debt),
    owned: list(raw.owned).filter((i) => E.card(i)), log: list(raw.log).filter((l) => l && E.card(l.id)).map((l) => ({ id: l.id, round: num(l.round) })),
    stijl: { schoen: ok(s.schoen, STIJL.schoen, STIJL.schoen[0]), dak: ok(s.dak, STIJL.dak, STIJL.dak[0]), vorm: ok(s.vorm, Object.keys(STIJL.vorm), 'laag'), vlag: ok(s.vlag, Object.keys(STIJL.vlag), 'ster') },
    cheer: raw.cheer && typeof raw.cheer === 'object' ? { to: String(raw.cheer.to), soort: num(raw.cheer.soort), n: num(raw.cheer.n) } : null,
  };
}
/** Everyone in the game, your own team first. */
function crew() {
  if (st.on) {
    const list = Object.entries(sess?.teams ?? {}).map(([key, e]) => ({ key, me: key === uid && !!st.game, team: key === uid && st.game ? team() : clean(e), ready: key === uid && st.game ? st.ready : num(e.ready) }));
    return list.sort((a, b) => b.me - a.me || a.team.naam.localeCompare(b.team.naam));
  }
  return (st.game?.teams ?? []).map((t, i) => ({ key: String(i), me: i === st.turn, team: t, ready: i < st.turn ? st.game.round : -1 }));
}
const looked = () => { const c = crew(); return c.find((x) => x.key === look) ?? c.find((x) => x.me) ?? c[0]; };
// meta.round is a whole number while a round is played, and x.5 during the standings after round x.
const roundNow = () => (st.on ? Math.floor(sess?.meta?.round ?? 0) : st.game?.round ?? 0);
const isStanding = () => !!(st.on && sess?.meta && sess.meta.status === 'play' && sess.meta.round > roundNow());
const waysOf = (id) => WAYS.filter((w) => w.cards.includes(id));
const openWays = (t) => WAYS.filter((w) => w.cards.some((c) => t.owned.includes(c)));
const rankOf = (t) => RANKS.filter(([n]) => openWays(t).length >= n).at(-1)[1];
const entry = () => { const { naam, ...rest } = team(); return { naam, round: st.game.round, ready: st.ready, state: JSON.stringify(rest) }; };
const push = () => { if (st.on && st.game) net.saveTeam(st.on.code, entry()); };

/* ---------- shared parts ---------- */
function shell(body, status = '', wide = false) {
  const leave = st.game || st.on ? `<button class="ghost" data-do="restart">${st.on ? 'Verlaat' : 'Stop spel'}</button>` : localStorage.getItem(SESSION_KEY) ? '<button class="ghost" data-do="logout">Afmelden</button>' : '';
  return `<header class="top">
    <a class="brand" href="/"><img src="logo.svg" alt="Terug naar de HUB"><span>The Enterprise<br><b>Kringspel</b></span></a>
    <div class="who">${isHost() ? '<span class="codechip master">Master</span>' : ''}${st.on ? `<span class="codechip" title="Code van deze sessie">${st.on.code}</span>` : ''}${status}<button class="ghost" data-do="sound" aria-pressed="${fx.sound.on}">Geluid ${fx.sound.on ? 'aan' : 'uit'}</button>${leave}</div>
    <div class="wave" aria-hidden="true"></div></header>
    <p id="offline" role="status" ${st.on && !linked ? '' : 'hidden'}>Geen verbinding. Je kan verder spelen; we proberen opnieuw te verbinden.</p>
    <main class="${wide ? 'wide' : ''}">${body}</main>`;
}
const pips = () => { const r = roundNow(); return `<span class="pips" role="img" aria-label="Ronde ${r} van ${S.rounds}">${Array.from({ length: S.rounds }, (_, i) => `<i class="${i + 1 === r ? 'now' : i + 1 < r ? 'past' : ''}">${i + 1}</i>`).join('')}</span>`; };
const lane = (g) => `<i class="lane g-${g}" aria-hidden="true"></i>`;
const shoeArt = (t) => art('event-shoe', t.stijl);

/** What a card does on the map, in words. */
function effect(id, t = team()) {
  const [w] = waysOf(id);
  if (w) { const open = openWays(t).includes(w); return { group: w.group, ways: [w.id], kort: open ? `Versterkt de ${w.naam}` : `Opent de ${w.naam}`, titel: w.naam, tekst: open && !t.owned.includes(id) ? `Deze weg is al open. ${E.card(id).naam} maakt hem sterker.` : w.uitleg }; }
  const next = CARDS.filter((c) => c.needs === id);
  if (next.length) return { group: E.card(id).group, ways: [...new Set(next.flatMap((c) => waysOf(c.id).map((x) => x.id)))], kort: `Sleutel tot ${next.length} kaarten`, titel: 'Sleutelkaart', tekst: `Zelf opent dit geen weg. Je hebt het wel nodig voor ${next.map((c) => c.naam).join(', ')}.` };
  return { group: E.card(id).group, ways: [], kort: 'Geen weg, wel kans op coins', titel: 'Subsidie', tekst: `Dit opent geen weg. Lukt het, dan krijg je ${coins(S.subsidyCoins)} om er zelf een te openen.` };
}

/* ---------- the stage: a carousel of workshops ---------- */
const PLACE_BY_ROUND = ['factory', 'user', 'waste', 'shop', 'finite', 'user'];
function voice(place, t) { // someone on the map reacts to what this team built
  const v = STEMMEN[place], known = Object.entries(v.met).filter(([id]) => t.owned.includes(id)).map(([, x]) => x);
  return { wie: v.wie, tekst: pick(known.length && rng() < 0.75 ? known : v.altijd) };
}
function captionHtml(c) {
  const t = c.team;
  if (!c.me) {
    const last = t.log.slice(-3).reverse().map((l) => E.card(l.id).naam).join(', ');
    return `<div><b>Je kijkt mee bij ${esc(t.naam)}</b><span>${last ? `Laatste keuzes: ${esc(last)}.` : 'Nog niets gekozen.'}</span></div>
      ${st.on && st.game ? `<div class="cheers">${CHEERS.map((x, i) => `<button class="small ghost" data-do="cheer" data-s="${i}">${x}</button>`).join('')}</div>` : ''}${st.game ? '<button class="small" data-do="look" data-k="">Naar ons atelier</button>' : ''}`;
  }
  const v = voice(PLACE_BY_ROUND[roundNow()] ?? 'factory', t);
  return `<div><b>${v.wie}</b><span>“${v.tekst}”</span></div><small>Tik op een gebouw of een weg op de kaart.</small>`;
}
const CHEERS = ['Applaus', 'Slimme zet', 'Hou vol'];
function tabsHtml() {
  const all = crew(), now = looked();
  if (all.length < 2) return '';
  return `<button class="arrow" data-do="step" data-d="-1" aria-label="Vorig team">‹</button><div class="tabs">${all.map((c) => `<button data-do="look" data-k="${esc(c.key)}" aria-pressed="${c.key === now.key}" class="${c.me ? 'mine' : ''}">
    <i class="shoe">${shoeArt(c.team)}</i><span><b>${esc(c.team.naam)}${c.me && st.on ? ' (jij)' : ''}</b><small>${circ(c.team.points)}${st.on && sess?.meta?.status === 'play' ? (c.ready >= roundNow() ? ' · klaar' : ' · bezig') : ''}</small></span></button>`).join('')}</div><button class="arrow" data-do="step" data-d="1" aria-label="Volgend team">›</button>`;
}
function stageInner(news = []) {
  const c = looked(); if (!c) return '';
  const n = openWays(c.team).length;
  return `<nav class="carousel" id="tabs" aria-label="Teams">${tabsHtml()}</nav>
    <div class="boardwrap ${c.me ? 'mine' : 'other'}" data-key="${esc(c.key)}">
      <div class="plate"><b>${esc(c.team.naam)}</b><span>${rankOf(c.team)}</span><i class="meter" role="img" aria-label="${n} van ${WAYS.length} wegen open">${WAYS.map((w) => `<u class="g-${w.group} ${openWays(c.team).includes(w) ? 'on' : ''}"></u>`).join('')}</i></div>
      ${boardSvg({ ...c.team, naam: esc(c.team.naam) }, news)}</div>
    <div class="caption" id="caption">${captionHtml(c)}</div>`;
}
const stage = (news) => `<section class="stage" id="stage" aria-label="Ateliers">${stageInner(news)}</section>`;
function redrawStage(news = [], slide = 0) {
  const el = $('#stage'); if (!el) return;
  const t = el.querySelector('.board')?.getCurrentTime?.() ?? 0, scroll = el.querySelector('.tabs')?.scrollLeft ?? 0;
  el.innerHTML = stageInner(news);
  el.querySelector('.board')?.setCurrentTime?.(t);
  const tabs = el.querySelector('.tabs'); if (tabs) { tabs.scrollLeft = scroll; tabs.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
  if (slide && !matchMedia('(prefers-reduced-motion: reduce)').matches) el.querySelector('.boardwrap').animate([{ transform: `translateX(${slide * 60}px)`, opacity: 0.2 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'ease-out' });
}

/* ---------- start, lobby and own workshop ---------- */
function vStart() {
  const saved = load();
  return shell(`<section class="intro">
    <div class="lead"><h1>Maak van je lijn een <span class="hl">kring</span></h1>
      <p>Jullie leiden een schoenenatelier. In ${S.rounds} rondes bouwen jullie een stad waar niets verloren gaat. Elke keuze opent een nieuwe weg, of kost jullie de volgende.</p></div>
    <div class="scene heroscene">${heroArt()}</div>
    <div class="rules facts"><p><b>Coins</b> heb je nodig om te investeren. <b>Circulariteit</b> bepaalt wie wint.</p>
      <ul><li>Je doet hoogstens ${S.buysPerRound} investeringen per ronde.</li><li>Circulariteit krijg je één keer. Inkomen krijg je elke ronde.</li><li>Vanaf ronde ${S.eventsFrom} gebeurt er telkens iets onverwachts.</li><li>Op het einde tellen ${S.coinsPerPoint} coins als 1 circulariteit.</li></ul></div>
    <div class="panel">
      <form id="joinForm"><h2>Doe mee met je team</h2>
        <label>Code van de sessie<input name="code" class="code" maxlength="5" value="${esc(form.code)}" autocomplete="off" autocapitalize="characters" spellcheck="false" required></label>
        <label>Naam van jullie atelier<input name="naam" maxlength="20" value="${esc(form.naam)}" autocomplete="off" required></label>
        <p class="err" id="formErr" role="alert">${esc(form.error)}</p>
        <button type="submit" ${form.busy ? 'disabled' : ''}>${form.busy ? 'Verbinden…' : 'Stap binnen'}</button></form>
      <div class="or"><span>Geef jij de workshop?</span></div>
      ${form.master ? masterForm() : '<button class="ghost" data-do="master">Meld je aan als master</button>'}
      ${saved?.game && !saved.on ? '<button class="ghost" data-do="resume">Ga verder met het spel op dit toestel</button>' : ''}
      ${form.more ? `<form id="startForm"><h2>Op één toestel</h2>${st.names.map((n, i) => `<div class="teamrow"><label>Team ${i + 1}<input name="t${i}" maxlength="20" value="${esc(n)}" autocomplete="off"></label>${st.names.length > 1 ? `<button type="button" class="ghost small" data-do="delteam" data-i="${i}" aria-label="Verwijder team ${i + 1}">✕</button>` : ''}</div>`).join('')}
        ${st.names.length < MAX_TEAMS ? '<button type="button" class="ghost" data-do="addteam">Team toevoegen</button>' : ''}<p class="err" id="startErr" role="alert"></p><button type="submit">Start het spel</button></form>` : '<button class="link" data-do="more">Liever oefenen op één toestel?</button>'}
    </div></section>`);
}

function masterForm() {
  const code = localStorage.getItem(MASTER), off = form.busy ? 'disabled' : '';
  return `<form id="masterForm"><h2>Master</h2><p>De master leidt het spel: teams toelaten, rondes starten en de tussenstand tonen.</p>
    <label>Wachtwoord<input name="pass" type="password" autocomplete="off" required></label>
    <p class="err" id="masterErr" role="alert">${esc(form.merror)}</p>
    ${code ? `<button type="submit" value="back" ${off}>Ga verder met sessie ${esc(code)}</button>` : ''}<button type="submit" value="new" class="${code ? 'ghost' : ''}" ${off}>${form.busy ? 'Verbinden…' : 'Start een nieuwe sessie'}</button></form>`;
}
function styleEditor(t) {
  const s = t.stijl, sw = (k, title) => `<fieldset><legend>${title}</legend><div class="swatches">${STIJL[k].map((c) => `<button type="button" data-do="style" data-k="${k}" data-v="${c}" aria-pressed="${s[k] === c}" aria-label="${KLEURNAAM[c]}" style="--c:${c}"></button>`).join('')}</div></fieldset>`;
  const ch = (k, title) => `<fieldset><legend>${title}</legend><div class="seg">${Object.entries(STIJL[k]).map(([v, n]) => `<button type="button" data-do="style" data-k="${k}" data-v="${v}" aria-pressed="${s[k] === v}">${n}</button>`).join('')}</div></fieldset>`;
  return `<div class="styler" id="styler"><div class="scene pair"><div>${art('place-factory', s)}</div><div>${shoeArt(t)}</div></div>
    <div class="choices">${ch('vorm', 'Jullie schoen')}${sw('schoen', 'Kleur van de schoen')}${sw('dak', 'Dak van het atelier')}${ch('vlag', 'Vlag')}</div></div>`;
}
function vStyle() {
  return shell(`<section class="narrow wide"><p class="eyebrow">${esc(team().naam)}</p><h1>Richt jullie atelier in</h1><p>Deze schoen en dit gebouw zie je straks overal terug op jullie kaart.</p>${styleEditor(team())}
    <button data-do="styledone">Klaar, start de quiz</button></section>`);
}

function vLobby() {
  const link = `${location.origin}${location.pathname}?code=${st.on.code}`;
  return shell(`<section class="lobby"><div>
      <p class="eyebrow">${isHost() ? 'Jouw sessie' : 'Jullie zijn binnen'}</p><h1>${isHost() ? 'Deel deze code' : 'Wachten op de start'}</h1>
      <div class="bigcode" aria-label="Code ${st.on.code.split('').join(' ')}">${[...st.on.code].map((c) => `<span>${c}</span>`).join('')}</div>
      ${isHost() ? `<p>Elk team surft op zijn eigen computer naar <b>${esc(link.replace(/^https?:\/\//, '').replace(/\?.*/, ''))}</b> en vult de code in.</p><button class="ghost small" data-do="copy" data-t="${esc(link)}">Kopieer de link</button>` : '<p>De master start het spel zodra iedereen er is.</p>'}
      <h2 class="gap">Teams</h2><div id="crewlist">${crewList()}</div>
      ${masterTools()}</div>
    <div>${st.game ? `<h2>Richt jullie atelier intussen in</h2><p>Deze schoen en dit gebouw zie je straks overal terug op jullie kaart.</p>${styleEditor(team())}` : `<div class="scene">${art('place-factory')}</div>`}</div></section>
    ${isHost() ? `<div class="actionbar" id="hostbar">${hostBar()}</div>` : ''}`, '', true);
}
/** For the master: where a team stands right now. */
function figuresOf({ team: t }) {
  const r = roundNow(), n = t.log.filter((l) => l.round === r).length;
  return `${circ(t.points)} · ${coins(t.coins)}${r ? ` · ${n} van ${S.buysPerRound} gekozen` : ' · quiz'}`;
}
function masterTools() {
  if (!isHost()) return '';
  return `<h2 class="gap">Beheer</h2><div class="tools">${sess.meta.status === 'play' && roundNow() ? '<button class="ghost small" data-do="stopgame">Stop het spel en toon de eindstand</button>' : ''}<button class="ghost small" data-do="closesession">Sluit de sessie en wis alles</button></div>`;
}
function crewList() {
  const all = crew(), play = sess?.meta?.status === 'play';
  if (!all.length) return '<p class="hint">Nog geen teams. Ze verschijnen hier vanzelf.</p>';
  return `<ul class="crew">${all.map((c) => `<li><i class="shoe">${shoeArt(c.team)}</i><b>${esc(c.team.naam)}${play && isHost() ? `<small>${figuresOf(c)}</small>` : ''}</b>${play ? `<span class="state ${c.ready >= roundNow() ? 'done' : ''}">${c.ready >= roundNow() ? 'Klaar' : 'Bezig'}</span>` : ''}${isHost() && !c.me ? `<button class="ghost small" data-do="kick" data-k="${esc(c.key)}" aria-label="Verwijder ${esc(c.team.naam)}">✕</button>` : ''}</li>`).join('')}</ul>`;
}
function hostBar() {
  const all = crew(), r = roundNow(), stand = isStanding(), done = all.filter((c) => c.ready >= r).length, lobby = sess?.meta?.status === 'lobby';
  const text = lobby ? 'Start het spel' : r === 0 ? 'Start ronde 1' : stand ? `Start ronde ${r + 1}` : r < S.rounds ? 'Toon de tussenstand' : 'Toon de eindstand';
  return `<span class="hosttext">${lobby ? `${all.length} ${all.length === 1 ? 'team' : 'teams'} binnen` : stand ? `Tussenstand na ronde ${r}` : `${done} van ${all.length} klaar`}</span><button data-do="advance" class="${lobby || stand || done < all.length ? '' : 'pulse'}" ${all.length ? '' : 'disabled'}>${text}</button>`;
}

/* ---------- quiz ---------- */
function vQuiz() {
  const q = st.quiz, item = QUIZ[q.i], done = q.picked !== null;
  return shell(`<section class="duo"><div class="scene q${q.i % 3}">${art(item.beeld, team().stijl)}</div><div><p class="eyebrow">${esc(team().naam)} · vraag ${q.i + 1} van ${QUIZ.length}</p>
    <h1>${esc(item.vraag)}</h1>
    <div class="answers">${q.order[q.i].map((a) => `<button class="answer ${done ? (a === 0 ? 'right' : a === q.picked ? 'wrong' : '') : ''}" data-do="answer" data-a="${a}" ${done ? 'disabled' : ''}>${done && a === 0 ? '✓ ' : done && a === q.picked ? '✕ ' : ''}${esc(item.antwoorden[a])}</button>`).join('')}</div>
    ${done ? `<p class="explain" role="status"><b>${q.picked === 0 ? 'Juist.' : 'Niet juist.'}</b> ${esc(item.uitleg)}</p><button data-do="nextq">${q.i + 1 < QUIZ.length ? 'Volgende vraag' : 'Bekijk jullie startkapitaal'}</button>` : `<p class="hint">Vanaf ${S.quizBonusFrom} juiste antwoorden krijg je een extra coin.</p>`}</div></section>`);
}
function vQuizDone() {
  const t = team(), bonus = t.quiz >= S.quizBonusFrom, last = st.turn + 1 >= st.game.teams.length;
  return shell(`<section class="duo"><div class="scene ${bonus ? 'q1' : 'q0'}">${art(bonus ? 'event-support' : 'place-factory', t.stijl)}</div><div><p class="eyebrow">${esc(t.naam)}</p><h1>${t.quiz} van ${QUIZ.length} juist</h1>
    <p>${bonus ? 'Jullie verdienen een extra coin.' : `Geen extra coin deze keer. Je had er ${S.quizBonusFrom} juist nodig.`} Jullie starten ronde 1 met ${coins(t.coins + t.income)}.</p>
    <button data-do="quiznext">${st.on ? 'Wij zijn klaar' : last ? 'Start ronde 1' : `Geef door aan ${esc(st.game.teams[st.turn + 1].naam)}`}</button></div></section>`);
}
function vReady() {
  return shell(`<section class="duo"><div class="scene q${(st.turn + 1) % 3}">${art('place-factory', team().stijl)}</div><div><p class="eyebrow">Ronde ${st.game.round} · ${rankOf(team())}</p><h1>${esc(team().naam)} is aan de beurt</h1><button data-do="go">Open ons atelier</button></div></section>`, pips());
}

/* ---------- a round ---------- */
function newsHtml(t) {
  return t.news.map((n) => {
    if (n.type === 'subsidy') return `<div class="news ${n.ok ? 'good' : 'bad'}"><i class="pic">${art('subsidy')}</i><b>${n.ok ? 'Subsidie goedgekeurd' : 'Subsidie afgekeurd'}</b><span>${n.ok ? `Je krijgt ${coins(S.subsidyCoins)} en 1 circulariteit.` : t.tries < S.subsidyTries ? 'Je mag nog één keer aanvragen.' : 'Je kan niet opnieuw aanvragen.'}</span></div>`;
    if (n.type === 'autoloan') return `<div class="news bad"><b>Je zat onder nul</b><span>De bank betaalt ${coins(n.value)}. Dat kost je op het einde ${circ(n.value)}.</span></div>`;
    if (n.type === 'event') { const e = EVENTS[n.id], good = n.value > 0 || n.id === 'support'; return `<div class="news event ${n.value < 0 ? 'bad' : good ? 'good' : ''}"><i class="pic">${art(`event-${n.id}`)}</i><div><b>${esc(e.naam)}</b><span>${esc(e.tekst)}</span><em>${esc(EVENT_LEER[n.id])}</em></div>${n.id === 'support' ? '' : `<strong>${n.value ? `${sign(n.value)} ${Math.abs(n.value) === 1 ? 'coin' : 'coins'}` : 'Geen verlies'}</strong>`}</div>`; }
    return '';
  }).join('');
}
const WHY = { owned: 'In bezit', pending: 'Aangevraagd', limit: 'Maximum bereikt', tries: 'Al twee keer aangevraagd', late: 'Te laat dit spel', coins: 'Te weinig coins' };
function cardState(c) {
  const t = team(), g = st.game, ev = E.eventFor(g), why = E.blocked(t, c.id, g.round, ev), sub = c.id === 'subsidy';
  return { why, sub, cost: E.costOf(c.id, g.round, ev), full: c.cost === 'R' ? g.round : c.cost, label: why === 'needs' ? `Eerst ${E.card(c.needs).naam}` : why ? WHY[why] : sub ? 'Aanvragen' : 'Investeer' };
}
const figures = (c, s) => `<dl><div><dt>Kost</dt><dd>${s.cost < s.full ? `<s>${s.full}</s> ` : ''}${s.cost}</dd></div><div><dt>Circulariteit</dt><dd>${s.sub ? `${c.points}?` : `+${c.points}`}</dd></div><div><dt>${s.sub ? 'Coins' : 'Per ronde'}</dt><dd>${s.sub ? `${S.subsidyCoins}?` : sign(c.income)}</dd></div></dl>`;
function cardHtml(c) {
  const s = cardState(c), e = effect(c.id), unlocked = c.needs && justBought.includes(c.needs);
  return `<article class="inv g-${c.group} ${s.why ? 'no' : ''} ${s.why === 'owned' ? 'owned' : ''} ${unlocked ? 'unlocked' : ''}" data-inv="${c.id}">
    <button class="pic" data-do="info" data-id="${c.id}" aria-label="Meer uitleg over ${esc(c.naam)}">${art(c.id, team().stijl)}<span>Uitleg</span></button>
    <div class="txt"><h3>${esc(c.naam)}</h3><p class="opens">${lane(c.group)}${esc(e.kort)}</p><p>${esc(c.tekst)}${c.cost === 'R' ? ' De kost stijgt elke ronde met 1.' : ''}</p></div>
    <div class="deal">${figures(c, s)}<button data-do="buy" data-id="${c.id}" ${s.why ? 'disabled' : ''} aria-label="${esc(`${s.label}: ${c.naam}`)}">${esc(s.label)}</button></div></article>`;
}
function vRound() {
  const t = team(), g = st.game, left = S.buysPerRound - t.bought.length, ev = E.eventFor(g);
  const show = (c) => st.filter === 'all' || (st.filter === 'can' ? !E.blocked(t, c.id, g.round, ev) : c.group === st.filter);
  const groups = Object.entries(GROUPS).map(([id, gr]) => { const list = CARDS.filter((c) => c.group === id && show(c)); return list.length ? `<section class="set g-${id}"><h3 class="sethead">${lane(id)}<b>${gr.naam}</b><span>${gr.uitleg}</span></h3>${list.map(cardHtml).join('')}</section>` : ''; }).join('');
  return shell(`
    <section class="hud"><div><p class="eyebrow">Ronde ${g.round} van ${S.rounds} · ${rankOf(t)}</p><h1>${esc(t.naam)}</h1></div>
      <div class="stats"><div class="stat coin"><b id="n-coins">${t.coins}</b><span>coins</span></div><div class="stat"><b id="n-income">${sign(t.income)}</b><span>per ronde</span></div><div class="stat pt"><b id="n-points">${t.points}</b><span>circulariteit</span></div>${t.debt ? `<div class="stat debt"><b>−${t.debt}</b><span>lening</span></div>` : ''}</div></section>
    ${newsHtml(t)}
    ${t.canLoan ? `<div class="news"><b>Geen coins meer?</b><span>Je kan één keer per spel ${coins(S.loan)} lenen. Dat kost je op het einde ${circ(S.loan)}.</span><button class="ghost small" data-do="loan">Leen ${coins(S.loan)}</button></div>` : ''}
    <div class="play">${stage(justBought)}
      <section class="shop" aria-label="Investeringen"><div class="cardhead"><h2>${left ? `Nog ${left} ${left === 1 ? 'investering' : 'investeringen'}` : 'Klaar met investeren'}</h2></div>
        <div class="filters" role="group" aria-label="Toon kaarten"><button data-do="filter" data-f="all" aria-pressed="${st.filter === 'all'}">Alle</button><button data-do="filter" data-f="can" aria-pressed="${st.filter === 'can'}">Nu mogelijk</button>${Object.entries(GROUPS).map(([id, gr]) => `<button class="g-${id}" data-do="filter" data-f="${id}" aria-pressed="${st.filter === id}">${lane(id)}${gr.naam}</button>`).join('')}</div>
        ${groups || '<p class="empty">Hier is nu geen investering mogelijk.</p>'}</section></div>
    <div class="actionbar"><button class="ghost" data-do="undo" ${st.undo.length ? '' : 'disabled'}>Maak ongedaan</button><button data-do="close" class="${left ? '' : 'pulse'}">Sluit ronde ${g.round} af</button></div>`, pips(), true);
}

/** What a team did in one round, with the lesson behind it. */
function lessons(t, round) {
  const l = t.log.filter((x) => x.round === round);
  if (!l.length) return '<p class="hint">Jullie kochten niets. Sparen kan ook een plan zijn.</p>';
  return `<ul class="lessons">${l.map(({ id }) => `<li class="g-${E.card(id).group}"><i>${art(id, t.stijl)}</i><div><b>${esc(E.card(id).naam)}</b><span>${esc(LEER[id].waarom)}</span><em>${esc(LEER[id].vraag)}</em></div></li>`).join('')}</ul>`;
}
function vWait() { // online: waiting for the others, or the host's overview
  const r = roundNow(), mine = !!st.game;
  return shell(`<section class="hud"><div><p class="eyebrow">${r ? `Ronde ${r} van ${S.rounds}` : 'Quiz'}</p><h1>${mine ? 'Jullie zijn klaar' : 'Zo bouwen de teams'}</h1></div></section>
    <div class="play">${stage()}<section class="side"><h2>Wie is klaar?</h2><div id="crewlist">${crewList()}</div>
      ${mine && r ? `<h2 class="gap">Dit deden jullie</h2>${lessons(team(), r)}` : mine ? '<p>Zodra iedereen klaar is, start ronde 1.</p>' : '<p class="hint">Bekijk een team door op zijn naam te klikken. Jij beslist wanneer iedereen de tussenstand ziet.</p>'}${masterTools()}</section></div>
    ${isHost() ? `<div class="actionbar" id="hostbar">${hostBar()}</div>` : ''}`, pips(), true);
}

const table = (rows) => `<ol class="rank">${rows.map((r) => `<li class="${r.place === 1 ? 'first' : ''}"><b>${r.place}</b><span>${esc(r.team.naam)}</span><small>${circ(r.team.points)} · ${coins(r.team.coins)}${r.team.debt ? ` · lening −${r.team.debt}` : ''} · ${rankOf(r.team)}</small><strong>${r.score}</strong></li>`).join('')}</ol>`;
/** The standings after a round: who stands where, what they chose, and who moved up. */
function standings() {
  const all = crew(), r = roundNow(), rows = E.ranking(all.map((c) => c.team)), who = (row) => all.find((c) => c.team === row.team);
  st.places ??= {}; st.places[r] = Object.fromEntries(rows.map((x) => [who(x).key, x.place]));
  const move = (key, place) => { const d = (st.places[r - 1]?.[key] ?? place) - place; return !st.places[r - 1] ? '' : d ? `<em class="${d > 0 ? 'up' : 'down'}">${Math.abs(d)} ${Math.abs(d) === 1 ? 'plaats' : 'plaatsen'} ${d > 0 ? 'gestegen' : 'gezakt'}</em>` : '<em>Zelfde plaats</em>'; };
  return `<div class="scene flat">${podiumArt(rows)}</div><ol class="rank stand">${rows.map((x, i) => {
    const c = who(x), t = x.team, bought = t.log.filter((l) => l.round === r);
    return `<li class="${x.place === 1 ? 'first' : ''}" style="--i:${rows.length - 1 - i}"><b>${x.place}</b><span>${esc(t.naam)}${c.me && st.on ? ' (jij)' : ''} ${move(c.key, x.place)}</span><small>${circ(t.points)} · ${coins(t.coins)}${t.debt ? ` · lening −${t.debt}` : ''} · ${rankOf(t)}</small><strong>${x.score}</strong>
      <div class="chips">${bought.map((l) => `<i class="chip g-${E.card(l.id).group}">${esc(E.card(l.id).naam)}</i>`).join('') || '<small>Niets gekocht deze ronde</small>'}</div></li>`; }).join('')}</ol>`;
}
function vBetween() {
  const r = roundNow();
  return shell(`<section class="between"><div><p class="eyebrow">Einde van ronde ${r} van ${S.rounds}</p><h1>Tussenstand</h1><div id="standings">${standings()}</div>
      <p class="hint">Score = circulariteit + 1 per ${S.coinsPerPoint} coins, min je lening.</p></div>
    <div>${st.on && st.game ? `<h2>Dit deden jullie</h2>${lessons(team(), r)}<p class="hint">De master start ronde ${r + 1}.</p>` : `<h2>Praat erover</h2><ul class="rules"><li>Welke keuze van deze ronde had het meeste effect?</li><li>Wie spaart er, en waarvoor?</li><li>Welke weg wil je volgende ronde openen?</li></ul>`}${masterTools()}</div></section>
    ${st.on ? (isHost() ? `<div class="actionbar" id="hostbar">${hostBar()}</div>` : '') : `<div class="actionbar"><button data-do="nextround">Start ronde ${r + 1}</button></div>`}`, pips(), true);
}
function recap(t) { return `<ol class="recap">${Array.from({ length: S.rounds }, (_, i) => `<li>${t.log.filter((x) => x.round === i + 1).map((x) => `<span class="chip g-${E.card(x.id).group}">${esc(E.card(x.id).naam)}</span>`).join(' ') || 'Niets gekocht'}</li>`).join('')}</ol>`; }
function vEnd() {
  const all = crew(), rows = E.ranking(all.map((c) => c.team)), win = rows.filter((r) => r.place === 1), solo = all.length === 1;
  return shell(`<section class="ending"><div><p class="eyebrow">Eindscore</p>
      <h1>${solo ? `Je haalt <span class="hl">${circ(rows[0].score)}</span>` : win.length > 1 ? 'Gelijke stand' : `<span class="hl">${esc(win[0].team.naam)}</span> wint`}</h1>
      <div class="scene flat">${podiumArt(rows)}</div>${table(rows)}<p class="hint">Score = circulariteit + 1 per ${S.coinsPerPoint} coins, min je lening.</p></div>
    <div><h2>Wandel door de ateliers</h2>${stage()}<h2 class="gap">Keuzes per ronde</h2><div id="recap">${recap(looked().team)}</div>
      <h2 class="gap">Praat erover</h2><ul class="rules"><li>Welke investering hielp zowel je circulariteit als je inkomen?</li><li>Wat zou je in ronde 1 anders doen?</li><li>Welke weg zou jullie eigen organisatie als eerste kunnen openen?</li></ul>
      ${st.on ? (isHost() ? '<button data-do="closesession">Sluit de sessie en wis de gegevens</button>' : '') : '<button data-do="again">Speel opnieuw</button>'}</div></section>`, '', true);
}

const VIEWS = { start: vStart, lobby: vLobby, style: vStyle, quiz: vQuiz, quizdone: vQuizDone, ready: vReady, round: vRound, wait: vWait, between: vBetween, end: vEnd };
function render(top = true) {
  const y = window.scrollY, t = $('.board')?.getCurrentTime?.() ?? 0, tabs = $('.tabs')?.scrollLeft ?? 0;
  app.innerHTML = VIEWS[st.view]();
  if (st.game || st.on) save();
  $('.board')?.setCurrentTime?.(t); if ($('.tabs')) $('.tabs').scrollLeft = tabs;
  justBought = [];
  window.scrollTo(0, top ? 0 : y);
}
/** Online news from other teams: refresh only what changed, so hovering, typing and scrolling go on. */
function refresh(changed = {}) {
  const set = (id, html) => { const e = $(id); if (e) e.innerHTML = html; };
  const left = $('.tabs')?.scrollLeft ?? 0; set('#tabs', tabsHtml()); if ($('.tabs')) $('.tabs').scrollLeft = left;
  set('#crewlist', crewList()); set('#hostbar', hostBar()); if (st.view === 'between' && Object.keys(changed).length) set('#standings', standings());
  const shown = $('#stage .boardwrap')?.dataset.key, now = looked()?.key;
  if ($('#stage') && (shown !== now || (changed[shown] && shown !== uid))) redrawStage(changed[shown] ?? []);
  if (st.view === 'end' && looked()) set('#recap', recap(looked().team));
}

/* ---------- card details ---------- */
function info(id) {
  const c = E.card(id), s = cardState(c), e = effect(id), l = LEER[id];
  const d = $('#info') ?? document.body.appendChild(Object.assign(document.createElement('dialog'), { id: 'info' }));
  d.className = `g-${c.group}`; d.setAttribute('aria-label', c.naam);
  d.innerHTML = `<div class="pic">${art(id, team().stijl)}<span class="grp">${GROUPS[c.group].naam}</span></div><div class="body"><h2>${esc(c.naam)}</h2><p class="opens">${lane(c.group)}${esc(e.kort)}</p>
    <dl class="learn"><dt>Strategie</dt><dd>${esc(l.r)}</dd><dt>Waarom circulair?</dt><dd>${esc(l.waarom)}</dd><dt>De keerzijde</dt><dd>${esc(l.keerzijde)}</dd></dl><p class="ask">${esc(l.vraag)}</p>
    ${figures(c, s)}<div class="row"><button class="ghost" data-do="closeinfo">Terug</button><button data-do="buy" data-id="${id}" ${s.why ? 'disabled' : ''}>${esc(s.label)}</button></div></div>`;
  d.showModal();
}

/* ---------- preview on the map ---------- */
let shownFor = null, quiet = 0; // quiet: right after buying, the opening road gets the attention
function hover(id) {
  if (st.view !== 'round' || shownFor === id) return;
  shownFor = id;
  if (look !== null && looked() && !looked().me) { look = null; redrawStage(); }
  const e = effect(id); preview($('#stage .board'), [id], e.ways);
  const cap = $('#caption'); if (cap) cap.innerHTML = `<div>${lane(e.group)}<b>${esc(e.titel)}</b><span>${esc(e.tekst)}</span></div>`;
}
function hoverWay(wayId) {
  if (shownFor === `w:${wayId}`) return;
  shownFor = `w:${wayId}`;
  const w = WAYS.find((x) => x.id === wayId), c = looked(); preview($('#stage .board'), null, [wayId]);
  for (const el of $$('.inv')) el.classList.toggle('linked', !!c?.me && w.cards.includes(el.dataset.inv));
  const cap = $('#caption'); if (cap) cap.innerHTML = `<div>${lane(w.group)}<b>${esc(w.naam)}</b><span>${esc(w.uitleg)} ${openWays(c.team).includes(w) ? 'Deze weg is open.' : `Open hem met ${w.cards.map((i) => E.card(i).naam).join(' of ')}.`}</span></div>`;
}
function hoverEnd() {
  if (shownFor === null) return;
  shownFor = null; preview($('#stage .board'), null, null);
  for (const el of $$('.inv.linked')) el.classList.remove('linked');
  const cap = $('#caption'), c = looked(); if (cap && c) cap.innerHTML = captionHtml(c);
}
function track(target) {
  if (!target?.closest || Date.now() < quiet) return;
  const inv = target.closest('[data-inv]'), way = target.closest('#stage [data-way]');
  if (inv) hover(inv.dataset.inv); else if (way) hoverWay(way.dataset.way); else if (!target.closest('#caption')) hoverEnd();
}
document.addEventListener('pointerover', (e) => track(e.target));
document.addEventListener('focusin', (e) => { if (e.target.closest('[data-inv]')) track(e.target); });

/* ---------- online session ---------- */
function connect(code) {
  stop?.();
  const go = (c) => net.watch(c, onTree, (ok) => { if (ok !== linked) { linked = ok; const o = $('#offline'); if (o) o.hidden = ok; } });
  stop = go(code);
}
function leave(message) { stop?.(); stop = null; sess = null; look = null; forget(); st = fresh(); render(); if (message) fx.toast(esc(message), '#F395C7', 9000); }
function onTree(tree) {
  if (!st.on) return;
  if (!tree?.meta) { if (st.view === 'end') { stop?.(); stop = null; forget(); return; } return leave('De master heeft de sessie gesloten.'); }
  const before = sess; sess = tree;
  if (st.game && !tree.teams?.[uid]) return leave('Jullie team zit niet meer in deze sessie.');
  const { status } = tree.meta, round = roundNow(), stand = isStanding(), changed = {};
  for (const [key, e] of Object.entries(tree.teams ?? {})) {
    const old = before?.teams?.[key];
    if (key === uid || old?.state === e.state) continue;
    const t = clean(e), was = old ? clean(old) : null, news = was ? t.owned.filter((i) => !was.owned.includes(i)) : [];
    changed[key] = news;
    if (!before) continue;
    if (!was) { fx.toast(`<b>${esc(t.naam)}</b> is binnen`); fx.play('tap'); }
    for (const id of news) { const w = waysOf(id).find((x) => !openWays(was).includes(x)); fx.toast(`<b>${esc(t.naam)}</b> ${w ? `opent de ${esc(w.naam)}` : `koopt ${esc(E.card(id).naam)}`}`, GROUPS[E.card(id).group].kleur); }
    if (t.cheer && t.cheer.to === uid && t.cheer.n !== was?.cheer?.n) { fx.toast(`<b>${esc(t.naam)}:</b> ${esc(CHEERS[t.cheer.soort] ?? CHEERS[0])}!`, '#FFF200'); fx.confetti(innerWidth - 160, innerHeight - 160, 26); fx.play('good'); }
  }
  let view = st.view;
  if (status === 'end') view = 'end';
  else if (status === 'lobby') view = 'lobby';
  else if (!st.game) view = stand ? 'between' : 'wait';
  else if (round > st.game.round) {
    if (['lobby', 'quiz'].includes(st.view)) setTeam(E.applyQuiz(team(), st.quiz?.right ?? 0));
    st.game.events = tree.meta.events.split(',').filter((e) => EVENTS[e]);
    while (st.game.round < round) st.game = E.startRound(st.game, rng);
    Object.assign(st, { undo: [], filter: 'all' }); look = null; view = 'round'; push();
  } else if (st.view === 'lobby' || st.view === 'start') { st.quiz ??= newQuiz(); view = st.ready >= round ? 'wait' : round ? 'round' : 'quiz'; }
  if (stand && st.game) { // the round is over, also for a team that was still choosing
    view = 'between';
    if (st.ready < round) { st.ready = round; st.undo = []; $('#info')?.close(); if (before) setTimeout(() => fx.toast(`De master heeft ronde ${round} afgesloten.`)); push(); }
  }
  if (view === st.view && before && tree.meta.round === before.meta.round) return refresh(changed);
  const moved = view !== st.view || view === 'round';
  st.view = view; if (moved && view !== 'round') look = null;
  render(moved);
  if (before) celebrate(view);
}
function celebrate(view) { // entering a new screen
  if (view === 'round') { const t = team(), ev = t.news.find((n) => n.type === 'event'); fx.play(ev && ev.value < 0 ? 'bad' : 'round'); fx.count($('#n-coins'), t.coins - t.news.reduce((s, n) => s + (n.type === 'income' || n.type === 'event' ? n.value : n.type === 'subsidy' && n.ok ? S.subsidyCoins : 0), 0), t.coins); if (ev?.value < 0) fx.shake($('.news.event')); }
  if (view === 'between') { $('#toasts')?.replaceChildren(); fx.play('round'); if ($('.stand .first')) setTimeout(() => fx.confetti(innerWidth / 2, innerHeight / 3, 50), 500); }
  if (view === 'end') { $('#toasts')?.replaceChildren(); fx.play('win'); fx.confetti(innerWidth / 2, innerHeight / 3, 110); }
}

async function gate() { // practising on one device needs the HUB login; joining needs a code, leading the master password
  if (LOCAL) return;
  if (!crypto.subtle) throw new Error('secure');
  await requireLogin(app, { hubUrl: '/', logo: 'logo.svg', title: 'Kringspel', subtitle: 'Meld je aan met de login van de Enterprise HUB om een spel te starten.' });
}
const MESSAGES = { pass: 'Dit wachtwoord klopt niet.', gone: 'Deze sessie bestaat niet meer. Start een nieuwe.', self: 'Dit toestel leidt deze sessie al als master. Speel mee vanaf een ander toestel.', none: 'Sessies zijn nog niet gekoppeld aan een database. In SESSIES.md staat hoe dat moet. Je kan wel al oefenen op één toestel.', code: 'We vinden geen sessie met deze code. Kijk je hem even na?', started: 'Dit spel is al begonnen.', full: `Deze sessie zit vol (${MAX_ONLINE} teams).`, naam: 'Een ander team gebruikt deze naam al.', offline: 'We krijgen geen verbinding. Probeer het zo meteen opnieuw.', auth: 'De database weigert nieuwe toestellen. Staat anoniem aanmelden aan? Zie SESSIES.md.', denied: 'De database weigert dit. Zijn de regels ingesteld? Zie SESSIES.md.', secure: 'Start een sessie op de computer met de server zelf, of via https.' };
const say = (e) => MESSAGES[e.message] ?? MESSAGES.offline;

async function join(code, naam) {
  if (!(await net.available())) throw new Error('none');
  uid = await net.deviceId();
  const s = code.length === 5 ? await net.get(code) : null;
  if (!s?.meta) throw new Error('code');
  if (s.meta.host === uid) throw new Error('self');
  const mine = s.teams?.[uid];
  if (mine) { // this device already plays here: pick up where it stopped
    const saved = load(); let raw = {}; try { raw = JSON.parse(mine.state); } catch { /* start clean */ }
    if (saved?.on?.code === code && saved.game) st = saved;
    else { const g = E.newGame([mine.naam], rng); g.teams[0] = { ...g.teams[0], ...raw }; g.round = mine.round; g.events = s.meta.events.split(','); st = { ...fresh(), game: g, ready: mine.ready, on: { code } }; st.view = 'start'; }
  } else {
    if (s.meta.status !== 'lobby') throw new Error('started');
    const others = Object.values(s.teams ?? {});
    if (others.length >= MAX_ONLINE) throw new Error('full');
    if (others.some((t) => t.naam.toLowerCase() === naam.toLowerCase())) throw new Error('naam');
    const g = E.newGame([naam], rng); g.teams[0].stijl = newStyle();
    st = { ...fresh(), view: 'lobby', game: g, on: { code } };
    try { await net.joinTeam(code, entry()); } catch (e) { st = fresh(); throw e; }
  }
  sess = null; save(); connect(code);
}

/** The master starts a session, or returns to the one this device was leading. */
async function lead(pass, back) {
  keepForm(); form.merror = '';
  const fail = (e) => { form.busy = false; form.merror = say(e); render(false); $('#masterForm [name=pass]')?.focus(); };
  if (pass.trim() !== MASTER_PASSWORD) return fail(new Error('pass'));
  form.busy = true; render(false);
  try {
    if (!(await net.available())) throw new Error('none');
    uid = await net.deviceId();
    let code = localStorage.getItem(MASTER);
    if (back) { if ((await net.get(code))?.meta?.host !== uid) { localStorage.removeItem(MASTER); throw new Error('gone'); } }
    else code = await net.create(E.newGame([''], rng).events);
    localStorage.setItem(MASTER, code); Object.assign(form, { busy: false, master: false });
    st = { ...fresh(), view: 'start', on: { code } }; sess = null; save(); connect(code);
  } catch (e) { fail(e); }
}

/* ---------- actions ---------- */
function beginRound() { st.game = E.startRound(st.game, rng); st.turn = 0; st.undo = []; st.filter = 'all'; st.view = multi() ? 'ready' : 'round'; }
const readNames = () => { const f = $('#startForm'); if (f) st.names = st.names.map((_, i) => f[`t${i}`].value); };
const keepForm = () => { const f = $('#joinForm'); if (f) { form.code = net.cleanCode(f.code.value); form.naam = f.naam.value; } };
async function busy(job) { keepForm(); form.error = ''; form.busy = true; render(false); try { await job(); form.busy = false; } catch (e) { form.busy = false; form.error = say(e); render(false); } }

const DO = {
  logout() { logout(); location.reload(); },
  sound(_, b) { fx.sound.on = !fx.sound.on; b.textContent = `Geluid ${fx.sound.on ? 'aan' : 'uit'}`; b.setAttribute('aria-pressed', fx.sound.on); fx.play('tap'); },
  async more() { keepForm(); await gate().then(() => { form.more = true; }, (e) => { form.error = say(e); }); render(false); },
  addteam() { keepForm(); readNames(); st.names.push(''); render(false); $(`[name=t${st.names.length - 1}]`).focus(); },
  delteam(d) { keepForm(); readNames(); st.names.splice(+d.i, 1); render(false); },
  async resume() { await gate().catch(() => {}); st = load() || st; render(); },
  restart() {
    if (!confirm(st.on ? (isHost() ? 'Je bent de master. Zonder jou kan het spel niet verder. Toch verlaten? Met het masterwachtwoord kan je op dit toestel terugkomen.' : 'Deze sessie verlaten? Met dezelfde code kan je op dit toestel terugkomen.') : 'Het spel stoppen? Je kan het later hervatten via het startscherm.')) return;
    if (st.on) { if (!isHost()) form.code = st.on.code; form.naam = st.game ? team().naam : ''; stop?.(); stop = null; sess = null; forget(); }
    look = null; st = fresh(); render();
  },
  again() { const names = st.game.teams.map((t) => t.naam); forget(); st = { ...fresh(), names }; form.more = true; look = null; render(); },
  master() { keepForm(); form.master = true; render(false); $('#masterForm [name=pass]').focus(); },
  async stopgame() { if (!confirm('Het spel nu stoppen? Iedereen ziet dan meteen de eindstand.')) return; try { await net.setMeta(st.on.code, { status: 'end' }); } catch (e) { fx.toast(esc(say(e)), '#F395C7'); } },
  copy(d, b) { navigator.clipboard?.writeText(d.t).then(() => { b.textContent = 'Gekopieerd'; }, () => fx.toast(esc(d.t))); },
  kick(d) { const c = crew().find((x) => x.key === d.k); if (c && confirm(`${c.team.naam} uit de sessie halen?`)) net.removeTeam(st.on.code, d.k).catch((e) => fx.toast(esc(say(e)))); },
  async advance(_, b) {
    const { status } = sess.meta, round = roundNow(), stand = isStanding(), all = crew(), slow = all.filter((c) => c.ready < round);
    if (status === 'play' && !stand && slow.length && !confirm(`${slow.map((c) => c.team.naam).join(', ')} ${slow.length === 1 ? 'is' : 'zijn'} nog bezig. Toch verdergaan?`)) return;
    b.disabled = true;
    try { await net.setMeta(st.on.code, status === 'lobby' ? { status: 'play' } : round >= S.rounds ? { status: 'end' } : { round: round === 0 || stand ? round + 1 : round + 0.5 }); }
    catch (e) { b.disabled = false; fx.toast(esc(say(e)), '#F395C7'); }
  },
  async closesession() { if (!confirm('De sessie sluiten? Alle teams en scores verdwijnen uit de database.')) return; try { const { code } = st.on; stop?.(); stop = null; await net.removeSession(code); localStorage.removeItem(MASTER); leave('De sessie is gesloten en gewist.'); } catch (e) { connect(st.on.code); fx.toast(esc(say(e)), '#F395C7'); } },

  style(d) {
    const t = structuredClone(team()); t.stijl[d.k] = d.v; setTeam(t); fx.play('tap'); save(); push();
    $('#styler').outerHTML = styleEditor(t); fx.hop($$('#styler .scene svg')); if ($('#crewlist')) $('#crewlist').innerHTML = crewList();
    $(`#styler [data-k="${d.k}"][data-v="${d.v}"]`)?.focus();
  },
  styledone() { st.view = 'quiz'; render(); },
  answer(d) {
    if (st.quiz.picked !== null) return;
    st.quiz.picked = +d.a; const ok = st.quiz.picked === 0; if (ok) st.quiz.right += 1; render(false);
    fx.play(ok ? 'good' : 'bad');
    if (ok) { const r = $('.answer.right').getBoundingClientRect(); fx.confetti(r.left + r.width / 2, r.top, 28); fx.hop($$('.scene svg')); } else fx.shake($('.answer.wrong'));
  },
  nextq() {
    if (st.quiz.i + 1 < QUIZ.length) { st.quiz.i += 1; st.quiz.picked = null; } else { setTeam(E.applyQuiz(team(), st.quiz.right)); st.view = 'quizdone'; }
    render();
  },
  quiznext() {
    if (st.on) { st.ready = 0; st.view = 'wait'; push(); } else if (st.turn + 1 < st.game.teams.length) { st.turn += 1; st.quiz = newQuiz(); st.view = 'style'; } else beginRound();
    render(); if (st.view === 'round') celebrate('round');
  },
  go() { st.view = 'round'; look = null; render(); celebrate('round'); },

  look(d) { const all = crew(), from = all.indexOf(all.find((c) => c.key === looked().key)); look = d.k || null; const to = all.findIndex((c) => c.key === looked().key); shownFor = null; redrawStage([], Math.sign(to - from)); fx.play('tap'); if (st.view === 'end') $('#recap').innerHTML = recap(looked().team); },
  step(d) { const all = crew(), i = all.findIndex((c) => c.key === looked().key); DO.look({ k: all[(i + +d.d + all.length) % all.length].key }); },
  cheer(d) {
    const to = looked(); if (to.me) return;
    const t = structuredClone(team()); t.cheer = { to: to.key, soort: +d.s, n: (t.cheer?.n ?? 0) + 1 }; setTeam(t); save(); push(); fx.play('tap');
    for (const b of $$('.cheers button')) b.disabled = true; const c = $('.cheers button:nth-child(' + (+d.s + 1) + ')'); if (c) c.textContent = 'Verstuurd';
  },

  info(d) { info(d.id); }, closeinfo() { $('#info').close(); },
  buy(d) {
    const rect = (e) => e?.getBoundingClientRect(), was = team(), src = rect($('#info[open]') ?? $(`[data-inv="${d.id}"]`)), purse = rect($('#n-coins')), cost = E.costOf(d.id, st.game.round, E.eventFor(st.game));
    $('#info')?.close();
    st.undo.push(was); const t = E.buy(was, d.id, st.game.round, E.eventFor(st.game)); setTeam(t);
    justBought = [d.id]; look = null; shownFor = null; quiet = Date.now() + 2200; push(); render(false);
    const c = E.card(d.id), g = GROUPS[c.group], opened = waysOf(d.id).find((w) => !openWays(was).includes(w)), rank = rankOf(t) !== rankOf(was);
    fx.count($('#n-coins'), was.coins, t.coins); fx.count($('#n-income'), was.income, t.income, sign); fx.count($('#n-points'), was.points, t.points);
    fx.fly(purse, src, cost, '#FFF200'); fx.fly(src, rect($('#n-points')), t.points - was.points, '#77C4CD');
    fx.play(opened ? 'road' : 'coin');
    fx.toast(`<b>${opened ? `De ${esc(opened.naam)} is open!` : esc(c.naam)}</b><span>${esc(LEER[d.id].waarom)}</span>`, g.kleur, 9000);
    if (opened) { const b = rect($(`#stage .plot[data-way="${opened.id}"]`)); if (b && b.bottom > 0 && b.top < innerHeight) setTimeout(() => fx.confetti(b.left + b.width / 2, b.top, 34, [g.kleur, '#000', '#fff']), 500); }
    if (rank) setTimeout(() => { fx.toast(`<b>Nieuwe rang: ${rankOf(t)}</b><span>${openWays(t).length} van ${WAYS.length} wegen zijn open.</span>`, '#FFF200'); fx.play('win'); fx.confetti(innerWidth / 2, 120, 70); }, 1100);
  },
  loan() { st.undo.push(team()); setTeam(E.takeLoan(team())); push(); render(false); fx.play('coin'); },
  undo() { if (st.undo.length) { const n = team().cheer; setTeam({ ...st.undo.pop(), ...(n && { cheer: n }) }); } shownFor = null; push(); render(false); fx.play('tap'); },
  filter(d) { st.filter = d.f; shownFor = null; render(false); $(`[data-f="${d.f}"]`).focus({ preventScroll: true }); },
  close() {
    const t = team(), ev = E.eventFor(st.game);
    const can = t.bought.length < S.buysPerRound && CARDS.some((c) => !E.blocked(t, c.id, st.game.round, ev));
    if (can && !confirm('Je kan nog investeren. Toch afsluiten?')) return;
    st.undo = []; look = null; shownFor = null;
    if (st.on) { st.ready = st.game.round; st.view = 'wait'; push(); }
    else if (st.turn + 1 < st.game.teams.length) { st.turn += 1; st.filter = 'all'; st.view = 'ready'; }
    else if (st.game.round >= S.rounds) { st.turn = 0; st.view = 'end'; }
    else st.view = 'between';
    render(); if (['between', 'end'].includes(st.view)) celebrate(st.view);
  },
  nextround() { beginRound(); render(); if (st.view === 'round') celebrate('round'); },
};

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-do]');
  if (b) { if (!b.disabled) DO[b.dataset.do](b.dataset, b); return; }
  if (e.target.id === 'info') return e.target.close();
  const p = e.target.closest('#stage [data-place]');
  if (p) { // the people in town have something to say
    const v = voice(p.dataset.place, looked().team), r = p.getBoundingClientRect(), w = $('#stage .boardwrap'), o = w.getBoundingClientRect();
    w.querySelector('.bubble')?.remove();
    const s = document.createElement('div'); s.className = 'bubble'; s.setAttribute('role', 'status'); s.innerHTML = `<b>${v.wie}</b>${v.tekst}`;
    w.append(s); s.style.left = `${Math.min(Math.max(r.left + r.width / 2 - o.left, 118), o.width - 118)}px`; s.style.top = `${Math.max(r.top - o.top, 84)}px`;
    fx.hop($$(`#stage .ink [data-place="${p.dataset.place}"]`)); fx.play('tap'); setTimeout(() => s.remove(), 4500);
  }
});
let touchX = null; // swipe through the workshops
document.addEventListener('touchstart', (e) => { touchX = e.target.closest?.('#stage .boardwrap') ? e.touches[0].clientX : null; }, { passive: true });
document.addEventListener('touchend', (e) => { if (touchX === null || crew().length < 2) return; const d = e.changedTouches[0].clientX - touchX; if (Math.abs(d) > 60) DO.step({ d: d < 0 ? 1 : -1 }); }, { passive: true });

document.addEventListener('submit', (e) => {
  e.preventDefault(); const f = e.target;
  if (f.id === 'joinForm') return void busy(async () => { if (!form.naam.trim()) throw new Error('naam'); await join(form.code, form.naam.trim()); });
  if (f.id === 'masterForm') return void lead(f.pass.value, e.submitter?.value === 'back');
  if (f.id !== 'startForm') return;
  readNames();
  const names = st.names.map((n, i) => n.trim() || (st.names.length > 1 ? `Team ${i + 1}` : 'Ons atelier'));
  if (new Set(names.map((n) => n.toLowerCase())).size < names.length) { $('#startErr').textContent = 'Geef elk team een andere naam.'; return; }
  const game = E.newGame(names, rng); for (const t of game.teams) t.stijl = newStyle();
  st = { ...fresh(), names, game, quiz: newQuiz(), view: 'style' };
  render();
});

/* ---------- start ---------- */
document.body.insertAdjacentHTML('afterbegin', TEXTURES);
render();
const saved = load();
if (saved?.on && (!form.code || form.code === saved.on.code)) { // a refreshed page returns to its session by itself
  form.busy = true; render();
  try {
    if (!(await net.available())) throw new Error('none');
    uid = await net.deviceId(); st = { ...saved, view: saved.view === 'start' ? 'lobby' : saved.view }; form.busy = false; connect(saved.on.code);
    if (st.game) push();
  } catch (e) { form.busy = false; form.error = say(e); render(); }
}

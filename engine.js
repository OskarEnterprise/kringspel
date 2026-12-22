// Pure game rules: no DOM, no storage, no Math.random. Every function returns a new state.
import { SETTINGS as S, CARDS, EVENTS } from './data.js';

export const card = (id) => CARDS.find((c) => c.id === id);
const copy = (o) => structuredClone(o);

export function shuffle(list, rng) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/** Events are drawn once per game, without repeats, so all teams face the same ones. */
export function newGame(names, rng) {
  return {
    round: 0, events: shuffle(Object.keys(EVENTS), rng).slice(0, S.rounds - S.eventsFrom + 1),
    teams: names.map((naam) => ({
      naam, coins: S.startCoins, income: S.startIncome, points: 0, debt: 0, quiz: 0,
      owned: [], bought: [], tries: 0, pending: false, approved: false, loanTaken: false, news: [], log: [],
    })),
  };
}

export const eventFor = (game) => (game.round >= S.eventsFrom ? game.events[game.round - S.eventsFrom] : null);

export function applyQuiz(team, correct) {
  const t = copy(team);
  t.quiz = correct;
  if (correct >= S.quizBonusFrom) t.coins += S.quizBonus;
  return t;
}

export function eventEffect(team, id) {
  if (!id) return 0;
  const e = EVENTS[id], products = team.owned.includes('extra') ? 2 : 1;
  if (id === 'energy') return team.owned.includes('solar') ? 0 : e.perProduct * products;
  if (id === 'tax') return e.brackets.find(([max]) => team.points < max)[1];
  if (id === 'trade') return (team.owned.includes('local') ? e.local : e.perProduct) * products;
  return 0;
}

/** Start the next round for all teams: income, subsidy result, event, automatic loan. */
export function startRound(game, rng) {
  const g = copy(game);
  g.round += 1;
  const ev = eventFor(g);
  g.teams = g.teams.map((t) => {
    t.bought = []; t.news = [];
    t.coins += t.income;
    t.news.push({ type: 'income', value: t.income });
    if (t.pending) {
      t.pending = false;
      t.approved = rng() < S.subsidyChance;
      if (t.approved) { t.coins += S.subsidyCoins; t.points += card('subsidy').points; }
      t.news.push({ type: 'subsidy', ok: t.approved });
    }
    if (ev) { const v = eventEffect(t, ev); t.coins += v; t.news.push({ type: 'event', id: ev, value: v }); }
    if (t.coins < 0) { t.debt += -t.coins; t.news.push({ type: 'autoloan', value: -t.coins }); t.coins = 0; }
    t.canLoan = t.coins === 0 && !t.loanTaken;
    return t;
  });
  return g;
}

export function costOf(id, round, ev) {
  const c = card(id), base = c.cost === 'R' ? round : c.cost, e = ev && EVENTS[ev];
  return Math.max(0, base - (e && e.discount && e.cards.includes(id) ? e.discount : 0));
}

/** null when the card can be bought, otherwise the reason: owned | limit | tries | late | needs | coins. */
export function blocked(team, id, round, ev) {
  const c = card(id);
  if (id === 'subsidy') {
    if (team.approved) return 'owned';
    if (team.pending) return 'pending';
    if (team.tries >= S.subsidyTries) return 'tries';
    if (round >= S.rounds) return 'late';
  } else if (team.owned.includes(id)) return 'owned';
  if (team.bought.length >= S.buysPerRound) return 'limit';
  if (c.needs && !team.owned.includes(c.needs)) return 'needs';
  if (team.coins < costOf(id, round, ev)) return 'coins';
  return null;
}

export function buy(team, id, round, ev) {
  const why = blocked(team, id, round, ev);
  if (why) throw new Error(`Cannot buy ${id}: ${why}`);
  const t = copy(team), c = card(id);
  const first = t.log.length === 0;
  t.coins -= costOf(id, round, ev);
  if (id === 'subsidy') { t.pending = true; t.tries += 1; }
  else { t.owned.push(id); t.points += c.points; t.income += c.income; }
  if (first) t.points += S.firstBuyBonus;
  t.bought.push(id);
  t.log.push({ round, id });
  return t;
}

/** Voluntary loan: once per game, only when a round starts with 0 coins. */
export function takeLoan(team) {
  if (!team.canLoan) throw new Error('No loan available');
  const t = copy(team);
  t.coins += S.loan; t.debt += S.loan; t.loanTaken = true; t.canLoan = false;
  return t;
}

export const score = (t) => t.points + Math.floor(Math.max(0, t.coins) / S.coinsPerPoint) - t.debt;

/** Teams from high to low; equal scores share a place. */
export function ranking(teams) {
  const rows = teams.map((t) => ({ team: t, score: score(t) })).sort((a, b) => b.score - a.score);
  return rows.map((r) => ({ ...r, place: 1 + rows.filter((x) => x.score > r.score).length }));
}

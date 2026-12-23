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
      owned: [], paid: {}, sold: [], bills: [], bought: [], tries: 0, pending: false, approved: false, news: [], log: [],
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

/** Changes t. Income only goes down as far as the shortcut had raised it. */
function payBill(t, b) {
  const { bill } = card(b.id);
  t.coins += bill.coins; t.points += bill.points; t.income += bill.income;
  t.bills = t.bills.filter((x) => x !== b);
  t.news.push({ type: 'bill', id: b.id, ...bill });
}

/** Below zero without a choice made: the bank lends until the team is at zero or above. */
export function settle(team) {
  let t = copy(team);
  while (t.coins < 0) t = takeLoan(t);
  return t;
}
/** The end of the game: bills that did not arrive yet are paid now. */
export function finish(team) {
  const t = copy(team); t.news = [];
  for (const b of [...t.bills]) payBill(t, b);
  return settle(t);
}

/** Start the next round for all teams: income, subsidy result, bills for shortcuts, event. Coins can end up below zero:
 * the team then has to borrow or sell first. Whoever leaves a debt open gets the loan automatically. */
export function startRound(game, rng) {
  const g = copy(game);
  g.round += 1;
  const ev = eventFor(g);
  g.teams = g.teams.map((old) => {
    const t = settle(old);
    t.bought = []; t.news = [];
    t.coins += t.income;
    t.news.push({ type: 'income', value: t.income });
    if (t.pending) {
      t.pending = false;
      t.approved = rng() < S.subsidyChance;
      if (t.approved) { t.coins += S.subsidyCoins; t.points += card('subsidy').points; }
      t.news.push({ type: 'subsidy', ok: t.approved });
    }
    for (const b of t.bills.filter((x) => x.due <= g.round)) payBill(t, b);
    if (ev) { const v = eventEffect(t, ev); t.coins += v; t.news.push({ type: 'event', id: ev, value: v }); }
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
  const first = !c.bill && !t.log.some((l) => !card(l.id).bill); // a shortcut never earns the bonus
  t.coins -= costOf(id, round, ev);
  if (id === 'subsidy') { t.pending = true; t.tries += 1; }
  else { t.owned.push(id); t.paid[id] = costOf(id, round, ev); t.points += c.points; t.income += c.income; t.coins += c.now ?? 0; }
  if (c.bill) t.bills.push({ id, due: round + S.billAfter });
  if (first) t.points += S.firstBuyBonus;
  t.bought.push(id);
  t.log.push({ round, id });
  return t;
}

/** Only a team without coins can borrow: at zero or below. */
export const canBorrow = (t) => t.coins <= 0;
export function takeLoan(team) {
  if (!canBorrow(team)) throw new Error('No loan available');
  const t = copy(team);
  t.coins += S.loan; t.debt += S.loan + S.loanInterest;
  return t;
}
/** Pay back 1 coin. */
export function repay(team) {
  if (team.debt < 1 || team.coins < 1) throw new Error('Nothing to repay');
  const t = copy(team); t.coins -= 1; t.debt -= 1; return t;
}

export const refund = (t, id) => Math.floor((t.paid[id] ?? 0) * S.sellPart);
/** null when an investment can be sold, otherwise: short | fresh | needed | once | worthless. Below zero there is no limit per round. */
export function unsellable(team, id, round) {
  if (card(id).bill) return 'short';
  if (team.bought.includes(id)) return 'fresh';
  if (CARDS.some((c) => c.needs === id && team.owned.includes(c.id))) return 'needed';
  if (team.coins >= 0 && team.sold.some((s) => s.round === round)) return 'once';
  if (refund(team, id) < 1) return 'worthless';
  return null;
}
/** Selling gives back part of the price; the circulariteit and the income of the card are lost. */
export function sell(team, id, round) {
  if (!team.owned.includes(id) || unsellable(team, id, round)) throw new Error(`Cannot sell ${id}`);
  const t = copy(team), c = card(id);
  t.coins += refund(t, id); t.points -= c.points; t.income -= c.income;
  t.owned = t.owned.filter((x) => x !== id); delete t.paid[id];
  t.sold.push({ round, id });
  return t;
}

export const score = (t) => t.points + Math.floor(Math.max(0, t.coins) / S.coinsPerPoint) - t.debt + Math.min(0, t.coins);

/** Teams from high to low; equal scores share a place. */
export function ranking(teams) {
  const rows = teams.map((t) => ({ team: t, score: score(t) })).sort((a, b) => b.score - a.score);
  return rows.map((r) => ({ ...r, place: 1 + rows.filter((x) => x.score > r.score).length }));
}

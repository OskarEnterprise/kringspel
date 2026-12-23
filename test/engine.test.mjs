import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../engine.js';

const yes = () => 0, no = () => 0.99;

/** Plays one team through 5 rounds and returns [coins, income, points] after each round. */
function play(events, plan, rng) {
  let g = E.newGame(['T'], () => 0.5);
  g.events = events;
  g.teams[0] = E.applyQuiz(g.teams[0], 5);
  const rows = [];
  for (const buys of plan) {
    g = E.startRound(g, rng);
    const start = g.teams[0].coins;
    for (const id of buys) g.teams[0] = E.buy(g.teams[0], id, g.round, E.eventFor(g));
    const t = g.teams[0];
    rows.push([start, t.coins, t.income, t.points]);
  }
  return { rows, team: g.teams[0] };
}

test('reference game A: final score 20', () => {
  const r = play(['trade', 'energy', 'support'], [['solar', 'waste'], ['redesign', 'residual'], ['parts', 'subsidy'], ['service', 'extra'], ['renewable', 'bio']], yes);
  assert.deepEqual(r.rows, [[4, 0, 4, 4], [4, 0, 5, 7], [4, 0, 6, 8], [10, 0, 9, 15], [9, 5, 7, 19]]);
  assert.equal(E.score(r.team), 20);
});

test('reference game B: final score 22', () => {
  const r = play(['support', 'tax', 'energy'], [['redesign', 'service'], ['waste', 'solar'], ['extra', 'parts'], ['residual', 'local'], ['renewable', 'bio']], no);
  assert.deepEqual(r.rows, [[4, 0, 4, 6], [4, 0, 6, 9], [6, 0, 9, 13], [9, 6, 8, 15], [14, 10, 6, 19]]);
  assert.equal(E.score(r.team), 22);
});

test('purchase limits', () => {
  let t = { ...E.newGame(['T'], yes).teams[0], coins: 50 };
  assert.equal(E.blocked(t, 'service', 1, null), 'needs');
  assert.equal(E.blocked(t, 'bio', 1, null), 'needs');
  t = E.buy(t, 'redesign', 1, null);
  assert.equal(E.blocked(t, 'redesign', 1, null), 'owned');
  t = E.buy(t, 'service', 1, null);
  assert.equal(E.blocked(t, 'solar', 1, null), 'limit');
  assert.equal(E.blocked({ ...t, bought: [], coins: 0 }, 'solar', 2, null), 'coins');
  assert.throws(() => E.buy(t, 'solar', 1, null));
});

test('subsidy: two tries, stops after approval, not in the last round', () => {
  const run = (rng) => { let g = E.newGame(['T'], yes); g.teams[0].coins = 20; g = E.startRound(g, rng); g.teams[0] = E.buy(g.teams[0], 'subsidy', 1, null); assert.equal(E.blocked(g.teams[0], 'subsidy', 1, null), 'pending'); return E.startRound(g, rng); };
  assert.equal(E.blocked(run(yes).teams[0], 'subsidy', 2, null), 'owned');
  const g = run(no);
  assert.equal(E.blocked(g.teams[0], 'subsidy', 2, null), null);
  assert.equal(E.blocked(g.teams[0], 'subsidy', 5, null), 'late');
  assert.equal(E.blocked({ ...g.teams[0], tries: 2 }, 'subsidy', 3, null), 'tries');
});

test('events', () => {
  const t = E.newGame(['T'], yes).teams[0], w = (o) => ({ ...t, ...o });
  assert.deepEqual([0, 2, 3, 5, 6, 10, 11].map((points) => E.eventEffect(w({ points }), 'tax')), [-3, -3, -2, -2, -1, -1, 0]);
  assert.equal(E.eventEffect(w({ owned: ['extra'] }), 'energy'), -2);
  assert.equal(E.eventEffect(w({ owned: ['extra', 'solar'] }), 'energy'), 0);
  assert.equal(E.eventEffect(w({ owned: ['extra', 'local'] }), 'trade'), 2);
  assert.equal(E.costOf('extra', 3, 'support'), 4);
  assert.equal(E.costOf('service', 4, null), 4);
});

test('below zero: borrow as often as needed, pay back, automatic loan', () => {
  let g = E.newGame(['T'], yes); g.round = 2; g.events = ['tax']; g.teams[0].coins = -1; g.teams[0].income = -1; g.teams[0].debt = 0;
  g = E.startRound(g, no); // first the open -1 is settled (+3), then income -1 and tax -3
  assert.deepEqual([g.teams[0].coins, g.teams[0].debt], [-2, 4]);
  let t = E.takeLoan(g.teams[0]);
  assert.deepEqual([t.coins, t.debt], [1, 8]);
  assert.throws(() => E.takeLoan(t));
  t = E.repay(t); assert.deepEqual([t.coins, t.debt], [0, 7]); assert.throws(() => E.repay(t));
  t = E.takeLoan(t); assert.equal(t.coins, 3); // at exactly zero it is allowed too
  assert.deepEqual([-1, 0, 1].map((coins) => E.canBorrow({ ...t, coins })), [true, true, false]);
  assert.deepEqual([-7, -3, 0].map((coins) => E.settle({ ...t, coins, debt: 0 }).debt), [12, 4, 0]);
});

test('selling: half the price, loses circulariteit and income, one per round', () => {
  let t = { ...E.newGame(['T'], yes).teams[0], coins: 50 };
  t = E.buy(E.buy(t, 'redesign', 1, null), 'parts', 1, null);
  assert.equal(E.unsellable(t, 'parts', 1), 'fresh');
  t = E.buy({ ...t, bought: [] }, 'extra', 2, 'support'); // paid 4 instead of 6
  t = { ...t, bought: [] };
  assert.equal(E.refund(t, 'extra'), 2);
  assert.equal(E.unsellable(t, 'redesign', 3), 'needed');
  const u = E.sell(t, 'parts', 3);
  assert.deepEqual([u.coins - t.coins, u.points - t.points, u.income - t.income, u.owned], [1, -1, -1, ['redesign', 'extra']]);
  assert.equal(E.unsellable(u, 'redesign', 3), 'once');
  assert.equal(E.unsellable({ ...u, coins: -1 }, 'redesign', 3), null);
  assert.equal(E.unsellable({ ...u, sold: [], paid: { redesign: 1 } }, 'redesign', 3), 'worthless');
});

test('shortcuts: gain now, bill two rounds later or at the end', () => {
  let g = E.startRound(E.newGame(['T'], yes), no); const t0 = g.teams[0];
  g.teams[0] = E.buy(t0, 'dump', 1, null);
  assert.deepEqual([g.teams[0].coins - t0.coins, g.teams[0].points], [3, 0]); // no bonus for the first investment
  assert.equal(E.buy(g.teams[0], 'solar', 1, null).points, 3);                // a circular one still gets it
  assert.equal(E.unsellable({ ...g.teams[0], bought: [] }, 'dump', 2), 'short');
  g = E.startRound(g, no); assert.equal(g.teams[0].bills.length, 1);
  g.events = ['support']; g = E.startRound(g, no);
  assert.equal(g.teams[0].bills.length, 0); assert.equal(g.teams[0].points, -2); assert.equal(g.teams[0].news.find((n) => n.type === 'bill').id, 'dump');
  const late = E.finish(E.buy({ ...t0, coins: 9 }, 'greenwash', 5, null)); assert.equal(late.points, -1); assert.equal(late.bills.length, 0);
  const fast = E.finish(E.buy({ ...t0, coins: 9 }, 'fast', 5, null)); assert.equal(fast.income, t0.income);
});

test('events do not repeat, input is not changed, ties share a place', () => {
  const g = E.newGame(['A', 'B', 'C'], Math.random);
  assert.equal(new Set(g.events).size, 3);
  const before = JSON.stringify(g); E.startRound(g, yes); assert.equal(JSON.stringify(g), before);
  g.teams[2].points = -5;
  assert.deepEqual(E.ranking(g.teams).map((r) => r.place), [1, 1, 3]);
});

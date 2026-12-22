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

test('loans', () => {
  let g = E.newGame(['T'], yes); g.round = 2; g.events = ['tax']; g.teams[0].coins = 0; g.teams[0].income = 1;
  g = E.startRound(g, no);
  assert.equal(g.teams[0].debt, 2); assert.equal(g.teams[0].coins, 0);
  const t = E.takeLoan(g.teams[0]);
  assert.equal(t.coins, 3); assert.equal(t.debt, 5);
  assert.throws(() => E.takeLoan(t));
});

test('events do not repeat, input is not changed, ties share a place', () => {
  const g = E.newGame(['A', 'B', 'C'], Math.random);
  assert.equal(new Set(g.events).size, 3);
  const before = JSON.stringify(g); E.startRound(g, yes); assert.equal(JSON.stringify(g), before);
  g.teams[2].points = -5;
  assert.deepEqual(E.ranking(g.teams).map((r) => r.place), [1, 1, 3]);
});

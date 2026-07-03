import assert from 'node:assert/strict';
import { goalMeans, initialState, pAdvanceHome, scoreGrid, summarizeGrid, updateAfterResult } from '../src/lib/engine/model';
import { personaCall } from '../src/lib/engine/personas';
import { rngFor } from '../src/lib/engine/rng';
import { actualAdvancer, tierFor } from '../src/lib/engine/scoring';
import type { Match } from '../src/lib/types';

let passed = 0;
const test = (name: string, fn: () => void) => {
  fn();
  passed++;
  console.log(`  ✓ ${name}`);
};

test('score grid is a normalized distribution', () => {
  const grid = scoreGrid(1.5, 1.1);
  const total = grid.flat().reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(total - 1) < 1e-9);
});

test('stronger team gets higher goal mean and win probability', () => {
  const strong = initialState(2100);
  const weak = initialState(1600);
  const { lambdaHome, lambdaAway } = goalMeans(strong, weak, false, false, false);
  assert.ok(lambdaHome > lambdaAway * 2);
  const s = summarizeGrid(scoreGrid(lambdaHome, lambdaAway));
  assert.ok(s.pHome > 0.7);
  assert.ok(s.pick.home > s.pick.away);
});

test('Dixon-Coles correction boosts 0-0 for low-scoring matchups', () => {
  const lh = 0.9;
  const la = 0.8;
  const dc = scoreGrid(lh, la);
  const poisson00 = Math.exp(-lh) * Math.exp(-la);
  assert.ok(dc[0][0] > poisson00);
});

test('tier scoring: exact beats gd beats outcome', () => {
  assert.equal(tierFor({ home: 2, away: 1 }, { home: 2, away: 1 }), 'exact');
  assert.equal(tierFor({ home: 3, away: 2 }, { home: 2, away: 1 }), 'gd');
  assert.equal(tierFor({ home: 1, away: 0 }, { home: 3, away: 1 }), 'outcome');
  assert.equal(tierFor({ home: 0, away: 1 }, { home: 2, away: 1 }), 'miss');
  assert.equal(tierFor({ home: 1, away: 1 }, { home: 2, away: 2 }), 'gd');
});

test('advancer resolution handles 90-minute wins, ET, and penalties', () => {
  const base = { id: 'x', stage: 'r32', date: '2026-06-28', home: 'a', away: 'b', status: 'played' } as Match;
  assert.equal(actualAdvancer({ ...base, score: { home: 2, away: 1 } }), 'a');
  assert.equal(actualAdvancer({ ...base, score: { home: 2, away: 2 }, et: { home: 3, away: 2 } }), 'a');
  assert.equal(actualAdvancer({ ...base, score: { home: 1, away: 1 }, pens: { home: 3, away: 4 } }), 'b');
});

test('elo update moves ratings toward the winner and conserves total', () => {
  const h = initialState(1800);
  const a = initialState(1800);
  updateAfterResult(h, a, false, false, { home: 3, away: 0 }, 1.3, 1.3);
  assert.ok(h.elo > 1800 && a.elo < 1800);
  assert.ok(Math.abs(h.elo + a.elo - 3600) < 1e-9);
});

test('persona calls are deterministic for a fixed seed', () => {
  const h = initialState(1900);
  const a = initialState(1800);
  const bias = { favoriteBias: 1.1, goalBias: 1.05, drawAversion: 0.5, temperature: 0.7 };
  const c1 = personaCall(bias, h, a, false, false, false, rngFor('agent', 'm01'));
  const c2 = personaCall(bias, h, a, false, false, false, rngFor('agent', 'm01'));
  assert.deepEqual(c1.score, c2.score);
});

test('advancer probability favors the stronger side but stays in (0,1)', () => {
  const h = initialState(2000);
  const a = initialState(1700);
  const { lambdaHome, lambdaAway } = goalMeans(h, a, false, false, true);
  const p = pAdvanceHome(h, a, summarizeGrid(scoreGrid(lambdaHome, lambdaAway)));
  assert.ok(p > 0.6 && p < 1);
});

import { createBettingBook } from '../src/lib/engine/betting';
import { oddsFor, quoteMatch, initBookie, settleKey } from '../src/lib/engine/odds';
import type { Agent, Team } from '../src/lib/types';

const fakeTeams: Team[] = [
  { id: 'a', name: 'A', code: 'A', flag: '', group: 'A', elo: 1950 },
  { id: 'b', name: 'B', code: 'B', flag: '', group: 'A', elo: 1700 },
];
const fakeAgents: Agent[] = [
  { id: 'goalcast', name: 'GC', provider: '', kind: 'custom', color: '#fff', tagline: '', bias: { favoriteBias: 1, goalBias: 1, drawAversion: 0, temperature: 0 }, track1: null },
];

test('odds carry a bookmaker margin (implied probabilities sum > 1)', () => {
  const table = quoteMatch(
    { id: 't1', stage: 'group', date: '2026-06-11', home: 'a', away: 'b', status: 'scheduled' } as Match,
    new Set(),
    initBookie(fakeTeams),
  );
  let implied = 1 / table.aos;
  for (const row of table.scores) for (const o of row) implied += 1 / o;
  assert.ok(implied > 1.1 && implied < 1.6, `implied sum ${implied}`);
});

test('scores beyond the quoted grid settle as Any Other Score', () => {
  assert.equal(settleKey(7, 1), 'AOS');
  assert.equal(settleKey(4, 4), '4-4');
  assert.equal(settleKey(2, 1), '2-1');
});

test('betting book settles a winning exact-score pick at quoted odds', () => {
  const match = { id: 't2', stage: 'group', date: '2026-06-11', home: 'a', away: 'b', status: 'played', score: { home: 2, away: 0 } } as Match;
  const book = createBettingBook(fakeTeams, fakeAgents);
  const expected = quoteMatch(match, new Set(), initBookie(fakeTeams));
  const grid = scoreGrid(2.0, 0.7);
  book.onMatch(match, grid, { goalcast: { home: 2, away: 0 } });
  const { odds, betting } = book.finish();
  assert.deepEqual(odds['t2'], expected);
  const row = betting.agents[0];
  assert.equal(row.wins, 1);
  assert.ok(Math.abs(row.profit - (oddsFor(expected, '2-0') * 5 - 5)) < 1e-9);
  const top1 = betting.strategies.find((s) => s.id === 'top1')!;
  assert.equal(top1.log.length, 1);
  assert.equal(top1.staked, 5);
});

test('losing bets cost exactly the stake', () => {
  const match = { id: 't3', stage: 'group', date: '2026-06-11', home: 'a', away: 'b', status: 'played', score: { home: 0, away: 3 } } as Match;
  const book = createBettingBook(fakeTeams, fakeAgents);
  book.onMatch(match, scoreGrid(2.0, 0.7), { goalcast: { home: 2, away: 0 } });
  const { betting } = book.finish();
  assert.equal(betting.agents[0].profit, -5);
});

console.log(`\n${passed} tests passed.`);

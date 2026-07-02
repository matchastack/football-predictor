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

console.log(`\n${passed} tests passed.`);

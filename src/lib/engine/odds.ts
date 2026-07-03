import type { Match, OddsTable, Team } from '../types';
import { scoreGrid } from './model';
import { rngFor } from './rng';

/**
 * A simulated bookmaker quoting a Singapore Pools-style correct-score market:
 * decimal odds for every scoreline from 0-0 to 4-4 plus "Any Other Score"
 * (AOS), priced off the bookmaker's own Elo book with a realistic margin.
 *
 * The bookmaker deliberately differs from GoalCast DC: pure Elo (no online
 * attack/defence learning), its own goal-mapping constants, a flatter
 * Dixon-Coles correction, and a ~24% overround spread across the market —
 * typical for retail correct-score books. Live Singapore Pools odds can't be
 * pulled from this environment (site blocked), so quotes are modeled and
 * clearly labeled; swap in a real feed by writing data/odds-override.json
 * entries with the same OddsTable shape.
 */

const BOOKIE = {
  base: 1.35,
  exp: 920,
  rho: -0.1,
  hostBonus: 90,
  knockoutDamp: 0.94,
  k: 40,
  margin: 1.24,
  jitter: 0.04,
  minOdds: 1.2,
  maxOdds: 251,
};

export const QUOTED_MAX = 4;
export const AOS = 'AOS';

export type BookieStates = Map<string, { elo: number }>;

export function initBookie(teams: Team[]): BookieStates {
  return new Map(teams.map((t) => [t.id, { elo: t.elo }]));
}

function roundOdds(x: number): number {
  if (x < 10) return Math.round(x * 20) / 20;
  if (x < 20) return Math.round(x * 4) / 4;
  if (x < 50) return Math.round(x * 2) / 2;
  return Math.round(x);
}

export function quoteMatch(match: Match, hosts: Set<string>, states: BookieStates): OddsTable {
  const home = states.get(match.home!)!;
  const away = states.get(match.away!)!;
  const knockout = match.stage !== 'group';
  const d =
    home.elo + (hosts.has(match.home!) ? BOOKIE.hostBonus : 0) - away.elo - (hosts.has(match.away!) ? BOOKIE.hostBonus : 0);
  let lh = BOOKIE.base * Math.pow(10, d / BOOKIE.exp);
  let la = BOOKIE.base * Math.pow(10, -d / BOOKIE.exp);
  if (knockout) {
    lh *= BOOKIE.knockoutDamp;
    la *= BOOKIE.knockoutDamp;
  }
  lh = Math.min(4.6, Math.max(0.12, lh));
  la = Math.min(4.6, Math.max(0.12, la));

  const grid = scoreGrid(lh, la, BOOKIE.rho);
  const rng = rngFor('odds', match.id);
  const price = (p: number): number => {
    const jittered = p * (1 + (rng() * 2 - 1) * BOOKIE.jitter);
    const raw = 1 / (Math.max(1e-4, jittered) * BOOKIE.margin);
    return Math.min(BOOKIE.maxOdds, Math.max(BOOKIE.minOdds, roundOdds(raw)));
  };

  const scores: number[][] = [];
  let quotedMass = 0;
  for (let h = 0; h <= QUOTED_MAX; h++) {
    scores[h] = [];
    for (let a = 0; a <= QUOTED_MAX; a++) {
      quotedMass += grid[h][a];
      scores[h][a] = price(grid[h][a]);
    }
  }
  return { scores, aos: price(Math.max(0.004, 1 - quotedMass)) };
}

/** Bookmaker's post-result Elo update (margin-of-victory scaled, book-keeping only). */
export function bookieUpdate(match: Match, hosts: Set<string>, states: BookieStates): void {
  const home = states.get(match.home!)!;
  const away = states.get(match.away!)!;
  const score = match.score!;
  const d =
    home.elo + (hosts.has(match.home!) ? BOOKIE.hostBonus : 0) - away.elo - (hosts.has(match.away!) ? BOOKIE.hostBonus : 0);
  const we = 1 / (1 + Math.pow(10, -d / 400));
  const w = score.home > score.away ? 1 : score.home === score.away ? 0.5 : 0;
  const gd = Math.abs(score.home - score.away);
  const g = gd <= 1 ? 1 : gd === 2 ? 1.5 : (11 + gd) / 8;
  const delta = BOOKIE.k * g * (w - we);
  home.elo += delta;
  away.elo -= delta;
}

/** The market key a final score settles on. */
export function settleKey(homeGoals: number, awayGoals: number): string {
  return homeGoals <= QUOTED_MAX && awayGoals <= QUOTED_MAX ? `${homeGoals}-${awayGoals}` : AOS;
}

export function oddsFor(table: OddsTable, key: string): number {
  if (key === AOS) return table.aos;
  const [h, a] = key.split('-').map(Number);
  return table.scores[h][a];
}

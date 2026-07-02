import type { Match, PointsTier, Score } from '../types';

/**
 * Track 2 scoring, applied to the 90-minute score:
 *   exact scoreline  -> 3 pts
 *   correct goal difference -> 2 pts
 *   correct outcome (win/draw/loss) -> 1 pt
 * Knockout matches add a +1 bonus for naming the advancing team.
 */

export const POINTS = { exact: 3, gd: 2, outcome: 1, miss: 0, advancerBonus: 1 } as const;

export function tierFor(pred: Score, actual: Score): PointsTier {
  if (pred.home === actual.home && pred.away === actual.away) return 'exact';
  if (pred.home - pred.away === actual.home - actual.away) return 'gd';
  if (Math.sign(pred.home - pred.away) === Math.sign(actual.home - actual.away)) return 'outcome';
  return 'miss';
}

export function isKnockout(match: Match): boolean {
  return match.stage !== 'group';
}

/** The team that advanced (or won) a played knockout match. */
export function actualAdvancer(match: Match): string | undefined {
  if (!match.home || !match.away || !match.score) return undefined;
  const final = match.et ?? match.score;
  if (final.home !== final.away) return final.home > final.away ? match.home : match.away;
  if (match.pens) return match.pens.home > match.pens.away ? match.home : match.away;
  return undefined;
}

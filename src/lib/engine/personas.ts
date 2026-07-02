import type { AgentBias, Score } from '../types';
import { MAX_GOALS, scoreGrid, summarizeGrid, type TeamState, effectiveElo, GridSummary } from './model';

/**
 * Simulated LLM personas. Each starts from the same information state as the
 * base model but sees it through characteristic distortions (favorite bias,
 * goal inflation, draw aversion) and samples its call with a temperature,
 * seeded deterministically per (agent, match).
 */

const GOAL_BASE = 1.32;
const ELO_GOAL_EXP = 880;

export interface PersonaCall {
  score: Score;
  summary: GridSummary;
}

export function personaCall(
  bias: AgentBias,
  home: TeamState,
  away: TeamState,
  homeHost: boolean,
  awayHost: boolean,
  knockout: boolean,
  rng: () => number,
): PersonaCall {
  const d = (effectiveElo(home, homeHost) - effectiveElo(away, awayHost)) * bias.favoriteBias;
  let lambdaHome = GOAL_BASE * Math.pow(10, d / ELO_GOAL_EXP) * bias.goalBias;
  let lambdaAway = GOAL_BASE * Math.pow(10, -d / ELO_GOAL_EXP) * bias.goalBias;
  if (knockout) {
    lambdaHome *= 0.95;
    lambdaAway *= 0.95;
  }
  lambdaHome = Math.min(4.6, Math.max(0.12, lambdaHome));
  lambdaAway = Math.min(4.6, Math.max(0.12, lambdaAway));

  const grid = scoreGrid(lambdaHome, lambdaAway);
  for (let k = 0; k <= MAX_GOALS; k++) grid[k][k] *= 1 - bias.drawAversion;

  // Temperature < 1 sharpens toward the persona's modal scoreline.
  const t = Math.max(0.05, bias.temperature);
  const weighted: { home: number; away: number; w: number }[] = [];
  let total = 0;
  for (let h = 0; h <= Math.min(6, MAX_GOALS); h++) {
    for (let a = 0; a <= Math.min(6, MAX_GOALS); a++) {
      const w = Math.pow(grid[h][a], 1 / t);
      weighted.push({ home: h, away: a, w });
      total += w;
    }
  }
  let r = rng() * total;
  let pick: Score = { home: 1, away: 1 };
  for (const cell of weighted) {
    r -= cell.w;
    if (r <= 0) {
      pick = { home: cell.home, away: cell.away };
      break;
    }
  }
  return { score: pick, summary: summarizeGrid(grid) };
}

/** Persona's advancer call for knockout ties: follows its own predicted score, breaks draws by tilted strength. */
export function personaAdvancer(
  call: PersonaCall,
  homeId: string,
  awayId: string,
  home: TeamState,
  away: TeamState,
  rng: () => number,
): string {
  if (call.score.home > call.score.away) return homeId;
  if (call.score.home < call.score.away) return awayId;
  const p = 1 / (1 + Math.pow(10, -(home.elo - away.elo) / 1200));
  return rng() < p ? homeId : awayId;
}

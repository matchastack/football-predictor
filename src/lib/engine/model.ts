import type { Score } from '../types';

/**
 * GoalCast DC — an Elo-informed Dixon–Coles model.
 *
 * Team strength is a live Elo rating (seeded from pre-tournament ratings,
 * updated after every result) plus small multiplicative attack/defence
 * adjustments learned online from goals scored vs. expected. The rating gap
 * maps to Poisson goal means, and the joint score distribution gets the
 * Dixon–Coles low-score correction before we read predictions off the grid.
 */

export interface TeamState {
  elo: number;
  atk: number; // log-scale attack adjustment
  def: number; // log-scale defence adjustment (positive = concedes fewer)
}

export const MAX_GOALS = 8;
const GOAL_BASE = 1.32;
const ELO_GOAL_EXP = 880;
const HOST_ELO_BONUS = 100;
const RHO = -0.13;
const ELO_K = 50;
const ADJ_RATE = 0.06;
const ADJ_CLAMP = 0.3;
const KNOCKOUT_DAMP = 0.92;

export function initialState(elo: number): TeamState {
  return { elo, atk: 0, def: 0 };
}

export function effectiveElo(s: TeamState, host: boolean): number {
  return s.elo + (host ? HOST_ELO_BONUS : 0);
}

export function goalMeans(
  home: TeamState,
  away: TeamState,
  homeHost: boolean,
  awayHost: boolean,
  knockout: boolean,
): { lambdaHome: number; lambdaAway: number } {
  const d = effectiveElo(home, homeHost) - effectiveElo(away, awayHost);
  let lambdaHome = GOAL_BASE * Math.pow(10, d / ELO_GOAL_EXP) * Math.exp(home.atk - away.def);
  let lambdaAway = GOAL_BASE * Math.pow(10, -d / ELO_GOAL_EXP) * Math.exp(away.atk - home.def);
  if (knockout) {
    lambdaHome *= KNOCKOUT_DAMP;
    lambdaAway *= KNOCKOUT_DAMP;
  }
  return {
    lambdaHome: Math.min(4.6, Math.max(0.12, lambdaHome)),
    lambdaAway: Math.min(4.6, Math.max(0.12, lambdaAway)),
  };
}

function poissonPmf(lambda: number, k: number): number {
  let p = Math.exp(-lambda);
  for (let i = 1; i <= k; i++) p *= lambda / i;
  return p;
}

/** Dixon–Coles adjusted joint score grid, normalized. grid[h][a] = P(home=h, away=a). */
export function scoreGrid(lambdaHome: number, lambdaAway: number, rho: number = RHO): number[][] {
  const ph = Array.from({ length: MAX_GOALS + 1 }, (_, k) => poissonPmf(lambdaHome, k));
  const pa = Array.from({ length: MAX_GOALS + 1 }, (_, k) => poissonPmf(lambdaAway, k));
  const grid: number[][] = [];
  let total = 0;
  for (let h = 0; h <= MAX_GOALS; h++) {
    grid[h] = [];
    for (let a = 0; a <= MAX_GOALS; a++) {
      let p = ph[h] * pa[a];
      if (h === 0 && a === 0) p *= 1 - lambdaHome * lambdaAway * rho;
      else if (h === 1 && a === 0) p *= 1 + lambdaAway * rho;
      else if (h === 0 && a === 1) p *= 1 + lambdaHome * rho;
      else if (h === 1 && a === 1) p *= 1 - rho;
      grid[h][a] = p;
      total += p;
    }
  }
  for (let h = 0; h <= MAX_GOALS; h++) for (let a = 0; a <= MAX_GOALS; a++) grid[h][a] /= total;
  return grid;
}

export interface GridSummary {
  pHome: number;
  pDraw: number;
  pAway: number;
  topScores: { home: number; away: number; p: number }[];
  pick: Score;
}

export function summarizeGrid(grid: number[][], topN = 5): GridSummary {
  let pHome = 0;
  let pDraw = 0;
  let pAway = 0;
  const flat: { home: number; away: number; p: number }[] = [];
  for (let h = 0; h <= MAX_GOALS; h++) {
    for (let a = 0; a <= MAX_GOALS; a++) {
      const p = grid[h][a];
      if (h > a) pHome += p;
      else if (h === a) pDraw += p;
      else pAway += p;
      flat.push({ home: h, away: a, p });
    }
  }
  flat.sort((x, y) => y.p - x.p);
  return {
    pHome,
    pDraw,
    pAway,
    topScores: flat.slice(0, topN),
    pick: { home: flat[0].home, away: flat[0].away },
  };
}

/** Probability the home side advances from a knockout tie (win in 90/ET, or on penalties). */
export function pAdvanceHome(home: TeamState, away: TeamState, summary: GridSummary): number {
  const d = home.elo - away.elo;
  // Extra time + penalties only weakly favour the stronger side.
  const pTiebreak = 1 / (1 + Math.pow(10, -d / 1200));
  return summary.pHome + summary.pDraw * pTiebreak;
}

const eloGdMultiplier = (gd: number): number => (gd <= 1 ? 1 : gd === 2 ? 1.5 : (11 + gd) / 8);

/** Standard Elo update from a 90-minute result (draws stay draws even if decided on penalties). */
export function updateAfterResult(
  home: TeamState,
  away: TeamState,
  homeHost: boolean,
  awayHost: boolean,
  score: Score,
  lambdaHome: number,
  lambdaAway: number,
): void {
  const d = effectiveElo(home, homeHost) - effectiveElo(away, awayHost);
  const we = 1 / (1 + Math.pow(10, -d / 400));
  const w = score.home > score.away ? 1 : score.home === score.away ? 0.5 : 0;
  const g = eloGdMultiplier(Math.abs(score.home - score.away));
  const delta = ELO_K * g * (w - we);
  home.elo += delta;
  away.elo -= delta;

  const clamp = (x: number) => Math.max(-ADJ_CLAMP, Math.min(ADJ_CLAMP, x));
  home.atk = clamp(home.atk + ADJ_RATE * ((score.home - lambdaHome) / Math.max(1, lambdaHome)));
  away.atk = clamp(away.atk + ADJ_RATE * ((score.away - lambdaAway) / Math.max(1, lambdaAway)));
  home.def = clamp(home.def + ADJ_RATE * ((lambdaAway - score.away) / Math.max(1, lambdaAway)));
  away.def = clamp(away.def + ADJ_RATE * ((lambdaHome - score.home) / Math.max(1, lambdaHome)));
}

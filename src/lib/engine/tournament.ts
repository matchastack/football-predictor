import type {
  Agent,
  Computed,
  GoalcastDetail,
  LeaderboardRow,
  Match,
  Prediction,
  Team,
  TitleOdds,
} from '../types';
import {
  goalMeans,
  initialState,
  MAX_GOALS,
  pAdvanceHome,
  scoreGrid,
  summarizeGrid,
  updateAfterResult,
  type TeamState,
} from './model';
import { personaAdvancer, personaCall } from './personas';
import { rngFor } from './rng';
import { actualAdvancer, isKnockout, POINTS, tierFor } from './scoring';

type States = Map<string, TeamState>;

function cloneStates(states: States): States {
  const out: States = new Map();
  for (const [id, s] of states) out.set(id, { ...s });
  return out;
}

function sortedByDate(matches: Match[]): Match[] {
  return [...matches].sort((a, b) => (a.date === b.date ? a.id.localeCompare(b.id, 'en', { numeric: true }) : a.date.localeCompare(b.date)));
}

export interface WalkForwardResult {
  predictions: Record<string, Record<string, Prediction>>;
  goalcastDetail: Record<string, GoalcastDetail>;
  leaderboard: LeaderboardRow[];
  scoredMatchIds: string[];
  finalStates: States;
  knockoutWinners: Map<string, string>;
}

/**
 * Replays the tournament chronologically. Every prediction for a played match
 * is generated from ratings that only saw earlier matches, so scores and
 * accuracy below are honest out-of-sample numbers. The optional onMatch hook
 * receives each match's pre-kickoff score grid and predictions (the betting
 * simulation plugs in here).
 */
export function walkForward(
  matches: Match[],
  teams: Team[],
  agents: Agent[],
  onMatch?: (match: Match, grid: number[][], preds: Record<string, Prediction>) => void,
): WalkForwardResult {
  const states: States = new Map(teams.map((t) => [t.id, initialState(t.elo)]));
  const hosts = new Set(teams.filter((t) => t.host).map((t) => t.id));
  const predictions: Record<string, Record<string, Prediction>> = {};
  const goalcastDetail: Record<string, GoalcastDetail> = {};
  const rows = new Map<string, LeaderboardRow>(
    agents.map((a) => [
      a.id,
      { agentId: a.id, points: 0, played: 0, exact: 0, gd: 0, outcome: 0, miss: 0, advancerBonus: 0, timeline: [] },
    ]),
  );
  const scoredMatchIds: string[] = [];
  const knockoutWinners = new Map<string, string>();

  for (const match of sortedByDate(matches)) {
    if (!match.home || !match.away) continue;
    const home = states.get(match.home)!;
    const away = states.get(match.away)!;
    const homeHost = hosts.has(match.home);
    const awayHost = hosts.has(match.away);
    const ko = isKnockout(match);

    const { lambdaHome, lambdaAway } = goalMeans(home, away, homeHost, awayHost, ko);
    const grid = scoreGrid(lambdaHome, lambdaAway);
    const summary = summarizeGrid(grid);
    const pAdv = ko ? pAdvanceHome(home, away, summary) : undefined;

    goalcastDetail[match.id] = {
      pHome: summary.pHome,
      pDraw: summary.pDraw,
      pAway: summary.pAway,
      lambdaHome,
      lambdaAway,
      topScores: summary.topScores,
      pAdvanceHome: pAdv,
    };

    const matchPreds: Record<string, Prediction> = {};
    for (const agent of agents) {
      let pred: Prediction;
      if (agent.kind === 'custom') {
        pred = { home: summary.pick.home, away: summary.pick.away };
        if (ko) pred.advancer = pAdv! >= 0.5 ? match.home : match.away;
      } else {
        const rng = rngFor(agent.id, match.id);
        const call = personaCall(agent.bias, home, away, homeHost, awayHost, ko, rng);
        pred = { home: call.score.home, away: call.score.away };
        if (ko) pred.advancer = personaAdvancer(call, match.home, match.away, home, away, rng);
      }
      matchPreds[agent.id] = pred;
    }
    predictions[match.id] = matchPreds;
    onMatch?.(match, grid, matchPreds);

    if (match.status === 'played' && match.score) {
      const advancer = ko ? actualAdvancer(match) : undefined;
      if (advancer) knockoutWinners.set(match.id, advancer);
      for (const agent of agents) {
        const pred = matchPreds[agent.id];
        const tier = tierFor(pred, match.score);
        let pts: number = POINTS[tier];
        let advancerCorrect: boolean | undefined;
        if (ko && advancer) {
          advancerCorrect = pred.advancer === advancer;
          if (advancerCorrect) pts += POINTS.advancerBonus;
        }
        pred.tier = tier;
        pred.points = pts;
        pred.advancerCorrect = advancerCorrect;
        const row = rows.get(agent.id)!;
        row.points += pts;
        row.played += 1;
        row[tier] += 1;
        if (advancerCorrect) row.advancerBonus += 1;
      }
      scoredMatchIds.push(match.id);
      for (const row of rows.values()) row.timeline.push(row.points);
      updateAfterResult(home, away, homeHost, awayHost, match.score, lambdaHome, lambdaAway);
    }
  }

  const leaderboard = [...rows.values()].sort(
    (a, b) => b.points - a.points || b.exact - a.exact || b.gd - a.gd,
  );
  return { predictions, goalcastDetail, leaderboard, scoredMatchIds, finalStates: states, knockoutWinners };
}

function sampleScore(grid: number[][], rng: () => number): { home: number; away: number } {
  let r = rng();
  for (let h = 0; h <= MAX_GOALS; h++) {
    for (let a = 0; a <= MAX_GOALS; a++) {
      r -= grid[h][a];
      if (r <= 0) return { home: h, away: a };
    }
  }
  return { home: 0, away: 0 };
}

/** Monte Carlo over the remaining bracket, from the current learned ratings. */
export function simulateRemaining(
  matches: Match[],
  teams: Team[],
  baseStates: States,
  playedWinners: Map<string, string>,
  runs: number,
): TitleOdds[] {
  const hosts = new Set(teams.filter((t) => t.host).map((t) => t.id));
  const remaining = sortedByDate(matches).filter((m) => m.status !== 'played' && m.stage !== 'third');
  const champion = new Map<string, number>();
  const finalist = new Map<string, number>();
  const semifinal = new Map<string, number>();
  const bump = (map: Map<string, number>, id: string) => map.set(id, (map.get(id) ?? 0) + 1);

  for (let run = 0; run < runs; run++) {
    const rng = rngFor('sim', String(run));
    const states = cloneStates(baseStates);
    const winners = new Map(playedWinners);

    for (const match of remaining) {
      const homeId = match.home ?? (match.homeFrom ? winners.get(match.homeFrom) : undefined);
      const awayId = match.away ?? (match.awayFrom ? winners.get(match.awayFrom) : undefined);
      if (!homeId || !awayId) continue;
      if (match.stage === 'sf') {
        bump(semifinal, homeId);
        bump(semifinal, awayId);
      }
      if (match.stage === 'final') {
        bump(finalist, homeId);
        bump(finalist, awayId);
      }
      const home = states.get(homeId)!;
      const away = states.get(awayId)!;
      const { lambdaHome, lambdaAway } = goalMeans(home, away, hosts.has(homeId), hosts.has(awayId), true);
      const grid = scoreGrid(lambdaHome, lambdaAway);
      const score = sampleScore(grid, rng);
      let winner: string;
      if (score.home !== score.away) {
        winner = score.home > score.away ? homeId : awayId;
      } else {
        const pTiebreak = 1 / (1 + Math.pow(10, -(home.elo - away.elo) / 1200));
        winner = rng() < pTiebreak ? homeId : awayId;
      }
      winners.set(match.id, winner);
      if (match.stage === 'final') bump(champion, winner);
      updateAfterResult(home, away, hosts.has(homeId), hosts.has(awayId), score, lambdaHome, lambdaAway);
    }
  }

  const ids = new Set([...champion.keys(), ...finalist.keys(), ...semifinal.keys()]);
  return [...ids]
    .map((teamId) => ({
      teamId,
      champion: (champion.get(teamId) ?? 0) / runs,
      finalist: (finalist.get(teamId) ?? 0) / runs,
      semifinal: (semifinal.get(teamId) ?? 0) / runs,
    }))
    .sort((a, b) => b.champion - a.champion || b.finalist - a.finalist);
}

/** Teams with no remaining path in the tournament. */
export function eliminatedTeams(matches: Match[], teams: Team[]): string[] {
  const inR32 = new Set<string>();
  for (const m of matches) {
    if (m.stage === 'r32') {
      if (m.home) inR32.add(m.home);
      if (m.away) inR32.add(m.away);
    }
  }
  const out = new Set<string>();
  for (const t of teams) if (!inR32.has(t.id)) out.add(t.id);
  for (const m of matches) {
    if (isKnockout(m) && m.stage !== 'third' && m.status === 'played' && m.home && m.away) {
      const adv = actualAdvancer(m);
      if (adv) out.add(adv === m.home ? m.away : m.home);
    }
  }
  return [...out];
}

export type { Computed };

import teamsJson from '@data/teams.json';
import matchesJson from '@data/matches.json';
import agentsJson from '@data/agents.json';
import computedJson from '@data/generated/computed.json';
import type { Agent, Computed, Match, Stage, Team } from './types';

export const teams = teamsJson as Team[];
export const matches = matchesJson as Match[];
export const agents = agentsJson as unknown as Agent[];
export const computed = computedJson as unknown as Computed;

const teamById = new Map(teams.map((t) => [t.id, t]));
const agentById = new Map(agents.map((a) => [a.id, a]));
const matchById = new Map(matches.map((m) => [m.id, m]));

export const getTeam = (id: string): Team => teamById.get(id)!;
export const getAgent = (id: string): Agent => agentById.get(id)!;
export const getMatch = (id: string): Match => matchById.get(id)!;

export const STAGE_LABELS: Record<Stage, string> = {
  group: 'Group stage',
  r32: 'Round of 32',
  r16: 'Round of 16',
  qf: 'Quarter-finals',
  sf: 'Semi-finals',
  third: 'Third place',
  final: 'Final',
};

export const STAGE_ORDER: Stage[] = ['group', 'r32', 'r16', 'qf', 'sf', 'third', 'final'];

export function sortedMatches(): Match[] {
  return [...matches].sort((a, b) =>
    a.date === b.date ? a.id.localeCompare(b.id, 'en', { numeric: true }) : a.date.localeCompare(b.date),
  );
}

/** Short label for a knockout slot fed by an earlier match. */
export function feedLabel(fromId: string | undefined, kind: 'winner' | 'loser' = 'winner'): string {
  if (!fromId) return 'TBD';
  const m = matchById.get(fromId);
  if (!m) return 'TBD';
  const prefix = kind === 'winner' ? 'Winner' : 'Loser';
  if (m.home && m.away) return `${prefix} ${getTeam(m.home).code}/${getTeam(m.away).code}`;
  return `${prefix} ${STAGE_LABELS[m.stage]}`;
}

export interface SideLabel {
  team?: Team;
  label: string;
}

export function matchSides(match: Match): { home: SideLabel; away: SideLabel } {
  const loserFeed = match.stage === 'third';
  return {
    home: match.home
      ? { team: getTeam(match.home), label: getTeam(match.home).name }
      : { label: feedLabel(match.homeFrom, loserFeed ? 'loser' : 'winner') },
    away: match.away
      ? { team: getTeam(match.away), label: getTeam(match.away).name }
      : { label: feedLabel(match.awayFrom, loserFeed ? 'loser' : 'winner') },
  };
}

export function formatDate(iso: string): string {
  return new Date(iso + 'T12:00:00Z').toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export function resultString(match: Match): string | undefined {
  if (!match.score) return undefined;
  let s = `${match.score.home}–${match.score.away}`;
  if (match.et) s = `${match.et.home}–${match.et.away} aet`;
  if (match.pens) s += ` (${match.pens.home}–${match.pens.away} pens)`;
  return s;
}

export const playedMatches = (): Match[] => sortedMatches().filter((m) => m.status === 'played');

export const upcomingPredictable = (): Match[] =>
  sortedMatches().filter((m) => m.status === 'scheduled' && m.home && m.away);

export function isEliminated(teamId: string): boolean {
  return computed.eliminated.includes(teamId);
}

export function pct(x: number, digits = 1): string {
  return `${(x * 100).toFixed(digits)}%`;
}

export function money(x: number, digits = 2): string {
  return `${x < 0 ? '−' : '+'}$${Math.abs(x).toFixed(digits)}`;
}

export const STRATEGY_COLORS: Record<string, string> = {
  top1: '#3987e5',
  top2: '#199e70',
  top3: '#c98500',
  value3: '#9085e9',
};

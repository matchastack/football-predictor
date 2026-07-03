export interface Team {
  id: string;
  name: string;
  code: string;
  flag: string;
  group: string;
  elo: number;
  host?: boolean;
}

export type Stage = 'group' | 'r32' | 'r16' | 'qf' | 'sf' | 'third' | 'final';

export interface Score {
  home: number;
  away: number;
}

export interface Match {
  id: string;
  stage: Stage;
  group?: string;
  matchday?: number;
  date: string;
  home?: string;
  away?: string;
  homeFrom?: string;
  awayFrom?: string;
  venue?: string;
  status: 'played' | 'scheduled';
  /** Score after 90 minutes (the prediction target). */
  score?: Score;
  /** Final score after extra time, when ET was played. */
  et?: Score;
  pens?: Score;
}

export interface AgentBias {
  favoriteBias: number;
  goalBias: number;
  drawAversion: number;
  temperature: number;
}

export interface Track1Picks {
  champion: string;
  runnerUp: string;
  semifinalists: string[];
  goldenBoot: string;
}

export interface Agent {
  id: string;
  name: string;
  provider: string;
  kind: 'custom' | 'llm';
  color: string;
  tagline: string;
  bias: AgentBias;
  track1: Track1Picks | null;
}

export type PointsTier = 'exact' | 'gd' | 'outcome' | 'miss';

export interface Prediction {
  home: number;
  away: number;
  /** Predicted advancing team id, knockout matches only. */
  advancer?: string;
  points?: number;
  tier?: PointsTier;
  advancerCorrect?: boolean;
}

export interface GoalcastDetail {
  pHome: number;
  pDraw: number;
  pAway: number;
  lambdaHome: number;
  lambdaAway: number;
  topScores: { home: number; away: number; p: number }[];
  pAdvanceHome?: number;
}

export interface LeaderboardRow {
  agentId: string;
  points: number;
  played: number;
  exact: number;
  gd: number;
  outcome: number;
  miss: number;
  advancerBonus: number;
  /** Cumulative points after each scored match, aligned with scoredMatchIds. */
  timeline: number[];
}

export interface TitleOdds {
  teamId: string;
  champion: number;
  finalist: number;
  semifinal: number;
}

/** Quoted correct-score market: decimal odds for 0-0..4-4 plus Any Other Score. */
export interface OddsTable {
  /** odds[h][a] for h,a in 0..4 */
  scores: number[][];
  aos: number;
}

export interface BetPick {
  /** "2-1" or "AOS" */
  score: string;
  odds: number;
  won: boolean;
}

export interface BetLogEntry {
  matchId: string;
  picks: BetPick[];
  result: string;
  pnl: number;
}

export interface BettingAgentRow {
  agentId: string;
  bets: number;
  staked: number;
  profit: number;
  wins: number;
  timeline: number[];
}

export interface StrategyRow {
  id: string;
  name: string;
  description: string;
  bets: number;
  staked: number;
  profit: number;
  wins: number;
  skipped: number;
  timeline: number[];
  log: BetLogEntry[];
}

export interface BettingComputed {
  stake: number;
  agents: BettingAgentRow[];
  strategies: StrategyRow[];
}

export interface Computed {
  generatedAt: string;
  predictions: Record<string, Record<string, Prediction>>;
  goalcastDetail: Record<string, GoalcastDetail>;
  leaderboard: LeaderboardRow[];
  scoredMatchIds: string[];
  titleOdds: TitleOdds[];
  goalcastTrack1: Track1Picks;
  eliminated: string[];
  simRuns: number;
  odds: Record<string, OddsTable>;
  betting: BettingComputed;
}

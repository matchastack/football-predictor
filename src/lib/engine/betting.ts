import type {
  Agent,
  BetLogEntry,
  BettingAgentRow,
  BettingComputed,
  Match,
  OddsTable,
  Prediction,
  StrategyRow,
  Team,
} from '../types';
import { AOS, bookieUpdate, initBookie, oddsFor, QUOTED_MAX, quoteMatch, settleKey, type BookieStates } from './odds';

/**
 * The betting simulation: every model stakes a flat $5 on its exact-score
 * pick, and GoalCast DC additionally runs portfolio strategies over its own
 * score distribution — betting the 1, 2, or 3 most probable quoted
 * scorelines, or only positive-expected-value lines. All bets settle at the
 * bookmaker's pre-match quote on the 90-minute score.
 */

export const STAKE = 5;
const VALUE_EDGE = 1.1;
const VALUE_MIN_P = 0.05;

interface Candidate {
  key: string;
  p: number;
  odds: number;
}

/** Model probabilities folded onto the quoted market (0-0..4-4 + AOS), best first. */
function candidates(grid: number[][], table: OddsTable): Candidate[] {
  const out: Candidate[] = [];
  let quotedMass = 0;
  for (let h = 0; h <= QUOTED_MAX; h++) {
    for (let a = 0; a <= QUOTED_MAX; a++) {
      quotedMass += grid[h][a];
      out.push({ key: `${h}-${a}`, p: grid[h][a], odds: table.scores[h][a] });
    }
  }
  out.push({ key: AOS, p: Math.max(0, 1 - quotedMass), odds: table.aos });
  return out.sort((x, y) => y.p - x.p);
}

interface StrategyDef {
  id: string;
  name: string;
  description: string;
  pick: (cands: Candidate[]) => Candidate[];
}

const byEv = (cands: Candidate[]) => [...cands].sort((x, y) => y.p * y.odds - x.p * x.odds);
const scorelines = (cands: Candidate[]) => cands.filter((c) => c.key !== AOS);

const STRATEGIES: StrategyDef[] = [
  {
    id: 'top1',
    name: 'Top score only',
    description: '$5 on the single most probable scoreline — the pure exact-score pick.',
    pick: (c) => scorelines(c).slice(0, 1),
  },
  {
    id: 'top2',
    name: 'Top 2 scores',
    description: '$5 on each of the two most probable scorelines ($10 per match).',
    pick: (c) => scorelines(c).slice(0, 2),
  },
  {
    id: 'top3',
    name: 'Top 3 scores',
    description: '$5 on each of the three most probable scorelines ($15 per match).',
    pick: (c) => scorelines(c).slice(0, 3),
  },
  {
    id: 'value3',
    name: 'Value picks (≤3)',
    description: `$5 only where model probability × odds > ${VALUE_EDGE} with at least a ${VALUE_MIN_P * 100}% chance (Any Other Score allowed) — up to the three best edges, sitting out matches with none.`,
    pick: (c) => byEv(c).filter((x) => x.p * x.odds > VALUE_EDGE && x.p >= VALUE_MIN_P).slice(0, 3),
  },
];

interface StrategyState extends StrategyRow {}

export interface BettingBook {
  onMatch(match: Match, grid: number[][], preds: Record<string, Prediction>): void;
  finish(): { odds: Record<string, OddsTable>; betting: BettingComputed };
}

export function createBettingBook(teams: Team[], agents: Agent[]): BettingBook {
  const hosts = new Set(teams.filter((t) => t.host).map((t) => t.id));
  const bookie: BookieStates = initBookie(teams);
  const odds: Record<string, OddsTable> = {};

  const agentRows = new Map<string, BettingAgentRow>(
    agents.map((a) => [a.id, { agentId: a.id, bets: 0, staked: 0, profit: 0, wins: 0, timeline: [] }]),
  );
  const strategies: StrategyState[] = STRATEGIES.map((s) => ({
    id: s.id,
    name: s.name,
    description: s.description,
    bets: 0,
    staked: 0,
    profit: 0,
    wins: 0,
    skipped: 0,
    timeline: [],
    log: [],
  }));

  return {
    onMatch(match, grid, preds) {
      if (!match.home || !match.away) return;
      const table = quoteMatch(match, hosts, bookie);
      odds[match.id] = table;
      if (match.status !== 'played' || !match.score) return;

      const winKey = settleKey(match.score.home, match.score.away);

      for (const [agentId, row] of agentRows) {
        const pred = preds[agentId];
        const key = settleKey(pred.home, pred.away);
        const won = key === winKey;
        row.bets += 1;
        row.staked += STAKE;
        row.profit += won ? oddsFor(table, key) * STAKE - STAKE : -STAKE;
        if (won) row.wins += 1;
        row.timeline.push(Number(row.profit.toFixed(2)));
      }

      const cands = candidates(grid, table);
      for (let i = 0; i < STRATEGIES.length; i++) {
        const state = strategies[i];
        const picks = STRATEGIES[i].pick(cands);
        if (picks.length === 0) {
          state.skipped += 1;
          state.timeline.push(Number(state.profit.toFixed(2)));
          continue;
        }
        let pnl = 0;
        const logPicks = picks.map((c) => {
          const won = c.key === winKey;
          pnl += won ? c.odds * STAKE - STAKE : -STAKE;
          if (won) state.wins += 1;
          return { score: c.key, odds: c.odds, won };
        });
        state.bets += picks.length;
        state.staked += picks.length * STAKE;
        state.profit = Number((state.profit + pnl).toFixed(2));
        state.timeline.push(state.profit);
        state.log.push({
          matchId: match.id,
          picks: logPicks,
          result: `${match.score.home}-${match.score.away}`,
          pnl: Number(pnl.toFixed(2)),
        } satisfies BetLogEntry);
      }

      bookieUpdate(match, hosts, bookie);
    },
    finish() {
      return {
        odds,
        betting: {
          stake: STAKE,
          agents: [...agentRows.values()].sort((a, b) => b.profit - a.profit),
          strategies,
        },
      };
    },
  };
}

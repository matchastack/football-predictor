import fs from 'node:fs';
import path from 'node:path';
import type { Agent, Computed, Match, Team, Track1Picks } from '../src/lib/types';
import { createBettingBook } from '../src/lib/engine/betting';
import { eliminatedTeams, simulateRemaining, walkForward } from '../src/lib/engine/tournament';

const SIM_RUNS = 10000;
const root = path.join(__dirname, '..');
const read = <T>(rel: string): T => JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8')) as T;

const teams = read<Team[]>('data/teams.json');
const matches = read<Match[]>('data/matches.json');
const agents = read<Agent[]>('data/agents.json');

const book = createBettingBook(teams, agents);
const wf = walkForward(matches, teams, agents, book.onMatch);
const { odds, betting } = book.finish();
const titleOdds = simulateRemaining(matches, teams, wf.finalStates, wf.knockoutWinners, SIM_RUNS);
const eliminated = eliminatedTeams(matches, teams);

// GoalCast's pre-tournament Track 1 calls: straight from the highest seed ratings.
const byElo = [...teams].sort((a, b) => b.elo - a.elo);
const goalcastTrack1: Track1Picks = {
  champion: byElo[0].id,
  runnerUp: byElo[1].id,
  semifinalists: byElo.slice(0, 4).map((t) => t.id),
  goldenBoot: 'Kylian Mbappé',
};

const computed: Computed = {
  generatedAt: new Date().toISOString(),
  predictions: wf.predictions,
  goalcastDetail: wf.goalcastDetail,
  leaderboard: wf.leaderboard,
  scoredMatchIds: wf.scoredMatchIds,
  titleOdds,
  goalcastTrack1,
  eliminated,
  simRuns: SIM_RUNS,
  odds,
  betting,
};

const outDir = path.join(root, 'data', 'generated');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'computed.json'), JSON.stringify(computed, null, 1));

const played = wf.scoredMatchIds.length;
console.log(`Scored ${played} played matches; simulated ${SIM_RUNS} tournament runs.`);
console.log('\nLeaderboard (Track 2):');
for (const row of wf.leaderboard) {
  const agent = agents.find((a) => a.id === row.agentId)!;
  const exactPct = ((row.exact / Math.max(1, row.played)) * 100).toFixed(1);
  console.log(
    `  ${agent.name.padEnd(18)} ${String(row.points).padStart(4)} pts | exact ${row.exact} (${exactPct}%) | gd ${row.gd} | outcome ${row.outcome} | adv +${row.advancerBonus}`,
  );
}
console.log('\nTitle odds (top 8):');
for (const o of titleOdds.slice(0, 8)) {
  const t = teams.find((x) => x.id === o.teamId)!;
  console.log(`  ${t.name.padEnd(15)} champion ${(o.champion * 100).toFixed(1)}% | final ${(o.finalist * 100).toFixed(1)}%`);
}

const money = (x: number) => `${x < 0 ? '-' : '+'}$${Math.abs(x).toFixed(2)}`;
console.log(`\nBetting P&L ($${betting.stake} per exact-score pick):`);
for (const row of betting.agents) {
  const agent = agents.find((a) => a.id === row.agentId)!;
  const roi = (row.profit / Math.max(1, row.staked)) * 100;
  console.log(
    `  ${agent.name.padEnd(18)} ${money(row.profit).padStart(9)} | staked $${row.staked} | ${row.wins} wins | ROI ${roi.toFixed(1)}%`,
  );
}
console.log('\nGoalCast strategy comparison:');
for (const s of betting.strategies) {
  const roi = (s.profit / Math.max(1, s.staked)) * 100;
  console.log(
    `  ${s.name.padEnd(18)} ${money(s.profit).padStart(9)} | staked $${s.staked} | ${s.wins}/${s.bets} bets won | ROI ${roi.toFixed(1)}%${s.skipped ? ` | sat out ${s.skipped}` : ''}`,
  );
}

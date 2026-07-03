import Link from 'next/link';
import LeaderboardTable from '@/components/LeaderboardTable';
import OddsBars from '@/components/OddsBars';
import PointsRace from '@/components/PointsRace';
import { MatchRow, StatTile } from '@/components/bits';
import { agents, computed, formatDate, getAgent, getMatch, pct, upcomingPredictable } from '@/lib/data';

export default function HomePage() {
  const leader = computed.leaderboard[0];
  const leaderAgent = getAgent(leader.agentId);
  const goalcastRow = computed.leaderboard.find((r) => r.agentId === 'goalcast')!;
  const goalcastRank = computed.leaderboard.findIndex((r) => r.agentId === 'goalcast') + 1;
  const upcoming = upcomingPredictable().slice(0, 6);
  const dates = computed.scoredMatchIds.map((id) => formatDate(getMatch(id).date));
  const series = agents.map((a) => {
    const row = computed.leaderboard.find((r) => r.agentId === a.id)!;
    return { id: a.id, name: a.name, values: row.timeline, emphasis: a.kind === 'custom' };
  });

  return (
    <div className="space-y-12">
      <section>
        <p className="microlabel mb-3 text-pitch-400">FIFA World Cup 2026 · Live arena</p>
        <h1 className="max-w-2xl text-4xl font-black leading-tight tracking-tight text-white sm:text-5xl">
          Which AI predicts the World Cup best?
        </h1>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-ink-300">
          Ten frontier AI models — and{' '}
          <Link href="/models/goalcast/" className="font-semibold text-pitch-400 hover:underline">
            GoalCast DC
          </Link>
          , our custom Dixon–Coles engine built for exact scorelines — call every one of the 104 matches.
          Every result is scored the moment it lands.
        </p>
        <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatTile label="Matches scored" value={`${computed.scoredMatchIds.length} / 104`} sub="walk-forward, no hindsight" />
          <StatTile label="Current leader" value={leaderAgent.name} sub={`${leader.points} pts`} />
          <StatTile
            label="GoalCast exact rate"
            value={pct(goalcastRow.exact / Math.max(1, goalcastRow.played))}
            sub={`${goalcastRow.exact} exact scores · rank #${goalcastRank}`}
          />
          <StatTile label="Tournament sims" value={computed.simRuns.toLocaleString('en-US')} sub="Monte Carlo, nightly" />
        </div>
      </section>

      <section>
        <div className="mb-4 flex items-end justify-between">
          <div>
            <h2 className="text-xl font-bold text-white">Track 2 — match-by-match leaderboard</h2>
            <p className="mt-1 text-sm text-ink-400">
              Exact score 3 pts · goal difference 2 · outcome 1 · knockout advancer +1 · Bet P&L: $5 on every
              pick at correct-score odds
            </p>
          </div>
          <div className="flex shrink-0 gap-4">
            <Link href="/betting/" className="text-sm font-medium text-pitch-400 hover:underline">
              Betting sim →
            </Link>
            <Link href="/methodology/" className="text-sm font-medium text-pitch-400 hover:underline">
              Scoring rules →
            </Link>
          </div>
        </div>
        <div className="grid gap-6 lg:grid-cols-5">
          <div className="lg:col-span-3">
            <LeaderboardTable />
          </div>
          <div className="card p-4 lg:col-span-2">
            <h3 className="microlabel mb-3">Points race</h3>
            <PointsRace series={series} dates={dates} />
          </div>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <div className="mb-4 flex items-end justify-between">
            <h2 className="text-xl font-bold text-white">Next up</h2>
            <Link href="/matches/" className="text-sm font-medium text-pitch-400 hover:underline">
              All 104 matches →
            </Link>
          </div>
          <div className="space-y-2">
            {upcoming.map((m) => (
              <MatchRow key={m.id} match={m} />
            ))}
          </div>
        </div>
        <div className="lg:col-span-2">
          <div className="mb-4">
            <h2 className="text-xl font-bold text-white">Who lifts the trophy?</h2>
            <p className="mt-1 text-sm text-ink-400">
              GoalCast DC&apos;s {computed.simRuns.toLocaleString('en-US')} simulations of the remaining bracket
            </p>
          </div>
          <div className="card p-4">
            <OddsBars limit={10} />
          </div>
        </div>
      </section>
    </div>
  );
}

import Link from 'next/link';
import PointsRace from '@/components/PointsRace';
import { StatTile, TierChip } from '@/components/bits';
import {
  agents,
  computed,
  formatDate,
  getAgent,
  getMatch,
  getTeam,
  isEliminated,
  matchSides,
  pct,
  playedMatches,
} from '@/lib/data';

export function generateStaticParams() {
  return agents.map((a) => ({ id: a.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  return { title: `${getAgent((await params).id).name} — GoalCast Arena` };
}

function PickChip({ teamId }: { teamId: string }) {
  const team = getTeam(teamId);
  const out = isEliminated(teamId);
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[13px] font-medium ${
        out ? 'border-white/[0.06] text-ink-500 line-through' : 'border-pitch-500/30 bg-pitch-500/10 text-ink-100'
      }`}
    >
      {team.flag} {team.name}
      {out && <span className="text-[10px] font-bold uppercase no-underline">out</span>}
    </span>
  );
}

export default async function ModelPage({ params }: { params: Promise<{ id: string }> }) {
  const agent = getAgent((await params).id);
  const row = computed.leaderboard.find((r) => r.agentId === agent.id)!;
  const rank = computed.leaderboard.findIndex((r) => r.agentId === agent.id) + 1;
  const track1 = agent.kind === 'custom' ? computed.goalcastTrack1 : agent.track1;

  const dates = computed.scoredMatchIds.map((id) => formatDate(getMatch(id).date));
  const series = agents.map((a) => {
    const r = computed.leaderboard.find((x) => x.agentId === a.id)!;
    return { id: a.id, name: a.name, values: r.timeline, emphasis: a.id === agent.id };
  });

  const log = playedMatches()
    .filter((m) => computed.predictions[m.id]?.[agent.id])
    .map((m) => ({ match: m, pred: computed.predictions[m.id][agent.id] }));
  const bestCalls = log.filter((l) => l.pred.tier === 'exact').reverse();
  const hitRate = (row.exact + row.gd + row.outcome) / Math.max(1, row.played);

  return (
    <div className="space-y-10">
      <div>
        <Link href="/models/" className="text-sm font-medium text-pitch-400 hover:underline">
          ← All models
        </Link>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <span className="h-4 w-4 rounded-full" style={{ background: agent.color }} />
          <h1 className="text-3xl font-black tracking-tight text-white">{agent.name}</h1>
          {agent.kind === 'custom' && (
            <span className="rounded-md bg-pitch-500/20 px-2 py-1 text-[11px] font-bold uppercase tracking-wide text-pitch-300">
              Our model
            </span>
          )}
        </div>
        <p className="mt-2 text-ink-300">
          {agent.provider} · {agent.tagline}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Rank" value={`#${rank}`} sub={`${row.points} points`} />
        <StatTile label="Exact scores" value={String(row.exact)} sub={`${pct(row.exact / Math.max(1, row.played))} of ${row.played}`} />
        <StatTile label="Scored something" value={pct(hitRate)} sub="exact, goal diff, or outcome" />
        <StatTile label="Knockout advancers" value={`${row.advancerBonus} ✓`} sub="+1 bonus each" />
      </div>

      <section className="card p-5">
        <h2 className="microlabel mb-3">Points race — {agent.name} highlighted</h2>
        <PointsRace series={series} dates={dates} emphasisColor={agent.color} />
      </section>

      {track1 && (
        <section>
          <h2 className="mb-1 text-xl font-bold text-white">Track 1 — tournament calls</h2>
          <p className="mb-4 text-sm text-ink-400">
            Locked before kickoff on June 11. Champion 8 pts · runner-up 4 · each semi-finalist 2 · Golden Boot 4.
            Settled July 19.
          </p>
          <div className="card grid gap-5 p-5 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <div className="microlabel mb-2">Champion</div>
              <PickChip teamId={track1.champion} />
            </div>
            <div>
              <div className="microlabel mb-2">Runner-up</div>
              <PickChip teamId={track1.runnerUp} />
            </div>
            <div>
              <div className="microlabel mb-2">Semi-finalists</div>
              <div className="flex flex-wrap gap-1.5">
                {track1.semifinalists.map((t) => (
                  <PickChip key={t} teamId={t} />
                ))}
              </div>
            </div>
            <div>
              <div className="microlabel mb-2">Golden Boot</div>
              <span className="inline-flex items-center rounded-md border border-white/10 px-2 py-1 text-[13px] font-medium text-ink-100">
                {track1.goldenBoot}
              </span>
            </div>
          </div>
        </section>
      )}

      {bestCalls.length > 0 && (
        <section>
          <h2 className="mb-4 text-xl font-bold text-white">Exact-score hits</h2>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {bestCalls.map(({ match, pred }) => {
              const sides = matchSides(match);
              return (
                <Link
                  key={match.id}
                  href={`/matches/${match.id}/`}
                  className="card flex items-center justify-between px-4 py-3 transition-colors hover:border-pitch-500/40"
                >
                  <span className="text-sm text-ink-100">
                    {sides.home.team?.flag} {sides.home.team?.code} {match.score!.home}–{match.score!.away}{' '}
                    {sides.away.team?.code} {sides.away.team?.flag}
                  </span>
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-pitch-300">
                    called {pred.home}–{pred.away}
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      <section>
        <h2 className="mb-4 text-xl font-bold text-white">Full prediction log</h2>
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/[0.07] text-left">
                <th className="microlabel px-4 py-3 font-semibold">Date</th>
                <th className="microlabel px-2 py-3 font-semibold">Match</th>
                <th className="microlabel px-2 py-3 text-center font-semibold">Called</th>
                <th className="microlabel px-2 py-3 text-center font-semibold">Result</th>
                <th className="microlabel px-2 py-3 text-center font-semibold">Verdict</th>
                <th className="microlabel px-4 py-3 text-right font-semibold">Pts</th>
              </tr>
            </thead>
            <tbody>
              {log.map(({ match, pred }) => {
                const sides = matchSides(match);
                return (
                  <tr key={match.id} className="border-b border-white/[0.04] last:border-0">
                    <td className="px-4 py-2 text-[13px] tabular-nums text-ink-400">{formatDate(match.date)}</td>
                    <td className="px-2 py-2">
                      <Link href={`/matches/${match.id}/`} className="text-ink-100 hover:underline">
                        {sides.home.team?.code} vs {sides.away.team?.code}
                      </Link>
                    </td>
                    <td className="px-2 py-2 text-center font-semibold tabular-nums text-ink-100">
                      {pred.home}–{pred.away}
                    </td>
                    <td className="px-2 py-2 text-center font-semibold tabular-nums text-white">
                      {match.score!.home}–{match.score!.away}
                    </td>
                    <td className="px-2 py-2 text-center">{pred.tier && <TierChip tier={pred.tier} />}</td>
                    <td className="px-4 py-2 text-right font-bold tabular-nums text-white">{pred.points}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

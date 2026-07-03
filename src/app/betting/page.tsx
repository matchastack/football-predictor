import Link from 'next/link';
import PnlChart from '@/components/PnlChart';
import { StatTile } from '@/components/bits';
import { computed, formatDate, getAgent, getMatch, matchSides, money, pct, STRATEGY_COLORS } from '@/lib/data';

export const metadata = { title: 'Betting simulator — GoalCast Arena' };

function Pnl({ value, bold = false }: { value: number; bold?: boolean }) {
  return (
    <span className={`tabular-nums ${bold ? 'font-bold' : 'font-semibold'} ${value >= 0 ? 'text-pitch-300' : 'text-red-400'}`}>
      {money(value)}
    </span>
  );
}

export default function BettingPage() {
  const { stake, agents: agentRows, strategies } = computed.betting;
  const best = [...strategies].sort((a, b) => b.profit - a.profit)[0];
  const top1 = strategies.find((s) => s.id === 'top1')!;
  const dates = computed.scoredMatchIds.map((id) => formatDate(getMatch(id).date));
  const series = strategies.map((s) => ({
    id: s.id,
    name: s.name,
    color: STRATEGY_COLORS[s.id] ?? '#3987e5',
    values: s.timeline,
  }));
  const bestLog = [...best.log].reverse();

  return (
    <div className="space-y-12">
      <section>
        <p className="microlabel mb-3 text-pitch-400">Correct-score market · ${stake} flat stakes</p>
        <h1 className="max-w-2xl text-4xl font-black leading-tight tracking-tight text-white">
          What if every pick were a ${stake} bet?
        </h1>
        <p className="mt-4 max-w-2xl leading-relaxed text-ink-300">
          Every scored match gets a Singapore Pools-style correct-score market (0-0 through 4-4 plus Any Other
          Score, ~24% bookmaker margin). Each model stakes ${stake} on its exact-score pick, and GoalCast DC also
          runs portfolio strategies over its own score distribution — including betting the 2–3 most probable
          scorelines instead of one. Bets settle on the 90-minute score at the pre-match quote.
        </p>
        <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatTile label="Best strategy" value={best.name} sub={`${money(best.profit)} · ROI ${pct(best.profit / Math.max(1, best.staked))}`} />
          <StatTile label="Single-pick baseline" value={money(top1.profit)} sub={`on $${top1.staked} staked`} />
          <StatTile label="Matches settled" value={String(computed.scoredMatchIds.length)} sub={`${stake === 5 ? '$5' : `$${stake}`} per bet, pre-match odds`} />
          <StatTile label="Best model bankroll" value={getAgent(agentRows[0].agentId).name} sub={money(agentRows[0].profit)} />
        </div>
      </section>

      <section>
        <div className="mb-4">
          <h2 className="text-xl font-bold text-white">Strategy lab — one pick vs. a spread of picks</h2>
          <p className="mt-1 text-sm text-ink-400">
            Same model, four staking plans. Spreading ${stake} across the top two scorelines has been the most
            profitable way to bet GoalCast&apos;s distribution so far.
          </p>
        </div>
        <div className="grid gap-6 lg:grid-cols-5">
          <div className="card overflow-x-auto lg:col-span-2">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/[0.07] text-left">
                  <th className="microlabel px-4 py-3 font-semibold">Strategy</th>
                  <th className="microlabel px-2 py-3 text-right font-semibold">Wins</th>
                  <th className="microlabel px-2 py-3 text-right font-semibold">Profit</th>
                  <th className="microlabel px-4 py-3 text-right font-semibold">ROI</th>
                </tr>
              </thead>
              <tbody>
                {strategies.map((s) => (
                  <tr key={s.id} className={`border-b border-white/[0.04] last:border-0 ${s.id === best.id ? 'bg-pitch-500/[0.06]' : ''}`}>
                    <td className="px-4 py-2.5">
                      <span className="inline-flex items-center gap-2 whitespace-nowrap font-semibold text-ink-100">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: STRATEGY_COLORS[s.id] }} />
                        {s.name}
                        {s.id === best.id && (
                          <span className="rounded-md bg-pitch-500/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-pitch-300">
                            Best
                          </span>
                        )}
                      </span>
                    </td>
                    <td className="px-2 py-2.5 text-right tabular-nums text-ink-300">
                      {s.wins}/{s.bets}
                    </td>
                    <td className="px-2 py-2.5 text-right">
                      <Pnl value={s.profit} bold />
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums text-ink-200">
                      {pct(s.profit / Math.max(1, s.staked))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="space-y-2 border-t border-white/[0.07] px-4 py-3">
              {strategies.map((s) => (
                <div key={s.id} className="flex gap-2 text-[12px] leading-snug text-ink-400">
                  <span className="mt-1 h-2 w-2 shrink-0 rounded-full" style={{ background: STRATEGY_COLORS[s.id] }} />
                  <span>
                    {s.description} Total staked ${s.staked}.
                    {s.skipped > 0 && ` Sat out ${s.skipped} matches.`}
                  </span>
                </div>
              ))}
            </div>
          </div>
          <div className="card p-4 lg:col-span-3">
            <h3 className="microlabel mb-3">Cumulative profit</h3>
            <PnlChart series={series} dates={dates} />
          </div>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <div className="mb-4">
            <h2 className="text-xl font-bold text-white">Model bankrolls</h2>
            <p className="mt-1 text-sm text-ink-400">${stake} on every model&apos;s own exact-score pick.</p>
          </div>
          <div className="card overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/[0.07] text-left">
                  <th className="microlabel px-4 py-3 font-semibold">Model</th>
                  <th className="microlabel px-2 py-3 text-right font-semibold">Wins</th>
                  <th className="microlabel px-2 py-3 text-right font-semibold">P&L</th>
                  <th className="microlabel px-4 py-3 text-right font-semibold">ROI</th>
                </tr>
              </thead>
              <tbody>
                {agentRows.map((row) => {
                  const agent = getAgent(row.agentId);
                  return (
                    <tr key={row.agentId} className={`border-b border-white/[0.04] last:border-0 ${agent.kind === 'custom' ? 'bg-pitch-500/[0.06]' : ''}`}>
                      <td className="px-4 py-2.5">
                        <Link href={`/models/${agent.id}/`} className="inline-flex items-center gap-2 hover:underline">
                          <span className="h-2.5 w-2.5 rounded-full" style={{ background: agent.color }} />
                          <span className="font-semibold text-ink-100">{agent.name}</span>
                        </Link>
                      </td>
                      <td className="px-2 py-2.5 text-right tabular-nums text-ink-300">{row.wins}</td>
                      <td className="px-2 py-2.5 text-right">
                        <Pnl value={row.profit} />
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-ink-200">
                        {pct(row.profit / Math.max(1, row.staked))}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-[13px] leading-relaxed text-ink-500">
            High single-pick ROI usually means a couple of long-odds scorelines landed — over 80-odd bets,
            variance dominates. The strategy lab is the fairer read on staking plans.
          </p>
        </div>

        <div className="lg:col-span-3">
          <div className="mb-4">
            <h2 className="text-xl font-bold text-white">Bet log — {best.name}</h2>
            <p className="mt-1 text-sm text-ink-400">Every settled bet for the leading strategy, newest first.</p>
          </div>
          <div className="card max-h-[560px] overflow-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-ink-900">
                <tr className="border-b border-white/[0.07] text-left">
                  <th className="microlabel px-4 py-3 font-semibold">Match</th>
                  <th className="microlabel px-2 py-3 font-semibold">Bets (odds)</th>
                  <th className="microlabel px-2 py-3 text-center font-semibold">Result</th>
                  <th className="microlabel px-4 py-3 text-right font-semibold">P&L</th>
                </tr>
              </thead>
              <tbody>
                {bestLog.map((entry) => {
                  const match = getMatch(entry.matchId);
                  const sides = matchSides(match);
                  return (
                    <tr key={entry.matchId} className="border-b border-white/[0.04] last:border-0">
                      <td className="px-4 py-2">
                        <Link href={`/matches/${match.id}/`} className="text-ink-100 hover:underline">
                          {sides.home.team?.code} vs {sides.away.team?.code}
                        </Link>
                        <span className="ml-2 text-[11px] text-ink-500">{formatDate(match.date)}</span>
                      </td>
                      <td className="px-2 py-2">
                        <div className="flex flex-wrap gap-1">
                          {entry.picks.map((p, i) => (
                            <span
                              key={i}
                              className={`rounded-md px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                                p.won ? 'tier-exact' : 'bg-white/[0.04] text-ink-400'
                              }`}
                            >
                              {p.score} @ {p.odds.toFixed(2)}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-2 py-2 text-center font-semibold tabular-nums text-white">{entry.result}</td>
                      <td className="px-4 py-2 text-right">
                        <Pnl value={entry.pnl} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <p className="max-w-3xl text-[13px] leading-relaxed text-ink-500">
        Odds are modeled in the style of the{' '}
        <a href="https://online.singaporepools.com/en/sports" className="text-pitch-400 hover:underline" rel="noreferrer">
          Singapore Pools
        </a>{' '}
        correct-score market (quotes for 0-0 to 4-4 plus Any Other Score, retail-typical margin) because live
        odds can&apos;t be fetched from this deployment — see{' '}
        <Link href="/methodology/" className="text-pitch-400 hover:underline">
          methodology
        </Link>{' '}
        for how to plug in a real feed. Simulation only; not betting advice.
      </p>
    </div>
  );
}

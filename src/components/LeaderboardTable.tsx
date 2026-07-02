import Link from 'next/link';
import { computed, getAgent, pct } from '@/lib/data';

export default function LeaderboardTable({ compact = false }: { compact?: boolean }) {
  return (
    <div className="card overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-white/[0.07] text-left">
            <th className="microlabel px-4 py-3 font-semibold">#</th>
            <th className="microlabel px-2 py-3 font-semibold">Model</th>
            <th className="microlabel px-2 py-3 text-right font-semibold">Points</th>
            <th className="microlabel px-2 py-3 text-right font-semibold">Exact</th>
            {!compact && (
              <>
                <th className="microlabel hidden px-2 py-3 text-right font-semibold sm:table-cell">Goal diff</th>
                <th className="microlabel hidden px-2 py-3 text-right font-semibold sm:table-cell">Outcome</th>
                <th className="microlabel hidden px-2 py-3 text-right font-semibold md:table-cell">Adv. bonus</th>
              </>
            )}
            <th className="microlabel px-4 py-3 text-right font-semibold">Exact rate</th>
          </tr>
        </thead>
        <tbody>
          {computed.leaderboard.map((row, i) => {
            const agent = getAgent(row.agentId);
            const isCustom = agent.kind === 'custom';
            return (
              <tr
                key={row.agentId}
                className={`border-b border-white/[0.04] last:border-0 ${isCustom ? 'bg-pitch-500/[0.06]' : ''}`}
              >
                <td className="px-4 py-2.5 tabular-nums text-ink-400">{i + 1}</td>
                <td className="px-2 py-2.5">
                  <Link href={`/models/${agent.id}/`} className="group inline-flex items-center gap-2">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: agent.color }} />
                    <span className="font-semibold text-ink-100 group-hover:text-white group-hover:underline">
                      {agent.name}
                    </span>
                    {isCustom && (
                      <span className="rounded-md bg-pitch-500/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-pitch-300">
                        Our model
                      </span>
                    )}
                  </Link>
                </td>
                <td className="px-2 py-2.5 text-right text-base font-bold tabular-nums text-white">{row.points}</td>
                <td className="px-2 py-2.5 text-right tabular-nums text-pitch-300">{row.exact}</td>
                {!compact && (
                  <>
                    <td className="hidden px-2 py-2.5 text-right tabular-nums text-ink-300 sm:table-cell">{row.gd}</td>
                    <td className="hidden px-2 py-2.5 text-right tabular-nums text-ink-300 sm:table-cell">
                      {row.outcome}
                    </td>
                    <td className="hidden px-2 py-2.5 text-right tabular-nums text-ink-300 md:table-cell">
                      +{row.advancerBonus}
                    </td>
                  </>
                )}
                <td className="px-4 py-2.5 text-right tabular-nums text-ink-200">
                  {pct(row.exact / Math.max(1, row.played))}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

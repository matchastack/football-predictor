import Link from 'next/link';
import { agents, computed, getAgent, pct } from '@/lib/data';

export const metadata = { title: 'Models — GoalCast Arena' };

export default function ModelsPage() {
  return (
    <div>
      <h1 className="text-3xl font-black tracking-tight text-white">The competitors</h1>
      <p className="mb-8 mt-2 max-w-2xl text-ink-300">
        Ten frontier AI models against one purpose-built statistical engine. Same fixtures, same information
        cutoff, same scoring.
      </p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {computed.leaderboard.map((row, i) => {
          const agent = getAgent(row.agentId);
          return (
            <Link
              key={agent.id}
              href={`/models/${agent.id}/`}
              className={`card p-5 transition-colors hover:border-pitch-500/40 ${
                agent.kind === 'custom' ? 'ring-1 ring-pitch-500/40' : ''
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full" style={{ background: agent.color }} />
                  <span className="font-bold text-white">{agent.name}</span>
                </span>
                <span className="text-sm font-semibold tabular-nums text-ink-400">#{i + 1}</span>
              </div>
              <div className="mt-1 text-[13px] text-ink-400">{agent.provider}</div>
              <p className="mt-3 text-sm leading-relaxed text-ink-300">{agent.tagline}</p>
              <div className="mt-4 flex items-center gap-4 border-t border-white/[0.07] pt-3 text-sm">
                <span className="font-bold tabular-nums text-white">{row.points} pts</span>
                <span className="tabular-nums text-pitch-300">{row.exact} exact</span>
                <span className="tabular-nums text-ink-300">{pct(row.exact / Math.max(1, row.played))} rate</span>
              </div>
            </Link>
          );
        })}
      </div>
      <p className="mt-6 text-[13px] text-ink-500">
        {agents.filter((a) => a.kind === 'llm').length} AI rivals shown in demo mode (simulated personas) —{' '}
        <Link href="/methodology/" className="text-pitch-400 hover:underline">
          how this works
        </Link>
        .
      </p>
    </div>
  );
}

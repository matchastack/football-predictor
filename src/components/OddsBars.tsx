import { computed, getTeam, pct } from '@/lib/data';

export default function OddsBars({ limit = 10 }: { limit?: number }) {
  const rows = computed.titleOdds.slice(0, limit);
  const max = Math.max(...rows.map((r) => r.champion), 0.01);
  return (
    <div className="space-y-2" role="img" aria-label="Simulated probability of winning the tournament, per team">
      {rows.map((row) => {
        const team = getTeam(row.teamId);
        return (
          <div key={row.teamId} className="flex items-center gap-3">
            <div className="flex w-32 shrink-0 items-center gap-1.5 text-[13px] font-medium text-ink-100">
              <span>{team.flag}</span>
              <span className="truncate">{team.name}</span>
            </div>
            <div className="h-4 flex-1 overflow-hidden rounded-r-[4px]">
              <div
                className="h-full rounded-r-[4px] bg-pitch-500"
                style={{ width: `${(row.champion / max) * 100}%` }}
              />
            </div>
            <div className="w-12 shrink-0 text-right text-[13px] font-semibold tabular-nums text-ink-200">
              {pct(row.champion)}
            </div>
          </div>
        );
      })}
    </div>
  );
}

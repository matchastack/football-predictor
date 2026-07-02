import Link from 'next/link';
import type { Match, PointsTier, Team } from '@/lib/types';
import { formatDate, matchSides, resultString, STAGE_LABELS } from '@/lib/data';

export function TeamChip({ team, label, dim }: { team?: Team; label?: string; dim?: boolean }) {
  if (!team) return <span className="text-sm italic text-ink-400">{label ?? 'TBD'}</span>;
  return (
    <span className={`inline-flex items-center gap-1.5 text-sm font-medium ${dim ? 'text-ink-400' : 'text-ink-100'}`}>
      <span className="text-base leading-none">{team.flag}</span>
      {team.name}
    </span>
  );
}

const TIER_META: Record<PointsTier, { label: string; cls: string }> = {
  exact: { label: 'Exact', cls: 'tier-exact' },
  gd: { label: 'Goal diff', cls: 'tier-gd' },
  outcome: { label: 'Outcome', cls: 'tier-outcome' },
  miss: { label: 'Miss', cls: 'tier-miss' },
};

export function TierChip({ tier, points }: { tier: PointsTier; points?: number }) {
  const meta = TIER_META[tier];
  return (
    <span className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${meta.cls}`}>
      {meta.label}
      {points !== undefined && <span className="tabular-nums opacity-80">+{points}</span>}
    </span>
  );
}

export function StatTile({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="card px-4 py-3.5">
      <div className="microlabel">{label}</div>
      <div className="mt-1 text-2xl font-bold text-white">{value}</div>
      {sub && <div className="mt-0.5 text-[13px] text-ink-400">{sub}</div>}
    </div>
  );
}

export function MatchRow({ match, right }: { match: Match; right?: React.ReactNode }) {
  const sides = matchSides(match);
  const result = resultString(match);
  return (
    <Link
      href={`/matches/${match.id}/`}
      className="card flex items-center gap-3 px-4 py-3 transition-colors hover:border-pitch-500/40"
    >
      <div className="w-24 shrink-0">
        <div className="text-[13px] font-medium text-ink-300">{formatDate(match.date)}</div>
        <div className="text-[11px] uppercase tracking-wide text-ink-500">
          {match.stage === 'group' ? `Group ${match.group}` : STAGE_LABELS[match.stage]}
        </div>
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <TeamChip team={sides.home.team} label={sides.home.label} />
          <span className="shrink-0 text-xs text-ink-500">vs</span>
          <TeamChip team={sides.away.team} label={sides.away.label} />
        </div>
      </div>
      <div className="shrink-0 text-right">
        {result ? (
          <span className="text-base font-bold tabular-nums text-white">{result}</span>
        ) : (
          <span className="rounded-md border border-white/10 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-ink-400">
            Upcoming
          </span>
        )}
      </div>
      {right}
    </Link>
  );
}

'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';

export interface MatchItem {
  id: string;
  date: string;
  dateLabel: string;
  stage: string;
  stageLabel: string;
  group?: string;
  homeName: string;
  homeFlag?: string;
  awayName: string;
  awayFlag?: string;
  result?: string;
  status: string;
  goalcastPick?: string;
}

const STAGE_TABS = [
  { key: 'all', label: 'All' },
  { key: 'group', label: 'Groups' },
  { key: 'r32', label: 'Round of 32' },
  { key: 'r16', label: 'Round of 16' },
  { key: 'qf', label: 'Quarters' },
  { key: 'sf', label: 'Semis+' },
];

export default function MatchesBrowser({ items }: { items: MatchItem[] }) {
  const [stage, setStage] = useState('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((m) => {
      const stageOk =
        stage === 'all' ||
        (stage === 'sf' ? ['sf', 'third', 'final'].includes(m.stage) : m.stage === stage);
      const queryOk = !q || m.homeName.toLowerCase().includes(q) || m.awayName.toLowerCase().includes(q);
      return stageOk && queryOk;
    });
  }, [items, stage, query]);

  let lastDate = '';

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center gap-2">
        {STAGE_TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setStage(t.key)}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
              stage === t.key ? 'bg-pitch-500 text-ink-950' : 'bg-white/[0.05] text-ink-300 hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter by team…"
          className="ml-auto w-44 rounded-lg border border-white/10 bg-ink-900 px-3 py-1.5 text-sm text-ink-100 placeholder:text-ink-500 focus:border-pitch-500/60 focus:outline-none"
        />
      </div>
      <div className="space-y-2">
        {filtered.map((m) => {
          const showDate = m.date !== lastDate;
          lastDate = m.date;
          return (
            <div key={m.id}>
              {showDate && <div className="microlabel mb-2 mt-5 first:mt-0">{m.dateLabel}</div>}
              <Link
                href={`/matches/${m.id}/`}
                className="card flex items-center gap-3 px-4 py-3 transition-colors hover:border-pitch-500/40"
              >
                <span className="w-28 shrink-0 text-[11px] font-semibold uppercase tracking-wide text-ink-500">
                  {m.group ? `Group ${m.group}` : m.stageLabel}
                </span>
                <span className="min-w-0 flex-1 truncate text-sm">
                  <span className="font-medium text-ink-100">
                    {m.homeFlag} {m.homeName}
                  </span>
                  <span className="mx-2 text-xs text-ink-500">vs</span>
                  <span className="font-medium text-ink-100">
                    {m.awayFlag} {m.awayName}
                  </span>
                </span>
                {m.goalcastPick && !m.result && (
                  <span className="hidden shrink-0 rounded-md bg-pitch-500/10 px-2 py-0.5 text-[11px] font-semibold text-pitch-300 sm:inline">
                    GoalCast: {m.goalcastPick}
                  </span>
                )}
                {m.result ? (
                  <span className="shrink-0 text-base font-bold tabular-nums text-white">{m.result}</span>
                ) : (
                  <span className="shrink-0 rounded-md border border-white/10 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-ink-400">
                    Upcoming
                  </span>
                )}
              </Link>
            </div>
          );
        })}
        {filtered.length === 0 && (
          <div className="card px-4 py-10 text-center text-sm text-ink-400">No matches found.</div>
        )}
      </div>
    </div>
  );
}

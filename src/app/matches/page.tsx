import MatchesBrowser, { type MatchItem } from '@/components/MatchesBrowser';
import { computed, formatDate, matchSides, resultString, sortedMatches, STAGE_LABELS } from '@/lib/data';

export const metadata = { title: 'Matches — GoalCast Arena' };

export default function MatchesPage() {
  const items: MatchItem[] = sortedMatches().map((m) => {
    const sides = matchSides(m);
    const pick = computed.predictions[m.id]?.goalcast;
    return {
      id: m.id,
      date: m.date,
      dateLabel: new Date(m.date + 'T12:00:00Z').toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        timeZone: 'UTC',
      }),
      stage: m.stage,
      stageLabel: STAGE_LABELS[m.stage],
      group: m.group,
      homeName: sides.home.team?.name ?? sides.home.label,
      homeFlag: sides.home.team?.flag,
      awayName: sides.away.team?.name ?? sides.away.label,
      awayFlag: sides.away.team?.flag,
      result: resultString(m),
      status: m.status,
      goalcastPick: pick && m.status === 'scheduled' ? `${pick.home}–${pick.away}` : undefined,
    };
  });

  return (
    <div>
      <h1 className="text-3xl font-black tracking-tight text-white">All 104 matches</h1>
      <p className="mb-8 mt-2 max-w-2xl text-ink-300">
        Every fixture from the group stage to the final, with results, model predictions, and GoalCast&apos;s
        pre-match call. {formatDate('2026-06-11')} – {formatDate('2026-07-19')}.
      </p>
      <MatchesBrowser items={items} />
    </div>
  );
}

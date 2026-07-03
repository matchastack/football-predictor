import Link from 'next/link';
import { TierChip } from '@/components/bits';
import {
  agents,
  computed,
  getAgent,
  getMatch,
  getTeam,
  matches,
  matchSides,
  pct,
  resultString,
  STAGE_LABELS,
} from '@/lib/data';
import type { Match, OddsTable } from '@/lib/types';

function OddsMarket({ match, table }: { match: Match; table: OddsTable }) {
  const sides = matchSides(match);
  const score = match.score;
  const winH = score && score.home <= 4 ? score.home : -1;
  const winA = score && score.away <= 4 ? score.away : -1;
  const aosWon = !!score && (score.home > 4 || score.away > 4);
  const pick = computed.predictions[match.id]?.goalcast;
  return (
    <div className="card p-5">
      <div className="microlabel mb-1">Correct-score market</div>
      <p className="mb-3 text-[12px] text-ink-500">
        Modeled Singapore Pools-style quotes · rows {sides.home.team?.code}, columns {sides.away.team?.code} ·{' '}
        {score ? 'winning line highlighted' : 'pre-match'}
      </p>
      <table className="w-full text-center text-[13px] tabular-nums">
        <thead>
          <tr>
            <th />
            {[0, 1, 2, 3, 4].map((a) => (
              <th key={a} className="microlabel pb-1.5 font-semibold">
                {a}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.scores.map((row, h) => (
            <tr key={h}>
              <td className="microlabel pr-2 font-semibold">{h}</td>
              {row.map((odds, a) => {
                const won = h === winH && a === winA;
                const isPick = pick && pick.home === h && pick.away === a;
                return (
                  <td key={a} className="p-0.5">
                    <div
                      className={`rounded-md py-1.5 ${
                        won
                          ? 'bg-pitch-500/20 font-bold text-pitch-300 ring-1 ring-pitch-500/50'
                          : isPick
                            ? 'bg-white/[0.06] font-semibold text-white ring-1 ring-white/20'
                            : 'bg-white/[0.03] text-ink-300'
                      }`}
                      title={`${sides.home.team?.code} ${h}–${a} ${sides.away.team?.code}${isPick ? ' · GoalCast pick' : ''}`}
                    >
                      {odds.toFixed(odds >= 50 ? 0 : 2)}
                    </div>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-2 flex items-center justify-between text-[12px]">
        <span className={`rounded-md px-2 py-1 ${aosWon ? 'tier-exact font-bold' : 'bg-white/[0.03] text-ink-400'}`}>
          Any Other Score @ {table.aos.toFixed(2)}
        </span>
        {pick && (
          <span className="text-ink-500">
            ▢ GoalCast pick · <Link href="/betting/" className="text-pitch-400 hover:underline">betting sim →</Link>
          </span>
        )}
      </div>
    </div>
  );
}

export function generateStaticParams() {
  return matches.map((m) => ({ id: m.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const match = getMatch((await params).id);
  const sides = matchSides(match);
  return { title: `${sides.home.label} vs ${sides.away.label} — GoalCast Arena` };
}

export default async function MatchPage({ params }: { params: Promise<{ id: string }> }) {
  const match = getMatch((await params).id);
  const sides = matchSides(match);
  const result = resultString(match);
  const preds = computed.predictions[match.id];
  const detail = computed.goalcastDetail[match.id];
  const knockout = match.stage !== 'group';

  const rows = preds
    ? agents
        .map((a) => ({ agent: a, pred: preds[a.id] }))
        .sort((x, y) => (y.pred.points ?? -1) - (x.pred.points ?? -1) || x.agent.name.localeCompare(y.agent.name))
    : [];

  const dateLabel = new Date(match.date + 'T12:00:00Z').toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });

  return (
    <div className="space-y-10">
      <div>
        <Link href="/matches/" className="text-sm font-medium text-pitch-400 hover:underline">
          ← All matches
        </Link>
        <div className="card mt-4 p-6 sm:p-8">
          <div className="microlabel mb-4">
            {match.stage === 'group' ? `Group ${match.group} · Matchday ${match.matchday}` : STAGE_LABELS[match.stage]}
            {' · '}
            {dateLabel}
            {match.venue ? ` · ${match.venue}` : ''}
          </div>
          <div className="flex items-center justify-between gap-4">
            <div className="flex-1 text-right">
              <div className="text-4xl">{sides.home.team?.flag}</div>
              <div className="mt-1 text-lg font-bold text-white sm:text-2xl">{sides.home.label}</div>
            </div>
            <div className="shrink-0 px-2 text-center sm:px-6">
              {result ? (
                <div className="text-4xl font-black tabular-nums text-white sm:text-5xl">
                  {match.score!.home}–{match.score!.away}
                </div>
              ) : (
                <div className="rounded-lg border border-white/10 px-3 py-1 text-sm font-semibold uppercase tracking-wide text-ink-400">
                  Upcoming
                </div>
              )}
              {match.et && (
                <div className="mt-1 text-xs text-ink-400">
                  {match.et.home}–{match.et.away} after extra time
                </div>
              )}
              {match.pens && (
                <div className="mt-1 text-xs text-ink-400">
                  {match.pens.home}–{match.pens.away} on penalties
                </div>
              )}
            </div>
            <div className="flex-1">
              <div className="text-4xl">{sides.away.team?.flag}</div>
              <div className="mt-1 text-lg font-bold text-white sm:text-2xl">{sides.away.label}</div>
            </div>
          </div>
        </div>
      </div>

      {detail && sides.home.team && sides.away.team && (
        <section>
          <h2 className="mb-1 text-xl font-bold text-white">GoalCast DC pre-match read</h2>
          <p className="mb-4 text-sm text-ink-400">
            Computed strictly from information available before kickoff · expected goals{' '}
            {detail.lambdaHome.toFixed(2)} vs {detail.lambdaAway.toFixed(2)}
          </p>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <div className="card p-5">
              <div className="microlabel mb-3">Win / draw / win</div>
              <div className="flex h-5 w-full gap-0.5 overflow-hidden rounded-[4px]">
                <div className="bg-pitch-500" style={{ width: `${detail.pHome * 100}%` }} />
                <div className="bg-ink-600" style={{ width: `${detail.pDraw * 100}%` }} />
                <div className="bg-ink-400" style={{ width: `${detail.pAway * 100}%` }} />
              </div>
              <div className="mt-2.5 flex justify-between text-[13px] text-ink-300">
                <span>
                  {sides.home.team.code} <strong className="text-white">{pct(detail.pHome)}</strong>
                </span>
                <span>
                  Draw <strong className="text-white">{pct(detail.pDraw)}</strong>
                </span>
                <span>
                  {sides.away.team.code} <strong className="text-white">{pct(detail.pAway)}</strong>
                </span>
              </div>
              {knockout && detail.pAdvanceHome !== undefined && (
                <div className="mt-4 border-t border-white/[0.07] pt-3 text-[13px] text-ink-300">
                  To advance: {sides.home.team.code}{' '}
                  <strong className="text-white">{pct(detail.pAdvanceHome)}</strong> · {sides.away.team.code}{' '}
                  <strong className="text-white">{pct(1 - detail.pAdvanceHome)}</strong>
                </div>
              )}
            </div>
            <div className="card p-5">
              <div className="microlabel mb-3">Most likely scorelines</div>
              <div className="space-y-1.5">
                {detail.topScores.map((s, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <span className={`w-10 tabular-nums ${i === 0 ? 'font-bold text-pitch-300' : 'text-ink-200'}`}>
                      {s.home}–{s.away}
                    </span>
                    <div className="h-3 flex-1 overflow-hidden rounded-r-[3px]">
                      <div
                        className={`h-full rounded-r-[3px] ${i === 0 ? 'bg-pitch-500' : 'bg-ink-600'}`}
                        style={{ width: `${(s.p / detail.topScores[0].p) * 100}%` }}
                      />
                    </div>
                    <span className="w-12 text-right text-[13px] tabular-nums text-ink-300">{pct(s.p)}</span>
                  </div>
                ))}
              </div>
            </div>
            {computed.odds[match.id] && <OddsMarket match={match} table={computed.odds[match.id]} />}
          </div>
        </section>
      )}

      {preds ? (
        <section>
          <h2 className="mb-4 text-xl font-bold text-white">
            {match.status === 'played' ? 'How every model called it' : 'Model predictions'}
          </h2>
          <div className="card overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/[0.07] text-left">
                  <th className="microlabel px-4 py-3 font-semibold">Model</th>
                  <th className="microlabel px-2 py-3 text-center font-semibold">Prediction</th>
                  {knockout && <th className="microlabel px-2 py-3 text-center font-semibold">To advance</th>}
                  {match.status === 'played' && (
                    <>
                      <th className="microlabel px-2 py-3 text-center font-semibold">Verdict</th>
                      <th className="microlabel px-4 py-3 text-right font-semibold">Points</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody>
                {rows.map(({ agent, pred }) => (
                  <tr
                    key={agent.id}
                    className={`border-b border-white/[0.04] last:border-0 ${
                      agent.kind === 'custom' ? 'bg-pitch-500/[0.06]' : ''
                    }`}
                  >
                    <td className="px-4 py-2.5">
                      <Link href={`/models/${agent.id}/`} className="inline-flex items-center gap-2 hover:underline">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ background: agent.color }} />
                        <span className="font-semibold text-ink-100">{agent.name}</span>
                      </Link>
                    </td>
                    <td className="px-2 py-2.5 text-center text-base font-bold tabular-nums text-white">
                      {pred.home}–{pred.away}
                    </td>
                    {knockout && (
                      <td className="px-2 py-2.5 text-center text-[13px] text-ink-200">
                        {pred.advancer ? getTeam(pred.advancer).code : '—'}
                        {pred.advancerCorrect === true && <span className="ml-1 text-pitch-400">✓</span>}
                        {pred.advancerCorrect === false && <span className="ml-1 text-ink-500">✗</span>}
                      </td>
                    )}
                    {match.status === 'played' && (
                      <>
                        <td className="px-2 py-2.5 text-center">{pred.tier && <TierChip tier={pred.tier} />}</td>
                        <td className="px-4 py-2.5 text-right text-base font-bold tabular-nums text-white">
                          {pred.points}
                        </td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <div className="card px-5 py-8 text-center text-sm text-ink-400">
          Predictions open once both teams are known.
        </div>
      )}
    </div>
  );
}

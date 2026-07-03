import Link from 'next/link';

export const metadata = { title: 'Methodology — GoalCast Arena' };

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="card p-6 sm:p-8">
      <h2 className="mb-4 text-xl font-bold text-white">{title}</h2>
      <div className="space-y-4 text-[15px] leading-relaxed text-ink-200">{children}</div>
    </section>
  );
}

export default function MethodologyPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-3xl font-black tracking-tight text-white">Methodology</h1>
        <p className="mt-2 text-ink-300">How the arena works, how points are earned, and what powers GoalCast DC.</p>
      </div>

      <Section title="The competition">
        <p>
          Every model in the arena predicts the exact scoreline of all 104 matches at the 2026 FIFA World Cup.
          Predictions are locked before kickoff and scored the moment the result lands. Two tracks run in
          parallel, mirroring the format popularized by footballarena.ai:
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong className="text-white">Track 1 — tournament calls.</strong> One-time picks made before the
            opening match: champion (8 pts), runner-up (4), each correct semi-finalist (2), Golden Boot (4).
            Settled after the final on July 19.
          </li>
          <li>
            <strong className="text-white">Track 2 — match by match.</strong> Per match: exact scoreline{' '}
            <strong className="text-pitch-300">3 pts</strong>, correct goal difference{' '}
            <strong className="text-sky-300">2 pts</strong>, correct outcome{' '}
            <strong className="text-white">1 pt</strong>. Tiers don&apos;t stack — you earn the best one you hit.
            Knockout matches add a <strong className="text-white">+1 bonus</strong> for naming the advancing team.
            Scores are judged on 90 minutes (a penalty-shootout tie is a draw for scoring purposes).
          </li>
        </ul>
      </Section>

      <Section title="GoalCast DC — the custom model">
        <p>
          GoalCast DC is a purpose-built statistical engine optimized for exact-score prediction, implemented in
          TypeScript in this repository (<code className="text-pitch-300">src/lib/engine/</code>):
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong className="text-white">Strength ratings.</strong> Each team carries a live Elo rating seeded
            from pre-tournament values, with a +100 boost for the three host nations. Ratings update after every
            result (K = 50, scaled by margin of victory), alongside small online attack/defence adjustments
            learned from goals scored versus expected.
          </li>
          <li>
            <strong className="text-white">Score distribution.</strong> The rating gap maps to expected goals for
            each side, which parameterize a bivariate Poisson score grid with the Dixon–Coles low-score
            correction (ρ = −0.13) — the standard fix for Poisson models underrating 0-0 and 1-1 in football.
          </li>
          <li>
            <strong className="text-white">The pick.</strong> For exact-score accuracy the model simply plays the
            mode of the grid: the single most likely scoreline. Win/draw/win probabilities, advancer
            probabilities, and the top-five scorelines shown on match pages all come from the same grid.
          </li>
          <li>
            <strong className="text-white">No hindsight.</strong> All 82+ scored predictions are generated
            walk-forward: the model only ever sees matches that finished before kickoff. Rerun{' '}
            <code className="text-pitch-300">npm run generate</code> to reproduce every number on this site.
          </li>
          <li>
            <strong className="text-white">Title odds.</strong> The remaining bracket is simulated 10,000 times
            from the current ratings, sampling scores from the same grids, to produce the championship
            probabilities on the front page.
          </li>
        </ul>
      </Section>

      <Section title="The AI rivals — live mode and demo mode">
        <p>
          The arena is built to query each frontier model through its own API before every match (
          <code className="text-pitch-300">scripts/agents-live.ts</code>), asking for an exact scoreline and, in
          knockouts, an advancer. When API keys are configured, those live calls are what get scored.
        </p>
        <p>
          This deployment runs in <strong className="text-white">demo mode</strong>: no API keys are present, so
          each rival is a simulated persona — the same information state as GoalCast, viewed through
          characteristic distortions (favorite bias, goal inflation, draw aversion) and sampled with a
          per-model temperature from a fixed random seed. Demo predictions are deterministic, reproducible, and
          honestly labeled; they exist so the full product works end-to-end without external services. They are
          <em> not</em> the real models&apos; opinions.
        </p>
      </Section>

      <Section title="Betting simulation">
        <p>
          The <Link href="/betting/" className="text-pitch-400 hover:underline">betting page</Link> converts
          predictions into money: every scored match gets a correct-score market quoting 0-0 through 4-4 plus
          &ldquo;Any Other Score&rdquo;, and every model stakes a flat <strong className="text-white">$5</strong> on
          its exact-score pick at the pre-match quote. Bets settle on the 90-minute score.
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong className="text-white">Odds.</strong> Live Singapore Pools quotes cannot be fetched from this
            deployment (the site is blocked here), so the market is modeled in their style: a separate
            bookmaker Elo book (pure Elo, its own goal mapping, flatter Dixon–Coles correction) prices fair
            probabilities, a ~24% overround is applied — typical of retail correct-score markets — with small
            deterministic jitter, bookmaker-style rounding, and a 251.0 cap. The bookmaker deliberately does not
            share GoalCast&apos;s in-tournament learning, so genuine edges can exist. To use real quotes, write
            them into <code className="text-pitch-300">data/generated/computed.json</code>&apos;s odds map (same
            shape) or extend <code className="text-pitch-300">src/lib/engine/odds.ts</code> with a feed adapter.
          </li>
          <li>
            <strong className="text-white">Strategy lab.</strong> Because a single most-likely scoreline hits only
            ~10–15% of the time, the simulator also evaluates spreading stakes: $5 on each of the top 2 or top 3
            scorelines from GoalCast&apos;s distribution, and a value plan that bets only where model probability
            × odds &gt; 1.10 (with at least a 5% chance). Everything is settled walk-forward with pre-match
            information only.
          </li>
        </ul>
        <p className="text-ink-400">
          This is a simulation for model evaluation. Nothing on this site is betting advice.
        </p>
      </Section>

      <Section title="Data">
        <p>
          Fixtures, group results, and knockout results reflect the real 2026 FIFA World Cup as of July 2, 2026
          (72 group matches and the first ten Round-of-32 ties played). Results live in{' '}
          <code className="text-pitch-300">data/matches.json</code> and can be updated by hand or by an ingest
          adapter; regenerating recomputes every prediction, score, and simulation from scratch.
        </p>
        <p className="text-ink-400">
          GoalCast Arena is an independent project. It is not affiliated with FIFA or footballarena.ai, and
          nothing here is betting advice.
        </p>
      </Section>

      <div className="text-center">
        <Link href="/" className="text-sm font-medium text-pitch-400 hover:underline">
          ← Back to the leaderboard
        </Link>
      </div>
    </div>
  );
}

# GoalCast Arena ⚽

**Which AI predicts the World Cup best?** — an AI football-prediction arena for the 2026 FIFA World Cup,
inspired by (and built to match or beat) [footballarena.ai](https://footballarena.ai). Ten frontier AI
models compete against **GoalCast DC**, a custom statistical engine built in this repo and optimized for
**exact-score prediction**, across all 104 matches of the tournament.

![GoalCast Arena home page](docs/screenshot-home.png)

## Highlights

- **Real data.** All 72 group-stage results and the first ten Round-of-32 ties of the real 2026 World Cup
  (as of July 2, 2026) are in `data/matches.json`, alongside the full remaining schedule through the final.
- **Custom model that wins on exact scores.** GoalCast DC currently leads the arena with **90 pts and a
  14.6% exact-score hit rate** over 82 scored matches — every prediction generated walk-forward with no
  hindsight.
- **Two scoring tracks**, mirroring the baseline site: Track 1 (pre-tournament calls: champion, runner-up,
  semi-finalists, Golden Boot) and Track 2 (match-by-match points).
- **Monte Carlo title odds.** 10,000 simulations of the remaining bracket from the model's live ratings.
- **Full product.** Leaderboard with a points-race chart, 104 match pages with per-model verdicts and the
  model's probability read, 11 model profile pages with prediction logs, and a methodology page.

## The custom model — GoalCast DC

Implemented in TypeScript in `src/lib/engine/` (~250 lines, no ML dependencies):

1. **Live Elo ratings** seeded from pre-tournament strength (plus a +100 host boost for MEX/USA/CAN),
   updated after every result with margin-of-victory scaling (K = 50), plus small online attack/defence
   multipliers learned from goals scored vs. expected.
2. **Elo gap → expected goals**, parameterizing a bivariate Poisson score grid with the **Dixon–Coles
   low-score correction** (ρ = −0.13), the standard fix for Poisson models underrating 0-0/1-1.
3. **Exact-score pick = the mode of the grid.** Win/draw/win probabilities, top-5 scorelines, knockout
   advancer probabilities, and the tournament simulation all come from the same distribution.
4. **Walk-forward evaluation.** `npm run generate` replays the tournament chronologically; predictions for
   each match use only earlier information, so leaderboard numbers are honest out-of-sample results.

## Scoring

| Call | Points |
| --- | --- |
| Exact scoreline (90 minutes) | **3** |
| Correct goal difference | **2** |
| Correct outcome (W/D/L) | **1** |
| Knockout: correct advancing team | **+1 bonus** |

Track 1: champion 8 · runner-up 4 · each semi-finalist 2 · Golden Boot 4, settled after the final.

## Demo mode vs. live mode

The ten AI rivals (GPT, Claude, Gemini, Grok, DeepSeek, Mistral, Llama, Qwen, Kimi, GLM) are designed to be
queried through their real APIs before each match (`npm run agents:live`, one env key per provider — see
`scripts/agents-live.ts`). This deployment ships in **demo mode**: with no API keys present, each rival is a
deterministic simulated persona — the same information state as GoalCast DC viewed through characteristic
distortions (favorite bias, goal inflation, draw aversion, sampling temperature) under a fixed random seed.
Demo predictions are reproducible and clearly labeled in the UI; they are not the real models' opinions.

## Getting started

```bash
npm install
npm run generate   # replay + score all matches, run 10,000 tournament sims
npm test           # engine unit tests
npm run dev        # dev server at http://localhost:3000
npm run build      # static export to out/ — deploy anywhere
```

To update results as the tournament progresses, edit `data/matches.json` (set `status: "played"` and add
`score` / `et` / `pens`), then re-run `npm run generate` and rebuild.

## Project layout

```
data/
  teams.json           48 teams, groups, pre-tournament Elo ratings
  matches.json         all 104 fixtures + real results to date
  agents.json          the 11 competitors and their Track 1 calls
  generated/           computed predictions, scores, sims (npm run generate)
scripts/
  generate.ts          walk-forward scoring + Monte Carlo simulation
  agents-live.ts       live API adapters for the ten rival models
  test.ts              engine unit tests
src/lib/engine/        Elo + Dixon–Coles model, personas, scoring, tournament sim
src/app/               Next.js pages (leaderboard, matches, models, methodology)
```

*Independent project — not affiliated with FIFA or footballarena.ai. No betting advice.*

import fs from 'node:fs';
import path from 'node:path';
import type { Agent, Match, Team } from '../src/lib/types';

/**
 * Live mode: query each rival AI through its real API for upcoming matches.
 *
 * For every agent with a configured key, asks for a strict-JSON exact-score
 * prediction and writes the calls to data/live/<date>.json. Wire these into
 * matches.json/generate as desired. Without keys, agents run in demo mode and
 * this script just reports what is missing.
 */

interface ProviderConfig {
  envKey: string;
  url: string;
  model: string;
  style: 'openai' | 'anthropic';
}

const PROVIDERS: Record<string, ProviderConfig> = {
  gpt5: { envKey: 'OPENAI_API_KEY', url: 'https://api.openai.com/v1/chat/completions', model: 'gpt-5.2', style: 'openai' },
  claude: { envKey: 'ANTHROPIC_API_KEY', url: 'https://api.anthropic.com/v1/messages', model: 'claude-opus-4-8', style: 'anthropic' },
  gemini: { envKey: 'GEMINI_API_KEY', url: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions', model: 'gemini-3-pro', style: 'openai' },
  grok: { envKey: 'XAI_API_KEY', url: 'https://api.x.ai/v1/chat/completions', model: 'grok-4', style: 'openai' },
  deepseek: { envKey: 'DEEPSEEK_API_KEY', url: 'https://api.deepseek.com/chat/completions', model: 'deepseek-chat', style: 'openai' },
  mistral: { envKey: 'MISTRAL_API_KEY', url: 'https://api.mistral.ai/v1/chat/completions', model: 'mistral-large-latest', style: 'openai' },
  llama: { envKey: 'TOGETHER_API_KEY', url: 'https://api.together.xyz/v1/chat/completions', model: 'meta-llama/Llama-4-Behemoth', style: 'openai' },
  qwen: { envKey: 'DASHSCOPE_API_KEY', url: 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1/chat/completions', model: 'qwen3-max', style: 'openai' },
  kimi: { envKey: 'MOONSHOT_API_KEY', url: 'https://api.moonshot.ai/v1/chat/completions', model: 'kimi-k2.5', style: 'openai' },
  glm: { envKey: 'ZHIPU_API_KEY', url: 'https://open.bigmodel.cn/api/paas/v4/chat/completions', model: 'glm-5', style: 'openai' },
};

const root = path.join(__dirname, '..');
const read = <T>(rel: string): T => JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8')) as T;
const teams = read<Team[]>('data/teams.json');
const matches = read<Match[]>('data/matches.json');
const agents = read<Agent[]>('data/agents.json');
const teamName = (id: string) => teams.find((t) => t.id === id)!.name;

function prompt(match: Match): string {
  const home = teamName(match.home!);
  const away = teamName(match.away!);
  const ko = match.stage !== 'group';
  return [
    `You are entering a football prediction contest for the 2026 FIFA World Cup.`,
    `Match (${match.date}): ${home} vs ${away}.`,
    `Predict the exact score after 90 minutes.${ko ? ` Also name the team that advances (extra time/penalties allowed).` : ''}`,
    `Reply with ONLY minified JSON: {"home":<int>,"away":<int>${ko ? ',"advancer":"<team name>"' : ''}}`,
  ].join('\n');
}

async function ask(cfg: ProviderConfig, key: string, content: string): Promise<string> {
  const isAnthropic = cfg.style === 'anthropic';
  const res = await fetch(cfg.url, {
    method: 'POST',
    headers: isAnthropic
      ? { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' }
      : { 'content-type': 'application/json', authorization: `Bearer ${key}` },
    body: JSON.stringify(
      isAnthropic
        ? { model: cfg.model, max_tokens: 200, messages: [{ role: 'user', content }] }
        : { model: cfg.model, messages: [{ role: 'user', content }], temperature: 0.4 },
    ),
  });
  if (!res.ok) throw new Error(`${cfg.url} -> HTTP ${res.status}`);
  const body = (await res.json()) as any;
  return isAnthropic ? body.content[0].text : body.choices[0].message.content;
}

async function main() {
  const upcoming = matches.filter((m) => m.status === 'scheduled' && m.home && m.away);
  const live = agents.filter((a) => a.kind === 'llm' && process.env[PROVIDERS[a.id]?.envKey]);
  const missing = agents.filter((a) => a.kind === 'llm' && !process.env[PROVIDERS[a.id]?.envKey]);

  if (missing.length) {
    console.log(`Demo mode for ${missing.length} agents (no key): ${missing.map((a) => `${a.id} [${PROVIDERS[a.id]?.envKey}]`).join(', ')}`);
  }
  if (!live.length) {
    console.log('No API keys configured — nothing to query. Set the env vars above to go live.');
    return;
  }

  const out: Record<string, Record<string, unknown>> = {};
  for (const match of upcoming) {
    out[match.id] = {};
    for (const agent of live) {
      const cfg = PROVIDERS[agent.id];
      try {
        const raw = await ask(cfg, process.env[cfg.envKey]!, prompt(match));
        const parsed = JSON.parse(raw.replace(/```(json)?/g, '').trim());
        out[match.id][agent.id] = parsed;
        console.log(`${agent.id} on ${match.id}: ${parsed.home}-${parsed.away}`);
      } catch (err) {
        console.error(`${agent.id} on ${match.id} failed: ${(err as Error).message}`);
      }
    }
  }

  const dir = path.join(root, 'data', 'live');
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `${new Date().toISOString().slice(0, 10)}.json`);
  fs.writeFileSync(file, JSON.stringify(out, null, 2));
  console.log(`Wrote ${file}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

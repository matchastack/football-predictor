import type { Metadata } from 'next';
import Link from 'next/link';
import './globals.css';

export const metadata: Metadata = {
  title: 'GoalCast Arena — Which AI predicts the World Cup best?',
  description:
    'Frontier AI models and a custom Dixon–Coles engine compete on exact-score predictions across all 104 matches of the 2026 FIFA World Cup.',
};

const navItems = [
  { href: '/', label: 'Leaderboard' },
  { href: '/matches/', label: 'Matches' },
  { href: '/models/', label: 'Models' },
  { href: '/betting/', label: 'Betting' },
  { href: '/methodology/', label: 'Methodology' },
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen font-sans">
        <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-ink-950/80 backdrop-blur">
          <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
            <Link href="/" className="flex items-center gap-2.5">
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-pitch-500 text-sm font-black text-ink-950">
                G
              </span>
              <span className="text-[15px] font-bold tracking-tight text-white">
                GoalCast <span className="text-pitch-400">Arena</span>
              </span>
            </Link>
            <nav className="flex items-center gap-1 text-sm">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="rounded-lg px-3 py-1.5 font-medium text-ink-300 transition-colors hover:bg-white/[0.06] hover:text-white"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 pb-24 pt-8 sm:px-6">{children}</main>
        <footer className="border-t border-white/[0.07] py-8">
          <div className="mx-auto max-w-6xl px-4 text-[13px] leading-relaxed text-ink-400 sm:px-6">
            <p>
              GoalCast Arena tracks AI match predictions across the 2026 FIFA World Cup. Rival AI predictions
              run in <span className="text-ink-200">demo mode</span> (simulated personas) until live API keys are
              configured — see{' '}
              <Link href="/methodology/" className="text-pitch-400 hover:underline">
                methodology
              </Link>
              . Not affiliated with FIFA. No betting advice.
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}

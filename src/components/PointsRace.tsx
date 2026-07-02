'use client';

import { useMemo, useRef, useState } from 'react';

export interface RaceSeries {
  id: string;
  name: string;
  values: number[];
  emphasis?: boolean;
}

interface Props {
  series: RaceSeries[];
  /** Date label per scored match, aligned with values. */
  dates: string[];
  emphasisColor?: string;
  height?: number;
}

const PAD = { top: 12, right: 88, bottom: 28, left: 36 };

/**
 * Cumulative points race. Emphasis pattern: one highlighted series, the field
 * in recessive gray; identity of gray lines comes from the hover tooltip and
 * the leaderboard table alongside.
 */
export default function PointsRace({ series, dates, emphasisColor = '#34ac63', height = 280 }: Props) {
  const [hover, setHover] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const width = 720;
  const n = dates.length;
  const maxY = useMemo(() => Math.max(10, ...series.map((s) => s.values[s.values.length - 1] ?? 0)), [series]);

  const x = (i: number) => PAD.left + (i / Math.max(1, n - 1)) * (width - PAD.left - PAD.right);
  const y = (v: number) => PAD.top + (1 - v / maxY) * (height - PAD.top - PAD.bottom);

  const yTicks = useMemo(() => {
    const step = maxY > 60 ? 25 : 10;
    const ticks: number[] = [];
    for (let v = 0; v <= maxY; v += step) ticks.push(v);
    return ticks;
  }, [maxY]);

  const xTickIdx = useMemo(() => {
    const idx: number[] = [];
    const every = Math.max(1, Math.ceil(n / 6));
    for (let i = 0; i < n; i += every) idx.push(i);
    if (idx[idx.length - 1] !== n - 1) idx.push(n - 1);
    return idx;
  }, [n]);

  function onMove(e: React.MouseEvent) {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    const px = ((e.clientX - rect.left) / rect.width) * width;
    const i = Math.round(((px - PAD.left) / (width - PAD.left - PAD.right)) * (n - 1));
    setHover(Math.max(0, Math.min(n - 1, i)));
  }

  const sorted = useMemo(
    () => (hover === null ? [] : [...series].sort((a, b) => (b.values[hover] ?? 0) - (a.values[hover] ?? 0))),
    [hover, series],
  );
  const emphasized = series.find((s) => s.emphasis);

  return (
    <div>
      <div className="mb-2 flex items-center gap-4 text-[12px] text-ink-300">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-4 rounded-full" style={{ background: emphasisColor }} />
          {emphasized?.name ?? 'Highlighted'}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-4 rounded-full bg-ink-600" />
          {series.length - 1} AI rivals — hover to identify
        </span>
      </div>
      <div className="relative">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${width} ${height}`}
          className="w-full"
          onMouseMove={onMove}
          onMouseLeave={() => setHover(null)}
          role="img"
          aria-label="Cumulative Track 2 points after each scored match, per model"
        >
          {yTicks.map((v) => (
            <g key={v}>
              <line x1={PAD.left} x2={width - PAD.right} y1={y(v)} y2={y(v)} stroke="#232a37" strokeWidth="1" />
              <text x={PAD.left - 8} y={y(v) + 3.5} textAnchor="end" fontSize="10" fill="#6d788d">
                {v}
              </text>
            </g>
          ))}
          {xTickIdx.map((i) => (
            <text key={i} x={x(i)} y={height - 8} textAnchor="middle" fontSize="10" fill="#6d788d">
              {dates[i]}
            </text>
          ))}
          {series
            .filter((s) => !s.emphasis)
            .map((s) => (
              <path
                key={s.id}
                d={s.values.map((v, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('')}
                fill="none"
                stroke="#333c4d"
                strokeWidth="1.5"
              />
            ))}
          {emphasized && (
            <>
              <path
                d={emphasized.values
                  .map((v, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(v).toFixed(1)}`)
                  .join('')}
                fill="none"
                stroke={emphasisColor}
                strokeWidth="2.5"
              />
              <text
                x={x(n - 1) + 8}
                y={y(emphasized.values[n - 1]) + 4}
                fontSize="11"
                fontWeight="700"
                fill={emphasisColor}
              >
                {emphasized.name}
              </text>
            </>
          )}
          {hover !== null && (
            <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={height - PAD.bottom} stroke="#4b5568" strokeWidth="1" />
          )}
        </svg>
        {hover !== null && (
          <div
            className="pointer-events-none absolute top-2 z-10 w-44 rounded-lg border border-white/10 bg-ink-850 p-2.5 shadow-xl"
            style={{ left: `${Math.min(78, (x(hover) / width) * 100)}%` }}
          >
            <div className="mb-1.5 text-[11px] font-semibold text-ink-300">
              {dates[hover]} · match {hover + 1}
            </div>
            <div className="space-y-0.5">
              {sorted.slice(0, 5).map((s) => (
                <div key={s.id} className="flex items-center justify-between text-[11px]">
                  <span className={s.emphasis ? 'font-bold text-pitch-300' : 'text-ink-200'}>{s.name}</span>
                  <span className="tabular-nums text-ink-300">{s.values[hover]}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

'use client';

import { useMemo, useRef, useState } from 'react';

export interface PnlSeries {
  id: string;
  name: string;
  color: string;
  values: number[];
}

interface Props {
  series: PnlSeries[];
  dates: string[];
  height?: number;
}

const PAD = { top: 14, right: 110, bottom: 28, left: 48 };

/** Cumulative betting profit per strategy. ≤4 series, each direct-labeled at its endpoint. */
export default function PnlChart({ series, dates, height = 300 }: Props) {
  const [hover, setHover] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const width = 720;
  const n = dates.length;

  const [minY, maxY] = useMemo(() => {
    let lo = 0;
    let hi = 10;
    for (const s of series) for (const v of s.values) (v < lo && (lo = v), v > hi && (hi = v));
    const pad = (hi - lo) * 0.08;
    return [lo - pad, hi + pad];
  }, [series]);

  const x = (i: number) => PAD.left + (i / Math.max(1, n - 1)) * (width - PAD.left - PAD.right);
  const y = (v: number) => PAD.top + (1 - (v - minY) / (maxY - minY)) * (height - PAD.top - PAD.bottom);

  const yTicks = useMemo(() => {
    const span = maxY - minY;
    const step = span > 300 ? 100 : span > 120 ? 50 : 25;
    const ticks: number[] = [];
    for (let v = Math.ceil(minY / step) * step; v <= maxY; v += step) ticks.push(v);
    return ticks;
  }, [minY, maxY]);

  const xTickIdx = useMemo(() => {
    const idx: number[] = [];
    const every = Math.max(1, Math.ceil(n / 6));
    for (let i = 0; i < n; i += every) idx.push(i);
    if (idx[idx.length - 1] !== n - 1) idx.push(n - 1);
    return idx;
  }, [n]);

  // Nudge endpoint labels apart so they never overlap.
  const endLabels = useMemo(() => {
    const items = series
      .map((s) => ({ id: s.id, name: s.name, color: s.color, y: y(s.values[n - 1] ?? 0) }))
      .sort((a, b) => a.y - b.y);
    for (let i = 1; i < items.length; i++) {
      if (items[i].y - items[i - 1].y < 13) items[i].y = items[i - 1].y + 13;
    }
    return items;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [series, n, minY, maxY]);

  function onMove(e: React.MouseEvent) {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    const px = ((e.clientX - rect.left) / rect.width) * width;
    const i = Math.round(((px - PAD.left) / (width - PAD.left - PAD.right)) * (n - 1));
    setHover(Math.max(0, Math.min(n - 1, i)));
  }

  const money = (v: number) => `${v < 0 ? '−' : ''}$${Math.abs(v).toFixed(0)}`;

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-ink-300">
        {series.map((s) => (
          <span key={s.id} className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-4 rounded-full" style={{ background: s.color }} />
            {s.name}
          </span>
        ))}
      </div>
      <div className="relative">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${width} ${height}`}
          className="w-full"
          onMouseMove={onMove}
          onMouseLeave={() => setHover(null)}
          role="img"
          aria-label="Cumulative betting profit after each scored match, per strategy"
        >
          {yTicks.map((v) => (
            <g key={v}>
              <line x1={PAD.left} x2={width - PAD.right} y1={y(v)} y2={y(v)} stroke="#232a37" strokeWidth="1" />
              <text x={PAD.left - 8} y={y(v) + 3.5} textAnchor="end" fontSize="10" fill="#6d788d">
                {money(v)}
              </text>
            </g>
          ))}
          <line x1={PAD.left} x2={width - PAD.right} y1={y(0)} y2={y(0)} stroke="#4b5568" strokeWidth="1.5" />
          {xTickIdx.map((i) => (
            <text key={i} x={x(i)} y={height - 8} textAnchor="middle" fontSize="10" fill="#6d788d">
              {dates[i]}
            </text>
          ))}
          {series.map((s) => (
            <path
              key={s.id}
              d={s.values.map((v, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('')}
              fill="none"
              stroke={s.color}
              strokeWidth="2"
            />
          ))}
          {endLabels.map((l) => (
            <text key={l.id} x={x(n - 1) + 8} y={l.y + 3.5} fontSize="10.5" fontWeight="700" fill={l.color}>
              {l.name}
            </text>
          ))}
          {hover !== null && (
            <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={height - PAD.bottom} stroke="#4b5568" strokeWidth="1" />
          )}
        </svg>
        {hover !== null && (
          <div
            className="pointer-events-none absolute top-2 z-10 w-44 rounded-lg border border-white/10 bg-ink-850 p-2.5 shadow-xl"
            style={{ left: `${Math.min(74, (x(hover) / width) * 100)}%` }}
          >
            <div className="mb-1.5 text-[11px] font-semibold text-ink-300">
              {dates[hover]} · match {hover + 1}
            </div>
            <div className="space-y-0.5">
              {[...series]
                .sort((a, b) => (b.values[hover] ?? 0) - (a.values[hover] ?? 0))
                .map((s) => (
                  <div key={s.id} className="flex items-center justify-between text-[11px]">
                    <span className="inline-flex items-center gap-1.5 text-ink-200">
                      <span className="h-1.5 w-1.5 rounded-full" style={{ background: s.color }} />
                      {s.name}
                    </span>
                    <span className="tabular-nums text-ink-300">{money(s.values[hover] ?? 0)}</span>
                  </div>
                ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

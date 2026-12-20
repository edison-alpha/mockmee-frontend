"use client";

import { useId, useMemo, useRef, useState } from "react";
import { api } from "@/lib/app/api";
import { indexSeries, type Series } from "@/lib/app/series";
import { useApi } from "@/lib/app/use-api";
import { dayShort, dayTime, pct } from "@/lib/app/format";
import { price } from "@/lib/app/price-label";
import type { Receipt } from "@/lib/app/types";
import { cn } from "@/lib/utils";


function path(pts: { x: number; y: number }[]) {
  return pts.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
}

/* ---------- compact chart used on receipt cards ---------- */

/** Real price points for one receipt, from the backend. */
export function useSeries(receipt: Receipt) {
  const q = useApi(`series:${receipt.id}:${receipt.accessKey ?? ""}`, () => api.series(receipt.id, receipt.accessKey));
  const series = useMemo(() => (q.data ? indexSeries(q.data, receipt) : null), [q.data, receipt]);
  return { series, loading: q.loading, error: q.error };
}

function NoChart({ loading, className }: { loading: boolean; className?: string }) {
  return (
    <div className={cn("grid h-[130px] w-full place-items-center rounded-xl bg-white/[0.03] text-[12px] text-dim", loading && "animate-pulse", className)}>
      {loading ? null : "Price chart not available yet"}
    </div>
  );
}

export function MiniChart({ receipt, className }: { receipt: Receipt; className?: string }) {
  const { series, loading } = useSeries(receipt);
  if (!series) return <NoChart loading={loading} className={className} />;
  return <MiniChartView receipt={receipt} s={series} className={className} />;
}

function MiniChartView({ receipt, s, className }: { receipt: Receipt; s: Series; className?: string }) {
  const uid = useId().replace(/:/g, "");
  const W = 400;
  const H = 130;
  const padY = 14;
  const ps = s.points.map((p) => p.p);
  const lo = Math.min(...ps);
  const hi = Math.max(...ps);
  const x = (i: number) => (i / (ps.length - 1)) * W;
  const y = (v: number) => padY + (1 - (v - lo) / (hi - lo || 1)) * (H - padY * 2);
  const pts = s.points.map((p, i) => ({ x: x(i), y: y(p.p) }));
  const after = pts.slice(s.callIndex);
  const before = pts.slice(0, s.callIndex + 1);
  const peak = pts[s.peakIndex];
  const call = pts[s.callIndex];
  const end = pts[pts.length - 1];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={cn("block h-auto w-full overflow-visible", className)} role="img" aria-label={`Price path: call ${price(receipt, receipt.callPrice)}, peak ${price(receipt, receipt.peak)}, now ${price(receipt, receipt.now)}`}>
      <defs>
        <linearGradient id={`g${uid}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.16" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0.25, 0.5, 0.75].map((f) => (
        <line key={f} x1="0" x2={W} y1={H * f} y2={H * f} stroke="#fff" strokeOpacity="0.06" />
      ))}
      <line x1={call.x} x2={call.x} y1="0" y2={H} stroke="#fff" strokeOpacity="0.18" strokeDasharray="3 4" />
      <path d={`${path(after)} L${end.x} ${H} L${call.x} ${H} Z`} fill={`url(#g${uid})`} />
      <path d={path(before)} fill="none" stroke="#fff" strokeOpacity="0.5" strokeWidth="1.8" strokeLinejoin="round" />
      <path d={path(after)} fill="none" stroke="#fff" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={call.x} cy={call.y} r="4.5" fill="#fff" />
      <circle cx={peak.x} cy={peak.y} r="4.5" fill="#3dd68c" />
      <circle cx={end.x} cy={end.y} r="4" fill="#ff5f5f" />
    </svg>
  );
}

export function ChartLegend({ receipt }: { receipt: Receipt }) {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[12px] text-mute">
      <span className="inline-flex items-center gap-2">
        <i className="size-2 rounded-full bg-white" />
        Call {price(receipt, receipt.callPrice)}
      </span>
      <span className="inline-flex items-center gap-2">
        <i className="size-2 rounded-full bg-up" />
        {receipt.direction === "long" ? "Peak" : "High"} {price(receipt, receipt.peak)} ({(receipt.peak / receipt.callPrice).toFixed(2)}x)
      </span>
      <span className="inline-flex items-center gap-2">
        <i className="size-2 rounded-full bg-down" />
        Now {price(receipt, receipt.now)}
      </span>
    </div>
  );
}

/* ---------- full chart (coin page) ---------- */

export type Range = "call" | "1D" | "1W" | "1M" | "All";
export const RANGES: { value: Range; label: string }[] = [
  { value: "call", label: "Since call" },
  { value: "1D", label: "1D" },
  { value: "1W", label: "1W" },
  { value: "1M", label: "1M" },
  { value: "All", label: "All" },
];

export function PriceChart({ receipt, range }: { receipt: Receipt; range: Range }) {
  const { series, loading } = useSeries(receipt);
  if (!series) return <NoChart loading={loading} className="h-[360px]" />;
  return <PriceChartView receipt={receipt} range={range} series={series} />;
}

function PriceChartView({ receipt, range, series }: { receipt: Receipt; range: Range; series: Series }) {
  const uid = useId().replace(/:/g, "");
  const wrap = useRef<SVGSVGElement>(null);
  const [hover, setHover] = useState<number | null>(null);

  const W = 1000;
  const H = 360;
  const plotH = H - 22;
  const padL = 16;
  const padR = 64;

  const all = series.points;
  const tEnd = all[all.length - 1].t;
  const tCall = all[series.callIndex].t;
  const DAY = 86_400_000;
  const from = range === "1D" ? tEnd - DAY : range === "1W" ? tEnd - 7 * DAY : range === "call" ? tCall - (tEnd - all[0].t) * 0.12 : all[0].t;
  const first = Math.max(0, all.findIndex((p) => p.t >= from));
  const pts = all.slice(first);
  const idx = (i: number) => i - first;

  const ps = pts.map((p) => p.p);
  let lo = Math.min(...ps, receipt.callPrice);
  let hi = Math.max(...ps, receipt.callPrice);
  const targetPrice = receipt.callPrice * receipt.targetMult;
  const targetNear = targetPrice <= hi * 1.25 && targetPrice >= lo * 0.8;
  if (targetNear) {
    lo = Math.min(lo, targetPrice);
    hi = Math.max(hi, targetPrice);
  }
  const padV = (hi - lo) * 0.14 || 1;
  lo -= padV;
  hi += padV;

  const tMin = pts[0].t;
  const tMax = pts[pts.length - 1].t;
  const X = (t: number) => padL + ((t - tMin) / (tMax - tMin || 1)) * (W - padL - padR);
  const Y = (v: number) => 12 + (1 - (v - lo) / (hi - lo || 1)) * (plotH - 12);
  const xy = pts.map((p) => ({ x: X(p.t), y: Y(p.p) }));

  const callIn = series.callIndex >= first;
  const ci = Math.max(0, idx(series.callIndex));
  const before = callIn ? xy.slice(0, ci + 1) : [];
  const after = callIn ? xy.slice(ci) : xy;
  const peakIn = series.peakIndex >= first;
  const lowIn = series.lowIndex >= first;
  const deadlineT = new Date(receipt.deadline).getTime();
  const deadlineIn = deadlineT >= tMin && deadlineT <= tMax + 1;

  const grid = [0, 1, 2, 3, 4, 5].map((i) => lo + ((hi - lo) * i) / 5);
  const xTicks = [0, 1, 2, 3, 4].map((i) => tMin + ((tMax - tMin) * i) / 4);

  function onMove(e: React.PointerEvent<SVGSVGElement>) {
    const box = wrap.current?.getBoundingClientRect();
    if (!box) return;
    const fx = ((e.clientX - box.left) / box.width) * W;
    let best = 0;
    let d = Infinity;
    xy.forEach((p, i) => {
      const dd = Math.abs(p.x - fx);
      if (dd < d) {
        d = dd;
        best = i;
      }
    });
    setHover(best);
  }

  const hp = hover != null ? pts[hover] : null;
  const hxy = hover != null ? xy[hover] : null;
  const fromCall = hp ? ((hp.p - receipt.callPrice) / receipt.callPrice) * 100 : 0;
  const callX = X(tCall);

  return (
    <div className="relative">
      <svg ref={wrap} viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full touch-pan-y select-none" onPointerMove={onMove} onPointerLeave={() => setHover(null)} role="img" aria-label={`${receipt.coin.name} price since the call`}>
        <defs>
          <linearGradient id={`a${uid}`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.2" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
        </defs>
        {grid.map((v, i) => (
          <g key={i}>
            <line x1={padL} x2={W - padR} y1={Y(v)} y2={Y(v)} stroke="#fff" strokeOpacity="0.05" />
            <text x={W - padR + 14} y={Y(v) + 4} fill="#6e6e6e" fontSize="11" fontFamily="var(--font-space-mono)">
              {receipt.coin.unit === "usd" ? `$${Math.round(v)}` : v.toFixed(5)}
            </text>
          </g>
        ))}

        {targetNear && (
          <g>
            <line x1={padL} x2={W - padR} y1={Y(targetPrice)} y2={Y(targetPrice)} stroke="#f5b942" strokeOpacity="0.5" strokeDasharray="2 5" />
            <text x={padL + 6} y={Y(targetPrice) - 6} fill="#f5b942" fontSize="11">
              Target {receipt.targetLabel}
            </text>
          </g>
        )}

        {callIn && (
          <g>
            <line x1={padL} x2={W - padR} y1={Y(receipt.callPrice)} y2={Y(receipt.callPrice)} stroke="#fff" strokeOpacity="0.28" strokeDasharray="4 5" />
            <text x={Math.min(callX + 10, W - padR - 140)} y={Y(receipt.callPrice) - 8} fill="#a6a6a6" fontSize="11">
              Call price {price(receipt, receipt.callPrice)}
            </text>
            <line x1={callX} x2={callX} y1="22" y2={plotH} stroke="#fff" strokeOpacity="0.22" strokeDasharray="3 4" />
          </g>
        )}
        {deadlineIn && (
          <line x1={X(deadlineT)} x2={X(deadlineT)} y1="22" y2={plotH} stroke="#f5b942" strokeOpacity="0.8" strokeDasharray="3 4" />
        )}

        {xTicks.map((t) => (
          <text key={t} x={X(t)} y={H - 2} fill="#6e6e6e" fontSize="11" textAnchor="middle">
            {dayShort(new Date(t).toISOString())}
          </text>
        ))}

        <path d={`${path(after)} L${after[after.length - 1].x} ${plotH} L${after[0].x} ${plotH} Z`} fill={`url(#a${uid})`} />
        {before.length > 1 && <path d={path(before)} fill="none" stroke="#fff" strokeOpacity="0.4" strokeWidth="1.8" strokeLinejoin="round" />}
        <path d={path(after)} fill="none" stroke="#fff" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" />

        {callIn && <circle cx={xy[ci].x} cy={xy[ci].y} r="7" fill="#0a0a0a" stroke="#fff" strokeWidth="3" />}
        {peakIn && <circle cx={xy[idx(series.peakIndex)].x} cy={xy[idx(series.peakIndex)].y} r="6" fill="#3dd68c" stroke="#0a0a0a" strokeWidth="2" />}
        {lowIn && <circle cx={xy[idx(series.lowIndex)].x} cy={xy[idx(series.lowIndex)].y} r="5" fill="#2a2a2a" stroke="#a6a6a6" strokeWidth="1.5" />}
        <circle cx={xy[xy.length - 1].x} cy={xy[xy.length - 1].y} r="6" fill="#ff5f5f" stroke="#0a0a0a" strokeWidth="2" />

        {hxy && (
          <g pointerEvents="none">
            <line x1={hxy.x} x2={hxy.x} y1="12" y2={plotH} stroke="#fff" strokeOpacity="0.25" />
            <circle cx={hxy.x} cy={hxy.y} r="5" fill="#fff" />
          </g>
        )}
      </svg>

      {callIn && (
        <span className="pointer-events-none absolute top-0 -translate-x-1/2 rounded-md bg-surface-3 px-2.5 py-1 text-[11px] text-ink-2" style={{ left: `${(callX / W) * 100}%` }}>
          Call posted · {dayTime(receipt.postedAt)}
        </span>
      )}
      {deadlineIn && (
        <span className="pointer-events-none absolute top-0 -translate-x-1/2 rounded-md bg-[#2d2410] px-2.5 py-1 text-[11px] text-warn" style={{ left: `${Math.min(92, (X(deadlineT) / W) * 100)}%` }}>
          Deadline · {dayShort(receipt.deadline)}
        </span>
      )}
      {hp && hxy && (
        <div className="pointer-events-none absolute z-10 min-w-[170px] rounded-xl bg-surface-2/95 px-3.5 py-2.5 shadow-[0_12px_30px_-10px_rgba(0,0,0,0.9)] backdrop-blur" style={{ left: `${Math.min(78, (hxy.x / W) * 100 + 2)}%`, top: `${Math.max(6, (hxy.y / H) * 100 - 22)}%` }}>
          <p className="text-[11px] text-mute">{dayTime(new Date(hp.t).toISOString())} UTC</p>
          <p className="mt-0.5 text-[15px] font-semibold text-white">{price(receipt, hp.p)}</p>
          <p className={cn("mt-0.5 text-[11px]", fromCall >= 0 ? "text-up" : "text-down")}>
            {pct(fromCall)} from the call
            {hover === idx(series.peakIndex) ? " · the best moment" : ""}
          </p>
        </div>
      )}
    </div>
  );
}

/* ---------- list sparkline ---------- */

export function Spark({ values, up, className }: { values: number[]; up: boolean; className?: string }) {
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const W = 120;
  const H = 28;
  const pts = values.map((v, i) => ({ x: (i / (values.length - 1)) * W, y: 3 + (1 - (v - lo) / (hi - lo || 1)) * (H - 6) }));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={cn("h-7 w-[120px]", className)} aria-hidden>
      <path d={path(pts)} fill="none" stroke={up ? "#3dd68c" : "#ff6b5a"} strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

export function BarsChart({ values, labels, highlight }: { values: number[]; labels: string[]; highlight: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 1000;
  const H = 260;
  const max = 240;
  const bw = (W - 60) / values.length;
  const active = hover ?? highlight;
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H + 24}`} className="block h-auto w-full" role="img" aria-label="Receipts per day over the last 30 days" onPointerLeave={() => setHover(null)}>
        {[0, 60, 120, 180, 240].map((v) => (
          <g key={v}>
            <line x1="40" x2={W} y1={H - (v / max) * H} y2={H - (v / max) * H} stroke="#fff" strokeOpacity="0.05" />
            <text x="0" y={H - (v / max) * H + 4} fill="#6e6e6e" fontSize="11">
              {v}
            </text>
          </g>
        ))}
        {values.map((v, i) => {
          const h = (v / max) * H;
          return (
            <g key={i} onPointerEnter={() => setHover(i)}>
              <rect x={50 + i * bw} y="0" width={bw} height={H} fill="transparent" />
              <rect x={52 + i * bw} y={H - h} width={bw - 5} height={h} rx="3" fill={i === active ? "#17a3a5" : "#fff"} fillOpacity={i === active ? 1 : 0.14} />
            </g>
          );
        })}
        {labels.map((l, i) => (
          <text key={l} x={50 + (i * (values.length - 1) * bw) / (labels.length - 1)} y={H + 20} fill="#6e6e6e" fontSize="11">
            {l}
          </text>
        ))}
      </svg>
      <div className="pointer-events-none absolute top-0 rounded-lg bg-surface-2 px-3 py-1.5 text-[12px] text-ink-2" style={{ left: `${Math.min(80, ((50 + active * bw) / W) * 100)}%` }}>
        <span className="text-mute">Dec {active + 1 > 30 ? 30 : active + 1} · </span>
        <b className="text-white">{values[active]} receipts</b>
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";
import { ChartLine } from "lucide-react";
import { api } from "@/lib/app/api";
import { receiptHref } from "@/lib/app/story";
import type { Receipt } from "@/lib/app/types";
import { useApi } from "@/lib/app/use-api";
import { TokenMention } from "./token-mention";
import { Btn } from "./ui";

const money = (value: number) => value.toLocaleString("en-US", { style: "currency", currency: "USD" });
const date = (t: number) => new Date(t).toLocaleString("en-US", {
  month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "UTC",
});

export function EvidenceChart({ r, full = false }: { r: Receipt; full?: boolean }) {
  const post = r.evidence!;
  const signed = post.zec_usd;
  const eligible = signed || post.symbols?.includes("ZEC");
  const q = useApi(eligible ? `series:${r.id}:${r.accessKey ?? ""}` : null, () => api.series(r.id, r.accessKey));
  const [hover, setHover] = useState<number | null>(null);
  if (!eligible) return <p className="my-5 text-sm text-mute">No ZEC market history for this post. Select a token in the post to check its current price.</p>;
  const points = q.data?.filter(p => p.p > 0 && Number.isFinite(p.t) && Number.isFinite(p.p)) ?? [];
  if (points.length < 2) return <section className="my-5 space-y-3 rounded-2xl bg-surface-2 p-4 text-sm">
    <strong>ZEC / USD · CoinGecko</strong>
    {signed && [signed.first, signed.last].map((sample, i) =>
      <div key={i} className="flex justify-between"><span>{date(Date.parse(sample.at))} UTC</span>{money(Number(sample.usd))}</div>)}
    <p role="status" className="text-mute">{q.loading ? "Loading hourly prices…" : "Not enough hourly prices to draw the chart."}</p>
    {!q.loading && <Btn variant="secondary" size="sm" onClick={q.reload}>Retry</Btn>}
  </section>;
  const first = points[0], last = points[points.length - 1];
  const low = Math.min(...points.map(p => p.p)), high = Math.max(...points.map(p => p.p));
  const change = (last.p / first.p - 1) * 100;
  const width = 720, height = full ? 320 : 220;
  const x = (i: number) => 10 + (width - 20) * i / (points.length - 1);
  const y = (p: number) => high === low ? height / 2 : 12 + (height - 24) * (high - p) / (high - low);
  const index = Math.min(hover ?? points.length - 1, points.length - 1);
  const active = points[index];
  return <section className="my-6 border-y border-white/10 py-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2 text-sm"><TokenMention label="$ZEC" /> / USD · CoinGecko</div>
      {!full && <Btn size="sm" variant="secondary" href={receiptHref(r) + "/chart"} icon={<ChartLine size={15} />}>See full chart</Btn>}
    </div>
    <div className="mt-5 flex flex-wrap items-baseline gap-3">
      <strong className="text-3xl tabular-nums text-white">{money(active.p)}</strong>
      <span className="text-xs text-mute">{date(active.t)} UTC</span>
    </div>
    <svg className="my-4 w-full cursor-crosshair" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Hourly ZEC price in USD after the post"
      onPointerLeave={() => setHover(null)} onPointerMove={e => {
        const box = e.currentTarget.getBoundingClientRect();
        const ratio = ((e.clientX - box.left) / box.width * width - 10) / (width - 20);
        setHover(Math.round(Math.max(0, Math.min(1, ratio)) * (points.length - 1)));
      }}>
      {[0.25,0.5,0.75].map(f => <line key={f} x1="0" x2={width} y1={height*f} y2={height*f} stroke="#ffffff16" />)}
      <polyline points={points.map((p,i) => x(i)+","+y(p.p)).join(" ")} fill="none" stroke="white" strokeWidth="3" strokeLinejoin="round" />
      <line x1={x(index)} x2={x(index)} y1="0" y2={height} stroke="#ffffff60" strokeDasharray="4 4" />
      <circle cx={x(index)} cy={y(active.p)} r="7" fill="#16bcb9" />
    </svg>
    <div className="flex justify-between text-xs text-mute"><span>{date(first.t)}</span><span>{date(last.t)} UTC</span></div>
    <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
      {[["First",first.p],["High",high],["Low",low],["Latest",last.p]].map(([label,p]) =>
        <div key={label}><p className="text-xs text-mute">{label}</p><b className="text-white">{money(Number(p))}</b></div>)}
    </div>
    <p className="mt-4 text-sm"><strong className={change >= 0 ? "text-up" : "text-down"}>{change > 0 ? "+" : ""}{change.toFixed(2)}%</strong> over the displayed period</p>
    <p className="mt-2 text-xs leading-relaxed text-mute">Hourly market data for up to seven days after the post. The chart is separate from the signed record.</p>
  </section>;
}

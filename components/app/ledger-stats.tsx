"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, TrendingDown, TrendingUp } from "lucide-react";
import { api, type StatsRange } from "@/lib/app/api";
import { mult, pct } from "@/lib/app/format";
import { useApi } from "@/lib/app/use-api";
import { cn } from "@/lib/utils";
import { BarsChart, Spark } from "./chart";
import { Card, PageTitle, Segmented } from "./ui";

type Metric = "Receipts" | "Callers" | "ZEC paid";

const DAY = 86_400_000;
const label = (t: number) => new Date(t).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

export function LedgerStats() {
  const [range, setRange] = useState<StatsRange>("30d");
  const [metric, setMetric] = useState<Metric>("Receipts");
  const q = useApi(`stats:${range}`, () => api.ledgerStats(range));
  const s = q.data;

  if (q.error) {
    return (
      <div>
        <Back />
        <PageTitle className="mt-5" title="Ledger stats" sub="How ZEC calls checked on mockme turned out." />
        <p className="py-16 text-center text-[15px] text-mute">{q.error.unavailable || q.error.notFound ? "Stats are not available yet." : q.error.message}</p>
      </div>
    );
  }

  const values = s ? (metric === "Receipts" ? s.per_day.receipts : metric === "Callers" ? s.per_day.callers : s.per_day.zec_paid) : [];
  const busiest = values.length ? values.indexOf(Math.max(...values)) : 0;
  const days = values.length;
  const today = Date.now();
  const dayAt = (i: number) => today - (days - 1 - i) * DAY;
  const labels = days ? [0, 0.25, 0.5, 0.75, 1].map((f) => label(dayAt(Math.round((days - 1) * f)))) : [];
  const periodSub = range === "24h" ? "vs the day before" : range === "30d" ? "vs the 30 days before" : "";

  const tiles = s
    ? [
        { label: "Receipts notarized", value: s.tiles.receipts.value.toLocaleString("en-US"), delta: s.tiles.receipts.delta_pct, sub: periodSub },
        { label: "Callers checked", value: s.tiles.callers.value.toLocaleString("en-US"), delta: s.tiles.callers.delta_pct, sub: periodSub },
        { label: "Calls that hit", value: `${s.tiles.hit_rate.value}%`, delta: s.tiles.hit_rate.delta_pct, sub: periodSub },
        { label: "ZEC paid to check", value: Number(s.tiles.zec_paid.value).toFixed(2), delta: undefined, sub: "Shielded, to the notary wallet" },
      ]
    : [];

  return (
    <div>
      <Back />
      <PageTitle
        className="mt-5"
        title="Ledger stats"
        sub="How ZEC calls checked on mockme turned out."
        action={<Segmented label="Time range" value={range} onChange={setRange} options={[{ value: "24h", label: "24h" }, { value: "30d", label: "30d" }, { value: "all", label: "All" }]} />}
      />

      {!s ? (
        <p className="py-16 text-center text-[15px] text-mute">Loading stats…</p>
      ) : (
        <>
          <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {tiles.map((t) => (
              <Card key={t.label} className="p-5">
                <p className="text-[13px] text-mute">{t.label}</p>
                <p className="mt-2 font-display text-[32px] font-bold leading-none tracking-[-0.03em] text-white">{t.value}</p>
                <p className="mt-3 flex flex-wrap items-center gap-x-2 text-[12px]">
                  {t.delta != null && (
                    <span className={cn("inline-flex items-center gap-1 font-medium", t.delta >= 0 ? "text-up" : "text-down")}>
                      {t.delta >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                      {pct(t.delta)}
                    </span>
                  )}
                  <span className="text-dim">{t.sub}</span>
                </p>
              </Card>
            ))}
          </div>

          <Card className="mt-5 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-[15px] font-semibold text-white">{metric} per day</h2>
              <Segmented label="Metric" value={metric} onChange={setMetric} options={(["Receipts", "Callers", "ZEC paid"] as Metric[]).map((v) => ({ value: v, label: v }))} />
            </div>
            {values.length > 1 ? (
              <>
                <div className="mt-5">
                  <BarsChart values={values} labels={labels} highlight={busiest} />
                </div>
                <p className="mt-3 text-[12px] text-mute">
                  {label(dayAt(busiest))} · busiest day · {values[busiest]} {metric === "ZEC paid" ? "ZEC" : metric.toLowerCase()}
                </p>
              </>
            ) : (
              <p className="py-10 text-center text-[14px] text-mute">Not enough days yet to draw a chart.</p>
            )}
          </Card>

          <Card className="mt-5 p-2">
            <div className="px-5 pb-1 pt-4">
              <h2 className="text-[15px] font-semibold text-white">Top callers</h2>
              <p className="mt-1 text-[12px] text-mute">Ranked by average result at the deadline.</p>
            </div>
            <div className="hidden grid-cols-[1.6fr_0.6fr_0.8fr_1fr_1fr] gap-4 px-5 py-3 text-[12px] text-dim md:grid">
              <span>Caller</span>
              <span>Calls</span>
              <span>Hit rate</span>
              <span>Average result</span>
              <span>Trend</span>
            </div>
            <ul>
              {s.top_callers.map((t, i) => {
                const avg = Number(t.avg_result);
                return (
                  <li key={t.caller} className="grid grid-cols-[1fr_auto] items-center gap-3 rounded-2xl px-5 py-3.5 md:grid-cols-[1.6fr_0.6fr_0.8fr_1fr_1fr]">
                    <span className="text-[14px] font-semibold text-white">
                      <span className="mr-3 inline-block w-4 text-dim">{i + 1}</span>@{t.caller}
                    </span>
                    <span className="hidden text-[14px] text-ink-2 md:block">{t.calls}</span>
                    <span className="hidden text-[14px] text-ink-2 md:block">{t.hit_rate_pct}%</span>
                    <span className={cn("text-right text-[15px] font-semibold md:text-left", avg >= 1 ? "text-up" : "text-down")}>{mult(avg)}</span>
                    {t.spark && t.spark.length > 1 ? <Spark className="hidden md:block" values={t.spark} up={avg >= 1} /> : <span className="hidden md:block" />}
                  </li>
                );
              })}
            </ul>
            {s.top_callers.length === 0 && <p className="py-10 text-center text-[14px] text-mute">No callers ranked yet.</p>}
          </Card>
        </>
      )}
    </div>
  );
}

function Back() {
  return (
    <Link href="/ledger" className="inline-flex items-center gap-2 text-[14px] text-mute transition-colors hover:text-ink">
      <ArrowLeft size={16} />
      Ledger
    </Link>
  );
}

"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, TrendingDown, TrendingUp } from "lucide-react";
import { STATS } from "@/lib/app/data";
import { mult, pct } from "@/lib/app/format";
import { sparkline } from "@/lib/app/prices";
import { cn } from "@/lib/utils";
import { BarsChart, Spark } from "./chart";
import { Card, PageTitle, Segmented } from "./ui";

type Range = "24h" | "30d" | "All";
type Metric = "Receipts" | "Callers" | "ZEC paid";

const SCALE: Record<Range, number> = { "24h": 0.04, "30d": 1, All: 3.6 };

export function LedgerStats() {
  const [range, setRange] = useState<Range>("30d");
  const [metric, setMetric] = useState<Metric>("Receipts");
  const k = SCALE[range];
  const values = STATS.perDay.map((v) => (metric === "Receipts" ? v : metric === "Callers" ? Math.round(v * 0.45) : Math.round(v * 0.02 * 100) / 100 * 100));
  const busiest = values.indexOf(Math.max(...values));

  const tiles = [
    { label: "Receipts notarized", value: Math.round(STATS.receipts * Math.min(k, 1) || 1).toLocaleString("en-US"), delta: STATS.receiptsDelta, sub: "vs the 30 days before" },
    { label: "Callers checked", value: Math.round(STATS.callers * Math.min(k, 1) || 1).toLocaleString("en-US"), delta: STATS.callersDelta, sub: "vs the 30 days before" },
    { label: "Calls that hit", value: `${STATS.hitRate}%`, delta: STATS.hitRateDelta, sub: "vs the 30 days before" },
    { label: "ZEC paid to check", value: (STATS.zecPaid * Math.min(k, 1)).toFixed(2), sub: "Shielded, to the notary wallet" },
  ];

  return (
    <div>
      <Link href="/ledger" className="inline-flex items-center gap-2 text-[14px] text-mute transition-colors hover:text-ink">
        <ArrowLeft size={16} />
        Ledger
      </Link>
      <PageTitle
        className="mt-5"
        title="Ledger stats"
        sub="How ZEC calls checked on mockme turned out."
        action={<Segmented label="Time range" value={range} onChange={setRange} options={[{ value: "24h", label: "24h" }, { value: "30d", label: "30d" }, { value: "All", label: "All" }]} />}
      />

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
          <h2 className="text-[15px] font-semibold text-white">{metric === "ZEC paid" ? "ZEC paid" : metric} per day · last 30 days</h2>
          <Segmented label="Metric" value={metric} onChange={setMetric} options={(["Receipts", "Callers", "ZEC paid"] as Metric[]).map((v) => ({ value: v, label: v }))} />
        </div>
        <div className="mt-5">
          <BarsChart values={values} labels={["Nov 21", "Nov 28", "Dec 5", "Dec 12", "Dec 19"]} highlight={busiest} />
        </div>
        <p className="mt-3 text-[12px] text-mute">
          Dec {busiest + 1 > 30 ? 30 : busiest + 1} · busiest day · {values[busiest]} {metric === "ZEC paid" ? "ZEC cents" : metric.toLowerCase()}
        </p>
      </Card>

      <Card className="mt-5 p-2">
        <div className="px-5 pb-1 pt-4">
          <h2 className="text-[15px] font-semibold text-white">Top callers in 30 days</h2>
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
          {STATS.top.map((t, i) => (
            <li key={t.caller} className="grid grid-cols-[1fr_auto] items-center gap-3 rounded-2xl px-5 py-3.5 md:grid-cols-[1.6fr_0.6fr_0.8fr_1fr_1fr]">
              <span className="text-[14px] font-semibold text-white">
                <span className="mr-3 inline-block w-4 text-dim">{i + 1}</span>@{t.caller}
              </span>
              <span className="hidden text-[14px] text-ink-2 md:block">{t.calls}</span>
              <span className="hidden text-[14px] text-ink-2 md:block">{t.hit}%</span>
              <span className={cn("text-right text-[15px] font-semibold md:text-left", t.avg >= 1 ? "text-up" : "text-down")}>{mult(t.avg)}</span>
              <Spark className="hidden md:block" values={sparkline(i * 17 + 5, t.avg >= 1)} up={t.avg >= 1} />
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

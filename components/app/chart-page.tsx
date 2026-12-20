"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Clock, Download, Info, Share2, TrendingDown, TrendingUp, MessageSquareText } from "lucide-react";
import { dayShort, dayTime, pct } from "@/lib/app/format";
import { beats, receiptHref, targetPrice } from "@/lib/app/story";
import { PostText } from "./token-mention";
import { cn } from "@/lib/utils";
import { CoinMark } from "./bits";
import { ChartLegend, PriceChart, RANGES, type Range } from "./chart";
import { price } from "@/lib/app/price-label";
import { useReceipt } from "./receipt-view";
import { EvidenceChart } from "./evidence-chart";
import { Btn, Card, Chip, StatTile, useToast } from "./ui";

const ICONS = { post: MessageSquareText, up: TrendingUp, down: TrendingDown, clock: Clock, check: TrendingUp } as const;

export function ChartPage() {
  const { receipt: r, gate } = useReceipt();
  const toast = useToast();
  const [range, setRange] = useState<Range>("call");
  if (!r) return gate;
  if (r.evidence) return <div className="mx-auto max-w-5xl">
    <Btn href={receiptHref(r)} variant="secondary" icon={<ArrowLeft size={16} />}>Receipt #{r.id}</Btn>
    <Card className="mt-6 p-6">
      <h1 className="mb-3 text-2xl font-bold text-white">Price history after the post</h1>
      <p className="break-words text-ink-2"><PostText text={r.evidence.text} /></p>
      <EvidenceChart key={r.id} r={r} full />
    </Card>
  </div>;

  const meme = r.coin.kind === "meme";
  const sinceCall = ((r.now - r.callPrice) / r.callPrice) * 100;
  const high = ((r.peak - r.callPrice) / r.callPrice) * 100;
  const lowP = ((r.low - r.callPrice) / r.callPrice) * 100;
  const tPrice = targetPrice(r);
  const far = tPrice > r.peak * 1.25 || tPrice < r.low * 0.75;
  const away = Math.round((Math.abs(tPrice - r.callPrice) / r.callPrice) * 100);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href={receiptHref(r)} className="inline-flex items-center gap-2 text-[14px] text-mute transition-colors hover:text-ink phone:hidden">
          <ArrowLeft size={16} />
          Back to receipt #{r.id}
        </Link>
        <div className="flex gap-2">
          <Btn size="sm" variant="secondary" icon={<Share2 size={15} />} onClick={async () => {
            try {
              await navigator.clipboard.writeText(window.location.origin + receiptHref(r) + "/chart");
              toast({ text: "Chart link copied" });
            } catch {
              toast({ text: "Could not copy the chart link" });
            }
          }}>
            Share chart
          </Btn>
          <Btn size="sm" variant="secondary" icon={<Download size={15} />} onClick={() => toast({ text: "Image saved", tone: "ok" })}>
            Download image
          </Btn>
        </div>
      </div>

      <header className="mt-7 flex flex-wrap items-start justify-between gap-5">
        <div className="flex items-center gap-4">
          <CoinMark symbol={r.coin.symbol} kind={r.coin.kind} size={56} />
          <div>
            <h1 className="flex flex-wrap items-center gap-3 font-display text-[clamp(2.2rem,4vw,3.25rem)] font-bold leading-none tracking-[-0.035em] text-white">
              {r.coin.name}
              <Chip className="translate-y-0.5 font-sans text-[12px] font-medium tracking-normal">{r.coin.pair}</Chip>
            </h1>
            <p className="mt-2 max-w-[60ch] text-[13px] text-mute">
              Called by @{r.caller} on {dayTime(r.postedAt)} UTC · “<PostText text={r.text} coin={r.coin} />”
            </p>
          </div>
        </div>
        <div className="text-right">
          <p className="font-display text-[clamp(2rem,3.5vw,2.75rem)] font-bold leading-none tracking-[-0.03em] text-white">{price(r, r.now)}</p>
          <Chip tone={sinceCall >= 0 ? "ok" : "bad"} icon={sinceCall >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />} className="mt-2.5">
            {pct(sinceCall)} since the call
          </Chip>
        </div>
      </header>

      <Card className="mt-7 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div role="tablist" aria-label="Chart range" className="flex flex-wrap gap-2">
            {RANGES.map((o) => (
              <button key={o.value} role="tab" aria-selected={range === o.value} onClick={() => setRange(o.value)} className={cn("h-9 rounded-full px-4 text-[13px] font-medium transition-colors", range === o.value ? "bg-surface-3 text-white" : "text-mute hover:text-ink")}>
                {o.label}
              </button>
            ))}
          </div>
          <div className="hidden sm:block">
            <ChartLegendFull />
          </div>
        </div>

        {far && (
          <p className="mt-4 flex gap-3 rounded-2xl bg-surface-2 px-4 py-3 text-[13px] leading-relaxed text-ink-2">
            <Info size={16} className="mt-0.5 shrink-0 text-warn" />
            The target was {r.targetLabel}, about {away}% {tPrice > r.callPrice ? "above" : "below"} the call price. {r.coin.symbol} never came close, so the target line sits far {tPrice > r.callPrice ? "above" : "below"} this chart.
          </p>
        )}

        <div className="app-scroll -mx-1 mt-5 overflow-x-auto px-1 pb-1">
          <div className="min-w-[680px]">
            <PriceChart receipt={r} range={range} />
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatTile label="Price at the call" value={price(r, r.callPrice)} sub={dayTime(r.postedAt)} />
          <StatTile label="Highest after the call" value={price(r, r.peak)} tone="up" sub={`${pct(high)} · ${dayShort(r.postedAt)}`} />
          <StatTile label="Lowest after the call" value={price(r, r.low)} tone="down" sub={`${pct(lowP)} · ${dayShort(r.deadline)}`} />
          <StatTile label="Price at the deadline" value={price(r, r.now)} tone={sinceCall >= 0 ? "up" : "down"} sub={`${pct(sinceCall)} · ${r.result.toFixed(2)}x`} />
        </div>
        <div className="mt-4 sm:hidden">
          <ChartLegend receipt={r} />
        </div>
      </Card>

      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[1.7fr_1fr]">
        <Card className="p-6 sm:p-7">
          <h2 className="font-display text-[22px] font-bold tracking-[-0.02em] text-white">What happened, step by step</h2>
          <p className="mt-1 text-[13px] text-mute">The same story the chart tells, in plain words.</p>
          <ol className="mt-6 space-y-6">
            {beats(r).map((b) => {
              const I = ICONS[b.icon];
              return (
                <li key={b.title} className="flex gap-4">
                  <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", b.icon === "up" || b.icon === "check" ? "bg-[#0f2a1c] text-up" : b.icon === "down" ? "bg-[#2e1313] text-down" : b.icon === "clock" ? "bg-[#2d2410] text-warn" : "bg-surface-3 text-ink-2")}>
                    <I size={17} />
                  </span>
                  <div>
                    <p className="text-[12px] text-dim">{b.when}</p>
                    <p className="mt-0.5 text-[15px] font-semibold text-white">{b.title}</p>
                    <p className="mt-0.5 text-[13px] leading-relaxed text-mute">{b.body}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </Card>

        <Card className="p-6">
          <h2 className="font-display text-[20px] font-bold tracking-[-0.02em] text-white">How to read this chart</h2>
          <dl className="mt-5 space-y-5 text-[13px]">
            {[
              ["White dot", "When the call was posted. The gray line is before the call."],
              ["Green dot", "The best price after the call."],
              ["Red dot", "The price at the deadline. This sets the result."],
              ["Amber line", "The deadline the caller gave."],
            ].map(([t, d]) => (
              <div key={t}>
                <dt className="font-semibold text-white">{t}</dt>
                <dd className="mt-1 leading-relaxed text-mute">{d}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-6 flex items-center gap-2 border-t border-white/[0.06] pt-4 text-[12px] text-dim">
            <Info size={13} />
            {meme ? `${r.coin.pair} trades from four.meme.` : `${r.coin.pair} one-minute prices from CoinGecko.`}
          </p>
        </Card>
      </div>
    </div>
  );
}

function ChartLegendFull() {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[12px] text-mute">
      {[
        ["bg-white", "Call"],
        ["bg-up", "Highest"],
        ["bg-down", "Now"],
        ["bg-warn", "Deadline"],
      ].map(([c, l]) => (
        <span key={l} className="inline-flex items-center gap-2">
          <i className={cn("size-2 rounded-full", c)} />
          {l}
        </span>
      ))}
    </div>
  );
}

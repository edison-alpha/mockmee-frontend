import { ShieldCheck, TrendingDown, TrendingUp } from "lucide-react";
import { dayTimeUtc, hashShort, mult } from "@/lib/app/format";
import type { Receipt } from "@/lib/app/types";
import { cn } from "@/lib/utils";
import { MiniChart } from "./chart";
import { price } from "@/lib/app/price-label";
import { StatTile, Chip } from "./ui";

export function VerdictChip({ verdict, className }: { verdict: Receipt["verdict"]; className?: string }) {
  if (verdict === "unscored") return <Chip className={className}>Evidence</Chip>;
  return verdict === "called" ? (
    <Chip tone="ok" icon={<TrendingUp size={12} />} className={className}>
      Called it
    </Chip>
  ) : (
    <Chip tone="bad" icon={<TrendingDown size={12} />} className={className}>
      Missed
    </Chip>
  );
}

/** The receipt as it appears on landing-style previews, the new-check preview and the share card. */
export function ReceiptCard({ receipt, mode = "notarized", className }: { receipt: Receipt; mode?: "notarized" | "preview"; className?: string }) {
  const peakX = receipt.direction === "long" ? receipt.peak / receipt.callPrice : receipt.callPrice / receipt.low;
  return (
    <div className={cn("rounded-[26px] bg-surface p-6", className)}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="size-9 shrink-0 rounded-full bg-surface-3" aria-hidden />
          <div className="min-w-0">
            <p className="truncate text-[14px] font-semibold text-white">@{receipt.caller}</p>
            <p className="text-[12px] text-mute">{dayTimeUtc(receipt.postedAt).replace(",", "")}</p>
          </div>
        </div>
        {mode === "notarized" ? (
          <Chip tone="ok" icon={<ShieldCheck size={12} />}>
            Notarized
          </Chip>
        ) : (
          <Chip icon={<ShieldCheck size={12} />}>Preview</Chip>
        )}
      </div>
      <p className="mt-5 font-display text-[22px] font-bold leading-snug tracking-[-0.02em] text-white">“{receipt.text}”</p>
      <div className="mt-4 flex items-center gap-3">
        <span className="font-display text-[56px] font-bold leading-none tracking-[-0.04em] text-white">{mult(receipt.result)}</span>
        <VerdictChip verdict={receipt.verdict} />
      </div>
      <MiniChart receipt={receipt} className="mt-5" />
      <div className="mt-4 grid grid-cols-3 gap-2.5">
        <StatTile label="Call" value={price(receipt, receipt.callPrice)} />
        <StatTile label="Peak" value={`${peakX.toFixed(2)}x`} tone="up" />
        <StatTile label="Now" value={price(receipt, receipt.now)} tone={receipt.now >= receipt.callPrice ? "up" : "down"} />
      </div>
      <dl className="mt-4 space-y-3 text-[13px]">
        <div className="flex justify-between">
          <dt className="text-mute">Ledger entry</dt>
          <dd className={cn("font-mono text-ink-2", mode === "preview" && "font-sans text-mute")}>{mode === "preview" ? "After you pay" : `#${receipt.id}`}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-mute">Receipt hash</dt>
          <dd className={cn("font-mono text-ink-2", mode === "preview" && "font-sans text-mute")}>{mode === "preview" ? "After you pay" : hashShort(receipt.hash)}</dd>
        </div>
      </dl>
      <p className="mt-4 text-[11px] text-dim">Price data by CoinGecko</p>
    </div>
  );
}

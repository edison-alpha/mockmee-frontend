"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Coins, LayoutGrid, List } from "lucide-react";
import { MemeIcon } from "./nav-icons";
import { useApp } from "@/lib/app/store";
import { SEED_RECEIPTS, isVerified } from "@/lib/app/data";
import { dayTime, mult, pct } from "@/lib/app/format";
import { sparkline } from "@/lib/app/prices";
import type { Receipt } from "@/lib/app/types";
import { cn } from "@/lib/utils";
import { CallerAvatar, CoinMark, Handle, tileFor } from "./bits";
import { Spark } from "./chart";
import { price } from "@/lib/app/price-label";
import { MiniChart } from "./chart";
import { VerdictChip } from "./receipt-card";
import { PageTitle, Segmented } from "./ui";

const TABS = ["Latest", "Called it", "Missed", "Biggest gains", "Most checked"] as const;
type Tab = (typeof TABS)[number];

type Ranked = { caller: string; avg: number; calls: number; best: Receipt };
const TOP: Ranked[] = (() => {
  const by = new Map<string, Receipt[]>();
  for (const r of SEED_RECEIPTS) by.set(r.caller, [...(by.get(r.caller) ?? []), r]);
  return [...by.entries()]
    .map(([caller, list]) => ({ caller, calls: list.length, avg: list.reduce((a, r) => a + r.result, 0) / list.length, best: [...list].sort((a, b) => b.result - a.result)[0] }))
    .sort((a, b) => b.avg - a.avg)
    .slice(0, 10);
})();
const checks = (r: Receipt) => ((r.seed * 2654435761) >>> 0) % 900;

const callLine = (r: Receipt) => (r.coin.kind === "meme" ? `$${r.coin.symbol} ${r.targetLabel}` : `$${r.coin.symbol} ${r.direction === "short" ? "" : "to "}${r.targetLabel}`);

export function Explore() {
  const mine = useApp((s) => s.receipts);
  const [tab, setTab] = useState<Tab>("Latest");
  const [kind, setKind] = useState<"all" | "native" | "meme">("all");
  const [view, setView] = useState<"list" | "grid">("list");
  const rail = useRef<HTMLDivElement>(null);

  const rows = useMemo(() => {
    let list = [...mine.filter((r) => r.published), ...SEED_RECEIPTS.filter((r) => !mine.some((m) => m.id === r.id))].filter((r) => (kind === "all" ? true : r.coin.kind === kind));
    if (tab === "Called it") list = list.filter((r) => r.verdict === "called");
    if (tab === "Missed") list = list.filter((r) => r.verdict === "missed");
    const by = {
      Latest: (a: Receipt, b: Receipt) => +new Date(b.postedAt) - +new Date(a.postedAt),
      "Called it": (a: Receipt, b: Receipt) => +new Date(b.postedAt) - +new Date(a.postedAt),
      Missed: (a: Receipt, b: Receipt) => +new Date(b.postedAt) - +new Date(a.postedAt),
      "Biggest gains": (a: Receipt, b: Receipt) => b.result - a.result,
      "Most checked": (a: Receipt, b: Receipt) => checks(b) - checks(a),
    }[tab];
    return [...list].sort(by);
  }, [tab, kind, mine]);

  const [edge, setEdge] = useState({ l: false, r: true });
  const onRail = () => {
    const el = rail.current;
    if (el) setEdge({ l: el.scrollLeft > 8, r: el.scrollLeft + el.clientWidth < el.scrollWidth - 8 });
  };
  const scroll = (dir: 1 | -1) => rail.current?.scrollBy({ left: dir * 320, behavior: "smooth" });

  return (
    <div>
      <PageTitle
        title="Explore"
        sub="Receipts people chose to share. Calls on ZEC and on meme coins paired with ZEC, checked against real prices."
      />

      <section className="mt-10" aria-labelledby="top-callers">
        <div className="flex items-center justify-between gap-4">
          <h2 id="top-callers" className="font-display text-[22px] font-bold tracking-[-0.02em] text-white">
            Top callers this week
          </h2>
          <div className="flex gap-2">
            <button type="button" aria-label="Scroll left" onClick={() => scroll(-1)} className="grid size-10 place-items-center rounded-full bg-surface-3 text-ink transition-colors hover:bg-[#2a2a2a]">
              <ChevronLeft size={18} />
            </button>
            <button type="button" aria-label="Scroll right" onClick={() => scroll(1)} className="grid size-10 place-items-center rounded-full bg-surface-3 text-ink transition-colors hover:bg-[#2a2a2a]">
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
        <div className="relative mt-5">
        <div ref={rail} onScroll={onRail} className="app-scroll hover-scroll flex snap-x gap-4 overflow-x-auto pb-3">
          {TOP.map((t, i) => {
            const r = t.best;
            return (
            <Link key={t.caller} href={`/receipts/${r.id}`} className="group w-[168px] shrink-0 snap-start">
              <div className={cn("relative grid aspect-square place-items-center rounded-[22px] bg-gradient-to-br transition-transform duration-300 group-hover:-translate-y-1", tileFor(r.caller, i).bg)}>
                <span className="absolute left-3 top-3 rounded-full bg-black/40 px-2 py-0.5 text-[11px] font-semibold text-white">#{i + 1}</span>
                <CallerAvatar name={r.caller} index={i} size={96} className="!bg-none" />
              </div>
              <p className="mt-3 text-[14px] font-semibold text-white"><Handle name={r.caller} verified={isVerified(r.caller)} /></p>
              <p className="mt-1 flex items-baseline gap-2">
                <b className="text-[20px] font-bold text-white">{mult(t.avg)}</b>
                <span className={cn("text-[13px] font-medium", t.avg >= 1 ? "text-up" : "text-down")}>{pct((t.avg - 1) * 100, 0)}</span>
              </p>
              <p className="mt-0.5 truncate text-[12px] text-mute">
                {t.calls} call{t.calls === 1 ? "" : "s"} · best {callLine(r)}
              </p>
            </Link>
            );
          })}
        </div>
          <div aria-hidden className={cn("edge-fade edge-fade-l", edge.l && "is-on")} />
          <div aria-hidden className={cn("edge-fade edge-fade-r", edge.r && "is-on")} />
        </div>
      </section>

      <section className="mt-10">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.06]">
          <div role="tablist" aria-label="Sort receipts" className="app-scroll -mb-px flex gap-6 overflow-x-auto overflow-y-hidden">
            {TABS.map((t) => (
              <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={cn("relative whitespace-nowrap pb-3.5 text-[14px] font-medium transition-colors", tab === t ? "text-white" : "text-mute hover:text-ink")}>
                {t}
                {tab === t && <span className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-white" />}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-3 pb-3">
            <Segmented
              label="Coin type"
              value={kind}
              onChange={setKind}
              options={[
                { value: "all", label: "All", icon: <LayoutGrid size={14} /> },
                { value: "native", label: "ZEC spot", icon: <Coins size={14} /> },
                { value: "meme", label: "Meme coins", icon: <MemeIcon size={15} /> },
              ]}
            />
            <Segmented label="Layout" value={view} onChange={setView} options={[{ value: "list", label: "List", icon: <List size={14} /> }, { value: "grid", label: "Grid", icon: <LayoutGrid size={14} /> }]} />
          </div>
        </div>

        {rows.length === 0 ? (
          <p className="py-16 text-center text-[15px] text-mute">No receipts match that filter yet.</p>
        ) : view === "list" ? (
          <div className="mt-2">
            <div className="hidden grid-cols-[2.2fr_1fr_1.3fr_0.8fr_0.9fr] gap-4 px-4 py-3 text-[12px] text-dim lg:grid">
              <span>Caller and call</span>
              <span>Posted</span>
              <span>Price since the call</span>
              <span>Result</span>
              <span>Verdict</span>
            </div>
            <ul>
              {rows.map((r) => (
                <li key={r.id}>
                  <Link href={`/receipts/${r.id}`} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 rounded-2xl px-4 py-3.5 transition-colors hover:bg-surface lg:grid-cols-[2.2fr_1fr_1.3fr_0.8fr_0.9fr]">
                    <span className="flex min-w-0 items-center gap-3.5">
                      <CallerAvatar name={r.caller} size={44} />
                      <span className="min-w-0">
                        <span className="block truncate text-[15px] font-semibold text-white">
                          <Handle name={r.caller} verified={isVerified(r.caller)} className="align-middle" /> <span className="font-normal text-mute-2">{callLine(r)}</span>
                        </span>
                        <span className="mt-1 flex items-center gap-1.5 text-[12px] text-mute">
                          <CoinMark symbol={r.coin.symbol} kind={r.coin.kind} size={14} />
                          {r.coin.kind === "meme" ? "Meme coin" : r.coin.name} · {r.coin.pair}
                          {r.coin.kind === "meme" ? " · four.meme" : ""}
                        </span>
                      </span>
                    </span>
                    <span className="hidden text-[13px] text-mute lg:block">{dayTime(r.postedAt)}</span>
                    <Spark className="hidden lg:block" values={sparkline(r.seed, r.result >= 1)} up={r.result >= 1} />
                    <span className={cn("text-right text-[20px] font-bold lg:text-left", r.verdict === "called" ? "text-up" : "text-down")}>{mult(r.result)}</span>
                    <span className="hidden lg:block">
                      <VerdictChip verdict={r.verdict} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {rows.map((r) => (
              <li key={r.id}>
                <Link href={`/receipts/${r.id}`} className="block rounded-[22px] bg-surface p-5 transition-[background-color,transform] hover:-translate-y-0.5 hover:bg-surface-2">
                  <div className="flex items-center gap-3">
                    <CallerAvatar name={r.caller} size={38} />
                    <div className="min-w-0 flex-1">
                      <p className="text-[14px] font-semibold text-white"><Handle name={r.caller} verified={isVerified(r.caller)} /></p>
                      <p className="truncate text-[12px] text-mute">{callLine(r)}</p>
                    </div>
                    <VerdictChip verdict={r.verdict} />
                  </div>
                  <MiniChart receipt={r} className="mt-4" />
                  <div className="mt-3 flex items-end justify-between">
                    <span className={cn("text-[28px] font-bold leading-none", r.verdict === "called" ? "text-up" : "text-down")}>{mult(r.result)}</span>
                    <span className="text-[12px] text-mute">
                      {price(r, r.callPrice)} → {price(r, r.now)}
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

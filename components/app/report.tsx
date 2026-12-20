"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, CircleAlert, Link2, Plus, Share2, X } from "lucide-react";
import { SEED_RECEIPTS } from "@/lib/app/data";
import { dayShort, mult } from "@/lib/app/format";
import { parseLink, reportFor } from "@/lib/app/mock";
import { actions } from "@/lib/app/store";
import type { Receipt } from "@/lib/app/types";
import { cn } from "@/lib/utils";
import { CallerAvatar } from "./bits";
import { VerdictChip } from "./receipt-card";
import { Btn, Card, Chip, Field, PageTitle, StatTile, useToast } from "./ui";

const MAX = 10;
const PRICE = 0.02;

type Phase = { name: "form" } | { name: "running"; done: number } | { name: "results"; rows: Receipt[]; failed: string | null };

export function Report() {
  const toast = useToast();
  const [links, setLinks] = useState(["", "", "", ""]);
  const [phase, setPhase] = useState<Phase>({ name: "form" });
  const [error, setError] = useState<string | null>(null);

  const filled = links.map((l) => l.trim()).filter(Boolean);
  const parsed = filled.map(parseLink);
  const handle = parsed.find(Boolean)?.caller ?? "";
  const valid = filled.length > 0 && parsed.every(Boolean);
  const same = parsed.every((p) => !p || p.caller.toLowerCase() === handle.toLowerCase());

  function setLink(i: number, v: string) {
    setError(null);
    setLinks((x) => x.map((l, j) => (j === i ? v : l)));
  }

  async function run() {
    if (!valid) return setError("Every post needs to be a link to one X post.");
    if (!same) return setError("All posts must be from the same account.");
    const total = filled.length;
    for (let i = 0; i < total; i++) {
      setPhase({ name: "running", done: i });
      await new Promise((r) => setTimeout(r, 650));
    }
    const failIdx = filled.findIndex((l) => /deleted|private/i.test(l));
    const rows = reportFor(handle, total - (failIdx >= 0 ? 1 : 0), SEED_RECEIPTS);
    const failed = failIdx >= 0 ? `Post from ${dayShort(new Date(Date.UTC(2026, 10, 30)).toISOString())}` : null;
    setPhase({ name: "results", rows, failed });
  }

  if (phase.name === "running") {
    const total = filled.length;
    return (
      <div className="mx-auto max-w-[640px] py-10">
        <h1 className="font-display text-[34px] font-bold tracking-[-0.03em] text-white">Checking {total} posts</h1>
        <p className="mt-2 text-[15px] text-mute">Reading each post, pulling prices and writing receipts.</p>
        <div className="mt-8 h-2 overflow-hidden rounded-full bg-surface-3" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={phase.done}>
          <div className="h-full rounded-full bg-teal transition-[width] duration-500" style={{ width: `${((phase.done + 1) / total) * 100}%` }} />
        </div>
        <p className="mt-3 text-[13px] text-dim">
          Post {phase.done + 1} of {total}
        </p>
      </div>
    );
  }

  if (phase.name === "results") return <Results rows={phase.rows} failed={phase.failed} handle={handle} onAdd={() => setPhase({ name: "form" })} toast={toast} />;

  return (
    <div className="mx-auto max-w-[760px]">
      <PageTitle title="Report card for one caller" sub={`Add up to ${MAX} posts from the same account. We check each one and grade the caller.`} />
      <Card className="mt-8 p-6 sm:p-7">
        <div className="flex items-center justify-between">
          <h2 className="text-[16px] font-semibold text-white">{handle ? `Posts from @${handle}` : "Posts from one account"}</h2>
          <span className="text-[13px] text-mute">
            {filled.length} of {MAX}
          </span>
        </div>
        <ul className="mt-4 space-y-3">
          {links.map((l, i) => {
            const bad = l.trim() && !parseLink(l);
            const other = l.trim() && parseLink(l) && handle && parseLink(l)!.caller.toLowerCase() !== handle.toLowerCase();
            return (
              <li key={i} className="flex items-start gap-2">
                <Field
                  className="flex-1"
                  aria-label={`Post ${i + 1}`}
                  icon={<Link2 size={16} />}
                  placeholder="x.com/name/status/123…"
                  value={l}
                  onChange={(e) => setLink(i, e.target.value)}
                  status={bad || other ? "error" : l.trim() ? "ok" : "idle"}
                  message={bad ? "This is not a link to one post" : other ? `This post is from another account` : undefined}
                />
                {links.length > 1 && (
                  <button type="button" aria-label={`Remove post ${i + 1}`} onClick={() => setLinks((x) => x.filter((_, j) => j !== i))} className="mt-1.5 grid size-9 shrink-0 place-items-center rounded-full text-mute transition-colors hover:bg-white/10 hover:text-ink">
                    <X size={16} />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
        <Btn className="mt-4" size="sm" variant="ghost" icon={<Plus size={14} />} disabled={links.length >= MAX} onClick={() => setLinks((x) => [...x, ""])}>
          Add another post
        </Btn>

        <div className="mt-6 flex items-center justify-between rounded-2xl bg-surface-2 px-5 py-4 text-[14px]">
          <span className="text-mute">Total</span>
          <span className="font-semibold text-white">
            {filled.length} post{filled.length === 1 ? "" : "s"} · {(filled.length * PRICE).toFixed(4)} ZEC
          </span>
        </div>
        <p className="mt-3 text-[12px] text-dim">{PRICE} ZEC per post. Unreadable posts are refunded.</p>
        {error && (
          <p className="mt-4 flex items-center gap-2 text-[13px] text-down">
            <CircleAlert size={15} />
            {error}
          </p>
        )}
        <Btn size="lg" block className="mt-5" disabled={filled.length === 0} onClick={() => void run()} iconRight={<ArrowRight size={16} />}>
          {filled.length ? `Check ${filled.length} post${filled.length === 1 ? "" : "s"}` : "Check posts"}
        </Btn>
      </Card>
      {process.env.NODE_ENV !== "production" && <p className="mt-6 text-center text-[12px] text-faint">Demo: add “deleted” to one link to see a failed post.</p>}
    </div>
  );
}

function Results({ rows, failed, handle, onAdd, toast }: { rows: Receipt[]; failed: string | null; handle: string; onAdd: () => void; toast: ReturnType<typeof useToast> }) {
  const hits = rows.filter((r) => r.verdict === "called").length;
  const avg = rows.reduce((a, r) => a + r.result, 0) / (rows.length || 1);
  const best = [...rows].sort((a, b) => b.result - a.result)[0];
  const worst = [...rows].sort((a, b) => a.result - b.result)[0];
  const dates = rows.map((r) => +new Date(r.postedAt));
  const range = rows.length ? `${dayShort(new Date(Math.min(...dates)).toISOString())} and ${dayShort(new Date(Math.max(...dates)).toISOString())}` : "";
  const saveAll = () => {
    actions.addReceipts(rows);
    toast({ text: `${rows.length} receipts saved on this device` });
  };

  return (
    <div>
      {failed && (
        <div className="mb-8 rounded-[22px] bg-[#2d2410]/70 p-5">
          <p className="flex items-center gap-2 text-[16px] font-semibold text-white">
            <CircleAlert size={18} className="text-warn" />
            {rows.length} of {rows.length + 1} posts checked
          </p>
          <p className="mt-1 text-[13px] text-mute">One post could not be read. You were not charged for it.</p>
          <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl bg-surface/70 px-4 py-3">
            <div>
              <p className="text-[14px] font-semibold text-white">{failed}</p>
              <p className="text-[12px] text-mute">This post was deleted. {PRICE} ZEC goes back to you.</p>
            </div>
            <Btn size="sm" variant="secondary" href="/check">
              Use screenshot
            </Btn>
          </div>
          <div className="mt-4 flex flex-wrap gap-3">
            <Btn size="sm" onClick={() => document.getElementById("report-table")?.scrollIntoView({ behavior: "smooth" })}>
              See report for {rows.length} posts
            </Btn>
            <Btn size="sm" variant="secondary" onClick={onAdd}>
              Add another post
            </Btn>
          </div>
        </div>
      )}

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          <CallerAvatar name={handle} size={56} className="!rounded-full" />
          <div>
            <h1 className="font-display text-[clamp(2rem,3.6vw,2.8rem)] font-bold leading-none tracking-[-0.03em] text-white">@{handle}</h1>
            <p className="mt-2 text-[13px] text-mute">
              {rows.length} calls between {range} · all notarized
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Btn variant="secondary" icon={<Share2 size={15} />} onClick={() => (navigator.clipboard?.writeText(`https://mockme.app/c/${handle}`), toast({ text: "Report link copied" }))}>
            Share report
          </Btn>
          <Btn onClick={saveAll}>Save receipts</Btn>
        </div>
      </header>

      <div className="mt-7 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Hit rate" value={`${Math.round((hits / (rows.length || 1)) * 100)}%`} sub={`${hits} of ${rows.length} called it`} tone={hits ? "up" : "down"} />
        <StatTile label="Average result" value={mult(avg)} sub="At the deadline" tone={avg >= 1 ? "up" : "down"} />
        <StatTile label="Best call" value={best ? mult(best.result) : "–"} sub={best ? `$${best.coin.symbol} ${best.targetLabel} · ${dayShort(best.postedAt)}` : ""} tone="up" />
        <StatTile label="Worst call" value={worst ? mult(worst.result) : "–"} sub={worst ? `$${worst.coin.symbol} ${worst.targetLabel} · ${dayShort(worst.postedAt)}` : ""} tone="down" />
      </div>

      <Card id="report-table" className="mt-6 overflow-hidden p-2">
        <div className="hidden grid-cols-[2fr_0.8fr_0.8fr_0.8fr_1fr] gap-4 px-4 py-3 text-[12px] text-dim md:grid">
          <span>Call</span>
          <span>Posted</span>
          <span>Direction</span>
          <span>Result</span>
          <span>Verdict</span>
        </div>
        <ul>
          {rows.map((r) => (
            <li key={r.id}>
              <Link href={`/receipts/${r.id}`} className="grid grid-cols-[1fr_auto] items-center gap-3 rounded-2xl px-4 py-3.5 transition-colors hover:bg-white/[0.04] md:grid-cols-[2fr_0.8fr_0.8fr_0.8fr_1fr]">
                <span className="truncate text-[14px] font-semibold text-white">
                  ${r.coin.symbol} {r.direction === "short" ? "" : "to "}
                  {r.targetLabel}
                </span>
                <span className="hidden text-[13px] text-mute md:block">{dayShort(r.postedAt)}</span>
                <span className="hidden md:block">
                  <Chip tone={r.direction === "long" ? "ok" : "bad"}>{r.direction === "long" ? "Long" : "Short"}</Chip>
                </span>
                <span className={cn("text-right text-[16px] font-bold md:text-left", r.verdict === "called" ? "text-up" : "text-down")}>{mult(r.result)}</span>
                <span className="hidden md:block">
                  <VerdictChip verdict={r.verdict} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Card>
      <p className="mt-5 text-[12px] text-dim">Price data by CoinGecko. Not financial advice. mockme shows what happened, not what will.</p>
    </div>
  );
}

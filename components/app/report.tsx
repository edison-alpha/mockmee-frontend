"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, CircleAlert, Clock, Copy, Link2, Plus, Share2, Wallet, X } from "lucide-react";
import { api, ApiError, type OrderPay } from "@/lib/app/api";
import { parseLink } from "@/lib/app/check";
import { countdown, dayShort, middle, mult } from "@/lib/app/format";
import { receiptHref } from "@/lib/app/story";
import { actions } from "@/lib/app/store";
import type { Receipt } from "@/lib/app/types";
import { cn } from "@/lib/utils";
import { CallerAvatar, QrCode } from "./bits";
import { VerdictChip } from "./receipt-card";
import { Btn, Card, Chip, Field, PageTitle, StatTile, useToast } from "./ui";

const MAX = 10;
const PRICE = 0.02;

type Failed = { link: string; reason: string };
type Order = { id: string; token: string; pay: OrderPay };
type Phase =
  | { name: "form" }
  | { name: "pay"; order: Order }
  | { name: "running"; done: number; total: number }
  | { name: "results"; rows: Receipt[]; failed: Failed[] };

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

  const [creating, setCreating] = useState(false);

  async function run() {
    if (!valid) return setError("Every post needs to be a link to one X post.");
    if (!same) return setError("All posts must be from the same account.");
    setCreating(true);
    try {
      const o = await api.report({ links: parsed.flatMap((post) => post ? [post.url] : []), publish: false, return_address: null });
      setPhase({ name: "pay", order: { id: o.order_id, token: o.order_token, pay: o.pay } });
    } catch (e) {
      setError(e instanceof ApiError ? (e.unavailable ? "Report cards are not available yet." : e.message) : "Something went wrong. Try again.");
    } finally {
      setCreating(false);
    }
  }

  // After payment, follow the order until every post is done, then load the report.
  const [followed, setFollowed] = useState<Order | null>(null);
  useEffect(() => {
    if (phase.name === "pay") setFollowed(phase.order);
  }, [phase]);
  useEffect(() => {
    if (!followed) return;
    let live = true;
    let busy = false;
    const tick = async () => {
      if (busy) return;
      busy = true;
      try {
        const o = await api.order(followed.id, followed.token);
        if (!live) return;
        if (o.progress && (o.status === "confirmed" || o.stage)) setPhase({ name: "running", done: o.progress.done, total: o.progress.total });
        if (o.stage === "done") {
          const r = await api.reportResult(followed.id, followed.token);
          if (!live) return;
          setFollowed(null);
          setPhase({ name: "results", rows: r.rows, failed: r.failed });
        } else if (o.status === "expired" || o.status === "failed") {
          setFollowed(null);
          setPhase({ name: "form" });
          setError("The payment request expired. Start again.");
        }
      } catch {
        // Keep trying: a dropped request should not end the report.
      } finally {
        busy = false;
      }
    };
    void tick();
    const t = setInterval(tick, 3000);
    return () => {
      live = false;
      clearInterval(t);
    };
  }, [followed]);

  if (phase.name === "pay") return <ReportPay order={phase.order} count={filled.length} onCancel={() => { setFollowed(null); setPhase({ name: "form" }); }} toast={toast} />;

  if (phase.name === "running") {
    const total = phase.total;
    return (
      <div className="mx-auto max-w-[640px] py-10">
        <h1 className="font-display text-[34px] font-bold tracking-[-0.03em] text-white">Checking {total} posts</h1>
        <p className="mt-2 text-[15px] text-mute">Reading each post, pulling prices and writing receipts.</p>
        <div className="mt-8 h-2 overflow-hidden rounded-full bg-surface-3" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={phase.done}>
          <div className="h-full rounded-full bg-teal transition-[width] duration-500" style={{ width: `${(phase.done / (total || 1)) * 100}%` }} />
        </div>
        <p className="mt-3 text-[13px] text-dim">
          {phase.done} of {total} posts done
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
        <Btn size="lg" block className="mt-5" loading={creating} disabled={filled.length === 0} onClick={() => void run()} iconRight={<ArrowRight size={16} />}>
          {filled.length ? `Check ${filled.length} post${filled.length === 1 ? "" : "s"}` : "Check posts"}
        </Btn>
      </Card>
    </div>
  );
}

function ReportPay({ order, count, onCancel, toast }: { order: Order; count: number; onCancel: () => void; toast: ReturnType<typeof useToast> }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const left = Date.parse(order.pay.expires_at) - now;
  return (
    <div className="mx-auto max-w-[760px]">
      <PageTitle title="Pay to check your posts" sub={`${count} post${count === 1 ? "" : "s"}. Scan with any Zcash wallet that sends shielded payments.`} />
      <div className="mt-8 grid items-start gap-5 md:grid-cols-[300px_1fr]">
        <Card className="p-5">
          <div className="mx-auto aspect-square w-full max-w-[240px] overflow-hidden rounded-2xl bg-white p-2.5">
            <QrCode value={order.pay.zip321_uri} />
          </div>
          <Btn block size="lg" className="mt-4" icon={<Wallet size={16} />} variant="pay" href={order.pay.zip321_uri}>
            Open in wallet
          </Btn>
        </Card>
        <Card className="p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[12px] text-mute">Amount</p>
              <p className="mt-1 text-[30px] font-bold leading-none text-white">
                {Number(order.pay.amount_zec).toFixed(4)} <span className="text-[16px] font-semibold text-mute">ZEC</span>
              </p>
              <p className="mt-1.5 text-[12px] text-dim">about ${order.pay.usd}</p>
            </div>
            <Chip icon={<Clock size={12} />}>Expires in {countdown(left)}</Chip>
          </div>
          <p className="mt-6 text-[13px] text-mute">Send to this address</p>
          <div className="mt-2 flex items-center gap-2 rounded-[14px] bg-surface-2 py-1.5 pl-4 pr-1.5">
            <code className="min-w-0 flex-1 truncate font-mono text-[13px] text-ink">{middle(order.pay.address, 14, 12)}</code>
            <button
              type="button"
              aria-label="Copy address"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(order.pay.address);
                } catch {}
                toast({ text: "Address copied" });
              }}
              className="grid size-9 place-items-center rounded-full text-mute transition-colors hover:bg-white/10 hover:text-ink"
            >
              <Copy size={16} />
            </button>
          </div>
          <p className="mt-5 text-[13px] text-mute">We start as soon as the payment has enough confirmations.</p>
        </Card>
      </div>
      <Btn variant="link" className="mt-6" onClick={onCancel}>
        Cancel and edit the posts
      </Btn>
    </div>
  );
}

function Results({ rows, failed, handle, onAdd, toast }: { rows: Receipt[]; failed: Failed[]; handle: string; onAdd: () => void; toast: ReturnType<typeof useToast> }) {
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
      {failed.length > 0 && (
        <div className="mb-8 rounded-[22px] bg-[#2d2410]/70 p-5">
          <p className="flex items-center gap-2 text-[16px] font-semibold text-white">
            <CircleAlert size={18} className="text-warn" />
            {rows.length} of {rows.length + failed.length} posts checked
          </p>
          <p className="mt-1 text-[13px] text-mute">{failed.length === 1 ? "One post" : `${failed.length} posts`} could not be read. You were not charged for {failed.length === 1 ? "it" : "them"}.</p>
          {failed.map((f) => (
            <div key={f.link} className="mt-4 flex items-center justify-between gap-3 rounded-2xl bg-surface/70 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-[14px] font-semibold text-white">{f.link}</p>
                <p className="text-[12px] text-mute">{f.reason} {PRICE} ZEC goes back to you.</p>
              </div>
              <Btn size="sm" variant="secondary" href="/check">
                Use screenshot
              </Btn>
            </div>
          ))}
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
              <Link href={receiptHref(r)} className="grid grid-cols-[1fr_auto] items-center gap-3 rounded-2xl px-4 py-3.5 transition-colors hover:bg-white/[0.04] md:grid-cols-[2fr_0.8fr_0.8fr_0.8fr_1fr]">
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

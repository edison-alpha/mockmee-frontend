"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { saveProof } from "@/lib/app/proof";
import { ArrowLeft, ArrowUpRight, ChartLine, Check, Clipboard, Download, Globe, Image as ImageIcon, Info, Lock, ShieldCheck, Share2, TrendingDown, Type } from "lucide-react";
import { AssetMention, PostText } from "./token-mention";
import { usd } from "@/lib/app/format";
import { api, ApiError } from "@/lib/app/api";
import { actions, useApp } from "@/lib/app/store";
import { useApi } from "@/lib/app/use-api";
import { hashShort, mult, postedLong } from "@/lib/app/format";
import { headline, hundred, inShort, receiptHref, shareLink, shareText } from "@/lib/app/story";
import type { Receipt } from "@/lib/app/types";
import { cn } from "@/lib/utils";
import { CallerAvatar, CoinMark } from "./bits";
import { ChartLegend, MiniChart } from "./chart";
import { EvidenceChart } from "./evidence-chart";
import { NotFound, PrivateReceipt } from "./states";
import { Btn, Card, Chip, Modal, Row, useToast } from "./ui";

/** The receipt in the URL: from this device if it is yours, otherwise from the backend. `gate` is what to show instead while there is none. */
export function useReceipt() {
  const params = useParams<{ id: string }>();
  const mine = useApp((s) => s.receipts);
  const hydrated = useApp((s) => s.hydrated);
  const m = /^(\d+)(?:-([A-Za-z0-9]+))?$/.exec(params.id ?? "");
  const seq = m ? Number(m[1]) : NaN;
  const key = m?.[2];
  const local = mine.find((r) => r.id === seq);
  const accessKey = local?.accessKey ?? key;
  const remote = useApi(hydrated && m ? `receipt:${seq}:${accessKey ?? ""}` : null, () => api.receipt(seq, accessKey));
  const receipt = remote.data ? { ...remote.data, accessKey, ownerToken: local?.ownerToken } : local;
  const { reload } = remote;
  useEffect(() => {
    if (!receipt?.pendingNotary) return;
    const timer = setInterval(reload, 30000);
    return () => clearInterval(timer);
  }, [receipt?.pendingNotary, reload]);
  const gate = receipt || !hydrated || remote.loading ? null : remote.error?.code === "receipt_private" || remote.error?.status === 403 ? <PrivateReceipt /> : <NotFound />;
  return { receipt, gate, isMine: !!local };
}

function save(name: string, body: string, type: string) {
  const url = URL.createObjectURL(new Blob([body], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function ReceiptView() {
  const { receipt: r, gate, isMine } = useReceipt();
  const toast = useToast();
  const [share, setShare] = useState(false);
  if (!r) return gate;

  const meme = r.coin.kind === "meme";
  const verdictTone = r.verdict === "called" ? "text-up" : "text-down";

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href={isMine ? "/receipts" : "/explore"} className="inline-flex items-center gap-2 text-[14px] text-mute transition-colors hover:text-ink phone:hidden">
          <ArrowLeft size={16} />
          {isMine ? "My receipts" : "Explore"}
        </Link>
        <div className="flex flex-wrap gap-2">
          <Btn size="sm" variant="secondary" href={`/verify?id=${r.id}`} icon={<ShieldCheck size={15} />}>
            Verify
          </Btn>
          <Btn size="sm" variant="secondary" onClick={async () => {
            try { saveProof(await api.proof(r.id, r.accessKey)); }
            catch { toast({ text: "Could not download the signed proof. Please retry." }); }
          }}>Signed proof</Btn>
          <Btn
            size="sm"
            variant="secondary"
            icon={<Download size={15} />}
            onClick={() => {
              const { ownerToken: _owner, ...shareable } = r;
              save(`mockme-receipt-${r.id}.json`, JSON.stringify({ app: "mockme", version: 1, receipts: [shareable] }, null, 2), "application/json");
              toast({ text: "Receipt saved to your downloads" });
            }}
          >
            Download
          </Btn>
          {isMine && !r.published && !r.evidence && (
            <Btn
              size="sm"
              variant="secondary"
              icon={<Globe size={15} />}
              onClick={async () => {
                try {
                  await api.publish(r.id, r.ownerToken ?? "");
                  actions.markPublished(r.id);
                  toast({ text: "Now on Explore. This cannot be undone." });
                } catch (e) {
                  toast({ text: e instanceof ApiError ? e.message : "Could not publish this receipt" });
                }
              }}
            >
              Publish
            </Btn>
          )}
          <Btn size="sm" icon={<Share2 size={15} />} onClick={async () => {
            if (!r.evidence) return setShare(true);
            try {
              await navigator.clipboard.writeText(shareLink(r));
              toast({ text: "Private link copied. Anyone with this link can read the post." });
            } catch { toast({ text: "Copy the private link from your address bar." }); }
          }}>
            {r.evidence ? "Copy private link" : "Share"}
          </Btn>
        </div>
      </div>

      {r.evidence ? <EvidenceReceipt r={r} post={r.evidence} /> : <>
      <div className="mt-6 grid items-start gap-5 lg:grid-cols-[1.7fr_1fr]">
        <Card className="p-6 sm:p-7">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <CallerAvatar name={r.caller} size={40} className="!rounded-full" />
              <div className="min-w-0">
                <p className="truncate text-[15px] font-semibold text-white">@{r.caller}</p>
                <p className="text-[12px] text-mute">{postedLong(r.postedAt)}</p>
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
              {isMine && (r.published ? <Chip icon={<Globe size={12} />}>Public</Chip> : <Chip icon={<Lock size={12} />}>Private</Chip>)}
              {r.tx ? <Chip tone="ok" icon={<ShieldCheck size={12} />}>Notarized</Chip> : r.pendingNotary ? <Chip tone="warn">Awaiting on-chain anchoring</Chip> : null}
            </div>
          </div>

          <p className="mt-6 break-words font-display text-[clamp(1.7rem,3vw,2.5rem)] font-bold leading-[1.15] tracking-[-0.025em] text-white">“<PostText text={r.text} coin={r.coin} />”</p>

          <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className={cn("font-display text-[clamp(3.5rem,7vw,5.5rem)] font-bold leading-none tracking-[-0.045em]", "text-white")}>{mult(r.result)}</span>
            <div>
              <Chip tone={r.verdict === "called" ? "ok" : "bad"} icon={r.verdict === "called" ? <Check size={12} /> : <TrendingDown size={12} />}>
                {headline(r)}
              </Chip>
              <p className={cn("mt-2 text-[13px]", "text-mute")}>{hundred(r)}</p>
            </div>
          </div>

          <MiniChart receipt={r} className="mt-6" />
          <div className="mt-4">
            <ChartLegend receipt={r} />
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-surface-2 p-4">
            <p className="flex min-w-0 flex-1 gap-3 text-[14px] leading-relaxed text-ink-2">
              <Info size={16} className="mt-0.5 shrink-0 text-dim" />
              <span>
                <b className="font-semibold text-white">In short:</b> {inShort(r)}
              </span>
            </p>
            <Btn size="sm" variant="secondary" href={receiptHref(r) + "/chart"} icon={<ChartLine size={15} />}>
              See full chart
            </Btn>
          </div>
        </Card>

        <div className="grid gap-5">
          <Card className="px-6 py-3">
            <div className="divide-y divide-white/[0.05]">
              {meme ? (
                <>
                  <Row label="Meme coin">
                    <span className="inline-flex items-center gap-2">
                      <CoinMark symbol={r.coin.symbol} kind="meme" size={18} />${r.coin.symbol} · {r.coin.pair}
                    </span>
                  </Row>
                  <Row label="Where it trades">{r.coin.venue}</Row>
                  <Row label="Contract" mono>
                    {r.coin.contract}
                  </Row>
                </>
              ) : (
                <Row label="Asset">
                  <AssetMention coin={r.coin} /> · {r.coin.pair}
                </Row>
              )}
              {r.coin.contract && !meme && <Row label="Contract" mono>{r.coin.contract}</Row>}
              <Row label="Price source">{r.coin.venue || "CoinGecko"}</Row>
              <Row label="Direction">{r.direction === "long" ? "Long" : "Short"}</Row>
              <Row label="Target">{meme ? `${r.targetLabel.replace(" from the call", "")} by ${new Date(r.deadline).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })}` : `${r.targetLabel} by ${new Date(r.deadline).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })}`}</Row>
              <Row label="Lowest after call">{meme ? `${r.low.toFixed(6)} ZEC` : usd(r.low)}</Row>
              <Row label="Deadline result">
                <span className={verdictTone}>{r.verdict === "called" ? (r.hitAt ? `Target reached ${new Date(r.hitAt).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })}` : "Target reached") : "Target not reached"}</span>
              </Row>
            </div>
          </Card>

          <Card className="p-6">
            <p className="flex items-center gap-2.5 text-[15px] font-semibold text-white">
              <ShieldCheck size={17} className="text-up" />
              {r.tx ? "Notarized on Zcash" : "Receipt ledger"}
            </p>
            <div className="mt-2 divide-y divide-white/[0.04] text-[13px]">
              <Row label="Ledger entry" mono>
                #{r.id}
              </Row>
              <Row label="Receipt hash" mono>
                {hashShort(r.hash)}
              </Row>
              <Row label="Previous hash" mono>
                {hashShort(r.prevHash)}
              </Row>
              <Row label="Transaction" mono>
                {r.tx ? <span title={r.tx}>{hashShort(r.tx)} · #{r.block}</span> : "No confirmed memo"}
              </Row>
            </div>
            <Link href={`/ledger?entry=${r.id}`} className="mt-3 inline-flex items-center gap-1.5 text-[13px] text-ink-2 transition-colors hover:text-white">
              View on ledger <ArrowUpRight size={14} />
            </Link>
          </Card>

        </div>
      </div>

      <p className="mt-6 text-[12px] text-dim">Prices from {r.coin.venue || "CoinGecko"}. Results use recorded samples and may miss moves between them.</p>
      <ShareModal r={r} open={share} onClose={() => setShare(false)} />
      </>}
    </div>
  );
}

function EvidenceReceipt({ r, post }: { r: Receipt; post: NonNullable<Receipt["evidence"]> }) {
  return <div className="mt-6 grid items-start gap-5 lg:grid-cols-[1.7fr_1fr]">
    <Card className="min-w-0 p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="font-display text-xl font-bold text-white">Evidence receipt #{r.id}</h1>
        <Chip icon={<Lock size={12} />}>Private</Chip>
      </div>
      <div className="mt-6 flex items-center gap-3">
        <CallerAvatar name={post.caller} size={40} />
        <div><p className="font-semibold text-white">@{post.caller}</p>
          <p className="text-xs text-mute">{postedLong(post.posted_at)}</p></div>
      </div>
      <blockquote className="my-6 whitespace-pre-wrap break-words text-xl leading-relaxed text-ink">
        <PostText text={post.text} />
      </blockquote>
      <EvidenceChart r={r} />
      <Row label="Source">{post.post_url ? <a href={post.post_url} className="text-teal" target="_blank" rel="noreferrer">X post ↗</a> : "User-provided text"}</Row>
      <Row label="Recorded">{postedLong(post.observed_at)}</Row>
      <p className="mt-4 text-sm text-mute">This receipt preserves the post and its source. It has no prediction score. Anyone with your private link can read it.</p>
    </Card>
    <Card className="min-w-0 p-6">
      <h2 className="flex items-center gap-2 font-semibold text-white"><ShieldCheck size={17} className="text-up" />Receipt ledger</h2>
      <p className="mt-4 text-xs text-mute">SHA-256</p>
      <p className="mt-1 break-all font-mono text-xs">{r.hash}</p>
      <Row label="Zcash memo">{r.tx ? "Block " + r.block : "Pending"}</Row>
      {r.tx && <p className="break-all font-mono text-xs text-mute">{r.tx}</p>}
      <p className="mt-4 text-sm text-mute">The public testnet output follows the shielded memo. Check the ledger for confirmation.</p>
      <Btn className="mt-5" variant="secondary" href={`/ledger?entry=${r.id}`}>View on ledger</Btn>
    </Card>
  </div>;
}

function ShareModal({ r, open, onClose }: { r: Receipt; open: boolean; onClose: () => void }) {
  const toast = useToast();
  const link = open ? shareLink(r) : "";
  const copy = async (text: string, msg: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast({ text: msg });
    } catch {
      toast({ text: "Could not copy to clipboard" });
    }
  };
  const svg = () =>
    `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630"><rect width="1200" height="630" fill="#0a0a0a"/><text x="80" y="130" fill="#a6a6a6" font-family="sans-serif" font-size="30">@${r.caller} called $${r.coin.symbol} to ${r.targetLabel}</text><text x="80" y="340" fill="#fff" font-family="sans-serif" font-weight="700" font-size="190">${r.result.toFixed(2)}x</text><text x="80" y="420" fill="${r.verdict === "called" ? "#3dd68c" : "#ff5f5f"}" font-family="sans-serif" font-size="40">${r.verdict === "called" ? "Called it" : "Missed"}</text><text x="80" y="560" fill="#6e6e6e" font-family="sans-serif" font-size="28">mockme · Ledger #${r.id} · ${link}</text></svg>`;
  return (
    <Modal open={open} onClose={onClose} title="Share this receipt">
      <div className="mt-5 rounded-2xl bg-surface-2 p-4">
        <Chip tone="ok" icon={<ShieldCheck size={12} />}>
          {r.tx ? "Notarized" : "Signed receipt"}
        </Chip>
        <p className="mt-3 text-[13px] text-mute">
          @{r.caller} called ${r.coin.symbol} to {r.targetLabel}
        </p>
        <p className="mt-1 font-display text-[44px] font-bold leading-none tracking-[-0.04em] text-white">{mult(r.result)}</p>
        <p className="mt-3 text-[12px] text-dim">Ledger #{r.id}</p>
      </div>
      <div className="mt-4 flex items-center gap-2 rounded-[14px] bg-surface-2 py-1.5 pl-4 pr-1.5">
        <code className="min-w-0 flex-1 truncate font-mono text-[13px] text-ink">{link}</code>
        <Btn size="sm" variant="secondary" onClick={() => copy(link, "Link copied")}>
          Copy
        </Btn>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        <Btn variant="secondary" size="sm" icon={<ImageIcon size={14} />} onClick={() => (save(`mockme-receipt-${r.id}.svg`, svg(), "image/svg+xml"), toast({ text: "Image saved" }))}>
          Image
        </Btn>
        <Btn variant="secondary" size="sm" icon={<Type size={14} />} onClick={() => copy(shareText(r), "Text copied")}>
          Text
        </Btn>
        <Btn variant="secondary" size="sm" icon={<Clipboard size={14} />} onClick={() => window.open(`https://x.com/intent/post?text=${encodeURIComponent(`${shareText(r)} ${link}`)}`, "_blank", "noopener")}>
          Post to X
        </Btn>
      </div>
      <p className="mt-4 text-[12px] leading-relaxed text-dim">Anyone with the link can open this receipt.</p>
    </Modal>
  );
}

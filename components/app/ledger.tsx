"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, ChartColumn, Copy, Eye, ShieldCheck } from "lucide-react";
import { api } from "@/lib/app/api";
import { dayTime, hashShort, middle } from "@/lib/app/format";
import { useApi } from "@/lib/app/use-api";
import { cn } from "@/lib/utils";
import { Btn, Card, Chip, IconBtn, PageTitle, useToast } from "./ui";

const PAGE = 5;

export function Ledger({ entry }: { entry?: number }) {
  const toast = useToast();
  const head = useApi("ledger-head", api.ledgerHead);
  const headSeq = head.data?.headSeq ?? 0;
  const [page, setPage] = useState(0);
  useEffect(() => {
    if (entry && headSeq && entry <= headSeq) setPage(Math.floor((headSeq - entry) / PAGE));
  }, [entry, headSeq]);
  const pages = Math.ceil(headSeq / PAGE);
  const list = useApi(headSeq ? `ledger:${headSeq}:${page}` : null, () => api.ledger(headSeq - page * PAGE, PAGE));
  const rows = list.data ?? [];
  const key = head.data?.viewingKey ?? "";

  if (head.error) {
    return (
      <div>
        <PageTitle title="Public notary ledger" sub="Every receipt hash, in order. Each entry points to the one before it." />
        <p className="py-16 text-center text-[15px] text-mute">{head.error.unavailable || head.error.notFound ? "The ledger is not available yet." : head.error.message}</p>
      </div>
    );
  }

  return (
    <div>
      <PageTitle
        title="Public notary ledger"
        sub="Every receipt hash, in order. Each entry points to the one before it."
        action={
          <div className="flex flex-wrap items-center gap-3">
            {head.data && (
              <Chip tone={head.data.chainIntact ? "ok" : "bad"} icon={<ShieldCheck size={12} />}>
                {head.data.chainIntact ? "Chain intact" : "Chain broken"} · {head.data.entries.toLocaleString("en-US")} entries
              </Chip>
            )}
            <Btn size="sm" variant="secondary" href="/ledger/stats" icon={<ChartColumn size={15} />}>
              Stats
            </Btn>
          </div>
        }
      />

      {key ? <div className="mt-7 flex items-center gap-3 rounded-2xl bg-surface px-5 py-3">
        <Eye size={16} className="shrink-0 text-mute" />
        <span className="hidden text-[13px] text-mute sm:inline">Public viewing key</span>
        <code className="min-w-0 flex-1 truncate font-mono text-[13px] text-ink">{key ? middle(key, 22, 10) : "…"}</code>
        <IconBtn
          label="Copy viewing key"
          onClick={async () => {
            if (!key) return;
            try {
              await navigator.clipboard.writeText(key);
            } catch {}
            toast({ text: "Viewing key copied" });
          }}
        >
          <Copy size={15} />
        </IconBtn>
      </div> : <p className="mt-5 text-sm text-mute">The wallet checks shielded memos. You can check public outputs independently with the <a download href="/verify-zcash.mjs" className="text-teal underline">Node.js verifier</a>.</p>}

      <Card className="mt-5 p-2">
        <div className="hidden grid-cols-[0.7fr_1.2fr_1.2fr_1.3fr_auto] gap-4 px-5 py-3.5 text-[12px] text-dim md:grid">
          <span>Entry</span>
          <span>Receipt hash</span>
          <span>Previous hash</span>
          <span>Written</span>
          <span className="w-16" />
        </div>
        <ul>
          {rows.map((e) => (
            <li key={e.id} className={cn("grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 rounded-2xl px-5 py-4 md:grid-cols-[0.7fr_1.2fr_1.2fr_1.3fr_auto]", entry === e.id && "bg-white/[0.06]")}>
              <span className="font-mono text-[13px] font-semibold text-white">#{e.id}
                {e.tx && e.block > 0 && <span className="block text-xs text-up">Block {e.block}</span>}</span>
              <span className="hidden font-mono text-[13px] text-ink-2 md:block">{hashShort(e.hash)}</span>
              <span className="hidden font-mono text-[13px] text-mute md:block">{hashShort(e.prevHash)}</span>
              <span className="hidden text-[13px] text-mute md:block">{dayTime(e.writtenAt)}</span>
              <Link href={`/verify?id=${e.id}`} className="inline-flex w-16 items-center justify-end gap-1.5 text-[13px] text-ink-2 transition-colors hover:text-white">
                Verify <ArrowRight size={14} />
              </Link>
              <span className="col-span-2 font-mono text-[11px] text-dim md:hidden">
                {hashShort(e.hash)} · {dayTime(e.writtenAt)}
              </span>
              {e.tx && <details className="col-span-full min-w-0 text-xs text-mute"><summary className="cursor-pointer py-2">
                {e.publicTx ? <span className="text-up">Public output · Block {e.publicBlock}</span> : e.publicAddress ? "Awaiting public output" : "Transaction and memo"}
              </summary>
                {e.publicTx && <>
                  <p className="break-all font-mono">Public TX · {e.publicTx}</p>
                  <p className="mt-1 break-all font-mono">Address · {e.publicAddress}</p>
                  <p className="mt-3">Run with Node.js 22 or newer to match this hash and transaction on testnet.</p>
                  <code className="my-2 block select-all break-all rounded-lg bg-black/30 p-3 text-ink">node verify-zcash.mjs {e.id} {e.hash} {e.publicTx}</code>
                </>}
                <p className="mt-3">Shielded memo</p>
                <p className="mt-2 break-all font-mono">TX · {e.tx}</p><p className="mt-1 break-all font-mono">mockmee:v1:{e.id}:{e.hash}</p>
              </details>}
            </li>
          ))}
        </ul>
        {rows.length === 0 && <p className="py-12 text-center text-[14px] text-mute">{head.loading || list.loading ? "Loading entries…" : list.error ? list.error.message : "No entries yet."}</p>}
      </Card>

      <div className="mt-5 flex items-center justify-between">
        <p className="text-[13px] text-mute">
          Showing {rows.length} of {headSeq.toLocaleString("en-US")}
        </p>
        <div className="flex gap-2">
          <IconBtn label="Newer entries" disabled={page === 0} onClick={() => setPage((p) => Math.max(0, p - 1))} className="disabled:opacity-40">
            <ArrowLeft size={16} />
          </IconBtn>
          <IconBtn label="Older entries" disabled={page >= pages - 1} onClick={() => setPage((p) => Math.min(pages - 1, p + 1))} className="disabled:opacity-40">
            <ArrowRight size={16} />
          </IconBtn>
        </div>
      </div>
    </div>
  );
}

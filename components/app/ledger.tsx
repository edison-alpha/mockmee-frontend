"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, ChartColumn, Copy, Eye, ShieldCheck } from "lucide-react";
import { LEDGER_HEAD, LEDGER_VIEWING_KEY, ledgerEntry } from "@/lib/app/data";
import { dayTime, hashShort, middle } from "@/lib/app/format";
import { cn } from "@/lib/utils";
import { Btn, Card, Chip, IconBtn, PageTitle, useToast } from "./ui";

const PAGE = 5;

export function Ledger({ entry }: { entry?: number }) {
  const toast = useToast();
  const [page, setPage] = useState(() => (entry && entry <= LEDGER_HEAD ? Math.floor((LEDGER_HEAD - entry) / PAGE) : 0));
  useEffect(() => {
    if (entry && entry <= LEDGER_HEAD) setPage(Math.floor((LEDGER_HEAD - entry) / PAGE));
  }, [entry]);
  const pages = Math.ceil(LEDGER_HEAD / PAGE);
  const rows = Array.from({ length: PAGE }, (_, i) => ledgerEntry(LEDGER_HEAD - page * PAGE - i)).filter((e) => e.id >= 1);

  return (
    <div>
      <PageTitle
        title="Public notary ledger"
        sub="Every receipt hash, in order. Each entry points to the one before it."
        action={
          <div className="flex flex-wrap items-center gap-3">
            <Chip tone="ok" icon={<ShieldCheck size={12} />}>
              Chain intact · {LEDGER_HEAD.toLocaleString("en-US")} entries
            </Chip>
            <Btn size="sm" variant="secondary" href="/ledger/stats" icon={<ChartColumn size={15} />}>
              Stats
            </Btn>
          </div>
        }
      />

      <div className="mt-7 flex items-center gap-3 rounded-2xl bg-surface px-5 py-3">
        <Eye size={16} className="shrink-0 text-mute" />
        <span className="hidden text-[13px] text-mute sm:inline">Public viewing key</span>
        <code className="min-w-0 flex-1 truncate font-mono text-[13px] text-ink">{middle(LEDGER_VIEWING_KEY, 22, 10)}</code>
        <IconBtn
          label="Copy viewing key"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(LEDGER_VIEWING_KEY);
            } catch {}
            toast({ text: "Viewing key copied" });
          }}
        >
          <Copy size={15} />
        </IconBtn>
      </div>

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
              <span className="font-mono text-[13px] font-semibold text-white">#{e.id}</span>
              <span className="hidden font-mono text-[13px] text-ink-2 md:block">{hashShort(e.hash)}</span>
              <span className="hidden font-mono text-[13px] text-mute md:block">{hashShort(e.prevHash)}</span>
              <span className="hidden text-[13px] text-mute md:block">{dayTime(e.writtenAt)}</span>
              <Link href={`/verify?id=${e.id}`} className="inline-flex w-16 items-center justify-end gap-1.5 text-[13px] text-ink-2 transition-colors hover:text-white">
                Verify <ArrowRight size={14} />
              </Link>
              <span className="col-span-2 font-mono text-[11px] text-dim md:hidden">
                {hashShort(e.hash)} · {dayTime(e.writtenAt)}
              </span>
            </li>
          ))}
        </ul>
      </Card>

      <div className="mt-5 flex items-center justify-between">
        <p className="text-[13px] text-mute">
          Showing {rows.length} of {LEDGER_HEAD.toLocaleString("en-US")}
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

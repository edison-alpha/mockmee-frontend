"use client";

import Link from "next/link";
import { useState } from "react";
import { Download, Plus, Receipt as ReceiptIcon } from "lucide-react";
import { dayShort, mult } from "@/lib/app/format";
import { sparkFor } from "@/lib/app/api";
import { receiptHref } from "@/lib/app/story";
import { useApp } from "@/lib/app/store";
import { cn } from "@/lib/utils";
import { CallerAvatar } from "./bits";
import { Spark } from "./chart";
import { VerdictChip } from "./receipt-card";
import { Btn, EmptyState, PageTitle, Segmented, useToast } from "./ui";

export function exportReceipts(list: unknown[]) {
  const url = URL.createObjectURL(new Blob([JSON.stringify({ app: "mockme", version: 1, receipts: list }, null, 2)], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "mockme-receipts.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function MyReceipts() {
  const list = useApp((s) => s.receipts);
  const toast = useToast();
  const [filter, setFilter] = useState<"all" | "called" | "missed">("all");
  const rows = list.filter((r) => (filter === "all" ? true : r.verdict === filter));

  if (list.length === 0) {
    return (
      <EmptyState
        icon={<ReceiptIcon size={26} />}
        title="No receipts on this device yet"
        body="Receipts you make here are saved in this browser. Start a check, or bring back ones you saved earlier."
        action={
          <>
            <Btn href="/check" icon={<Plus size={16} />}>
              Start a check
            </Btn>
            <Btn href="/restore" variant="secondary">
              Bring back receipts
            </Btn>
          </>
        }
      />
    );
  }

  return (
    <div>
      <PageTitle
        title="My receipts"
        sub="Saved only in this browser. Export them to keep a copy or open them on another device."
        action={
          <Btn
            variant="secondary"
            icon={<Download size={16} />}
            onClick={() => {
              exportReceipts(list);
              toast({ text: `${list.length} receipts exported` });
            }}
          >
            Export
          </Btn>
        }
      />
      <div className="mt-7">
        <Segmented
          label="Filter receipts"
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: "All" },
            { value: "called", label: "Called it" },
            { value: "missed", label: "Missed" },
          ]}
        />
      </div>
      {rows.length === 0 ? (
        <p className="py-16 text-center text-[15px] text-mute">Nothing here yet. Try another filter.</p>
      ) : (
        <ul className="mt-4">
          {rows.map((r) => (
            <li key={r.id}>
              <Link href={receiptHref(r)} className="grid grid-cols-[1fr_auto] items-center gap-x-4 rounded-2xl px-4 py-3.5 transition-colors hover:bg-surface md:grid-cols-[2.2fr_1.3fr_0.7fr_0.9fr]">
                <span className="flex min-w-0 items-center gap-3.5">
                  <CallerAvatar name={r.caller} size={44} />
                  <span className="min-w-0">
                    <span className="block truncate text-[15px] font-semibold text-white">@{r.caller}</span>
                    <span className="block truncate text-[13px] text-mute">
                      {r.evidence ? "Evidence #" + r.id : "$" + r.coin.symbol + (r.direction === "short" ? " " : " to ")}
                      {r.targetLabel} · {dayShort(r.postedAt)} · {r.published ? "Public" : "Private"}
                    </span>
                  </span>
                </span>
                {sparkFor(r) ? <Spark className="hidden md:block" values={sparkFor(r)!} up={r.result >= 1} /> : <span className="hidden md:block" />}
                {r.evidence ? <span className="text-sm text-mute">Signed</span> : <span className={cn("text-right text-[20px] font-bold md:text-left", r.verdict === "called" ? "text-up" : "text-down")}>{mult(r.result)}</span>}
                <span className="hidden md:block">
                  <VerdictChip verdict={r.verdict} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, CircleAlert, CircleCheck, FileText, Hash, Upload, Wallet } from "lucide-react";
import { SEED_RECEIPTS, ledgerEntry } from "@/lib/app/data";
import { dayShort, mult } from "@/lib/app/format";
import { actions } from "@/lib/app/store";
import type { Receipt } from "@/lib/app/types";
import { cn } from "@/lib/utils";
import { CallerAvatar } from "./bits";
import { VerdictChip } from "./receipt-card";
import { Btn, Card, Chip, Field, PageTitle, TextArea } from "./ui";

type Problem = { kind: "file" | "id" | "memo"; title: string; body: string; tampered?: boolean };

export function RestoreFlow() {
  const [result, setResult] = useState<{ ok: Receipt[] } | { problem: Problem } | null>(null);
  const [id, setId] = useState("");
  const [memo, setMemo] = useState("");
  const [drag, setDrag] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const fail = (p: Problem) => setResult({ problem: p });
  const done = (list: Receipt[]) => {
    actions.addReceipts(list);
    setResult({ ok: list });
  };

  async function readFile(file: File | undefined) {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".json")) return fail({ kind: "file", title: "This is not a mockme file", body: `${file.name}. We expected the .json file you saved from Settings.` });
    try {
      const data = JSON.parse(await file.text()) as { app?: string; receipts?: Receipt[] };
      if (data.app !== "mockme" || !Array.isArray(data.receipts)) throw new Error("shape");
      const bad = data.receipts.find((r) => !r || typeof r.id !== "number" || ledgerEntry(r.id).hash !== r.hash);
      if (bad) return fail({ kind: "file", title: "This receipt was changed", body: `The hash does not match ledger entry #${bad.id}.`, tampered: true });
      done(data.receipts);
    } catch {
      fail({ kind: "file", title: "This is not a mockme file", body: `${file.name}. We expected the .json file you saved from Settings.` });
    }
  }

  function findId() {
    const n = Number(id.replace(/[^0-9]/g, ""));
    const hit = n ? SEED_RECEIPTS.find((r) => r.id === n) : undefined;
    if (!hit) return fail({ kind: "id", title: "Receipt ID not found", body: `There is no ledger entry #${n || id.trim() || "…"} yet.` });
    done([hit]);
  }

  function readMemo() {
    if (/tamper|changed/i.test(memo)) return fail({ kind: "memo", title: "This receipt was changed", body: "The hash does not match ledger entry #4127.", tampered: true });
    const ids = [...new Set((memo.match(/\d{4}/g) ?? []).map(Number))];
    const found = ids.map((n) => SEED_RECEIPTS.find((r) => r.id === n)).filter(Boolean) as Receipt[];
    if (!found.length) return fail({ kind: "memo", title: "We could not read that memo", body: "A mockme memo starts with “mockme:” and lists ledger numbers, like mockme:4127." });
    done(found);
  }

  if (result && "ok" in result) {
    return (
      <div className="mx-auto max-w-[640px]">
        <BackLink />
        <div className="mt-6 flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-full bg-[#0f2a1c] text-up">
            <CircleCheck size={22} />
          </span>
        </div>
        <h1 className="mt-4 font-display text-[40px] font-bold leading-tight tracking-[-0.03em] text-white">
          {result.ok.length} receipt{result.ok.length === 1 ? " is" : "s are"} back
        </h1>
        <p className="mt-3 text-[15px] text-mute">{result.ok.length === 1 ? "It matches" : `All ${result.ok.length} match`} the public ledger. They are saved on this device now.</p>
        <Card className="mt-7 divide-y divide-white/[0.05] px-2">
          {result.ok.map((r) => (
            <Link key={r.id} href={`/receipts/${r.id}`} className="flex items-center gap-3 rounded-xl px-3 py-3.5 transition-colors hover:bg-white/[0.04]">
              <CallerAvatar name={r.caller} size={38} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-semibold text-white">@{r.caller}</span>
                <span className="block truncate text-[12px] text-mute">
                  ${r.coin.symbol} {r.direction === "short" ? "" : "to "}
                  {r.targetLabel} · {dayShort(r.postedAt)}
                </span>
              </span>
              <VerdictChip verdict={r.verdict} className="hidden sm:inline-flex" />
              <span className={cn("w-14 text-right text-[15px] font-semibold", r.verdict === "called" ? "text-up" : "text-down")}>{mult(r.result)}</span>
            </Link>
          ))}
        </Card>
        <div className="mt-7 flex flex-wrap gap-3">
          <Btn href="/receipts" iconRight={<ArrowRight size={16} />}>
            Open my receipts
          </Btn>
          <Btn href="/check" variant="secondary">
            Start a check
          </Btn>
        </div>
      </div>
    );
  }

  if (result && "problem" in result) {
    const p = result.problem;
    return (
      <div className="mx-auto max-w-[640px]">
        <BackLink />
        <span className="mt-6 grid size-10 place-items-center rounded-full bg-[#2e1313] text-down">
          <CircleAlert size={22} />
        </span>
        <h1 className="mt-4 font-display text-[40px] font-bold leading-tight tracking-[-0.03em] text-white">We could not bring that back</h1>
        <p className="mt-3 text-[15px] text-mute">Nothing was saved. Here is what went wrong.</p>
        <Card className="mt-7 p-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[17px] font-semibold text-white">{p.title}</p>
              <p className="mt-1.5 text-[14px] text-mute">{p.body}</p>
            </div>
            {p.tampered && <Chip tone="bad">Tampered</Chip>}
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            {p.kind === "file" && !p.tampered ? (
              <Btn
                onClick={() => {
                  setResult(null);
                  setTimeout(() => fileRef.current?.click(), 50);
                }}
                variant="secondary"
              >
                Choose another file
              </Btn>
            ) : (
              <Btn onClick={() => setResult(null)} variant="secondary">
                Try again
              </Btn>
            )}
            {p.tampered && <Btn href="/verify" variant="ghost">Verify a receipt</Btn>}
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[760px]">
      <BackLink />
      <PageTitle className="mt-6" title="Your receipts, no account" sub="Receipts live only in this browser. Pick how you want to bring them back." />
      <div className="mt-8 grid gap-4">
        <Card
          className={cn("p-6 transition-colors", drag && "bg-surface-2 ring-teal/60")}
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            void readFile(e.dataTransfer.files[0]);
          }}
        >
          <div className="flex flex-wrap items-center gap-4">
            <span className="grid size-12 place-items-center rounded-xl bg-surface-3 text-ink">
              <FileText size={20} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[16px] font-semibold text-white">Drop your receipt file</p>
              <p className="mt-0.5 text-[13px] text-mute">mockme-receipts.json, exported from Settings.</p>
            </div>
            <input ref={fileRef} type="file" accept=".json,application/json" className="sr-only" aria-label="Receipt file" onChange={(e) => void readFile(e.target.files?.[0])} />
            <Btn variant="secondary" icon={<Upload size={16} />} onClick={() => fileRef.current?.click()}>
              Choose file
            </Btn>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center gap-4">
            <span className="grid size-12 place-items-center rounded-xl bg-surface-3 text-ink">
              <Hash size={20} />
            </span>
            <div>
              <p className="text-[16px] font-semibold text-white">Paste a receipt ID</p>
              <p className="mt-0.5 text-[13px] text-mute">You can find it on every share card.</p>
            </div>
          </div>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <Field aria-label="Receipt ID" className="flex-1" placeholder="4127-9f3a" value={id} onChange={(e) => setId(e.target.value)} onKeyDown={(e) => e.key === "Enter" && id.trim() && findId()} />
            <Btn size="lg" variant="secondary" disabled={!id.trim()} onClick={findId} className="h-12">
              Find receipt
            </Btn>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center gap-4">
            <span className="grid size-12 place-items-center rounded-xl bg-surface-3 text-ink">
              <Wallet size={20} />
            </span>
            <div>
              <p className="text-[16px] font-semibold text-white">Paste the wallet memo</p>
              <p className="mt-0.5 text-[13px] text-mute">Every receipt also lands in your wallet as a memo.</p>
            </div>
          </div>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-start">
            <TextArea aria-label="Wallet memo" className="flex-1" placeholder="mockme:4127" value={memo} onChange={(e) => setMemo(e.target.value)} />
            <Btn size="lg" variant="secondary" disabled={!memo.trim()} onClick={readMemo} className="h-12">
              Read memo
            </Btn>
          </div>
        </Card>
      </div>
      <p className="mt-6 text-[13px] text-dim">Each receipt is checked against the public ledger before it is saved, so nothing altered gets in.</p>
    </div>
  );
}

function BackLink() {
  return (
    <Link href="/start" className="inline-flex items-center gap-2 text-[14px] text-mute transition-colors hover:text-ink phone:hidden">
      <ArrowLeft size={16} />
      Back
    </Link>
  );
}

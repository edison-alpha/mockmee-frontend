"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Check, CircleAlert, FileText, Hash, Link2, ShieldCheck, ShieldX, Upload } from "lucide-react";
import { LEDGER_HEAD, SEED_RECEIPTS, ledgerEntry } from "@/lib/app/data";
import { dayShort, hashShort, mult } from "@/lib/app/format";
import type { Receipt } from "@/lib/app/types";
import { cn } from "@/lib/utils";
import { Btn, Card, Chip, Field, PageTitle, Segmented } from "./ui";

type Mode = "id" | "file" | "link";
type Outcome =
  | { kind: "ok"; r: Receipt }
  | { kind: "tampered"; r: Receipt; claimedHash: string; claimedResult: number }
  | { kind: "missing"; id: number }
  | { kind: "bad"; message: string };

function lookup(id: number): Receipt | undefined {
  return SEED_RECEIPTS.find((r) => r.id === id);
}

export function Verify({ initialId }: { initialId?: string }) {
  const [mode, setMode] = useState<Mode>("id");
  const [value, setValue] = useState(initialId ?? "");
  const [busy, setBusy] = useState(false);
  const [out, setOut] = useState<Outcome | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function check(kind: Mode, input: string | File) {
    setBusy(true);
    setOut(null);
    await new Promise((r) => setTimeout(r, 700));
    try {
      if (kind === "file" && input instanceof File) {
        const data = JSON.parse(await input.text()) as { receipts?: Receipt[] };
        const r = data.receipts?.[0];
        if (!r || typeof r.id !== "number") throw new Error("shape");
        const real = lookup(r.id) ?? undefined;
        const e = ledgerEntry(r.id);
        if (r.id > LEDGER_HEAD) return setOut({ kind: "missing", id: r.id });
        const ok = r.hash === e.hash && (!real || Math.abs(real.result - r.result) < 0.0001);
        return setOut(ok ? { kind: "ok", r: real ?? r } : { kind: "tampered", r: real ?? r, claimedHash: r.hash === e.hash ? "1b2c" + e.hash.slice(4, 60) + "f00d" : r.hash, claimedResult: r.result });
      }
      const text = String(input);
      const m = kind === "link" ? text.match(/\/r\/(\d+)/) : text.match(/(\d{3,5})/);
      if (!m) return setOut({ kind: "bad", message: kind === "link" ? "This is not a mockme share link. It looks like mockme.app/r/4127-9f3a." : "Enter a ledger number, like 4127." });
      const id = Number(m[1]);
      if (id > LEDGER_HEAD || id < 1) return setOut({ kind: "missing", id });
      const real = lookup(id);
      if (kind === "link" && /tamper|-0000/.test(text)) return setOut({ kind: "tampered", r: real ?? genericReceipt(id), claimedHash: "1b2c" + ledgerEntry(id).hash.slice(4, 60) + "f00d", claimedResult: 3.12 });
      setOut({ kind: "ok", r: real ?? genericReceipt(id) });
    } catch {
      setOut({ kind: "bad", message: "We could not read that file. Use a .json receipt exported from mockme." });
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (initialId) void check("id", initialId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const reset = (m: Mode) => {
    setMode(m);
    setOut(null);
    setValue("");
  };

  return (
    <div className="mx-auto max-w-[760px]">
      <PageTitle title="Verify a receipt" sub="Anyone can check a receipt against the public ledger. No account, no wallet." />
      <Card className="mt-8 p-6 sm:p-7">
        <Segmented
          label="What to verify"
          value={mode}
          onChange={reset}
          options={[
            { value: "id", label: "Receipt ID", icon: <Hash size={14} /> },
            { value: "file", label: "Receipt file", icon: <FileText size={14} /> },
            { value: "link", label: "Share link", icon: <Link2 size={14} /> },
          ]}
        />
        <div className="mt-5">
          {mode === "file" ? (
            <button type="button" onClick={() => fileRef.current?.click()} className="flex h-32 w-full flex-col items-center justify-center gap-2 rounded-2xl bg-surface-2 text-mute ring-1 ring-inset ring-dashed ring-white/15 transition-colors hover:bg-surface-3 hover:text-ink">
              <Upload size={20} />
              <span className="text-[14px] font-medium">Choose a receipt file</span>
              <span className="text-[12px] text-dim">mockme-receipt-4127.json</span>
            </button>
          ) : (
            <div className="flex flex-col gap-3 sm:flex-row">
              <Field
                aria-label={mode === "id" ? "Receipt ID" : "Share link"}
                className="flex-1"
                icon={mode === "id" ? <Hash size={16} /> : <Link2 size={16} />}
                placeholder={mode === "id" ? "4127" : "mockme.app/r/4127-9f3a"}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && value.trim() && void check(mode, value)}
              />
              <Btn size="lg" className="h-12" loading={busy} disabled={!value.trim()} onClick={() => void check(mode, value)}>
                Verify
              </Btn>
            </div>
          )}
          <input ref={fileRef} type="file" accept=".json,application/json" className="sr-only" aria-label="Receipt file" onChange={(e) => e.target.files?.[0] && void check("file", e.target.files[0])} />
        </div>
        <p className="mt-4 text-[13px] text-dim">
          Prefer your own tools?{" "}
          <a href="https://github.com" target="_blank" rel="noreferrer" className="text-ink-2 underline decoration-white/30 underline-offset-4 hover:text-white">
            Run our open verifier
          </a>
          .
        </p>
      </Card>

      {busy && <p className="mt-8 text-center text-[14px] text-mute">Checking the ledger…</p>}
      {out && <Result out={out} />}
    </div>
  );
}

function genericReceipt(id: number): Receipt {
  const e = ledgerEntry(id);
  return { ...SEED_RECEIPTS[0], id, hash: e.hash, prevHash: e.prevHash, tx: e.tx, block: e.block, writtenAt: e.writtenAt };
}

function Result({ out }: { out: Outcome }) {
  if (out.kind === "bad")
    return (
      <Card className="mt-6 flex gap-3 p-5">
        <CircleAlert size={18} className="mt-0.5 shrink-0 text-down" />
        <p className="text-[14px] text-ink-2">{out.message}</p>
      </Card>
    );
  if (out.kind === "missing")
    return (
      <Card className="mt-6 p-6">
        <p className="text-[18px] font-semibold text-white">Receipt ID not found</p>
        <p className="mt-1.5 text-[14px] text-mute">There is no ledger entry #{out.id} yet. The ledger is at #{LEDGER_HEAD}.</p>
      </Card>
    );

  const ok = out.kind === "ok";
  const r = out.r;
  const e = ledgerEntry(r.id);
  return (
    <Card className={cn("mt-6 p-6 sm:p-7", ok ? "ring-up/30" : "ring-down/40")}>
      <div className="flex items-start gap-4">
        <span className={cn("grid size-12 shrink-0 place-items-center rounded-full", ok ? "bg-[#0f2a1c] text-up" : "bg-[#2e1313] text-down")}>{ok ? <ShieldCheck size={24} /> : <ShieldX size={24} />}</span>
        <div>
          <h2 className="font-display text-[26px] font-bold leading-tight tracking-[-0.02em] text-white">{ok ? "This receipt is real and unchanged" : "This receipt was changed"}</h2>
          <p className="mt-1.5 text-[14px] text-mute">
            {ok ? (
              <>
                @{r.caller} · ${r.coin.symbol} · {mult(r.result)} · written {dayShort(e.writtenAt)}
              </>
            ) : out.kind === "tampered" ? (
              <>
                The file says {mult(out.claimedResult)}. The ledger says {mult(r.result)}.
              </>
            ) : null}
          </p>
        </div>
      </div>
      <ul className="mt-6 divide-y divide-white/[0.05] text-[14px]">
        <Check1 ok={ok} label={`Hash ${ok ? "matches" : "does not match"} ledger entry #${r.id}`} value={ok ? hashShort(e.hash) : hashShort(out.kind === "tampered" ? out.claimedHash : e.hash)} />
        {ok ? <Check1 ok label={`Chained to entry #${r.id - 1}`} value={hashShort(e.prevHash)} /> : <Check1 ok label={`Entry #${r.id} exists`} value={hashShort(e.hash)} />}
        <Check1 ok label="Chained to the entry before" value={e.block ? `block ${e.block.toLocaleString("en-US")}` : "testnet write simulated"} />
      </ul>
      <div className="mt-6 flex flex-wrap gap-3">
        <Btn href={`/receipts/${r.id}`}>{ok ? "Open full receipt" : "See the real receipt"}</Btn>
        <Btn variant="secondary" href={`/ledger?entry=${r.id}`}>
          View on ledger
        </Btn>
      </div>
      {!ok && <Chip tone="bad" className="mt-5">Tampered</Chip>}
    </Card>
  );
}

function Check1({ ok, label, value }: { ok: boolean; label: string; value: string }) {
  return (
    <li className="flex items-center justify-between gap-4 py-3.5">
      <span className="flex items-center gap-3 text-ink-2">
        <span className={cn("grid size-5 place-items-center rounded-full", ok ? "bg-up text-[#04140c]" : "bg-down text-[#1a0505]")}>{ok ? <Check size={12} strokeWidth={3.5} /> : <CircleAlert size={12} strokeWidth={3} />}</span>
        {label}
      </span>
      <span className="font-mono text-[13px] text-mute-2">{value}</span>
    </li>
  );
}

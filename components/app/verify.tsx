"use client";

import { useEffect, useRef, useState } from "react";
import { Check, CircleAlert, FileText, Hash, Link2, ShieldCheck, ShieldX, Upload } from "lucide-react";
import { api, ApiError, type VerifyOutcome } from "@/lib/app/api";
import { dayShort, mult } from "@/lib/app/format";
import { receiptHref } from "@/lib/app/story";
import { verifyProof } from "@/lib/app/proof";
import type { SignedRecord } from "@/lib/app/types";
import { cn } from "@/lib/utils";
import { Btn, Card, Chip, Field, PageTitle, Segmented } from "./ui";

type Mode = "id" | "file" | "link";

export function Verify({ initialId }: { initialId?: string }) {
  const [mode, setMode] = useState<Mode>("id");
  const [value, setValue] = useState(initialId ?? "");
  const [busy, setBusy] = useState(false);
  const [out, setOut] = useState<VerifyOutcome | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  /** The backend compares the receipt with the public ledger. We only show what it says. */
  async function check(kind: Mode, input: string | File) {
    setBusy(true);
    setOut(null);
    try {
      if (kind === "file" && input instanceof File) {
        if (input.size > 2097152) return setOut({ outcome: "bad", message: "Choose a file smaller than 2 MB." });
        let data: SignedRecord & { receipts?: unknown[] };
        try {
          data = JSON.parse(await input.text());
        } catch {
          return setOut({ outcome: "bad", message: "We could not read that file. Use a .json receipt exported from mockme." });
        }
        if (data?.body || data?.signature) {
          if (!await verifyProof(data)) return setOut({ outcome: "bad", message: "The file does not match the mockme testnet signature." });
          const evidence = data.body.evidence as { text: string } | undefined;
          return setOut({ outcome: "signed", hash: data.sha256, text: String(evidence?.text ?? data.body.text),
            label: data.body.kind === "mockmee.post.v1" ? "Post record" : (evidence ? "Evidence receipt #" : "Receipt #") + data.body.seq });
        }
        if (data?.receipts?.length !== 1) return setOut({ outcome: "bad", message: "Choose a single receipt or signed proof." });
        const receipt = data.receipts[0];
        if (!receipt) return setOut({ outcome: "bad", message: "We could not read that file. Use a .json receipt exported from mockme." });
        return setOut(await api.verify({ kind: "file", receipt }));
      }
      setOut(await api.verify({ kind: kind === "link" ? "link" : "id", value: String(input).trim() }));
    } catch (e) {
      setOut({ outcome: "bad", message: e instanceof ApiError && e.unavailable ? "Verification is not available yet." : e instanceof ApiError ? e.message : "Something went wrong. Try again." });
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
          Signed files are verified in this browser. Receipt IDs and legacy exports are checked against the ledger.
        </p>
        <details className="mt-4 text-[13px] text-mute">
          <summary className="cursor-pointer text-teal">Verify without the mockme API</summary>
          <p className="mt-3">Save the signed proof from a paid receipt and <a href="/verify-zcash.mjs" download className="text-teal underline">download the verifier</a>. With Node.js 22 or newer, run this command using your file name.</p>
          <code className="my-3 block break-all rounded-lg bg-black/30 p-3 text-ink">node verify-zcash.mjs receipt.json</code>
          <p>The signature is checked locally. Only the derived address goes to testnet.zec.rocks. Set LIGHTWALLETD to another trusted testnet server to cross-check. Free post downloads have no public output.</p>
        </details>
      </Card>

      {busy && <p className="mt-8 text-center text-[14px] text-mute">Checking the ledger…</p>}
      {out && <Result out={out} />}
    </div>
  );
}

function Result({ out }: { out: VerifyOutcome }) {
  if (out.outcome === "signed") return <Card className="mt-6 p-6">
    <h2 className="flex items-center gap-2 font-semibold text-up"><ShieldCheck size={20} />{out.label} · Signature valid</h2>
    <p className="mt-3 whitespace-pre-wrap break-words">{out.text}</p>
    <p className="mt-3 break-all font-mono text-xs text-mute">SHA-256 · {out.hash}</p>
    <p className="mt-3 text-sm text-mute">Verified locally with the mockme testnet key. This checks file integrity only. Use a receipt ID to check the ledger.</p>
  </Card>;
  if (out.outcome === "bad")
    return (
      <Card className="mt-6 flex gap-3 p-5">
        <CircleAlert size={18} className="mt-0.5 shrink-0 text-down" />
        <p className="text-[14px] text-ink-2">{out.message}</p>
      </Card>
    );
  if (out.outcome === "missing")
    return (
      <Card className="mt-6 p-6">
        <p className="text-[18px] font-semibold text-white">Receipt ID not found</p>
        <p className="mt-1.5 text-[14px] text-mute">There is no ledger entry #{out.seq} yet. The ledger is at #{out.headSeq}.</p>
      </Card>
    );

  const ok = out.outcome === "ok";
  const r = out.receipt;
  return (
    <Card className={cn("mt-6 p-6 sm:p-7", ok ? "ring-up/30" : "ring-down/40")}>
      <div className="flex items-start gap-4">
        <span className={cn("grid size-12 shrink-0 place-items-center rounded-full", ok ? "bg-[#0f2a1c] text-up" : "bg-[#2e1313] text-down")}>{ok ? <ShieldCheck size={24} /> : <ShieldX size={24} />}</span>
        <div>
          <h2 className="font-display text-[26px] font-bold leading-tight tracking-[-0.02em] text-white">{ok ? "This receipt is real and unchanged" : "This receipt was changed"}</h2>
          <p className="mt-1.5 text-[14px] text-mute">
            {ok ? (
              r ? (
                <>
                  @{r.caller} · {r.evidence ? "Evidence receipt" : "$" + r.coin.symbol + " · " + mult(r.result)} · written {dayShort(r.writtenAt)}
                </>
              ) : (
                <>Entry #{out.seq} is in the ledger. This receipt is private, so its contents are not shown.</>
              )
            ) : r?.evidence ? (
              <>This file does not match the original evidence receipt.</>
            ) : r ? (
              <>
                The file says {mult((out as Extract<VerifyOutcome, { outcome: "tampered" }>).claimedResult)}. The ledger says {mult(r.result)}.
              </>
            ) : null}
          </p>
        </div>
      </div>
      {out.outcome === "ok" && out.pending && <p className="mt-4 text-sm text-warn">No confirmed Zcash memo for this entry.</p>}
      <ul className="mt-6 divide-y divide-white/[0.05] text-[14px]">
        {out.checks.map((c) => (
          <Check1 key={c.label} ok={c.ok} label={c.label} value={c.value} />
        ))}
      </ul>
      <div className="mt-6 flex flex-wrap gap-3">
        {r && <Btn href={receiptHref(r)}>{ok ? "Open full receipt" : "See the real receipt"}</Btn>}
        <Btn variant="secondary" href={`/ledger?entry=${out.seq}`}>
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

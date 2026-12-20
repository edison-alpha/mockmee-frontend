"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Check, CircleAlert, Clock, Copy, Loader2, Wallet } from "lucide-react";
import { countdown, middle } from "@/lib/app/format";
import { createPayment, usdOf } from "@/lib/app/mock";
import { actions, useApp } from "@/lib/app/store";
import { cn } from "@/lib/utils";
import { QrCode } from "./bits";
import { Btn, Card, Chip, Field, IconBtn, PageTitle, Stepper, useToast } from "./ui";

export const CHECK_STEPS = ["Post", "Confirm", "Pay", "Receipt"];

export function PayFlow() {
  const router = useRouter();
  const toast = useToast();
  const hydrated = useApp((s) => s.hydrated);
  const draft = useApp((s) => s.draft);
  const pay = useApp((s) => s.payment);
  const memoDefault = useApp((s) => s.settings.memoAddress);
  const [now, setNow] = useState(() => Date.now());
  const [memo, setMemo] = useState("");
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => setMemo(memoDefault), [memoDefault]);

  // Nothing to pay for: send the visitor back to the start of the flow.
  useEffect(() => {
    if (hydrated && (!draft || !pay)) router.replace("/check");
  }, [hydrated, draft, pay, router]);

  // A request that runs out of time stops accepting payment.
  useEffect(() => {
    if (pay && (pay.status === "waiting" || pay.status === "underpaid") && now >= pay.expiresAt) actions.patchPayment({ status: "expired" });
  }, [now, pay]);

  // Three confirmations, one block at a time, then on to the receipt.
  useEffect(() => {
    if (pay?.status !== "confirming") return;
    timer.current = setInterval(() => {
      const cur = pay.confirmations + 1;
      if (cur >= 3) {
        if (timer.current) clearInterval(timer.current);
        actions.patchPayment({ confirmations: 3, status: "confirmed" });
        setTimeout(() => router.push("/check/making"), 700);
      } else actions.patchPayment({ confirmations: cur });
    }, 2600);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [pay?.status, pay?.confirmations, router, pay]);

  if (!pay || !draft) {
    return (
      <div className="mx-auto max-w-[920px]">
        <p className="py-24 text-center text-[15px] text-mute">Opening your payment request…</p>
      </div>
    );
  }

  const left = pay.expiresAt - now;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(pay.address);
    } catch {}
    toast({ text: "Address copied" });
  };
  const uri = `zcash:${pay.address}?amount=${pay.amount.toFixed(4)}`;
  const remaining = Math.max(0, +(pay.amount - pay.received).toFixed(4));

  const header = (title: string, sub: string) => (
    <>
      <Stepper steps={CHECK_STEPS} current={pay.status === "confirming" || pay.status === "confirmed" ? 2 : 2} />
      <PageTitle className="mt-6" title={title} sub={sub} />
    </>
  );

  /* ---- expired ---- */
  if (pay.status === "expired") {
    return (
      <div className="mx-auto max-w-[920px]">
        {header("This payment request expired", "No money moved. Start a fresh request to try again.")}
        <Card className="mt-8 max-w-[560px] p-6">
          <div className="flex items-center justify-between">
            <Chip tone="bad" icon={<Clock size={12} />}>
              Expired after 15 minutes
            </Chip>
            <Chip tone="bad">Expired</Chip>
          </div>
          <p className="mt-5 text-[12px] text-mute">Amount</p>
          <p className="mt-1 text-[30px] font-bold text-white">
            {pay.amount.toFixed(4)} <span className="text-[16px] font-semibold text-mute">ZEC</span>
          </p>
          <p className="mt-4 text-[13px] leading-relaxed text-mute">Each request uses a fresh address and a 15 minute window. Sending to an old address will not count.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Btn onClick={() => actions.setPayment(createPayment())}>New payment request</Btn>
            <Btn variant="secondary" href="/check" onClick={() => actions.setPayment(null)}>
              Check another post
            </Btn>
          </div>
        </Card>
      </div>
    );
  }

  /* ---- confirming ---- */
  if (pay.status === "confirming" || pay.status === "confirmed") {
    const c = pay.confirmations;
    return (
      <div className="mx-auto max-w-[920px]">
        {header("Payment received", "We saw your payment. It needs a few confirmations on the Zcash network before we start.")}
        <Card className="mt-8 max-w-[640px] p-6 sm:p-7">
          <div className="flex items-center justify-between gap-3">
            <Chip tone="ok" icon={<Check size={12} />}>
              {pay.received.toFixed(4)} ZEC seen
            </Chip>
            <span className="text-[12px] text-mute">Keep this tab open, or come back later</span>
          </div>
          <p className="mt-6 text-[12px] text-mute">Amount</p>
          <p className="mt-1 text-[36px] font-bold leading-none text-white">
            {pay.received.toFixed(4)} <span className="text-[18px] font-semibold text-mute">ZEC</span>
          </p>
          <div className="mt-6 flex items-center gap-3">
            <Chip tone="warn" icon={<Clock size={12} />}>
              Confirming {Math.min(c + 1, 3)} of 3
            </Chip>
            <div className="flex flex-1 gap-1.5" aria-hidden>
              {[0, 1, 2].map((i) => (
                <span key={i} className={cn("h-1.5 flex-1 rounded-full transition-colors duration-500", i < c ? "bg-teal" : i === c ? "bg-warn/60" : "bg-surface-3")} />
              ))}
            </div>
          </div>
          <p className="mt-4 text-[13px] text-mute">{c >= 3 ? "Confirmed. Starting your receipt." : `About ${3 - c} more block${3 - c === 1 ? "" : "s"}. Zcash makes a block roughly every 75 seconds.`}</p>
          <ul className="mt-6 space-y-3 text-[14px]">
            {["Get prices", "Work out the result", "Notarize on Zcash"].map((t) => (
              <li key={t} className="flex items-center gap-3 text-dim">
                <span className="size-5 rounded-full ring-1 ring-inset ring-white/15" />
                {t}
              </li>
            ))}
          </ul>
        </Card>
      </div>
    );
  }

  /* ---- underpaid ---- */
  if (pay.status === "underpaid") {
    return (
      <div className="mx-auto max-w-[920px]">
        {header("A little more is needed", "We got part of the payment. Send the rest to the same address and we will carry on.")}
        <div className="mt-8 grid gap-5 md:grid-cols-[320px_1fr]">
          <Card className="p-5">
            <div className="mx-auto aspect-square w-full max-w-[240px] overflow-hidden rounded-2xl bg-white p-2">
              <QrCode value={uri} />
            </div>
            <Btn block size="lg" className="mt-4" icon={<Wallet size={16} />} href={uri}>
              Pay the rest in wallet
            </Btn>
          </Card>
          <Card className="p-6">
            <dl className="divide-y divide-white/[0.05] text-[14px]">
              <Line k="Requested" v={`${pay.amount.toFixed(4)} ZEC`} />
              <Line k="Received" v={`${pay.received.toFixed(4)} ZEC`} />
              <Line k="Still to pay" v={`${remaining.toFixed(4)} ZEC`} strong />
              <Line k="Same address" v={middle(pay.address, 10, 10)} mono />
            </dl>
            <div className="mt-4 flex items-center justify-between gap-3">
              <Chip tone="warn" icon={<Clock size={12} />}>
                Expires in {countdown(left)}
              </Chip>
            </div>
            <p className="mt-4 text-[13px] leading-relaxed text-mute">If you stop here, the partial amount goes back to you minus the network fee.</p>
            <DemoWallet>
              <Btn size="sm" variant="secondary" onClick={() => actions.patchPayment({ received: pay.amount, confirmations: 0, status: "confirming" })}>
                Send the rest
              </Btn>
            </DemoWallet>
          </Card>
        </div>
      </div>
    );
  }

  /* ---- waiting ---- */
  return (
    <div className="mx-auto max-w-[980px]">
      {header("Pay to get your receipt", "Testnet demo: this address and payment are simulated, no real ZEC moves. In production, scan with any Zcash wallet that sends shielded payments.")}
      <div className="mt-8 grid items-start gap-5 md:grid-cols-[320px_1fr]">
        <Card className="p-5">
          <div className="mx-auto aspect-square w-full max-w-[260px] overflow-hidden rounded-2xl bg-white p-2.5">
            <QrCode value={uri} />
          </div>
          <Btn block size="lg" className="mt-4" icon={<Wallet size={16} />} variant="pay" href={uri}>
            Open in wallet
          </Btn>
          <p className="mt-3 text-center text-[12px] text-dim">Uses a ZIP-321 payment link</p>
        </Card>

        <Card className="p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[12px] text-mute">Amount</p>
              <p className="mt-1 text-[34px] font-bold leading-none text-white">
                {pay.amount.toFixed(4)} <span className="text-[17px] font-semibold text-mute">ZEC</span>
              </p>
              <p className="mt-1.5 text-[12px] text-dim">about {usdOf(pay.amount)}</p>
            </div>
            <Chip icon={<Clock size={12} />} className={cn(left < 120_000 && "bg-[#2d2410] text-warn")}>
              Expires in {countdown(left)}
            </Chip>
          </div>

          <p className="mt-6 text-[13px] text-mute">Send to this address (new for this check)</p>
          <div className="mt-2 flex items-center gap-2 rounded-[14px] bg-surface-2 py-1.5 pl-4 pr-1.5">
            <code className="min-w-0 flex-1 truncate font-mono text-[13px] text-ink">{middle(pay.address, 14, 12)}</code>
            <IconBtn label="Copy address" onClick={copy}>
              <Copy size={16} />
            </IconBtn>
          </div>

          <Field className="mt-5" label="Where should the receipt memo go? (optional)" icon={<Wallet size={16} />} placeholder="Paste a one-time shielded address" value={memo} onChange={(e) => setMemo(e.target.value)} />

          <p className="mt-5 flex items-center gap-2.5 text-[13px] text-mute">
            <Loader2 size={15} className="mm-spin text-dim" />
            Waiting for your payment
          </p>
          <DemoWallet>
            <Btn size="sm" variant="secondary" onClick={() => actions.patchPayment({ received: pay.amount, confirmations: 0, status: "confirming" })}>
              Send {pay.amount.toFixed(4)} ZEC
            </Btn>
            <Btn size="sm" variant="ghost" onClick={() => actions.patchPayment({ received: 0.015, status: "underpaid" })}>
              Send 0.0150 ZEC
            </Btn>
            <Btn size="sm" variant="ghost" onClick={() => actions.patchPayment({ expiresAt: Date.now() - 1 })}>
              Let it expire
            </Btn>
          </DemoWallet>
        </Card>
      </div>
      <Btn variant="link" className="mt-6" href="/check" iconRight={<ArrowRight size={14} />} onClick={() => actions.setPayment(null)}>
        Cancel and edit the check
      </Btn>
    </div>
  );
}

function Line({ k, v, strong, mono }: { k: string; v: string; strong?: boolean; mono?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <dt className="text-mute">{k}</dt>
      <dd className={cn("text-right", strong ? "font-semibold text-white" : "text-ink", mono && "font-mono text-[13px]")}>{v}</dd>
    </div>
  );
}

/** There is no wallet behind these screens yet, so a small panel stands in for the payment arriving. */
function DemoWallet({ children }: { children: React.ReactNode }) {
  return (
    <div className="mt-6 rounded-2xl bg-surface-2 p-4">
      <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-dim">
        <CircleAlert size={12} />
        Demo wallet · no real money moves
      </p>
      <div className="mt-3 flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

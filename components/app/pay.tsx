"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Check, Clock, Copy, Loader2, Wallet } from "lucide-react";
import { api, ApiError, type OrderState } from "@/lib/app/api";
import { CHECK_STEPS } from "@/lib/app/check";
import { countdown, middle } from "@/lib/app/format";
import { actions, useApp } from "@/lib/app/store";
import { cn } from "@/lib/utils";
import { QrCode } from "./bits";
import { Btn, Card, Chip, Field, IconBtn, PageTitle, Stepper, useToast } from "./ui";

export function PayFlow() {
  const router = useRouter();
  const toast = useToast();
  const hydrated = useApp((s) => s.hydrated);
  const draft = useApp((s) => s.draft);
  const pay = useApp((s) => s.payment);
  const memoDefault = useApp((s) => s.settings.memoAddress);
  const [now, setNow] = useState(() => Date.now());
  const [memo, setMemo] = useState("");
  const [renewing, setRenewing] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const watching = useRef(false);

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

  // Ask the backend where the payment is. It sees the Zcash network, we only show what it says.
  const orderId = pay?.id;
  const token = pay?.token;
  const settled = pay?.status === "confirmed";
  useEffect(() => {
    if (settled && draft) router.replace("/check/making");
  }, [settled, draft, router]);
  useEffect(() => {
    if (!orderId || !token || settled) return;
    let live = true;
    const poll = async () => {
      if (watching.current) return;
      watching.current = true;
      try {
        const o = await api.order(orderId, token);
        if (!live) return;
        applyOrder(o);
        setProblem(null);
      } catch (e) {
        if (live) setProblem(e instanceof ApiError ? e.message : "Lost the connection. Trying again.");
      } finally {
        watching.current = false;
      }
    };
    void poll();
    const t = setInterval(poll, 3000);
    return () => {
      live = false;
      clearInterval(t);
    };
  }, [orderId, token, settled, pay?.expiresAt]);

  function applyOrder(o: OrderState) {
    actions.patchPayment({
      status: o.status === "failed" || o.status === "late_payment" ? "expired" : o.status,
      ...(o.pay && { uri: o.pay.zip321_uri, address: o.pay.address }),
      received: Number(o.received_zec),
      confirmations: o.confirmations,
      confirmationsRequired: o.confirmations_required,
      expiresAt: Date.parse(o.expires_at),
    });
  }

  async function renew() {
    if (!pay) return;
    setRenewing(true);
    try {
      const o = await api.renew(pay.id, pay.token);
      if (o.pay) actions.patchPayment({ address: o.pay.address, uri: o.pay.zip321_uri, usd: o.pay.usd, amount: Number(o.pay.amount_zec), received: 0, confirmations: 0, expiresAt: Date.parse(o.pay.expires_at), status: "waiting" });
      else applyOrder(o);
    } catch (e) {
      toast({ text: e instanceof ApiError ? e.message : "Could not renew the request" });
    } finally {
      setRenewing(false);
    }
  }

  async function saveReturnAddress() {
    const a = memo.trim();
    if (!pay || !/^u1[a-z0-9]{20,}$/i.test(a) || a === memoDefault) return;
    try {
      await api.returnAddress(pay.id, pay.token, a);
      toast({ text: "Memo address saved for this check" });
    } catch (e) {
      toast({ text: e instanceof ApiError ? e.message : "Could not save the address" });
    }
  }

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
      toast({ text: "Address copied" });
    } catch { toast({ text: "Select the full address and copy it manually." }); }
  };
  const uri = pay.uri;
  const remaining = Math.max(0, +(pay.amount - pay.received).toFixed(8));
  const evidence = draft.kind === "evidence";

  const header = (title: string, sub: string) => (
    <>
      <Stepper steps={CHECK_STEPS} current={2} />
      <PageTitle className="mt-6" title={title} sub={sub} />
    </>
  );

  /* ---- expired ---- */
  if (pay.status === "expired") {
    return (
      <div className="mx-auto max-w-[920px]">
        {header("This payment request expired", "If you already sent TAZ, do not pay again. Keep this page open while the wallet syncs.")}
        <Card className="mt-8 max-w-[560px] p-6">
          <div className="flex items-center justify-between">
            <Chip tone="bad" icon={<Clock size={12} />}>
              Expired after 15 minutes
            </Chip>
            <Chip tone="bad">Expired</Chip>
          </div>
          <p className="mt-5 text-[12px] text-mute">Amount</p>
          <p className="mt-1 text-[30px] font-bold text-white">
            {pay.amount} <span className="text-[16px] font-semibold text-mute">TAZ</span>
          </p>
          <p className="mt-4 text-[13px] leading-relaxed text-mute">Each request uses a fresh address and a 15 minute window. Sending to an old address will not count.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Btn disabled={pay.received > 0} loading={renewing} onClick={() => void renew()}>
              New payment request
            </Btn>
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
              {pay.received} TAZ seen
            </Chip>
            <span className="text-[12px] text-mute">Keep this tab open, or come back later</span>
          </div>
          <p className="mt-6 text-[12px] text-mute">Amount</p>
          <p className="mt-1 text-[36px] font-bold leading-none text-white">
            {pay.received} <span className="text-[18px] font-semibold text-mute">TAZ</span>
          </p>
          <div className="mt-6 flex items-center gap-3">
            <Chip tone="warn" icon={<Clock size={12} />}>
              Confirming {Math.min(c + 1, pay.confirmationsRequired)} of {pay.confirmationsRequired}
            </Chip>
            <div className="flex flex-1 gap-1.5" aria-hidden>
              {Array.from({ length: pay.confirmationsRequired }, (_, i) => i).map((i) => (
                <span key={i} className={cn("h-1.5 flex-1 rounded-full transition-colors duration-500", i < c ? "bg-teal" : i === c ? "bg-warn/60" : "bg-surface-3")} />
              ))}
            </div>
          </div>
          <p className="mt-4 text-[13px] text-mute">{c >= pay.confirmationsRequired ? "Confirmed. Starting your receipt." : `About ${pay.confirmationsRequired - c} more block${pay.confirmationsRequired - c === 1 ? "" : "s"}. Zcash makes a block roughly every 75 seconds.`}</p>
          <ul className="mt-6 space-y-3 text-[14px]">
            {(evidence ? ["Sign the post evidence", "Record the hash on the ledger"] : ["Get prices", "Work out the result", "Notarize on Zcash"]).map((t) => (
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
              <Line k="Requested" v={`${pay.amount.toFixed(8)} TAZ`} />
              <Line k="Received" v={`${pay.received.toFixed(8)} TAZ`} />
              <Line k="Still to pay" v={`${remaining.toFixed(8)} TAZ`} strong />
              <Line k="Same address" v={middle(pay.address, 10, 10)} mono />
            </dl>
            <div className="mt-4 flex items-center justify-between gap-3">
              <Chip tone="warn" icon={<Clock size={12} />}>
                Expires in {countdown(left)}
              </Chip>
            </div>
            <Btn className="mt-4" variant="secondary" onClick={copy}>Copy address</Btn>
          </Card>
        </div>
      </div>
    );
  }

  /* ---- waiting ---- */
  return (
    <div className="mx-auto max-w-[980px]">
      {header(evidence ? "Pay for your evidence receipt" : "Pay to get your receipt", "Scan the QR code or copy the address. Use a Zcash testnet wallet only.")}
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
                {pay.amount} <span className="text-[17px] font-semibold text-mute">TAZ</span>
              </p>
              <p className="mt-1.5 text-[12px] text-dim">Zcash testnet only</p>
            </div>
            <Chip icon={<Clock size={12} />} className={cn(left < 120_000 && "bg-[#2d2410] text-warn")}>
              Expires in {countdown(left)}
            </Chip>
          </div>

          <p className="mt-6 text-[13px] text-mute">Send to this address (new for this check)</p>
          <div className="mt-2 flex items-center gap-2 rounded-[14px] bg-surface-2 py-1.5 pl-4 pr-1.5">
            <code className="min-w-0 flex-1 select-all break-all py-2 font-mono text-[13px] text-ink">{pay.address}</code>
            <IconBtn label="Copy address" onClick={copy}>
              <Copy size={16} />
            </IconBtn>
          </div>

          {!evidence && <Field className="mt-5" label="Where should the receipt memo go? (optional)" icon={<Wallet size={16} />} placeholder="Paste a one-time shielded address" value={memo} onChange={(e) => setMemo(e.target.value)} onBlur={() => void saveReturnAddress()} />}

          <p className="mt-5 flex items-center gap-2.5 text-[13px] text-mute">
            <Loader2 size={15} className="mm-spin text-dim" />
            Waiting for your payment
          </p>
          {problem && <p className="mt-3 text-[12px] text-warn">{problem}</p>}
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


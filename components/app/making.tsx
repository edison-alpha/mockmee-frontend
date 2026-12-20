"use client";

import { useCheckoutRedirect } from "@/lib/app/use-checkout-redirect";
import { receiptHref } from "@/lib/app/story";
import { useEffect, useRef, useState } from "react";
import { Check, CircleAlert, Loader2 } from "lucide-react";
import { api, ApiError, type OrderState } from "@/lib/app/api";
import { CHECK_STEPS, MAKING_STEPS } from "@/lib/app/check";
import { clock } from "@/lib/app/format";
import { actions, useApp } from "@/lib/app/store";
import { cn } from "@/lib/utils";
import { Btn, Card, PageTitle, Stepper } from "./ui";

/** Shows the backend working through the four steps, then opens the finished receipt. */
export function Making() {
  const destination = useCheckoutRedirect("making");
  const draft = useApp((s) => s.draft);
  const pay = useApp((s) => s.payment);
  const [order, setOrder] = useState<OrderState | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const busy = useRef(false);

  const orderId = pay?.id;
  const token = pay?.token;
  useEffect(() => {
    if (!orderId || !token || destination) return;
    let live = true;
    const poll = async () => {
      if (busy.current) return;
      busy.current = true;
      try {
        const o = await api.order(orderId, token);
        if (!live) return;
        setOrder(o);
        setProblem(null);
        if (o.status === "confirmed" && o.receipt) {
          const { seq, access_key, owner_token } = o.receipt;
          const r = await api.receipt(seq, access_key);
          if (!live) return;
          if (r.id !== seq) throw new Error("Receipt ID mismatch");
          actions.finishCheckout(orderId, { ...r, accessKey: access_key, ownerToken: owner_token, pendingNotary: r.pendingNotary ?? o.receipt.pending_notary });
        }
      } catch (e) {
        if (live) setProblem(e instanceof ApiError ? e.message : "Lost the connection. Trying again.");
      } finally {
        busy.current = false;
      }
    };
    void poll();
    const t = setInterval(poll, 2500);
    window.addEventListener("focus", poll);
    return () => {
      live = false;
      clearInterval(t);
      window.removeEventListener("focus", poll);
    };
  }, [orderId, token, destination]);

  if (!pay || destination) return (
    <div className="mx-auto max-w-[720px] py-16 text-center">
      <p role="status" className="text-sm text-mute">{destination ? "Opening your result…" : "Checking your order…"}</p>
      {destination && <Btn className="mt-4" href={destination}>Continue</Btn>}
    </div>
  );

  const failed = order?.status === "failed";
  const step = order?.stage ? Math.max(0, MAKING_STEPS.findIndex((s) => s.key === order.stage)) : 0;
  const delayed = !!order?.notarize_delayed;

  return (
    <div className="mx-auto max-w-[720px]">
      <Stepper steps={CHECK_STEPS} current={3} />
      <PageTitle
        className="mt-6"
        title={failed ? "We could not finish this receipt" : delayed ? "Notarizing is taking longer" : "Making your receipt"}
        sub={failed ? "Your payment is safe. Contact us with this order id and we will sort it out." : delayed ? "Your result is ready. The ledger write did not finish yet." : "This takes about a minute. You can close this tab, the receipt will wait for you."}
      />

      <Card className="mt-8 p-6 sm:p-7">
        <div className="flex items-center justify-between gap-4 rounded-2xl bg-[#0f2a1c]/70 px-4 py-3">
          <span className="flex items-center gap-3">
            <span className="grid size-6 place-items-center rounded-full bg-up text-[#04140c]">
              <Check size={14} strokeWidth={3} />
            </span>
            <span>
              <span className="block text-[14px] font-semibold text-white">Payment confirmed</span>
              <span className="block text-[12px] text-mute">{pay ? `${pay.received} TAZ · ${pay.confirmationsRequired} confirmation${pay.confirmationsRequired === 1 ? "" : "s"}` : ""}</span>
            </span>
          </span>
          <span className="text-[12px] text-mute">{order ? clock(new Date().toISOString()) : ""}</span>
        </div>

        <ol className="mt-6 space-y-1">
          {(draft?.kind === "evidence" ? [{ key: "notarizing", title: "Signing your evidence receipt", body: "The receipt opens once its hash is on the ledger. Zcash confirmation follows separately." }] : MAKING_STEPS).map((s, i) => {
            const done = order?.stage === "done" || i < step;
            const stuck = i === step && (delayed || failed) && s.key === "notarizing";
            const active = i === step && !done && !stuck;
            return (
              <li key={s.key} className="flex items-start gap-4 rounded-2xl px-2 py-3.5">
                <span className={cn("mt-0.5 grid size-7 shrink-0 place-items-center rounded-full", done ? "bg-up text-[#04140c]" : stuck ? "bg-warn/20 text-warn" : active ? "ring-2 ring-inset ring-teal" : "ring-1 ring-inset ring-white/15")}>
                  {done ? <Check size={15} strokeWidth={3} /> : active ? <Loader2 size={15} className="mm-spin text-teal" /> : stuck ? <CircleAlert size={15} /> : null}
                </span>
                <span>
                  <span className={cn("block text-[15px] font-semibold", done || active || stuck ? "text-white" : "text-mute")}>{s.title}</span>
                  <span className="mt-0.5 block text-[13px] text-mute">{stuck ? "We keep retrying for 10 minutes. If it still fails, your result is kept and the ledger write completes later." : s.body}</span>
                </span>
              </li>
            );
          })}
        </ol>

        {problem && <p className="mt-4 text-[12px] text-warn">{problem}</p>}
        {order?.status === "confirmed" && order.receipt && (
          <div className="mt-4 rounded-2xl bg-surface-2 p-4">
            <p className="text-[13px] leading-relaxed text-mute">Receipt #{order.receipt.seq} is ready. No further payment is needed.</p>
            <Btn className="mt-4" href={receiptHref({ id: order.receipt.seq, accessKey: order.receipt.access_key })}>
              See result now
            </Btn>
          </div>
        )}
      </Card>
    </div>
  );
}

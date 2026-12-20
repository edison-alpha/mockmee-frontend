"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Check, CircleAlert, Loader2, RefreshCw } from "lucide-react";
import { clock } from "@/lib/app/format";
import { MAKING_STEPS, makeReceipt } from "@/lib/app/mock";
import { actions, useApp } from "@/lib/app/store";
import { cn } from "@/lib/utils";
import { CHECK_STEPS } from "./pay";
import { Btn, Card, PageTitle, Stepper } from "./ui";

const STEP_MS = 1500;

export function Making() {
  const router = useRouter();
  const hydrated = useApp((s) => s.hydrated);
  const draft = useApp((s) => s.draft);
  const pay = useApp((s) => s.payment);
  const [step, setStep] = useState(0);
  const [stuck, setStuck] = useState(false);
  const failOnce = useRef(false);
  const finished = useRef(false);

  useEffect(() => {
    failOnce.current = new URLSearchParams(window.location.search).get("demo") === "notarize-fail";
  }, []);

  useEffect(() => {
    if (hydrated && (!draft || !pay || pay.status !== "confirmed")) router.replace("/check");
  }, [hydrated, draft, pay, router]);

  function finish(pending: boolean) {
    if (finished.current || !draft) return;
    finished.current = true;
    const id = actions.takeId();
    actions.addReceipt({ ...makeReceipt(draft, id), pendingNotary: pending });
    actions.setDraft(null);
    actions.setPayment(null);
    router.replace(`/receipts/${id}`);
  }

  useEffect(() => {
    if (!draft || stuck || step >= MAKING_STEPS.length) return;
    const t = setTimeout(() => {
      if (MAKING_STEPS[step].key === "notarize" && failOnce.current) {
        setStuck(true);
        return;
      }
      setStep((s) => s + 1);
    }, STEP_MS);
    return () => clearTimeout(t);
  }, [step, stuck, draft]);

  useEffect(() => {
    if (step >= MAKING_STEPS.length) {
      const t = setTimeout(() => finish(false), 700);
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const retry = () => {
    failOnce.current = false;
    setStuck(false);
  };

  return (
    <div className="mx-auto max-w-[720px]">
      <Stepper steps={CHECK_STEPS} current={3} />
      <PageTitle
        className="mt-6"
        title={stuck ? "Notarizing is taking longer" : "Making your receipt"}
        sub={stuck ? "Your result is ready. The ledger write did not finish yet." : "This takes about a minute. You can close this tab, the receipt will wait for you."}
      />

      <Card className="mt-8 p-6 sm:p-7">
        <div className="flex items-center justify-between gap-4 rounded-2xl bg-[#0f2a1c]/70 px-4 py-3">
          <span className="flex items-center gap-3">
            <span className="grid size-6 place-items-center rounded-full bg-up text-[#04140c]">
              <Check size={14} strokeWidth={3} />
            </span>
            <span>
              <span className="block text-[14px] font-semibold text-white">Payment confirmed</span>
              <span className="block text-[12px] text-mute">{pay ? `${pay.received.toFixed(4)} ZEC, 3 confirmations` : "0.0200 TAZ, 3 confirmations (simulated)"}</span>
            </span>
          </span>
          <span className="text-[12px] text-mute">{pay ? clock(new Date(pay.createdAt + 90_000).toISOString()) : ""}</span>
        </div>

        <ol className="mt-6 space-y-1">
          {MAKING_STEPS.map((s, i) => {
            const done = i < step;
            const active = i === step && !stuck;
            const failed = i === step && stuck;
            return (
              <li key={s.key} className="flex items-start gap-4 rounded-2xl px-2 py-3.5">
                <span className={cn("mt-0.5 grid size-7 shrink-0 place-items-center rounded-full", done ? "bg-up text-[#04140c]" : failed ? "bg-warn/20 text-warn" : active ? "ring-2 ring-inset ring-teal" : "ring-1 ring-inset ring-white/15")}>
                  {done ? <Check size={15} strokeWidth={3} /> : active ? <Loader2 size={15} className="mm-spin text-teal" /> : failed ? <CircleAlert size={15} /> : null}
                </span>
                <span>
                  <span className={cn("block text-[15px] font-semibold", done || active || failed ? "text-white" : "text-mute")}>{s.title}</span>
                  <span className="mt-0.5 block text-[13px] text-mute">{failed ? "We keep retrying for 10 minutes. If it still fails, your result is kept and the ledger write completes later." : s.body}</span>
                </span>
              </li>
            );
          })}
        </ol>

        {stuck && (
          <div className="mt-4 rounded-2xl bg-surface-2 p-4">
            <p className="text-[13px] leading-relaxed text-mute">You can see the result now. It shows as “notarizing” until the ledger write lands.</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Btn variant="secondary" icon={<RefreshCw size={15} />} onClick={retry}>
                Retry now
              </Btn>
              <Btn onClick={() => finish(true)}>See result now</Btn>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}

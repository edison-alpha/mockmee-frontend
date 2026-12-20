"use client";

import { Compass, FileX, Lock, RefreshCw, ShieldCheck, WifiOff, CloudOff } from "lucide-react";
import { api } from "@/lib/app/api";
import { useApi } from "@/lib/app/use-api";
import { Btn, Card, EmptyState } from "./ui";
import { Dot } from "./ui";

export function NotFound() {
  return (
    <EmptyState
      icon={<FileX size={26} />}
      title="This page does not exist"
      body="The link may be old or mistyped. Receipts live at numbered links, so check the ledger number."
      action={
        <>
          <Btn href="/explore" icon={<Compass size={16} />}>
            Go home
          </Btn>
          <Btn href="/verify" variant="secondary" icon={<ShieldCheck size={16} />}>
            Verify a receipt
          </Btn>
        </>
      }
    />
  );
}

export function Offline() {
  return (
    <EmptyState
      icon={<WifiOff size={26} />}
      title="You are offline"
      body="Your saved receipts still open. New checks, the ledger and verification need a connection."
      action={
        <Btn href="/receipts" variant="secondary">
          Open my receipts
        </Btn>
      }
    />
  );
}

export function ServiceUnavailable({ onRetry }: { onRetry?: () => void }) {
  const health = useApi("health", api.health);
  const h = health.data;
  return (
    <div>
      <EmptyState
        icon={<CloudOff size={26} />}
        title="Checks are paused for a moment"
        body="The AI service we pay through is not answering. Nothing was charged. Your saved receipts and verification still work."
        action={
          <>
            <Btn onClick={onRetry} icon={<RefreshCw size={16} />}>
              Try again
            </Btn>
            <Btn href="/verify" variant="secondary" icon={<ShieldCheck size={16} />}>
              Verify a receipt
            </Btn>
          </>
        }
      />
      <Card className="mx-auto max-w-md divide-y divide-white/[0.05] px-5">
        <Status name="mockme backend" state={health.loading ? "Checking" : h ? "Online" : "Not reachable"} tone={h ? "ok" : "bad"} />
        <Status name="Zcash payments" state={health.loading ? "Checking" : h?.checkout_enabled ? "Working" : "Not ready"} tone={h?.checkout_enabled ? "ok" : "bad"} />
        <Status name="Price data from CoinGecko" state={health.loading ? "Checking" : h?.pricing_configured ? "Working" : "Not ready"} tone={h?.pricing_configured ? "ok" : "bad"} />
      </Card>
    </div>
  );
}

function Status({ name, state, tone }: { name: string; state: string; tone: "ok" | "bad" }) {
  return (
    <div className="flex items-center justify-between py-3.5 text-[14px]">
      <span className="text-ink-2">{name}</span>
      <span className={tone === "ok" ? "inline-flex items-center gap-2 text-up" : "inline-flex items-center gap-2 text-down"}>
        <Dot tone={tone} />
        {state}
      </span>
    </div>
  );
}

export function PrivateReceipt() {
  return (
    <EmptyState
      icon={<Lock size={26} />}
      title="This receipt is private"
      body="Its owner chose not to list it. Open the full link they shared, the one with the key at the end, or ask them for it."
      action={
        <Btn href="/verify" variant="secondary" icon={<ShieldCheck size={16} />}>
          Verify a receipt
        </Btn>
      }
    />
  );
}

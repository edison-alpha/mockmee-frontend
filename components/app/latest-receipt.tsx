"use client";

import { api } from "@/lib/app/api";
import { useApi } from "@/lib/app/use-api";
import { ReceiptCard } from "./receipt-card";

/** The newest public receipt, shown beside the start actions. Nothing is drawn until the backend has one. */
export function LatestReceipt({ className }: { className?: string }) {
  const q = useApi("latest-receipt", () => api.receipts({ sort: "latest", limit: 1 }));
  const r = q.data?.[0];
  return r ? <ReceiptCard receipt={r} className={className} /> : <span />;
}

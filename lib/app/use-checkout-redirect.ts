"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { receiptHref } from "./story";
import { useApp } from "./store";

/** A finished checkout stays addressable after a reload. Never infer the paid
 * order from a random recent receipt or require a draft to retrieve an order. */
export function useCheckoutRedirect(page: "pay" | "making") {
  const router = useRouter();
  const hydrated = useApp(s => s.hydrated);
  const payment = useApp(s => s.payment);
  const completed = useApp(s => s.receipts.find(r => r.id === s.completedReceiptId));
  const hasReceipts = useApp(s => s.receipts.length > 0);
  const destination = !hydrated ? null
    : !payment ? (completed ? receiptHref(completed) : page === "making" && hasReceipts ? "/receipts" : "/check")
    : payment.status === "confirmed" ? (page === "pay" ? "/check/making" : null)
    : page === "making" ? "/check/pay" : null;

  useEffect(() => {
    if (destination) router.replace(destination);
  }, [destination, router]);
  return destination;
}

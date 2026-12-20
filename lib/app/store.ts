"use client";

import { useSyncExternalStore } from "react";
import type { OrderCreated } from "./api";
import type { Draft, Payment, Receipt, Settings } from "./types";

type State = {
  hydrated: boolean;
  /** Receipts made or restored on this device. Real ones, from the backend. */
  receipts: Receipt[];
  settings: Settings;
  draft: Draft | null;
  payment: Payment | null;
  completedReceiptId: number | null;
};

const KEY = "mockme.v2";

const initial: State = {
  hydrated: false,
  receipts: [],
  settings: { memoAddress: "", showUsd: false },
  draft: null,
  payment: null,
  completedReceiptId: null,
};

let state = initial;
const subs = new Set<() => void>();

function emit() {
  subs.forEach((f) => f());
}

function persist() {
  try {
    const { receipts, settings, draft, payment, completedReceiptId } = state;
    window.localStorage.setItem(KEY, JSON.stringify({ receipts, settings, draft, payment, completedReceiptId }));
  } catch {
    // Private mode: the app still works for this tab.
  }
}

function set(patch: Partial<State>) {
  state = { ...state, ...patch };
  persist();
  emit();
}

export function hydrate() {
  if (state.hydrated) return;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) {
      const saved = JSON.parse(raw) as Partial<State> & { nextId?: number };
      if ("nextId" in saved) {
        // The demo used the same storage key for sample receipts and simulated orders.
        state = { ...initial, settings: saved.settings ?? initial.settings, hydrated: true };
        persist();
      } else {
        state = { ...state, ...saved, hydrated: true };
      }
      emit();
      return;
    }
  } catch {
    // Corrupt or blocked storage: start empty.
  }
  state = { ...state, hydrated: true };
  emit();
}

export function useApp<T>(select: (s: State) => T): T {
  return useSyncExternalStore(
    (cb) => {
      subs.add(cb);
      return () => subs.delete(cb);
    },
    () => select(state),
    () => select(initial),
  );
}

/** Turns a new order from the API into the payment the Pay screen shows. */
export function paymentFrom(o: OrderCreated): Payment {
  return {
    id: o.order_id,
    token: o.order_token,
    address: o.pay.address,
    amount: Number(o.pay.amount_zec),
    usd: o.pay.usd,
    uri: o.pay.zip321_uri,
    confirmationsRequired: o.pay.confirmations_required,
    received: 0,
    confirmations: 0,
    createdAt: Date.now(),
    expiresAt: Date.parse(o.pay.expires_at),
    status: "waiting",
  };
}

export const actions = {
  startCheckout: (draft: Draft, payment: Payment) => set({ draft, payment, completedReceiptId: null }),
  cancelCheckout: () => set({ draft: null, payment: null, completedReceiptId: null }),
  confirmCheckout(orderId: string, received: number, confirmations: number) {
    if (state.payment?.id !== orderId) return false;
    if (state.payment.status !== "confirmed") {
      set({ payment: { ...state.payment, status: "confirmed", received, confirmations } });
    }
    return true;
  },
  finishCheckout(orderId: string, receipt: Receipt) {
    // One notification and one storage write. A delayed response from an old
    // checkout must never close a newer order.
    if (state.payment?.id !== orderId) return;
    set({
      receipts: [receipt, ...state.receipts.filter(r => r.id !== receipt.id)],
      completedReceiptId: receipt.id,
      draft: null,
      payment: null,
    });
  },
  patchPayment: (patch: Partial<Payment>) => state.payment && set({ payment: { ...state.payment, ...patch } }),
  addReceipt(r: Receipt) {
    set({ receipts: [r, ...state.receipts.filter((x) => x.id !== r.id)] });
  },
  addReceipts(list: Receipt[]) {
    const ids = new Set(list.map((r) => r.id));
    set({ receipts: [...list, ...state.receipts.filter((x) => !ids.has(x.id))] });
  },
  /** Mark a receipt public after the backend accepted the request. One way on purpose. */
  markPublished(id: number) {
    set({ receipts: state.receipts.map((r) => (r.id === id ? { ...r, published: true } : r)) });
  },
  updateSettings: (patch: Partial<Settings>) => set({ settings: { ...state.settings, ...patch } }),
  clearAll() {
    set({ receipts: [], settings: { memoAddress: "", showUsd: false }, draft: null, payment: null, completedReceiptId: null });
  },
};

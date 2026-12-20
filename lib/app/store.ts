"use client";

import { useSyncExternalStore } from "react";
import { MY_SEED_IDS, SEED_RECEIPTS } from "./data";
import type { Draft, Payment, Receipt, Settings } from "./types";

type State = {
  hydrated: boolean;
  receipts: Receipt[];
  settings: Settings;
  draft: Draft | null;
  payment: Payment | null;
  /** Receipt ids opened from search, so the shortcut can show recents. */
  nextId: number;
};

const KEY = "mockme.v1";

const initial: State = {
  hydrated: false,
  receipts: SEED_RECEIPTS.filter((r) => MY_SEED_IDS.includes(r.id)),
  settings: { memoAddress: "", showUsd: false },
  draft: null,
  payment: null,
  nextId: 4128,
};

let state = initial;
const subs = new Set<() => void>();

function emit() {
  subs.forEach((f) => f());
}

function persist() {
  try {
    const { receipts, settings, draft, payment, nextId } = state;
    window.localStorage.setItem(KEY, JSON.stringify({ receipts, settings, draft, payment, nextId }));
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
      const saved = JSON.parse(raw) as Partial<State>;
      state = { ...state, ...saved, hydrated: true };
      emit();
      return;
    }
  } catch {
    // Corrupt or blocked storage: start from the sample receipts.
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

export const actions = {
  setDraft: (draft: Draft | null) => set({ draft }),
  setPayment: (payment: Payment | null) => set({ payment }),
  patchPayment: (patch: Partial<Payment>) => state.payment && set({ payment: { ...state.payment, ...patch } }),
  addReceipt(r: Receipt) {
    set({ receipts: [r, ...state.receipts.filter((x) => x.id !== r.id)], nextId: Math.max(state.nextId, r.id + 1) });
  },
  addReceipts(list: Receipt[]) {
    const ids = new Set(list.map((r) => r.id));
    set({ receipts: [...list, ...state.receipts.filter((x) => !ids.has(x.id))] });
  },
  /** One way on purpose: a receipt that was already listed cannot be pulled back. */
  publishReceipt(id: number) {
    set({ receipts: state.receipts.map((r) => (r.id === id ? { ...r, published: true } : r)) });
  },
  takeId() {
    const id = state.nextId;
    set({ nextId: id + 1 });
    return id;
  },
  updateSettings: (patch: Partial<Settings>) => set({ settings: { ...state.settings, ...patch } }),
  clearAll() {
    set({ receipts: [], settings: { memoAddress: "", showUsd: false }, draft: null, payment: null });
  },
};

export function findReceipt(id: number, mine: Receipt[]): Receipt | undefined {
  return mine.find((r) => r.id === id) ?? SEED_RECEIPTS.find((r) => r.id === id);
}

import type { Receipt } from "./types";
import { ZEC_DAILY } from "./real-data";

/** Small seeded PRNG so every chart draws the same line on every visit. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type Point = { t: number; p: number };
export type Series = { points: Point[]; callIndex: number; peakIndex: number; lowIndex: number; endIndex: number };

const DAY = 86_400_000;

const dayOf = (iso: string) => iso.slice(0, 10);

/**
 * Real ZEC/USD path from the daily candles in real-data.ts: from 14 days before the call to the deadline.
 * The call day shows the open (the call price), the best and worst days show their high and low, and the last point
 * is the close at the deadline, so the chart agrees with the receipt.
 */
export function buildSeries(r: Receipt, _n = 0): Series {
  const from = new Date(new Date(r.postedAt).getTime() - 14 * DAY).toISOString().slice(0, 10);
  const to = dayOf(r.deadline);
  const rows = ZEC_DAILY.filter(([d]) => d >= from && d <= to);
  if (r.coin.symbol !== "ZEC" || rows.length < 3) return fallbackSeries(r);
  const callDay = dayOf(r.postedAt);
  const points: Point[] = rows.map(([d, , , , c]) => ({ t: Date.parse(`${d}T12:00:00Z`), p: c }));
  const idx = (d: string) => Math.max(0, rows.findIndex(([x]) => x === d));
  const callIndex = idx(callDay);
  points[callIndex] = { t: new Date(r.postedAt).getTime(), p: r.callPrice };
  let peakIndex = callIndex;
  let lowIndex = callIndex;
  rows.forEach(([d, , h, l], i) => {
    if (i < callIndex) return;
    if (Math.abs(h - r.peak) < 1e-9 && i !== callIndex) peakIndex = i;
    if (Math.abs(l - r.low) < 1e-9 && i !== callIndex) lowIndex = i;
  });
  if (peakIndex !== callIndex) points[peakIndex] = { ...points[peakIndex], p: r.peak };
  if (lowIndex !== callIndex && lowIndex !== peakIndex) points[lowIndex] = { ...points[lowIndex], p: r.low };
  const endIndex = points.length - 1;
  points[endIndex] = { ...points[endIndex], p: r.now };
  return { points, callIndex, peakIndex, lowIndex, endIndex };
}

/** Real daily closes around a receipt, for list sparklines. */
export function sparkFor(r: Receipt): number[] {
  return buildSeries(r).points.map((p) => p.p);
}

/** Straight path through the receipt's own numbers when there are no candles for it (never invented noise). */
function fallbackSeries(r: Receipt): Series {
  const t0 = new Date(r.postedAt).getTime();
  const t1 = new Date(r.deadline).getTime();
  const points: Point[] = [
    { t: t0, p: r.callPrice },
    { t: t0 + (t1 - t0) / 3, p: r.peak },
    { t: t0 + ((t1 - t0) * 2) / 3, p: r.low },
    { t: t1, p: r.now },
  ];
  return { points, callIndex: 0, peakIndex: 1, lowIndex: 2, endIndex: 3 };
}

/** Tiny trend line for list rows and cards. */
export function sparkline(seed: number, up: boolean, n = 30): number[] {
  const rand = rng(seed);
  const out: number[] = [];
  let v = 50;
  for (let i = 0; i < n; i++) {
    v += (rand() - (up ? 0.44 : 0.56)) * 9;
    out.push(v);
  }
  return out;
}

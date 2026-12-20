import type { Receipt } from "./types";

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
const smooth = (x: number) => x * x * (3 - 2 * x);

/**
 * Stand-in for the CoinGecko one-minute candles. The line passes through the numbers on the receipt
 * (call, peak, low, now) with seeded noise in between, so the chart always agrees with the text.
 */
export function buildSeries(r: Receipt, n = 220): Series {
  const rand = rng(r.seed);
  const call = new Date(r.postedAt).getTime();
  const end = new Date(r.deadline).getTime();
  const start = call - 3 * DAY;
  const stop = Math.min(end, call + 7 * DAY);
  const pre = 0.28; // share of the chart before the call
  const span = stop - start;
  const long = r.direction === "long";
  // Where the best and worst moments land after the call.
  const peakAt = pre + (1 - pre) * (long ? 0.14 : 0.5);
  const lowAt = pre + (1 - pre) * (long ? 0.8 : 0.16);
  const keys: [number, number][] = [
    [0, r.callPrice * (1 - 0.02 + rand() * 0.02)],
    [pre, r.callPrice],
  ];
  const marks: [number, number][] = [
    [peakAt, r.peak],
    [lowAt, r.low],
  ].sort((a, b) => a[0] - b[0]) as [number, number][];
  keys.push(...marks, [1, r.now]);

  const points: Point[] = [];
  let peakIndex = 0;
  let lowIndex = 0;
  let callIndex = 0;
  for (let i = 0; i < n; i++) {
    const x = i / (n - 1);
    let k = 0;
    while (k < keys.length - 2 && x > keys[k + 1][0]) k++;
    const [x0, y0] = keys[k];
    const [x1, y1] = keys[k + 1];
    const f = smooth(Math.min(1, Math.max(0, (x - x0) / (x1 - x0 || 1))));
    const base = y0 + (y1 - y0) * f;
    const near = Math.min(Math.abs(x - peakAt), Math.abs(x - lowAt), Math.abs(x - pre), 1 - x);
    const damp = Math.min(1, near * 14); // keep the key points exact
    const noise = (rand() - 0.5) * r.callPrice * 0.018 * damp * (x < pre ? 1.4 : 0.8);
    points.push({ t: start + span * x, p: Math.max(base + noise, r.callPrice * 0.01) });
  }
  // Snap the anchors so tooltips match the receipt exactly.
  callIndex = Math.round(pre * (n - 1));
  peakIndex = Math.round(peakAt * (n - 1));
  lowIndex = Math.round(lowAt * (n - 1));
  points[callIndex].p = r.callPrice;
  points[peakIndex].p = r.peak;
  points[lowIndex].p = r.low;
  points[n - 1].p = r.now;
  return { points, callIndex, peakIndex, lowIndex, endIndex: n - 1 };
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

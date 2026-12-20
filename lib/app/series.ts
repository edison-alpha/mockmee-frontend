import type { SeriesPoint } from "./api";
import type { Receipt } from "./types";

export type Series = { points: SeriesPoint[]; callIndex: number; peakIndex: number; lowIndex: number; endIndex: number };

/** Finds the call, peak and low in the real price points from the API. */
export function indexSeries(points: SeriesPoint[], r: Receipt): Series | null {
  if (points.length < 2) return null;
  const call = Date.parse(r.postedAt);
  let callIndex = points.findIndex((p) => p.t >= call);
  if (callIndex < 0) callIndex = 0;
  let peakIndex = callIndex;
  let lowIndex = callIndex;
  for (let i = callIndex; i < points.length; i++) {
    if (points[i].p > points[peakIndex].p) peakIndex = i;
    if (points[i].p < points[lowIndex].p) lowIndex = i;
  }
  return { points, callIndex, peakIndex, lowIndex, endIndex: points.length - 1 };
}

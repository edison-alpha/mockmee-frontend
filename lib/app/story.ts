import { clock, dayShort, dayTime, pct, usd, zecPrice } from "./format";
import type { Receipt } from "./types";

const fmt = (r: Receipt, n: number) => (r.coin.unit === "usd" ? usd(n) : zecPrice(n));

export const targetPrice = (r: Receipt) => r.callPrice * r.targetMult;
const best = (r: Receipt) => (r.direction === "long" ? r.peak : r.low);

/** "$100 at the call is worth $91.98 now" */
export function hundred(r: Receipt) {
  const v = 100 * r.result;
  return `$100 at the call is worth $${v.toFixed(v >= 1000 ? 0 : 2)} now`;
}

export function headline(r: Receipt) {
  if (r.verdict === "called") return r.hitAt ? `Hit the ${r.targetLabel} target on ${dayShort(r.hitAt)}` : `Hit the ${r.targetLabel} target`;
  return `Missed the ${r.targetLabel} target`;
}

/** One plain sentence under the chart. */
export function inShort(r: Receipt) {
  const move = ((best(r) - r.callPrice) / r.callPrice) * 100;
  const sym = r.coin.symbol;
  const first = `${sym} ${move >= 0 ? "rose" : "fell"} ${Math.abs(move).toFixed(0)}% after the call, then ${r.now < r.peak && r.direction === "long" ? "fell" : r.now > r.low && r.direction === "short" ? "rebounded" : "held"}.`;
  if (r.verdict === "called") return `${first} It reached ${r.targetLabel}${r.hitAt ? ` on ${dayShort(r.hitAt)}` : ""}.`;
  const gap = Math.abs(targetPrice(r) - best(r)) / targetPrice(r);
  return gap > 0.35 ? `${first} It never got near ${r.targetLabel}.` : `${first} It came within ${(gap * 100).toFixed(0)}% of ${r.targetLabel}.`;
}

export type Beat = { when: string; title: string; body: string; icon: "post" | "up" | "down" | "clock" | "check" };

export function beats(r: Receipt): Beat[] {
  const long = r.direction === "long";
  const peakAt = new Date(new Date(r.postedAt).getTime() + (long ? 0.14 : 0.5) * 7 * 86_400_000).toISOString();
  const lowAt = new Date(new Date(r.postedAt).getTime() + (long ? 0.8 : 0.16) * 7 * 86_400_000).toISOString();
  const sym = r.coin.symbol;
  const move = ((r.peak - r.callPrice) / r.callPrice) * 100;
  const down = ((r.low - r.callPrice) / r.callPrice) * 100;
  const list: Beat[] = [
    { when: dayTime(r.postedAt), icon: "post", title: `@${r.caller} posted the call`, body: `${sym} was ${fmt(r, r.callPrice)}. The post said it would ${long ? "reach" : "fall to"} ${r.targetLabel}${r.coin.kind === "native" ? " this week" : ""}.` },
    { when: dayTime(peakAt), icon: "up", title: `${sym} hit its highest point`, body: `${fmt(r, r.peak)}, ${pct(move)} from the call.${r.verdict === "missed" && long ? ` Still ${fmt(r, targetPrice(r) - r.peak)} short of the target.` : ""}` },
    { when: dayShort(lowAt), icon: "down", title: `${sym} hit its lowest point`, body: `${fmt(r, r.low)}, ${pct(down)} from the call.` },
    { when: dayShort(r.deadline), icon: "clock", title: "The deadline passed", body: `${sym} was ${fmt(r, r.now)}. ${hundred(r).replace(" now", "")}.` },
  ];
  if (r.verdict === "called" && r.hitAt) list.splice(2, 0, { when: dayTime(r.hitAt), icon: "check", title: "The target was reached", body: `${sym} crossed ${r.targetLabel}. The call counts as called.` });
  return list;
}

export function shareText(r: Receipt) {
  return `@${r.caller} called $${r.coin.symbol} to ${r.targetLabel}. Result: ${r.result.toFixed(2)}x (${r.verdict === "called" ? "called it" : "missed"}). Receipt #${r.id}${r.tx ? ", notarized on Zcash" : ""}.`;
}

export const shareLink = (r: Receipt) => window.location.origin + receiptHref(r.published ? { id: r.id } : r);

/** In-app path to a receipt. Private ones need their key in the path. */
export const receiptHref = (r: Pick<Receipt, "id" | "accessKey">) => `/receipts/${r.id}${r.accessKey ? `-${r.accessKey}` : ""}`;
export const postedClock = (r: Receipt) => clock(r.postedAt);

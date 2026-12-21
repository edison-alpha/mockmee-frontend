const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const pad = (n: number) => String(n).padStart(2, "0");

/** All dates render in UTC so the receipt reads the same everywhere. */
export function dayShort(iso: string) {
  const d = new Date(iso);
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`;
}
export function dayLong(iso: string) {
  const d = new Date(iso);
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
}
export function clock(iso: string) {
  const d = new Date(iso);
  return `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}
export const dayTime = (iso: string) => `${dayShort(iso)}, ${clock(iso)}`;
export const dayTimeUtc = (iso: string) => `${dayShort(iso)}, ${clock(iso)} UTC`;
export const postedLong = (iso: string) => `Posted ${dayLong(iso)} · ${clock(iso)} UTC`;

export const mult = (n: number) => `${n.toFixed(2)}x`;
export const pct = (n: number, digits = 1) => `${n >= 0 ? "+" : "−"}${Math.abs(n).toFixed(digits)}%`;

export function usd(n: number) {
  if (n > 0 && n < 0.01) return "$" + n.toLocaleString("en-US", { maximumSignificantDigits: 6 });
  if (n >= 100) return `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  return `$${n.toFixed(2)}`;
}
export function zecPrice(n: number) {
  if (n >= 0.01) return `${n.toFixed(4)} ZEC`;
  return `${n.toFixed(6)} ZEC`;
}
export function compact(n: number) {
  return new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(n);
}

export function middle(s: string, head = 6, tail = 4) {
  return s.length <= head + tail + 1 ? s : `${s.slice(0, head)}…${s.slice(-tail)}`;
}
export const hashShort = (h: string) => `${h.slice(0, 4)}…${h.slice(-4)}`;

export function countdown(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
}

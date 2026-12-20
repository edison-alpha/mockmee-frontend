import { rng } from "./prices";
import { REAL_RECEIPTS, ZEC_NOW } from "./real-data";
import type { Coin, Direction, Receipt, Verdict } from "./types";

export const COINS = {
  ZEC: { symbol: "ZEC", name: "Zcash", kind: "native", pair: "ZEC/USD", unit: "usd" },
  ZMOON: {
    symbol: "ZMOON",
    name: "ZMOON",
    kind: "meme",
    pair: "ZMOON/ZEC",
    unit: "zec",
    venue: "four.meme, paired with ZEC",
    contract: "0x7a1c…9e2d",
    curve: "1.1% filled, not graduated",
    marketCap: "$2,560",
  },
  SHIELD: {
    symbol: "SHIELD",
    name: "SHIELD",
    kind: "meme",
    pair: "SHIELD/ZEC",
    unit: "zec",
    venue: "four.meme, paired with ZEC",
    contract: "0x51d9…c04a",
    curve: "38% filled, not graduated",
    marketCap: "$31.4K",
  },
  CASH: {
    symbol: "CASH",
    name: "$CASH (ZRC-20 inscription)",
    kind: "meme",
    pair: "CASH/ZEC",
    unit: "zec",
    venue: "Zcash inscriptions, no market with on-chain trades",
    curve: "Mint price 1,000 CASH = 0.005 ZEC (from the launch post)",
  },
  ZPEPE: { symbol: "ZPEPE", name: "ZPEPE", kind: "meme", pair: "ZPEPE/ZEC", unit: "zec", venue: "four.meme, paired with ZEC", contract: "0x3be2…71af", curve: "62% filled, not graduated", marketCap: "$58.2K" },
  ZCAT: { symbol: "ZCAT", name: "ZCAT", kind: "meme", pair: "ZCAT/ZEC", unit: "zec", venue: "four.meme, paired with ZEC", contract: "0x90c4…2d18", curve: "Graduated", marketCap: "$412K" },
} as const satisfies Record<string, Coin>;

/** Latest real ZEC price (CoinGecko, 20 Dec 2026). */
export const CALL_PRICE_ZEC_USD = ZEC_NOW.usd;

function hex(seed: number, len: number) {
  const r = rng(seed * 7919 + 13);
  let s = "";
  while (s.length < len) s += Math.floor(r() * 16).toString(16);
  return s;
}

export const LEDGER_HEAD = REAL_RECEIPTS.length;

export type LedgerEntry = { id: number; hash: string; prevHash: string; writtenAt: string; tx: string; block: number };

/** Ledger entries 1..LEDGER_HEAD hold the real receipts and their SHA-256 chain. Entries made in the browser after that get a
 * placeholder hash until the notary backend writes them; the Zcash testnet write itself is simulated in this demo. */
export function ledgerEntry(id: number): LedgerEntry {
  const real = REAL_RECEIPTS.find((r) => r.id === id);
  if (real) return { id, hash: real.hash, prevHash: real.prevHash, writtenAt: real.writtenAt, tx: "", block: 0 };
  const prev = REAL_RECEIPTS.find((r) => r.id === id - 1);
  return { id, hash: hex(id, 64), prevHash: prev ? prev.hash : hex(id - 1, 64), writtenAt: new Date().toISOString(), tx: "", block: 0 };
}

type Real = (typeof REAL_RECEIPTS)[number];

function fromReal(s: Real): Receipt {
  return {
    id: s.id,
    caller: s.caller,
    postedAt: s.postedAt,
    text: s.text,
    coin: COINS.ZEC,
    direction: s.direction,
    targetLabel: s.targetLabel,
    targetMult: s.targetMult,
    deadline: s.deadline,
    callPrice: s.callPrice,
    peak: s.peak,
    low: s.low,
    now: s.now,
    result: s.result,
    verdict: s.verdict,
    hitAt: s.hitAt ?? undefined,
    hash: s.hash,
    prevHash: s.prevHash,
    tx: "",
    block: 0,
    writtenAt: s.writtenAt,
    seed: s.id,
    sourceUrl: s.url,
    published: true,
  };
}

/** Real public X posts that call ZEC, priced from real daily candles (see lib/app/real-data.ts). */
export const SEED_RECEIPTS: Receipt[] = REAL_RECEIPTS.map(fromReal).reverse();

export const MY_SEED_IDS: number[] = REAL_RECEIPTS.map((r) => r.id);

export const LEDGER_VIEWING_KEY = "zxviews1q0duytgcqqqqpqre26wkl45gvwwwd706g0zl9ctqqtue2u7cer2mqegunuulq2luhq";

/** No caller is verified yet. */
export const VERIFIED = new Set<string>();
export const isVerified = (caller: string) => VERIFIED.has(caller);

export const TOP_CALLERS = REAL_RECEIPTS.map((r) => r.caller);

const hits = REAL_RECEIPTS.filter((r) => r.verdict === "called").length;
/** Counts from the demo ledger itself, nothing extrapolated. */
export const STATS = {
  receipts: REAL_RECEIPTS.length,
  receiptsDelta: 0,
  callers: new Set(REAL_RECEIPTS.map((r) => r.caller)).size,
  callersDelta: 0,
  hitRate: Math.round((hits / REAL_RECEIPTS.length) * 1000) / 10,
  hitRateDelta: 0,
  zecPaid: REAL_RECEIPTS.length * 0.02,
  perDay: [...Array(29).fill(0), REAL_RECEIPTS.length],
  top: REAL_RECEIPTS.map((r) => ({ caller: r.caller, calls: 1, hit: r.verdict === "called" ? 100 : 0, avg: r.result })).sort((a, b) => b.avg - a.avg),
};

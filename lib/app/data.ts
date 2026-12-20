import { rng } from "./prices";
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
  ZPEPE: { symbol: "ZPEPE", name: "ZPEPE", kind: "meme", pair: "ZPEPE/ZEC", unit: "zec", venue: "four.meme, paired with ZEC", contract: "0x3be2…71af", curve: "62% filled, not graduated", marketCap: "$58.2K" },
  ZCAT: { symbol: "ZCAT", name: "ZCAT", kind: "meme", pair: "ZCAT/ZEC", unit: "zec", venue: "four.meme, paired with ZEC", contract: "0x90c4…2d18", curve: "Graduated", marketCap: "$412K" },
} as const satisfies Record<string, Coin>;

export const CALL_PRICE_ZEC_USD = 512.4;

function hex(seed: number, len: number) {
  const r = rng(seed * 7919 + 13);
  let s = "";
  while (s.length < len) s += Math.floor(r() * 16).toString(16);
  return s;
}

const FIXED_WRITTEN: Record<number, string> = {
  4127: "2026-12-20T10:02:00Z",
  4126: "2026-12-20T09:58:00Z",
  4125: "2026-12-20T09:41:00Z",
  4124: "2026-12-20T09:30:00Z",
  4123: "2026-12-20T09:12:00Z",
};

export const LEDGER_HEAD = 4127;

export type LedgerEntry = { id: number; hash: string; prevHash: string; writtenAt: string; tx: string; block: number };

export function ledgerEntry(id: number): LedgerEntry {
  const written = FIXED_WRITTEN[id] ?? new Date(Date.parse("2026-12-20T09:12:00Z") - (4123 - id) * 17 * 60_000).toISOString();
  return { id, hash: hex(id, 64), prevHash: hex(id - 1, 64), writtenAt: written, tx: hex(id + 900, 64), block: 3_184_220 - (LEDGER_HEAD - id) };
}

type Seed = {
  id: number;
  caller: string;
  posted: string;
  text: string;
  coin: keyof typeof COINS;
  dir?: Direction;
  target: string;
  mult: number;
  call: number;
  peak: number;
  low: number;
  now: number;
  verdict: Verdict;
  hitAt?: string;
};

function build(s: Seed): Receipt {
  const dir = s.dir ?? "long";
  const e = ledgerEntry(s.id);
  const posted = new Date(s.posted).getTime();
  return {
    id: s.id,
    caller: s.caller,
    postedAt: s.posted,
    text: s.text,
    coin: COINS[s.coin],
    direction: dir,
    targetLabel: s.target,
    targetMult: s.mult,
    deadline: new Date(posted + 7 * 86_400_000).toISOString(),
    callPrice: s.call,
    peak: s.peak,
    low: s.low,
    now: s.now,
    result: dir === "long" ? s.now / s.call : s.call / s.now,
    verdict: s.verdict,
    hitAt: s.hitAt,
    hash: e.hash,
    prevHash: e.prevHash,
    tx: e.tx,
    block: e.block,
    writtenAt: e.writtenAt,
    seed: s.id,
  };
}

/** Public receipts people chose to share. The first six are also in "My receipts" until the data is cleared. */
export const SEED_RECEIPTS: Receipt[] = [
  build({ id: 4127, caller: "example_caller", posted: "2026-12-18T14:02:00Z", text: "$ZEC breaks $1,000 this week. Loaded my bag.", coin: "ZEC", target: "$1,000", mult: 1.95, call: 512.4, peak: 588.1, low: 455.2, now: 471.3, verdict: "missed" }),
  build({ id: 4126, caller: "moon_dev", posted: "2026-12-09T18:40:00Z", text: "$ZEC to $600 before the new year.", coin: "ZEC", target: "$600", mult: 1.2, call: 480.0, peak: 612.0, low: 466.0, now: 595.2, verdict: "called", hitAt: "2026-12-14T08:20:00Z" }),
  build({ id: 4125, caller: "chart_lady", posted: "2026-12-02T11:15:00Z", text: "ZEC reclaims $560. Shielded supply is climbing.", coin: "ZEC", target: "$560", mult: 1.1, call: 500.0, peak: 566.0, low: 488.0, now: 560.0, verdict: "called", hitAt: "2026-12-06T16:10:00Z" }),
  build({ id: 4124, caller: "example_caller", posted: "2026-11-30T09:00:00Z", text: "$ZEC back under $400 by December. Fading this pump.", coin: "ZEC", dir: "short", target: "under $400", mult: 0.8, call: 498.0, peak: 521.0, low: 446.0, now: 565.9, verdict: "missed" }),
  build({ id: 4123, caller: "alpha_kid", posted: "2026-11-22T21:30:00Z", text: "$ZEC to $900. Number go up.", coin: "ZEC", target: "$900", mult: 1.8, call: 500.0, peak: 524.0, low: 398.0, now: 405.0, verdict: "missed" }),
  build({ id: 4122, caller: "sat_trader", posted: "2026-11-14T07:45:00Z", text: "$ZEC to $450 on the next leg.", coin: "ZEC", target: "$450", mult: 1.1, call: 400.0, peak: 530.0, low: 392.0, now: 524.0, verdict: "called", hitAt: "2026-11-16T12:00:00Z" }),
  build({ id: 4121, caller: "zk_whale", posted: "2026-11-29T08:03:00Z", text: "$ZMOON 3x this week.", coin: "ZMOON", target: "3x from the call", mult: 3, call: 0.000412, peak: 0.0014, low: 0.000398, now: 0.001154, verdict: "called", hitAt: "2026-12-01T10:15:00Z" }),
  build({ id: 4120, caller: "alpha_kid", posted: "2026-11-22T21:30:00Z", text: "$SHIELD 5x by Friday.", coin: "SHIELD", target: "5x by Friday", mult: 5, call: 0.00021, peak: 0.00027, low: 0.00006, now: 0.000071, verdict: "missed" }),
  build({ id: 4119, caller: "chain_nina", posted: "2026-11-18T13:20:00Z", text: "ZEC to $650. Zcash is the quiet winner.", coin: "ZEC", target: "$650", mult: 1.3, call: 500.0, peak: 705.0, low: 492.0, now: 705.0, verdict: "called", hitAt: "2026-11-23T09:00:00Z" }),
  build({ id: 4118, caller: "memeking", posted: "2026-11-10T19:10:00Z", text: "$ZMOON 2x easy.", coin: "ZMOON", target: "2x from the call", mult: 2, call: 0.00031, peak: 0.00036, low: 0.00012, now: 0.00014, verdict: "missed" }),
  build({ id: 4117, caller: "zcash_daily", posted: "2026-12-16T09:30:00Z", text: "ZEC to $560. Shielded pool keeps growing.", coin: "ZEC", target: "$560", mult: 1.12, call: 500.0, peak: 571.0, low: 494.0, now: 566.0, verdict: "called", hitAt: "2026-12-17T20:00:00Z" }),
  build({ id: 4116, caller: "orchard_ape", posted: "2026-12-15T17:12:00Z", text: "$ZPEPE 4x by the weekend. Not financial advice.", coin: "ZPEPE", target: "4x from the call", mult: 4, call: 0.00018, peak: 0.00061, low: 0.00011, now: 0.00052, verdict: "called", hitAt: "2026-12-16T22:40:00Z" }),
  build({ id: 4115, caller: "shielded_sam", posted: "2026-12-14T12:05:00Z", text: "ZEC under $450 this week. Sell the news.", coin: "ZEC", dir: "short", target: "under $450", mult: 0.9, call: 500.0, peak: 524.0, low: 462.0, now: 489.0, verdict: "missed" }),
  build({ id: 4114, caller: "halo_hank", posted: "2026-12-12T20:44:00Z", text: "$ZEC reclaims $540 before Monday.", coin: "ZEC", target: "$540", mult: 1.08, call: 500.0, peak: 548.0, low: 497.0, now: 541.0, verdict: "called", hitAt: "2026-12-13T08:10:00Z" }),
  build({ id: 4113, caller: "nina_charts", posted: "2026-12-11T10:00:00Z", text: "ZEC $700 by year end. Chart says so.", coin: "ZEC", target: "$700", mult: 1.4, call: 500.0, peak: 566.0, low: 481.0, now: 501.0, verdict: "missed" }),
  build({ id: 4112, caller: "pool_party", posted: "2026-12-10T15:20:00Z", text: "$ZCAT 2x easy, already graduated.", coin: "ZCAT", target: "2x from the call", mult: 2, call: 0.0021, peak: 0.0049, low: 0.0019, now: 0.0044, verdict: "called", hitAt: "2026-12-11T05:00:00Z" }),
  build({ id: 4111, caller: "sapling_sue", posted: "2026-12-08T08:15:00Z", text: "ZEC to $620 on the next leg.", coin: "ZEC", target: "$620", mult: 1.24, call: 500.0, peak: 603.0, low: 491.0, now: 598.0, verdict: "missed" }),
  build({ id: 4110, caller: "moon_dev", posted: "2026-12-06T19:30:00Z", text: "$ZMOON 5x this week, I am all in.", coin: "ZMOON", target: "5x from the call", mult: 5, call: 0.00026, peak: 0.00094, low: 0.00022, now: 0.00071, verdict: "missed" }),
  build({ id: 4109, caller: "zk_whale", posted: "2026-12-05T13:00:00Z", text: "ZEC $580 before the 10th.", coin: "ZEC", target: "$580", mult: 1.16, call: 500.0, peak: 590.0, low: 498.0, now: 584.0, verdict: "called", hitAt: "2026-12-08T11:30:00Z" }),
  build({ id: 4108, caller: "chain_nina", posted: "2026-12-04T09:45:00Z", text: "ZEC drops under $480 by Friday.", coin: "ZEC", dir: "short", target: "under $480", mult: 0.96, call: 500.0, peak: 511.0, low: 474.0, now: 482.0, verdict: "called", hitAt: "2026-12-06T07:20:00Z" }),
  build({ id: 4107, caller: "memeking", posted: "2026-12-03T22:10:00Z", text: "$ZPEPE 3x tonight.", coin: "ZPEPE", target: "3x from the call", mult: 3, call: 0.00022, peak: 0.00041, low: 0.00009, now: 0.00012, verdict: "missed" }),
  build({ id: 4106, caller: "sat_trader", posted: "2026-12-01T06:55:00Z", text: "$ZEC to $520, then a pullback.", coin: "ZEC", target: "$520", mult: 1.04, call: 500.0, peak: 530.0, low: 488.0, now: 521.0, verdict: "called", hitAt: "2026-12-02T10:00:00Z" }),
  build({ id: 4105, caller: "orchard_ape", posted: "2026-11-27T11:11:00Z", text: "ZEC $480 floor. Not going lower.", coin: "ZEC", target: "$480", mult: 0.96, call: 500.0, peak: 512.0, low: 471.0, now: 488.0, verdict: "called", hitAt: "2026-11-28T09:00:00Z" }),
  build({ id: 4104, caller: "halo_hank", posted: "2026-11-25T16:40:00Z", text: "$ZCAT 3x on the Zcash narrative.", coin: "ZCAT", target: "3x from the call", mult: 3, call: 0.0014, peak: 0.0023, low: 0.0011, now: 0.0016, verdict: "missed" }),
];

export const MY_SEED_IDS = [4127, 4126, 4125, 4124, 4123, 4122];

export const LEDGER_VIEWING_KEY = "zxviews1q0duytgcqqqqpqre26wkl45gvwwwd706g0zl9ctqqtue2u7cer2mqegunuulq2luhq";

export const VERIFIED = new Set(["moon_dev", "chart_lady", "zk_whale", "chain_nina", "zcash_daily", "sat_trader", "nina_charts", "pool_party"]);
export const isVerified = (caller: string) => VERIFIED.has(caller);

export const TOP_CALLERS = ["moon_dev", "chart_lady", "zk_whale", "example_caller", "alpha_kid"];

export const STATS = {
  receipts: 4127,
  receiptsDelta: 12.4,
  callers: 1802,
  callersDelta: 8.1,
  hitRate: 18.6,
  hitRateDelta: -2.3,
  zecPaid: 82.54,
  perDay: [96, 112, 104, 131, 120, 98, 87, 142, 160, 151, 139, 118, 125, 177, 231, 204, 188, 170, 149, 133, 156, 168, 190, 198, 176, 160, 182, 205, 214, 199],
  top: [
    { caller: "moon_dev", calls: 58, hit: 58, avg: 1.18 },
    { caller: "chart_lady", calls: 44, hit: 44, avg: 1.09 },
    { caller: "zk_whale", calls: 37, hit: 43, avg: 1.04 },
    { caller: "example_caller", calls: 28, hit: 25, avg: 1.0 },
    { caller: "alpha_kid", calls: 61, hit: 18, avg: 0.86 },
  ],
};

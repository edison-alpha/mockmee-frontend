import { CALL_PRICE_ZEC_USD, COINS, ledgerEntry } from "./data";
import { rng } from "./prices";
import { REAL_RECEIPTS, ZEC_DAILY, ZEC_NOW } from "./real-data";
import type { Draft, ParseResult, Parsed, Payment, Receipt } from "./types";

/*
 * Stand-ins for the services that do not exist yet: the AI read (paid through Overpay), the payment watcher and the
 * notary write. Each one keeps the shape of the real call so the screens do not change when the backend arrives.
 */

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

const LINK = /^(?:https?:\/\/)?(?:www\.)?(?:x|twitter)\.com\/([A-Za-z0-9_]{1,15})\/status\/(\d+)/i;

export function parseLink(input: string): { caller: string; id: string } | null {
  const m = input.trim().match(LINK);
  return m ? { caller: m[1], id: m[2] } : null;
}

export type Mode = "link" | "text" | "shot";

/** Pasted text has no post time, so it is priced from the latest full week of real candles. */
const POSTED = "2026-12-13T12:00:00Z";

function targetFrom(text: string, call: number): { label: string; mult: number } {
  const dollars = text.match(/\$(\d[\d,]*(?:\.\d+)?)(?![a-z])/i);
  if (dollars) {
    const v = Number(dollars[1].replace(/,/g, ""));
    if (v > 0) return { label: `$${v.toLocaleString("en-US")}`, mult: v / call };
  }
  const x = text.match(/(\d+(?:\.\d+)?)\s*x\b/i);
  if (x) return { label: `${x[1]}x from the call`, mult: Number(x[1]) };
  return { label: "$1,000", mult: 1000 / call };
}

function buildParsed(caller: string, text: string, meme: boolean): Parsed {
  const day = ZEC_DAILY.find(([d]) => d === POSTED.slice(0, 10));
  const zecCall = day ? day[1] : CALL_PRICE_ZEC_USD;
  const t = targetFrom(text, zecCall);
  const short = /\b(short|under|below|dump|drops?|fade|fading)\b/i.test(text);
  const coin = meme ? COINS.ZMOON : COINS.ZEC;
  const callPrice = meme ? 0.000412 : zecCall;
  const posted = new Date(POSTED).getTime();
  return {
    caller,
    text,
    postedAt: POSTED,
    coin,
    direction: short ? "short" : "long",
    targetLabel: meme && !/x\b/i.test(t.label) ? `${t.mult.toFixed(0)}x from the call` : t.label,
    targetMult: meme ? Math.max(t.mult, 1.5) : t.mult,
    callPrice,
    deadline: new Date(posted + 7 * 86_400_000).toISOString(),
  };
}

/** Real posts the demo can open by link. Text and times are copied from the public posts on X. */
const REAL_POSTS = new Map<string, (typeof REAL_RECEIPTS)[number]>(REAL_RECEIPTS.map((r) => [r.statusId, r]));

/** BSCN's public launch post for $CASH, a ZRC-20 inscription token on Zcash (24 Sep 2026). */
const CASH_POST = {
  statusId: "2102069566578815450",
  caller: "BSCNews",
  text: "JUST IN: $CASH is launching on Zcash in 2 days. 1,000 $CASH = 0.005 $ZEC.",
};

function parsedFromReal(r: (typeof REAL_RECEIPTS)[number]): Parsed {
  return {
    caller: r.caller,
    text: r.text,
    postedAt: r.postedAt,
    coin: COINS.ZEC,
    direction: r.direction,
    targetLabel: r.targetLabel,
    targetMult: r.targetMult,
    callPrice: r.callPrice,
    deadline: r.deadline,
  };
}

/**
 * Reads one post. Links to the real posts in real-data.ts open with their real text; the $CASH post is found but
 * cannot be priced, because no ZRC-20 token on Zcash has on-chain trades yet. Other links cannot be opened in the
 * demo (the AI read through Overpay is the production path). Pasted text is read with simple rules and priced from
 * the real candles.
 */
export async function readPost(mode: Mode, input: string): Promise<ParseResult> {
  await wait(1500);
  const raw = input.trim();
  let caller = "pasted_text";
  let text = raw;

  if (mode === "link") {
    const link = parseLink(raw);
    if (!link) return { status: "invalid" };
    if (link.id === CASH_POST.statusId) {
      return {
        status: "unpriced",
        caller: CASH_POST.caller,
        text: CASH_POST.text,
        coin: COINS.CASH,
        reason: "$CASH is a ZRC-20 inscription on Zcash. No market has on-chain trades for it yet, so there is no price to check against. You are not charged.",
      };
    }
    const real = REAL_POSTS.get(link.id);
    if (!real) return { status: "unreadable" };
    return { status: "found", parsed: parsedFromReal(real) };
  }

  if (!raw) return { status: "invalid" };
  if (mode === "shot") caller = "from_screenshot";
  if (!/\$[a-z]{2,10}|zec|zcash/i.test(raw)) return { status: "none", caller, text };
  if (/\$(cash|zord|zero)\b/i.test(raw)) {
    return { status: "unpriced", caller, text, coin: COINS.CASH, reason: "This is a ZRC-20 inscription token on Zcash. No market has on-chain trades for it yet, so there is no price to check against. You are not charged." };
  }
  return { status: "found", parsed: buildParsed(caller, text, false) };
}

function addr() {
  const r = rng(Date.now() % 100000);
  const chars = "0123456789abcdefghjkmnpqrstuvwxyz";
  let s = "u1";
  for (let i = 0; i < 40; i++) s += chars[Math.floor(r() * chars.length)];
  return s;
}

export function createPayment(amount = 0.02): Payment {
  const now = Date.now();
  return { id: `pay_${now.toString(36)}`, address: addr(), amount, received: 0, confirmations: 0, createdAt: now, expiresAt: now + 15 * 60_000, status: "waiting" };
}

export const ZEC_USD = ZEC_NOW.usd;
export const usdOf = (zec: number) => `$${(zec * ZEC_USD).toFixed(2)}`;

export const MAKING_STEPS = [
  { key: "prices", title: "Get prices", body: "Real ZEC/USD daily candles (Yahoo Finance and CoinGecko)" },
  { key: "result", title: "Work out the result", body: "Peak, low, now and the $100 result" },
  { key: "notarize", title: "Notarize on Zcash", body: "Chain the receipt hash (testnet write simulated in this demo)" },
  { key: "memo", title: "Send memo to your wallet", body: "A copy that only you can read" },
] as const;

/** Builds the finished receipt for a paid draft from the real daily candles (same rules as scripts/real-data/gen.py). */
export function makeReceipt(draft: Draft, id: number): Receipt {
  const p = draft.parsed;
  const long = p.direction === "long";
  const d0 = p.postedAt.slice(0, 10);
  const d1 = p.deadline.slice(0, 10);
  const win = ZEC_DAILY.filter(([d]) => d >= d0 && d <= d1);
  const first = win[0];
  const callPrice = first ? first[1] : p.callPrice;
  const peak = win.length ? Math.max(...win.map((c) => c[2])) : callPrice;
  const low = win.length ? Math.min(...win.map((c) => c[3])) : callPrice;
  const now = win.length ? win[win.length - 1][4] : ZEC_NOW.usd;
  const target = callPrice * p.targetMult;
  const hitDay = win.find((c) => (long ? c[2] >= target : c[3] <= target));
  const e = ledgerEntry(id);
  return {
    id,
    caller: p.caller,
    postedAt: p.postedAt,
    text: p.text,
    coin: p.coin,
    direction: p.direction,
    targetLabel: p.targetLabel,
    targetMult: p.targetMult,
    deadline: p.deadline,
    callPrice,
    peak,
    low,
    now,
    result: long ? now / callPrice : callPrice / now,
    verdict: hitDay ? "called" : "missed",
    hitAt: hitDay ? `${hitDay[0]}T12:00:00Z` : undefined,
    hash: e.hash,
    prevHash: e.prevHash,
    tx: e.tx,
    block: e.block,
    writtenAt: new Date().toISOString(),
    seed: id,
    published: !!draft.publish,
  };
}

/** Report card for one caller: only the real calls we have for that handle. Nothing is made up to fill the card. */
export function reportFor(handle: string, count: number, base: Receipt[]): Receipt[] {
  return base.filter((r) => r.caller.toLowerCase() === handle.toLowerCase()).slice(0, count);
}

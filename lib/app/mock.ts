import { CALL_PRICE_ZEC_USD, COINS, ledgerEntry } from "./data";
import { rng } from "./prices";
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

const POSTED = "2026-12-18T14:02:00Z";

function targetFrom(text: string): { label: string; mult: number } {
  const dollars = text.match(/\$(\d[\d,]*(?:\.\d+)?)(?![a-z])/i);
  if (dollars) {
    const v = Number(dollars[1].replace(/,/g, ""));
    if (v > 0) return { label: `$${v.toLocaleString("en-US")}`, mult: v / CALL_PRICE_ZEC_USD };
  }
  const x = text.match(/(\d+(?:\.\d+)?)\s*x\b/i);
  if (x) return { label: `${x[1]}x from the call`, mult: Number(x[1]) };
  return { label: "$1,000", mult: 1000 / CALL_PRICE_ZEC_USD };
}

function buildParsed(caller: string, text: string, meme: boolean): Parsed {
  const t = targetFrom(text);
  const short = /\b(short|under|below|dump|drops?|fade|fading)\b/i.test(text);
  const coin = meme ? COINS.ZMOON : COINS.ZEC;
  const callPrice = meme ? 0.000412 : CALL_PRICE_ZEC_USD;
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

/**
 * Reads one post. Keywords in the input pick the outcome so every state on the screen can be reached:
 * "deleted" or "private" cannot be opened, "nocall" names no token, "two" matches two tickers, "zmoon" is a meme coin.
 */
export async function readPost(mode: Mode, input: string): Promise<ParseResult> {
  await wait(1500);
  const raw = input.trim();
  const low = raw.toLowerCase();
  let caller = "example_caller";
  let text = "$ZEC breaks $1,000 this week. Loaded my bag.";

  if (mode === "link") {
    const link = parseLink(raw);
    if (!link) return { status: "invalid" };
    if (/deleted|private/.test(low)) return { status: "unreadable" };
    caller = link.caller;
    if (/zmoon|meme/.test(low)) text = "$ZMOON 3x this week.";
    else if (/short|under/.test(low)) text = "$ZEC back under $400 by December. Fading this pump.";
  } else {
    if (!raw) return { status: "invalid" };
    caller = mode === "shot" ? "from_screenshot" : "pasted_text";
    text = raw;
  }

  if (/nocall|notoken/.test(low) || (mode !== "link" && !/\$[a-z]{2,10}|zec|zcash/i.test(raw))) {
    return { status: "none", caller, text: mode === "link" ? "$EXAMPLE is sending to 50x this week. Loaded up." : text };
  }
  const meme = /zmoon|meme/i.test(low) || /\$zmoon/i.test(text);
  const parsed = buildParsed(caller, text, meme);
  if (/\btwo\b|both/.test(low)) {
    return {
      status: "ambiguous",
      parsed,
      options: [
        { coin: COINS.ZEC, note: "Priced in USD", volume: "$4.1M" },
        { coin: { ...COINS.ZEC, pair: "ZEC/BTC" }, note: "Priced in BTC", volume: "$38K" },
      ],
    };
  }
  return { status: "found", parsed };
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

export const ZEC_USD = 471.3;
export const usdOf = (zec: number) => `$${(zec * ZEC_USD).toFixed(2)}`;

export const MAKING_STEPS = [
  { key: "prices", title: "Get prices", body: "1,440 one-minute candles from CoinGecko" },
  { key: "result", title: "Work out the result", body: "Peak, low, now and the $100 result" },
  { key: "notarize", title: "Notarize on Zcash", body: "Write the receipt hash to the public ledger" },
  { key: "memo", title: "Send memo to your wallet", body: "A copy that only you can read" },
] as const;

/** Builds the finished receipt for a paid draft. The numbers are a seeded stand-in for the real candles. */
export function makeReceipt(draft: Draft, id: number): Receipt {
  const p = draft.parsed;
  const r = rng(id * 31 + 7);
  const long = p.direction === "long";
  const spread = p.coin.kind === "meme" ? 1.6 : 0.2;
  const peak = p.callPrice * (1 + (0.06 + r() * spread) * (long ? 1 : 0.3));
  const low = p.callPrice * (1 - (0.05 + r() * spread * 0.6) * (long ? 0.6 : 1));
  const now = p.callPrice * (0.82 + r() * (p.coin.kind === "meme" ? 2.4 : 0.4));
  const hit = long ? peak >= p.callPrice * p.targetMult : low <= p.callPrice * p.targetMult;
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
    callPrice: p.callPrice,
    peak,
    low,
    now,
    result: long ? now / p.callPrice : p.callPrice / now,
    verdict: hit ? "called" : "missed",
    hitAt: hit ? new Date(new Date(p.postedAt).getTime() + 86_400_000).toISOString() : undefined,
    hash: e.hash,
    prevHash: e.prevHash,
    tx: e.tx,
    block: e.block,
    writtenAt: new Date().toISOString(),
    seed: id,
    published: !!draft.publish,
  };
}

/** Report card for one caller: the last few calls, drawn from the posts that were entered. */
export function reportFor(handle: string, count: number, base: Receipt[]): Receipt[] {
  const mine = base.filter((r) => r.caller === handle);
  if (mine.length >= count) return mine.slice(0, count);
  const out = [...mine];
  const r = rng(handle.length * 977 + count);
  for (let i = out.length; i < count; i++) {
    const id = 4100 - i - handle.length;
    const call = 480 + r() * 60;
    const dir = r() > 0.75 ? "short" : "long";
    const target = Math.round((call * (dir === "long" ? 1.1 + r() * 0.5 : 0.78)) / 10) * 10;
    const now = call * (0.85 + r() * 0.35);
    const peak = call * (1.05 + r() * 0.2);
    const low = call * (0.85 + r() * 0.1);
    const hit = dir === "long" ? peak >= target : low <= target;
    const e = ledgerEntry(id);
    const posted = new Date(Date.parse("2026-12-18T14:02:00Z") - i * 6 * 86_400_000 - r() * 86_400_000).toISOString();
    out.push({
      id,
      caller: handle,
      postedAt: posted,
      text: `$ZEC ${dir === "long" ? "to" : "under"} $${target}`,
      coin: COINS.ZEC,
      direction: dir,
      targetLabel: `${dir === "short" ? "under " : ""}$${target}`,
      targetMult: target / call,
      deadline: new Date(Date.parse(posted) + 7 * 86_400_000).toISOString(),
      callPrice: call,
      peak,
      low,
      now,
      result: dir === "long" ? now / call : call / now,
      verdict: hit ? "called" : "missed",
      hash: e.hash,
      prevHash: e.prevHash,
      tx: e.tx,
      block: e.block,
      writtenAt: posted,
      seed: id,
    });
  }
  return out;
}

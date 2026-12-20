export type Coin = {
  symbol: string;
  name: string;
  kind: "native" | "meme";
  /** Quote pair shown next to the coin, e.g. ZEC/USD or ZMOON/ZEC. */
  pair: string;
  /** Unit prices are shown in. */
  unit: "usd" | "zec";
  venue?: string;
  contract?: string;
  curve?: string;
  marketCap?: string;
};

export type Direction = "long" | "short";
export type Verdict = "called" | "missed";

export type Receipt = {
  /** Ledger entry number. */
  id: number;
  caller: string;
  postedAt: string;
  text: string;
  coin: Coin;
  direction: Direction;
  /** What the caller said, e.g. "$1,000" or "3x". */
  targetLabel: string;
  /** Target as a multiple of the call price. */
  targetMult: number;
  deadline: string;
  callPrice: number;
  peak: number;
  low: number;
  now: number;
  /** Result at the deadline as a multiple of the call price (short calls are inverted). */
  result: number;
  verdict: Verdict;
  hitAt?: string;
  hash: string;
  prevHash: string;
  tx: string;
  block: number;
  writtenAt: string;
  seed: number;
  /** True while the ledger write has not finished. */
  pendingNotary?: boolean;
  /** Link to the original public post, when we have it. */
  sourceUrl?: string;
  /** Listed on Explore and in the caller report card. Anything but `true` is private: still in the ledger, only reachable by its link. */
  published?: boolean;
};

export type Parsed = {
  caller: string;
  text: string;
  postedAt: string;
  coin: Coin;
  direction: Direction;
  targetLabel: string;
  targetMult: number;
  callPrice: number;
  deadline: string;
};

export type ParseResult =
  | { status: "found"; parsed: Parsed }
  | { status: "ambiguous"; parsed: Parsed; options: { coin: Coin; note: string; volume: string }[] }
  | { status: "none"; caller: string; text: string }
  | { status: "unpriced"; caller: string; text: string; coin: Coin; reason: string }
  | { status: "invalid" }
  | { status: "unreadable" };

export type PayStatus = "waiting" | "confirming" | "expired" | "underpaid" | "confirmed";

export type Payment = {
  id: string;
  address: string;
  amount: number;
  received: number;
  confirmations: number;
  createdAt: number;
  expiresAt: number;
  status: PayStatus;
};

export type Draft = {
  parsed: Parsed;
  memoAddress: string;
  publish?: boolean;
};

export type Settings = {
  memoAddress: string;
  showUsd: boolean;
};

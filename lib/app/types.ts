export type SignedRecord<T = Record<string, unknown>> = {
  body: T;
  sha256: string;
  signature: string;
  key_id: string;
};

type Sample = { at: string; usd: string };
export type PostRecord = SignedRecord<{
  kind: "mockmee.post.v1";
  text_source: string;
  symbols?: string[];
  contracts?: string[];
  posted_at: string;
  observed_at: string;
  post_url?: string;
  caller: string;
  text: string;
  zec_usd?: { source: string; first: Sample; last: Sample };
}>;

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
export type Verdict = "called" | "missed" | "unscored";

export type Receipt = {
  evidence?: PostRecord["body"];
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
  peakAt?: string;
  lowAt?: string;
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
  /** True while the ledger write has not finished. */
  pendingNotary?: boolean;
  /** Listed on Explore and in the caller report card. Anything but `true` is private: still in the ledger, only reachable by its link. */
  published?: boolean;
  /** Random key in the share link. Required to open a private receipt. */
  accessKey?: string;
  /** Proves the receipt is yours. Kept on this device only. */
  ownerToken?: string;
  /** The caller's X account is verified. */
  xVerified?: boolean;
  /** How many receipts were issued for the same post. */
  checks?: number;
  /** Trend line for list rows, from the API. */
  spark?: number[];
  /** Fields the payer changed from the AI read. */
  editedFields?: string[];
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
  | { status: "found"; parsed: Parsed; readId: string; xVerified?: boolean }
  | { status: "ambiguous"; parsed: Parsed; readId: string; xVerified?: boolean; options: { coin: Coin; note: string; volume: string }[] }
  | { status: "none"; caller: string; text: string; record?: PostRecord; details?: { message: string; symbols?: string[]; contracts?: string[] } }
  | { status: "invalid" }
  | { status: "unreadable" };

export type PayStatus = "waiting" | "confirming" | "expired" | "underpaid" | "confirmed";

export type Payment = {
  id: string;
  /** Secret that lets this browser read the order. */
  token: string;
  /** zcash: payment link (ZIP-321). */
  uri: string;
  usd: string;
  confirmationsRequired: number;
  address: string;
  amount: number;
  received: number;
  confirmations: number;
  createdAt: number;
  expiresAt: number;
  status: PayStatus;
};

export type Draft = { kind: "evidence"; publish: false } | {
  kind?: "prediction";
  parsed: Parsed;
  /** Id of the AI read this draft came from. */
  readId: string;
  /** Fields the payer changed after the read. */
  edited: string[];
  memoAddress: string;
  publish?: boolean;
};

export type Settings = {
  memoAddress: string;
  showUsd: boolean;
};

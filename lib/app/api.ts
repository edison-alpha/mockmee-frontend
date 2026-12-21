/**
 * Klien backend mockme. Semua request lewat proxy Next di /api/mockmee (lihat next.config.ts),
 * jadi alamat backend tidak masuk ke bundle dan tidak butuh CORS.
 * Bentuk request dan respons mengikuti docs/PRD.md, bagian "Spesifikasi API".
 * Angka desimal dikirim sebagai string dan diubah ke number di sini.
 */
import type { Coin, Direction, ParseResult, Parsed, Receipt, Verdict } from "./types";

const BASE = "/api/mockmee";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public code?: string,
  ) {
    super(message);
  }
  /** 503: backend hidup tapi belum siap, atau layanan AI/harga sedang mati. */
  get unavailable() {
    return this.status === 503 || this.status === 0;
  }
  get notFound() {
    return this.status === 404;
  }
}

async function call<T>(path: string, init?: RequestInit & { token?: string }): Promise<T> {
  const { token, ...rest } = init ?? {};
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      ...rest,
      headers: { ...(rest.body ? { "content-type": "application/json" } : {}), ...(token ? { authorization: `Bearer ${token}` } : {}), ...rest.headers },
      cache: "no-store",
    });
  } catch {
    throw new ApiError(0, "Cannot reach the mockme backend.");
  }
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const e = body?.error;
    throw new ApiError(res.status, (typeof e === "string" ? e : e?.message) ?? res.statusText, typeof e === "object" ? e?.code : undefined);
  }
  return body as T;
}

const post = <T>(path: string, body: unknown, token?: string) => call<T>(path, { method: "POST", body: JSON.stringify(body), token });
const num = (v: unknown) => Number(v);
const qs = (o: Record<string, string | number | undefined | null>) => {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(o)) if (v != null && v !== "") p.set(k, String(v));
  const s = p.toString();
  return s ? `?${s}` : "";
};

/* ---------- raw shapes ---------- */

export type ApiCoin = { symbol: string; name: string; kind: "native" | "meme"; pair: string; unit: "usd" | "zec"; venue?: string; contract?: string; curve?: string; market_cap?: string };

export type ApiParsed = {
  caller: string;
  text: string;
  posted_at: string;
  coin: ApiCoin;
  direction: Direction;
  target_label: string;
  target_mult: string;
  call_price: string;
  deadline: string;
};

export type ApiReceipt = {
  evidence?: Receipt["evidence"];
  seq: number;
  caller: string;
  posted_at: string;
  text: string;
  coin: ApiCoin;
  direction: Direction;
  target_label: string;
  target_mult: string;
  deadline: string;
  call_price: string;
  peak: string;
  peak_at?: string;
  low_at?: string;
  low: string;
  now: string;
  result: string;
  verdict: Verdict;
  hit_at?: string | null;
  hash: string;
  prev_hash: string;
  txid: string;
  block: number;
  written_at: string;
  pending_notary?: boolean;
  published?: boolean;
  x_verified?: boolean;
  checks?: number;
  spark?: number[];
  edited_fields?: string[];
  access_key?: string;
  owner_token?: string;
};

const toCoin = (c: ApiCoin): Coin => ({ symbol: c.symbol, name: c.name, kind: c.kind, pair: c.pair, unit: c.unit, venue: c.venue, contract: c.contract, curve: c.curve, marketCap: c.market_cap });

const toParsed = (p: ApiParsed): Parsed => ({
  caller: p.caller,
  text: p.text,
  postedAt: p.posted_at,
  coin: toCoin(p.coin),
  direction: p.direction,
  targetLabel: p.target_label,
  targetMult: num(p.target_mult),
  callPrice: num(p.call_price),
  deadline: p.deadline,
});

export const toReceipt = (r: ApiReceipt): Receipt => ({
  evidence: r.evidence,
  id: r.seq,
  caller: r.caller,
  postedAt: r.posted_at,
  text: r.text,
  coin: toCoin(r.coin),
  direction: r.direction,
  targetLabel: r.target_label,
  targetMult: num(r.target_mult),
  deadline: r.deadline,
  callPrice: num(r.call_price),
  peak: num(r.peak),
  peakAt: r.peak_at,
  lowAt: r.low_at,
  low: num(r.low),
  now: num(r.now),
  result: num(r.result),
  verdict: r.verdict,
  hitAt: r.hit_at ?? undefined,
  hash: r.hash,
  prevHash: r.prev_hash,
  tx: r.txid,
  block: r.block,
  writtenAt: r.written_at,
  pendingNotary: r.pending_notary,
  published: r.published,
  xVerified: r.x_verified,
  checks: r.checks,
  spark: r.spark,
  editedFields: r.edited_fields,
  accessKey: r.access_key,
  ownerToken: r.owner_token,
});

/* ---------- health, quote ---------- */

export type Health = { status: string; network: string; checkout_enabled: boolean; pricing_configured: boolean };
export type Quote = { amount_zec: string; usd: string; zec_usd: string };

/* ---------- reads and orders ---------- */

export type ReadInput =
  | { kind: "x_url"; value: string }
  | { kind: "text"; value: string; posted_at: string }
  | { kind: "ocr_text"; value: string; posted_at: string };

type ApiRead =
  | { status: "found"; read_id: string; parsed: ApiParsed; caller_meta?: { x_verified?: boolean } }
  | { status: "ambiguous"; read_id: string; parsed: ApiParsed; options: { coin: ApiCoin; note: string; volume: string }[]; caller_meta?: { x_verified?: boolean } }
  | Extract<ParseResult, { status: "none" }>
  | { status: "invalid" }
  | { status: "unreadable" };

function toParseResult(r: ApiRead): ParseResult {
  if (r.status === "found") return { status: "found", parsed: toParsed(r.parsed), readId: r.read_id, xVerified: r.caller_meta?.x_verified };
  if (r.status === "ambiguous")
    return { status: "ambiguous", parsed: toParsed(r.parsed), readId: r.read_id, xVerified: r.caller_meta?.x_verified, options: r.options.map((o) => ({ coin: toCoin(o.coin), note: o.note, volume: o.volume })) };
  return r;
}

export type OrderRequest = { evidence: import("./types").PostRecord } | {
  read_id: string;
  confirmed: { coin: { symbol: string; pair: string }; direction: Direction; target_label: string; target_mult: string; deadline: string };
  edited_fields: string[];
  publish: boolean;
  return_address: string | null;
};

export type OrderPay = { address: string; amount_zec: string; usd: string; zip321_uri: string; expires_at: string; confirmations_required: number };
export type OrderCreated = { order_id: string; order_token: string; status: "waiting"; pay: OrderPay };

/** Where an order is. `stage` is only set after payment is confirmed. */
export type OrderState = {
  order_id: string;
  status: "waiting" | "underpaid" | "confirming" | "confirmed" | "expired" | "failed" | "late_payment";
  received_zec: string;
  remaining_zec?: string;
  confirmations: number;
  confirmations_required: number;
  expires_at: string;
  stage?: "pricing" | "computing" | "notarizing" | "memo" | "done";
  /** Report orders only: posts finished so far. */
  progress?: { done: number; total: number };
  notarize_delayed?: boolean;
  receipt?: { seq: number; access_key: string; owner_token: string; pending_notary?: boolean };
  pay?: OrderPay;
};

/* ---------- ledger, explore, verify, restore, report ---------- */

export type LedgerEntry = { id: number; hash: string; prevHash: string; writtenAt: string; tx: string; block: number; publicTx?: string; publicBlock?: number; publicAddress?: string };
type ApiLedgerEntry = { seq: number; receipt_hash: string; prev_hash: string; written_at: string; txid: string; block: number; public_txid?: string; public_block?: number; public_address?: string };
const toEntry = (e: ApiLedgerEntry): LedgerEntry => ({ id: e.seq, hash: e.receipt_hash, prevHash: e.prev_hash, writtenAt: e.written_at, tx: e.txid, block: e.block, publicTx: e.public_txid, publicBlock: e.public_block, publicAddress: e.public_address });

export type LedgerHead = { headSeq: number; entries: number; chainIntact: boolean; viewingKey: string; lastBlock: number };

export type StatsRange = "24h" | "30d" | "all";
export type LedgerStats = {
  tiles: { receipts: { value: number; delta_pct?: number }; callers: { value: number; delta_pct?: number }; hit_rate: { value: number; delta_pct?: number }; zec_paid: { value: string } };
  per_day: { receipts: number[]; callers: number[]; zec_paid: number[] };
  top_callers: { caller: string; calls: number; hit_rate_pct: number; avg_result: string; spark?: number[] }[];
};

export type TopCaller = { caller: string; calls: number; avg: number; best: Receipt; xVerified: boolean };

export type Sort = "latest" | "gain" | "checked";
export type VerifyOutcome =
  | { outcome: "signed"; hash: string; label: string; text: string }
  | { outcome: "ok"; pending?: boolean; seq: number; checks: { label: string; ok: boolean; value: string }[]; receipt: Receipt | null }
  | { outcome: "tampered"; seq: number; checks: { label: string; ok: boolean; value: string }[]; claimedHash: string; claimedResult: number; receipt: Receipt | null }
  | { outcome: "missing"; seq: number; headSeq: number }
  | { outcome: "bad"; message: string };

export type RestoreResult = { ok: Receipt[]; problem?: { kind: string; title: string; body: string; tampered?: number } };

export type SeriesPoint = { t: number; p: number };
export type ReportOrder = { order_id: string; order_token: string; handle: string; count: number; pay: OrderPay };

export const api = {
  health: () => call<Health>("/v1/health"),
  quote: () => call<Quote>("/v1/quote"),

  read: async (input: ReadInput) => toParseResult(await post<ApiRead>("/v1/reads", { input })),
  createOrder: (req: OrderRequest) => post<OrderCreated>("/v1/orders", req),
  order: (id: string, token: string) => call<OrderState>(`/v1/orders/${id}`, { token }),
  renew: (id: string, token: string) => post<OrderState>(`/v1/orders/${id}/renew`, {}, token),
  cancel: (id: string, token: string) => call<void>(`/v1/orders/${id}`, { method: "DELETE", token }),
  returnAddress: (id: string, token: string, address: string) => post<void>(`/v1/orders/${id}/return-address`, { address }, token),

  receipt: async (seq: number, key?: string) => toReceipt(await call<ApiReceipt>(`/v1/receipts/${seq}${qs({ key })}`)),
  proof: (seq: number, key?: string) => call<import("./types").SignedRecord>(`/v1/receipts/${seq}/signed${qs({ key })}`),
  series: async (seq: number, key?: string) => (await call<{ points: { t: string; p: string }[] }>(`/v1/receipts/${seq}/series${qs({ key })}`)).points.map((p): SeriesPoint => ({ t: Date.parse(p.t), p: num(p.p) })),
  publish: (seq: number, ownerToken: string) => post<void>(`/v1/receipts/${seq}/publish`, {}, ownerToken),
  receipts: async (q: { kind?: "native" | "meme"; sort?: Sort; verdict?: Verdict; caller?: string; limit?: number }) =>
    (await call<{ items: ApiReceipt[] }>(`/v1/receipts${qs({ ...q, limit: q.limit ?? 30 })}`)).items.map(toReceipt),
  topCallers: async (): Promise<TopCaller[]> =>
    (await call<{ items: { caller: string; calls: number; avg_result: string; best_receipt: ApiReceipt; x_verified: boolean }[] }>("/v1/explore/top-callers")).items.map((t) => ({ caller: t.caller, calls: t.calls, avg: num(t.avg_result), best: toReceipt(t.best_receipt), xVerified: t.x_verified })),
  search: async (q: string) => (await call<{ items: ApiReceipt[] }>(`/v1/search${qs({ q })}`)).items.map(toReceipt),

  ledgerHead: async (): Promise<LedgerHead> => {
    const h = await call<{ head_seq: number; entries: number; chain_intact: boolean; viewing_key: string; last_block: number }>("/v1/ledger/head");
    return { headSeq: h.head_seq, entries: h.entries, chainIntact: h.chain_intact, viewingKey: h.viewing_key, lastBlock: h.last_block };
  },
  ledger: async (beforeSeq: number, limit = 5) => (await call<{ items: ApiLedgerEntry[] }>(`/v1/ledger${qs({ before_seq: beforeSeq, limit })}`)).items.map(toEntry),
  ledgerStats: (range: StatsRange) => call<LedgerStats>(`/v1/ledger/stats${qs({ range })}`),

  verify: async (req: { kind: "id" | "link"; value: string } | { kind: "file"; receipt: unknown }): Promise<VerifyOutcome> => {
    const r = await post<{
      outcome: "ok" | "tampered" | "missing" | "bad";
      seq?: number;
      head_seq?: number;
      message?: string;
      claimed_hash?: string;
      claimed_result?: string;
      pending_notary?: boolean;
      checks?: { label: string; ok: boolean; value: string }[];
      receipt?: ApiReceipt | null;
    }>("/v1/verify", req);
    const receipt = r.receipt ? toReceipt(r.receipt) : null;
    if (r.outcome === "missing") return { outcome: "missing", seq: r.seq ?? 0, headSeq: r.head_seq ?? 0 };
    if (r.outcome === "bad") return { outcome: "bad", message: r.message ?? "We could not verify that." };
    if (r.outcome === "tampered") return { outcome: "tampered", seq: r.seq ?? 0, checks: r.checks ?? [], claimedHash: r.claimed_hash ?? "", claimedResult: num(r.claimed_result), receipt };
    return { outcome: "ok", pending: r.pending_notary, seq: r.seq ?? 0, checks: r.checks ?? [], receipt };
  },
  restore: async (req: { kind: "file"; file: unknown } | { kind: "id" | "memo"; value: string }): Promise<RestoreResult> => {
    const r = await post<{ ok?: ApiReceipt[]; problem?: RestoreResult["problem"] }>("/v1/restore", req);
    return { ok: (r.ok ?? []).map(toReceipt), problem: r.problem };
  },
  report: (req: { links: string[]; publish: boolean; return_address: string | null }) => post<ReportOrder>("/v1/reports", req),
  reportResult: async (orderId: string, token: string) => {
    const r = await call<{ rows: ApiReceipt[]; failed: { link: string; reason: string }[] }>(`/v1/reports/${orderId}`, { token });
    return { rows: r.rows.map(toReceipt), failed: r.failed };
  },
};

export const sparkFor = (r: Receipt) => (r.spark && r.spark.length > 1 ? r.spark : null);

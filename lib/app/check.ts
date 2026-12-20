const LINK = /^(?:https?:\/\/)?(?:www\.)?(?:x|twitter)\.com\/([A-Za-z0-9_]{1,15})\/status\/(\d+)/i;

/** Pulls the handle and post id out of an X post link. Null when it is not one post. */
export function parseLink(input: string): { caller: string; id: string } | null {
  const m = input.trim().match(LINK);
  return m ? { caller: m[1], id: m[2] } : null;
}

export type Mode = "link" | "text" | "shot";

export const CHECK_STEPS = ["Post", "Confirm", "Pay", "Receipt"];

/** What the Making screen shows while the backend works. `stage` is the matching value on the order. */
export const MAKING_STEPS = [
  { key: "pricing", title: "Get prices", body: "One-minute price data from CoinGecko" },
  { key: "computing", title: "Work out the result", body: "Peak, low, now and the $100 result" },
  { key: "notarizing", title: "Notarize on Zcash", body: "Write the receipt hash to the public ledger" },
  { key: "memo", title: "Send memo to your wallet", body: "A copy that only you can read" },
] as const;

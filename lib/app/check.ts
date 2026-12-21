const LINK = /^(?:https?:\/\/)?(?:www\.|mobile\.)?(?:x|twitter)\.com\/([A-Za-z0-9_]{1,15})\/status\/([0-9]{5,20})(?:[/?#][^\s]*)?$/i;

/** Pulls the handle and post id out of an X post link. Null when it is not one post. */
export function parseLink(input: string): { caller: string; id: string; url: string } | null {
  const m = input.trim().match(LINK);
  return m ? { caller: m[1], id: m[2], url: `https://x.com/${m[1]}/status/${m[2]}` } : null;
}

export type Mode = "link" | "text" | "shot";

export const CHECK_STEPS = ["Post", "Confirm", "Pay", "Receipt"];

/** What the Making screen shows while the backend works. `stage` is the matching value on the order. */
export const MAKING_STEPS = [
  { key: "pricing", title: "Get prices", body: "Check historical USD prices for the selected asset" },
  { key: "computing", title: "Work out the result", body: "Peak, low, now and the $100 result" },
  { key: "notarizing", title: "Sign the receipt", body: "Record the signed result in the mockme ledger" },
  { key: "memo", title: "Finish the order", body: "Prepare your receipt link" },
] as const;

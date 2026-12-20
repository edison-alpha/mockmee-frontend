import { usd, zecPrice } from "./format";
import type { Receipt } from "./types";

/** A price in the unit the coin trades in: dollars for ZEC, ZEC for meme coins. */
export const price = (r: Pick<Receipt, "coin">, n: number) => (r.coin.unit === "usd" ? usd(n) : zecPrice(n));

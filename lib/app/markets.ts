export type MarketPrice = {
  source: "CoinGecko" | "GeckoTerminal";
  name: string;
  symbol: string;
  usd: number;
  url: string;
  logo?: string;
  updatedAt?: number;
  network?: string;
  address?: string;
  pair?: string;
  liquidity?: number;
};

export type MarketResult = {
  prices: MarketPrice[];
  unavailable: string[];
  suggestions: string[];
  fetchedAt: number;
};

const contract = /^(?:0x[a-fA-F0-9]{40}|[1-9A-HJ-NP-Za-km-z]{32,44})$/;

export function isContract(value: string) {
  return contract.test(value);
}

export function marketQuery(input: string) {
  const query = input.trim().replace(/^(?:(?:ca|contract(?: address)?|mint(?: address)?)\s*[:=]\s*|[$#])/i, "").trim();
  if (isContract(query)) return query;
  if (/^0x/i.test(query) || /^[a-zA-Z0-9]{32,}$/.test(query)) return "";
  return /^[\p{L}\p{N}][\p{L}\p{N} ._-]{0,63}$/u.test(query) ? query : "";
}

// Older /reads responses only contain the post text.
export function postMarkets(text: string) {
  const content = text.replace(/https?:\/\/\S+/gi, " ");
  const symbols = new Set<string>();
  const contracts = new Set<string>();
  for (const match of content.matchAll(/[$#]([a-zA-Z][a-zA-Z0-9]{0,14})\b/g)) {
    symbols.add(match[1].toUpperCase());
  }
  if (/\b(?:zec|zcash)\b/i.test(content)) symbols.add("ZEC");
  for (const match of content.matchAll(/\b(?:0x[a-fA-F0-9]{40}|[1-9A-HJ-NP-Za-km-z]{32,44})\b/g)) {
    contracts.add(match[0]);
  }
  return { symbols: [...symbols], contracts: [...contracts] };
}

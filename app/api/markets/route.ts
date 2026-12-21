import { isContract, marketQuery, type MarketPrice, type MarketResult } from "@/lib/app/markets";

type Coin = { id: string; name: string; symbol: string; large?: string };
type Token = {
  id: string;
  attributes: { address: string; name: string; symbol: string; image_url?: string; coingecko_coin_id?: string | null };
};
type Pool = {
  id: string;
  attributes: {
    name: string;
    address: string;
    reserve_in_usd: string | null;
    base_token_price_usd: string | null;
    quote_token_price_usd: string | null;
  };
  relationships: Record<"base_token" | "quote_token", { data: { id: string } }>;
};

const coinGecko = "https://api.coingecko.com/api/v3";
const terminal = "https://api.geckoterminal.com/api/v2";

async function get<T>(base: string, path: string, query: Record<string, string>): Promise<T> {
  const headers = new Headers({ Accept: "application/json" });
  if (base === coinGecko && process.env.COINGECKO_DEMO_API_KEY) {
    headers.set("x-cg-demo-api-key", process.env.COINGECKO_DEMO_API_KEY);
  }
  const response = await fetch(base + path + "?" + new URLSearchParams(query), {
    headers,
    redirect: "error",
    signal: AbortSignal.timeout(8000),
    ...(path === "/search" ? { next: { revalidate: 300 } } : { cache: "no-store" }),
  });
  if (!response.ok) throw new Error("Market provider returned " + response.status);
  return response.json();
}

function matches(query: string, name: string, symbol: string) {
  return name.toLowerCase() === query.toLowerCase() || symbol.toLowerCase() === query.toLowerCase();
}

async function findCoins(query: string) {
  const { coins } = await get<{ coins: Coin[] }>(coinGecko, "/search", { query });
  return coins.filter((coin) => matches(query, coin.name, coin.symbol) || coin.id === query.toLowerCase()).slice(0, 5);
}

async function coinPrices(coins: Coin[]) {
  if (!coins.length) return [];
  const quotes = await get<Record<string, { usd?: number; last_updated_at?: number }>>(coinGecko, "/simple/price", {
    ids: coins.map((coin) => coin.id).join(","),
    vs_currencies: "usd",
    precision: "full",
    include_last_updated_at: "true",
  });
  const prices: MarketPrice[] = [];
  for (const coin of coins) {
    const quote = quotes[coin.id];
    if (!quote?.usd || !Number.isFinite(quote.usd) || quote.usd <= 0) continue;
    prices.push({
      source: "CoinGecko", symbol: coin.symbol, name: coin.name, usd: quote.usd, logo: coin.large,
      url: "https://www.coingecko.com/en/coins/" + encodeURIComponent(coin.id),
      updatedAt: quote.last_updated_at ? quote.last_updated_at * 1000 : undefined,
    });
  }
  return prices;
}

async function pools(query: string, networkFilter?: string, exact = isContract(query)) {
  const result = await get<{ data: Pool[]; included?: Token[] }>(terminal, "/search/pools", {
    query, include: "base_token,quote_token", ...(networkFilter ? { network: networkFilter } : {}),
  });
  const tokens = new Map(result.included?.map((token) => [token.id, token.attributes]));
  const byToken = new Map<string, MarketPrice>();
  const linkedCoins = new Map<string, Coin>();
  const suggestions = new Set<string>();
  const addressSearch = exact;
  for (const pool of result.data) {
    const suffix = "_" + pool.attributes.address;
    const network = pool.id.endsWith(suffix) ? pool.id.slice(0, -suffix.length) : pool.id.split("_")[0];
    if (networkFilter && network !== networkFilter) continue;
    for (const side of ["base_token", "quote_token"] as const) {
      const id = pool.relationships[side].data.id;
      const token = tokens.get(id);
      if (!token?.address || !token.symbol || !token.name) continue;
      const { address, name, symbol, coingecko_coin_id: coinId } = token;
      if (addressSearch) {
        const same = query.startsWith("0x") ? address.toLowerCase() === query.toLowerCase() : address === query;
        if (!same) {
          if (address.startsWith(query) && isContract(address)) suggestions.add(address);
          continue;
        }
        if (coinId) linkedCoins.set(coinId, { id: coinId, name, symbol, large: token.image_url });
      } else if (!matches(query, name, symbol)) continue;

      const usd = Number(side === "base_token" ? pool.attributes.base_token_price_usd : pool.attributes.quote_token_price_usd);
      if (!Number.isFinite(usd) || usd <= 0) continue;
      const liquidity = Number(pool.attributes.reserve_in_usd) || 0;
      const previous = byToken.get(id);
      if (previous && (previous.liquidity ?? 0) >= liquidity) continue;
      byToken.set(id, {
        source: "GeckoTerminal", name, symbol, address, network, pair: pool.attributes.name, usd, liquidity, logo: token.image_url,
        url: "https://www.geckoterminal.com/" + encodeURIComponent(network) + "/pools/" + encodeURIComponent(pool.attributes.address),
      });
    }
  }
  const prices = [...byToken.values()].sort((a, b) => (b.liquidity ?? 0) - (a.liquidity ?? 0)).slice(0, 6);
  return { prices, linkedCoins: [...linkedCoins.values()], suggestions: [...suggestions].slice(0, 3) };
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const raw = params.get("q")?.trim() ?? "";
  const network = params.get("network") ?? "";
  const exact = params.get("exact") === "1";
  if (network && !/^[a-z0-9][a-z0-9_-]{0,63}$/.test(network)) return Response.json({ error: "Invalid network." }, { status: 400 });
  const query = exact ? (/^[A-Za-z0-9][A-Za-z0-9_.:+~-]{0,159}$/.test(raw) ? raw : "") : marketQuery(raw);
  if (!query) return Response.json({ error: "Enter a ticker, token name or full contract address." }, { status: 400 });

  const onchain = pools(query, network || undefined, exact || isContract(query));
  // For contracts, only use a CoinGecko ID linked to the exact token by the provider.
  const coins = network ? Promise.resolve([] as Coin[]) : exact || isContract(query) ? onchain.then((result) => result.linkedCoins) : findCoins(query);
  const [listed, dex] = await Promise.allSettled([coins.then(coinPrices), onchain]);
  const result: MarketResult = { prices: [], unavailable: [], suggestions: [], fetchedAt: Date.now() };
  if (listed.status === "fulfilled") result.prices.push(...listed.value);
  else if (!isContract(query) || dex.status === "fulfilled") result.unavailable.push("CoinGecko");
  if (dex.status === "fulfilled") {
    result.prices.push(...dex.value.prices);
    if (!result.prices.length) result.suggestions = dex.value.suggestions;
  } else result.unavailable.push("GeckoTerminal");
  const cache = result.unavailable.length ? "no-store" : "public, max-age=15, s-maxage=30";
  return Response.json(result, { headers: { "Cache-Control": cache } });
}

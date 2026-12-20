"use client";

import { useState } from "react";
import { ArrowUpRight, RefreshCw, Search } from "lucide-react";
import { isContract, marketQuery, postMarkets } from "@/lib/app/markets";
import { lookup, price, TokenLogo } from "./token-mention";
import { useApi } from "@/lib/app/use-api";
import { Btn, Field } from "./ui";

const liquidity = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: "compact" });

export function MarketLookup({ text = "", symbols = [], contracts = [] }: {
  text?: string;
  symbols?: string[];
  contracts?: string[];
}) {
  const detected = postMarkets(text);
  const tickers = [...new Set([...symbols, ...detected.symbols])];
  const addresses = [...new Set([...contracts, ...detected.contracts])];
  const initial = addresses[0] ?? tickers[0] ?? "";
  const [input, setInput] = useState(initial);
  const [query, setQuery] = useState(initial);
  const [invalid, setInvalid] = useState(false);
  const { data, loading, error, reload } = useApi(query || null, () => lookup(query));

  function search(value: string) {
    const normalized = marketQuery(value);
    setInvalid(!normalized);
    setInput(value);
    setQuery(normalized);
    if (normalized && normalized === query) reload();
  }

  return (
    <div className="mt-5 min-w-0">
      <form onSubmit={(event) => { event.preventDefault(); search(input); }}>
        <Field
          label="Ticker, token name or contract address"
          placeholder="$ZEC, Bitcoin or a contract address"
          value={input}
          maxLength={100}
          onChange={(event) => {
            setInput(event.target.value);
            setInvalid(false);
            setQuery("");
          }}
          status={invalid ? "error" : "idle"}
          message={invalid ? "Enter a ticker, a token name or a complete address." : undefined}
          right={<Btn className="-mr-2 !px-3" size="sm" type="submit" aria-label="Look up price" disabled={!input.trim()} loading={loading} icon={<Search size={16} />} />}
        />
      </form>
      {(tickers.length > 0 || addresses.length > 0) && (
        <div className="mt-4 space-y-2">
          <p className="text-[13px] text-mute">Found in the post</p>
          <div className="flex flex-wrap gap-2">
            {tickers.map((symbol) => (
              <button key={symbol} type="button" aria-pressed={query === symbol} onClick={() => search(symbol)}
                className="rounded-full bg-surface-2 px-3 py-2 text-[13px] text-ink-2 hover:bg-surface-3 aria-pressed:text-teal">
                ${symbol}
              </button>
            ))}
          </div>
          {addresses.map((address) => (
            <button key={address} type="button" aria-pressed={query === address} onClick={() => search(address)}
              className="block w-full break-all rounded-xl bg-surface-2 p-3 text-left font-mono text-[12px] text-ink-2 hover:bg-surface-3 aria-pressed:text-teal">
              CA · {address}
            </button>
          ))}
        </div>
      )}
      <div aria-live="polite" className="mt-4 text-[13px] text-mute">
        {!query && !invalid && <p>Search CoinGecko and GeckoTerminal without an X post.</p>}
        {loading && <p>Looking up prices…</p>}
        {error && <p className="text-warn">Could not load prices. Try again.</p>}
        {data && (
          <>
            <div className="flex items-center justify-between gap-2">
              <span>Checked at {new Date(data.fetchedAt).toISOString().slice(11, 19)} UTC</span>
              <Btn size="sm" variant="link" icon={<RefreshCw size={13} />} onClick={reload}>Refresh</Btn>
            </div>
            {data.unavailable.length > 0 && <p className="my-2 text-warn">Temporarily unavailable · {data.unavailable.join(", ")}</p>}
            {!data.prices.length && !data.unavailable.length && (
              <p>{isContract(query) ? "No price for this exact address." : "No matching price. Try the full contract address or another ticker."}</p>
            )}
            {data.suggestions.map((address) => (
              <button key={address} type="button" onClick={() => search(address)} className="mt-3 w-full rounded-xl bg-surface-2 p-3 text-left">
                GeckoTerminal found a different address. Check its price
                <span className="mt-2 block break-all font-mono text-[12px] text-teal">{address}</span>
              </button>
            ))}
            <ul className="divide-y divide-white/10">
              {data.prices.map((item) => (
                <li key={item.url + item.address} className="py-4 last:pb-0">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-white">
                    <strong className="inline-flex min-w-0 items-center gap-2 break-all text-[16px]"><TokenLogo symbol={item.symbol} logo={item.logo} />{item.symbol} · {item.name}</strong>
                    <span className="break-all text-[18px] font-semibold tabular-nums">{price.format(item.usd)}</span>
                  </div>
                  {item.address && (
                    <>
                      <p className="mt-1">{item.network} · {item.pair}{!!item.liquidity && " · " + liquidity.format(item.liquidity) + " liquidity"}</p>
                      <p className="mt-1 break-all font-mono text-[12px]">{item.address}</p>
                    </>
                  )}
                  <a href={item.url} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-teal hover:underline">
                    {item.source} <ArrowUpRight size={14} />
                  </a>
                  {item.updatedAt && <span className="ml-2 text-[12px]">Updated {new Date(item.updatedAt).toLocaleString("en-US")}</span>}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowUpRight } from "lucide-react";
import type { MarketPrice, MarketResult } from "@/lib/app/markets";
import { useApi } from "@/lib/app/use-api";

const requests = new Map<string, Promise<MarketResult>>();
export const price = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumSignificantDigits: 8 });

export function lookup(query: string, network?: string, exact = false): Promise<MarketResult> {
  const params = new URLSearchParams({ q: query, ...(network ? { network } : {}), ...(exact ? { exact: "1" } : {}) });
  const key = params.toString();
  const active = requests.get(key);
  if (active) return active;
  const pending = fetch("/api/markets?" + key)
    .then((res) => {
      if (!res.ok) throw new Error("Market lookup failed");
      return res.json() as Promise<MarketResult>;
    })
    .finally(() => requests.delete(key));
  requests.set(key, pending);
  return pending;
}

export function TokenLogo({ symbol, logo }: { symbol: string; logo?: string }) {
  const [failed, setFailed] = useState(false);
  const src = logo && /^https:\/\/(?:coin-images\.coingecko\.com|assets\.coingecko\.com|assets\.geckoterminal\.com)\//.test(logo)
    ? logo
    : undefined;
  const image = failed ? undefined : src;
  if (!image && symbol !== "ZEC") return null;
  return (
    <img src={image ?? "/landing/zec.svg"} alt="" referrerPolicy="no-referrer" onError={() => setFailed(true)}
      className="inline-block size-[1em] shrink-0 rounded-full object-contain" />
  );
}

function MarketLink({ item }: { item: MarketPrice }) {
  return (
    <a href={item.url} target="_blank" rel="noreferrer" className="block rounded-xl p-3 text-left hover:bg-white/5 focus:bg-white/5">
      <span className="flex items-center gap-2 font-semibold text-white">
        <TokenLogo symbol={item.symbol} logo={item.logo} />
        <span className="min-w-0 truncate">{item.name}</span>
        <span className="ml-auto tabular-nums">{price.format(item.usd)}</span>
        <ArrowUpRight size={14} className="shrink-0 text-teal" />
      </span>
      <span className="mt-1 block text-[12px] text-mute">{item.source}{item.network && " · " + item.network + " · " + item.pair}</span>
      {item.address && <span className="mt-1 block break-all font-mono text-[11px] text-mute">{item.address}</span>}
    </a>
  );
}

export function TokenMention({ label, contract, network, eager = true }: { label: string; contract?: string; network?: string; eager?: boolean }) {
  const symbol = label.replace(/^[$#]/, "").toUpperCase();
  const query = contract || symbol;
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLSpanElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [position, setPosition] = useState<{ left: number; top?: number; bottom?: number } | null>(null);
  const { data, error, loading, reload } = useApi(eager || position ? JSON.stringify([query,network,!!contract]) : null, () => lookup(query, network, !!contract));
  const prices = data?.prices.filter((item) => item.symbol.toUpperCase() === symbol) ?? [];
  const native = !contract && symbol === "ZEC";
  const featured = native ? prices.find((item) => item.url.endsWith("/coins/zcash")) : prices[0];
  const links = featured && native ? [featured] : prices.slice(0, 4);

  function open() {
    clearTimeout(timer.current);
    const rect = trigger.current!.getBoundingClientRect();
    const left = Math.max(12, Math.min(rect.left, window.innerWidth - 332));
    setPosition(rect.bottom + 260 < window.innerHeight || rect.top < window.innerHeight - rect.bottom
      ? { left, top: rect.bottom } : { left, bottom: window.innerHeight - rect.top });
    if (error || (data && Date.now() - data.fetchedAt > 60000)) reload();
  }

  function closeSoon() {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setPosition(null), 180);
  }

  useEffect(() => {
    if (!position) return;
    function dismiss(event: Event) {
      if (event instanceof KeyboardEvent && event.key !== "Escape") return;
      if (event.target instanceof Node && (panel.current?.contains(event.target) || trigger.current?.contains(event.target)) && !(event instanceof KeyboardEvent)) return;
      setPosition(null);
    }
    window.addEventListener("pointerdown", dismiss);
    window.addEventListener("keydown", dismiss);
    window.addEventListener("scroll", dismiss, true);
    window.addEventListener("resize", dismiss);
    return () => {
      clearTimeout(timer.current);
      window.removeEventListener("pointerdown", dismiss);
      window.removeEventListener("keydown", dismiss);
      window.removeEventListener("scroll", dismiss, true);
      window.removeEventListener("resize", dismiss);
    };
  }, [position]);

  return (
    <>
      <button ref={trigger} type="button" aria-expanded={!!position} onMouseEnter={open} onMouseLeave={closeSoon}
        onFocus={open} onBlur={closeSoon} onClick={open}
        onKeyDown={(event) => {
          if (event.key === "Tab" && !event.shiftKey && panel.current?.querySelector("a")) {
            event.preventDefault();
            panel.current.querySelector("a")?.focus();
          }
        }}
        className="inline-flex items-center gap-[0.16em] align-[-0.1em] font-semibold text-ink hover:text-teal focus-visible:text-teal">
        <TokenLogo symbol={symbol} logo={featured?.logo} />{label}
      </button>
      {position && createPortal(
        <span ref={panel} role="group" aria-label={symbol + " market prices"} style={position}
          className="fixed z-[200] w-80 max-w-[calc(100vw-24px)] overflow-hidden rounded-2xl border border-white/15 bg-[#181818] p-1.5 text-[14px] leading-normal text-ink shadow-2xl"
          onMouseEnter={() => clearTimeout(timer.current)} onMouseLeave={closeSoon}
          onFocus={() => clearTimeout(timer.current)} onBlur={closeSoon}>
          <span className="market-scroll block max-h-[min(236px,55dvh)] overflow-x-hidden overflow-y-auto overscroll-contain" data-lenis-prevent>
          {loading && <span className="block p-3">Loading {symbol}…</span>}
          {error && <span className="block p-3">Price temporarily unavailable</span>}
          {data && !links.length && <span className="block p-3">No matching price available for {symbol}.</span>}
          {links.map((item) => <MarketLink key={item.url} item={item} />)}
          </span>
        </span>, document.body)}
    </>
  );
}

export function AssetMention({ coin, label }: { coin: { symbol: string; contract?: string; venue?: string }; label?: string }) {
  if (coin.venue?.startsWith("Stock Analysis")) return <a href={`https://stockanalysis.com/stocks/${coin.symbol.toLowerCase()}/history/`} target="_blank" rel="noreferrer" className="font-semibold text-teal">{label ?? "$" + coin.symbol} ↗</a>;
  const network = coin.venue?.startsWith("GeckoTerminal · ") ? coin.venue.slice("GeckoTerminal · ".length) : undefined;
  return <TokenMention label={label ?? "$" + coin.symbol} contract={coin.contract} network={network} />;
}

export function PostText({ text, coin }: { text: string; coin?: { symbol: string; contract?: string; venue?: string } }) {
  const parts = text.split(/(https?:\/\/\S+|[$#][a-zA-Z][a-zA-Z0-9]{0,14}\b|\bZEC\b)/gi);
  const seen = new Set<string>();
  return parts.map((part, index) => {
    if (index % 2 === 0 || /^https?:/i.test(part)) return part;
    const symbol = part.replace(/^[$#]/, "").toUpperCase();
    seen.add(symbol);
    if (coin?.symbol === symbol) return <AssetMention key={index} coin={coin} label={part} />;
    return <TokenMention key={index} label={part} contract={coin?.symbol === symbol ? coin.contract : undefined} eager={seen.size <= 4} />;
  });
}

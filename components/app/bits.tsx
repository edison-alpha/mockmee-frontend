import { cn } from "@/lib/utils";

/* ---------- caller avatar: a gradient tile with one glyph, picked from the handle ---------- */

const TILES = [
  { bg: "from-[#0f6b3a] to-[#3dd68c]", glyph: "check" },
  { bg: "from-[#16409a] to-[#1d4ed8]", glyph: "caret" },
  { bg: "from-[#34206b] to-[#7c8fe0]", glyph: "target" },
  { bg: "from-[#f58aa6] to-[#a78bfa]", glyph: "funnel" },
  { bg: "from-[#ff9a3c] to-[#ff5a5a]", glyph: "trend" },
] as const;

export function tileFor(name: string, index?: number) {
  if (index != null) return TILES[index % TILES.length];
  let h = 5381;
  for (const c of name) h = (Math.imul(h, 33) ^ c.charCodeAt(0)) >>> 0;
  return TILES[((h ^ (h >>> 11)) >>> 0) % TILES.length];
}

export function CallerAvatar({ name, size = 40, className, index }: { name: string; size?: number; className?: string; index?: number }) {
  const t = tileFor(name, index);
  return (
    <span className={cn("grid shrink-0 place-items-center bg-gradient-to-br", t.bg, className)} style={{ width: size, height: size, borderRadius: size * 0.24 }} aria-hidden>
      <svg viewBox="0 0 40 40" width={size * 0.6} height={size * 0.6} fill="none" stroke="#fff" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round">
        {t.glyph === "check" && (
          <>
            <circle cx="20" cy="20" r="16" fill="#0a0a0a" stroke="none" />
            <path d="M12 20.5l5.5 5.5L28 14.5" stroke="#3dd68c" />
          </>
        )}
        {t.glyph === "caret" && <path d="M9 30L20 10l11 20" />}
        {t.glyph === "target" && (
          <>
            <circle cx="20" cy="20" r="15" strokeWidth="1.6" strokeOpacity=".7" />
            <circle cx="20" cy="20" r="8" strokeWidth="1.6" />
            <circle cx="20" cy="20" r="2.6" fill="#fff" stroke="none" />
          </>
        )}
        {t.glyph === "funnel" && <path d="M7 9h26l-10 12v10l-6-3V21L7 9z" fill="#140a08" stroke="none" />}
        {t.glyph === "trend" && <path d="M6 30l10-10 6 5 12-14" stroke="#140a08" />}
      </svg>
    </span>
  );
}

/* ---------- coin mark ---------- */

export function CoinMark({ symbol, kind, size = 40 }: { symbol: string; kind: "native" | "meme"; size?: number }) {
  if (symbol === "ZEC") {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src="/landing/zec.svg" alt="" width={size} height={size} className="shrink-0 rounded-full" style={{ width: size, height: size }} />;
  }
  const hue = [...symbol].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7);
  return (
    <span className={cn("grid shrink-0 place-items-center rounded-full font-bold text-white", kind === "native" && "bg-surface-3")} style={{ width: size, height: size, fontSize: size * 0.4, background: kind === "meme" ? `linear-gradient(135deg, hsl(${hue} 75% 55%), hsl(${(hue + 50) % 360} 80% 42%))` : undefined }} aria-hidden>
      {symbol.slice(0, 1)}
    </span>
  );
}

/* ---------- QR (a stand-in matrix: real encoding arrives with the payment backend) ---------- */

export function QrCode({ value, className }: { value: string; className?: string }) {
  const N = 29;
  let h = 2166136261;
  for (const c of value) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  const next = () => {
    h ^= h << 13;
    h >>>= 0;
    h ^= h >>> 17;
    h ^= h << 5;
    h >>>= 0;
    return h / 4294967296;
  };
  const finder = (x: number, y: number) => (x < 8 && y < 8) || (x >= N - 8 && y < 8) || (x < 8 && y >= N - 8);
  const cells: [number, number][] = [];
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      if (finder(x, y)) continue;
      if (next() > 0.52) cells.push([x, y]);
    }
  const eye = (ox: number, oy: number) => (
    <g key={`${ox}${oy}`}>
      <rect x={ox} y={oy} width="7" height="7" fill="#000" />
      <rect x={ox + 1} y={oy + 1} width="5" height="5" fill="#fff" />
      <rect x={ox + 2} y={oy + 2} width="3" height="3" fill="#000" />
    </g>
  );
  return (
    <svg viewBox={`-2 -2 ${N + 4} ${N + 4}`} className={cn("block size-full bg-white", className)} shapeRendering="crispEdges" role="img" aria-label="Payment QR code">
      {cells.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="#000" />
      ))}
      {eye(0, 0)}
      {eye(N - 7, 0)}
      {eye(0, N - 7)}
    </svg>
  );
}

/* ---------- X-style verified badge ---------- */

export function VerifiedBadge({ size = 16, className }: { size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} role="img" aria-label="Verified on X" className={cn("inline-block shrink-0 align-[-0.15em]", className)}>
      <title>Verified on X</title>
      <path fill="#1d9bf0" d="M22.25 12c0-1.43-.88-2.67-2.19-3.34.46-1.39.2-2.9-.81-3.91s-2.52-1.27-3.91-.81c-.66-1.31-1.91-2.19-3.34-2.19s-2.67.88-3.33 2.19c-1.4-.46-2.91-.2-3.92.81s-1.26 2.52-.8 3.91c-1.31.67-2.2 1.91-2.2 3.34s.89 2.67 2.2 3.34c-.46 1.39-.21 2.9.8 3.91s2.52 1.26 3.91.81c.67 1.31 1.91 2.19 3.34 2.19s2.68-.88 3.34-2.19c1.39.45 2.9.2 3.91-.81s1.27-2.52.81-3.91c1.31-.67 2.19-1.91 2.19-3.34zm-11.71 4.2L6.8 12.46l1.41-1.42 2.26 2.26 4.8-5.23 1.47 1.36-6.2 6.77z" />
    </svg>
  );
}

/** @handle with the verified badge after it when the account is verified. */
export function Handle({ name, verified, className, badgeSize = 15 }: { name: string; verified?: boolean; className?: string; badgeSize?: number }) {
  return (
    <span className={cn("inline-flex min-w-0 items-center gap-1", className)}>
      <span className="truncate">@{name}</span>
      {verified && <VerifiedBadge size={badgeSize} />}
    </span>
  );
}

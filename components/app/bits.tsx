import { cn } from "@/lib/utils";

/* ---------- caller avatar: a gradient tile with one glyph, picked from the handle ---------- */

const TILES = [
  { bg: "from-[#0f6b3a] to-[#3dd68c]", glyph: "check" },
  { bg: "from-[#16409a] to-[#1d4ed8]", glyph: "caret" },
  { bg: "from-[#34206b] to-[#7c8fe0]", glyph: "target" },
  { bg: "from-[#f58aa6] to-[#a78bfa]", glyph: "funnel" },
  { bg: "from-[#ff9a3c] to-[#ff5a5a]", glyph: "trend" },
] as const;

export function tileFor(name: string) {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return TILES[h % TILES.length];
}

export function CallerAvatar({ name, size = 40, className }: { name: string; size?: number; className?: string }) {
  const t = tileFor(name);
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
    return (
      <span className="grid shrink-0 place-items-center rounded-full bg-[#f4b728]" style={{ width: size, height: size }} aria-hidden>
        <svg viewBox="0 0 24 24" width={size * 0.62} height={size * 0.62} fill="none" stroke="#1a1204" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M7 5.5h10L7 18.5h10M12 3v2.5M12 18.5V21" />
        </svg>
      </span>
    );
  }
  return (
    <span className={cn("grid shrink-0 place-items-center rounded-full font-bold text-[#041314]", kind === "meme" ? "bg-gradient-to-br from-[#3dd68c] to-[#17a3a5]" : "bg-surface-3")} style={{ width: size, height: size, fontSize: size * 0.42 }} aria-hidden>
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

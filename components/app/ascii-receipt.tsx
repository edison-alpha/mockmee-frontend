"use client";

import { useEffect, useState } from "react";

const RAMP = " .:-=+*#%@";
const W = 34;

/** [kind, width]. "t" = text rule, "s" = separator, "b" = blank, "g" = block of glyphs */
const ROWS: Array<["t" | "s" | "b" | "g", number]> = [
  ["t", 14],
  ["t", 9],
  ["s", 0],
  ["g", 26],
  ["g", 18],
  ["b", 0],
  ["g", 30],
  ["g", 30],
  ["g", 30],
  ["b", 0],
  ["s", 0],
  ["g", 12],
  ["g", 22],
  ["s", 0],
];

function rand(seed: number) {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

function frame(tick: number, active: boolean): string {
  const scan = active ? tick % (ROWS.length + 6) : -99;
  return ROWS.map(([kind, width], r) => {
    if (kind === "b") return " ".repeat(W);
    if (kind === "s") return (" " + "-".repeat(W - 2) + " ").replace(/-/g, (_, i) => ((i + tick) % 4 === 0 ? "=" : "-"));
    const lit = Math.abs(r - scan) <= 1;
    let line = "";
    for (let c = 0; c < width; c++) {
      const base = rand(r * 41 + c);
      const wave = (Math.sin((c + tick * (active ? 1.4 : 0.35)) / 2.2 + r) + 1) / 2;
      const v = lit ? 0.75 + rand(tick + c + r) * 0.25 : kind === "t" ? 0.35 + wave * 0.3 : base * 0.35 + wave * 0.35;
      line += RAMP[Math.min(RAMP.length - 1, Math.floor(v * RAMP.length))];
    }
    const pad = W - 2 - width;
    return " " + line + " ".repeat(Math.max(0, pad)) + " ";
  }).join("\n");
}

export function AsciiReceipt({ active }: { active: boolean }) {
  const [tick, setTick] = useState(0);
  const [still, setStill] = useState(false);

  useEffect(() => {
    setStill(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  useEffect(() => {
    if (still) return;
    const id = window.setInterval(() => setTick((t) => t + 1), active ? 90 : 220);
    return () => window.clearInterval(id);
  }, [active, still]);

  const edge = "v".repeat(W);
  const top = "^".repeat(W);
  return (
    <pre aria-hidden className={`m-0 select-none font-mono text-[11px] leading-[14px] transition-colors duration-500 ${active ? "text-[#d8f4f4] drop-shadow-[0_0_10px_rgba(23,163,165,0.45)]" : "text-[#d8f4f4]/45"}`}>
      {top + "\n" + frame(tick, active) + "\n" + edge}
    </pre>
  );
}

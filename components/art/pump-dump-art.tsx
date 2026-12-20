"use client";

import { m, useInView } from "motion/react";
import { useRef, type ReactNode } from "react";
import { Chip } from "@/components/ui";
import { ART, type El } from "./data";

/**
 * "$100 at the call" chart. One shared clock (LOOP seconds) drives the price line, its moving head, the
 * markers and the chips, so the whole story replays together: called, peak, dumped, now.
 */
const LOOP = 8;
const DRAW = 0.58; // fraction of the loop spent drawing the line
const { w: W, h: H, els } = ART["pump-dump"];
const E = els as readonly El[];

const GRID = E.slice(0, 15);
const BASELINE = E[15]!;
const CURVE = E[16]!;
const lineX = (e: El) => parseFloat(e.d.slice(1));
const MARKERS = [
  { line: E[17]!, dot: E[18]!, label: "CALLED", chipX: 165.8, y: 209.69 },
  { line: E[19]!, dot: E[20]!, label: "PEAK", chipX: 336.2, y: 50 },
  { line: E[21]!, dot: E[22]!, label: "DUMPED", chipX: 520.8, y: 247.12 },
  { line: E[23]!, dot: E[24]!, label: "NOW $7.89", chipX: 700, y: 269.48 },
].map((k) => ({ ...k, cx: lineX(k.line) }));

/** Moment (0-1 of the loop) the line reaches x. The curve runs left to right, so x maps to time almost linearly. */
const at = (x: number) => 0.02 + DRAW * ((x - 30) / 710);

const fadeAt = (t: number) => ({ opacity: [0, 0, 1, 1, 0, 0], times: [0, t, t + 0.03, 0.9, 0.97, 1] });
const T = { duration: LOOP, repeat: Infinity, ease: "linear" as const };

export function PumpDumpArt({ className, chips }: { className?: string; chips?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const on = useInView(ref, { margin: "80px" });
  const run = on ? undefined : { opacity: 0 };

  return (
    <div ref={ref} className={className}>
      <svg viewBox={`0 0 ${W} ${H}`} fill="none" aria-hidden="true" preserveAspectRatio="none" className="absolute inset-0 size-full">
        {GRID.map((e, i) => (
          <path key={i} d={e.d} stroke="white" strokeOpacity={e.so} />
        ))}

        <m.g animate={on ? { opacity: [1, 1, 0, 0], transition: { ...T, times: [0, 0.9, 0.97, 1] } } : run}>
          <m.path
            d={BASELINE.d}
            stroke="white"
            strokeOpacity={BASELINE.so}
            strokeWidth={BASELINE.sw}
            initial={{ pathLength: 0 }}
            animate={on ? { pathLength: [0, 1, 1], transition: { ...T, times: [0, 0.75, 1] } } : undefined}
          />
          <m.path
            d={CURVE.d}
            stroke="white"
            strokeOpacity={CURVE.so}
            strokeWidth={CURVE.sw}
            strokeLinejoin="round"
            strokeLinecap="round"
            initial={{ pathLength: 1 }}
            animate={on ? { pathLength: [0, 1, 1], transition: { ...T, times: [0, DRAW + 0.02, 1] } } : undefined}
          />

          {MARKERS.map((k) => {
            const t = at(k.cx);
            return (
              <m.g key={k.label} animate={on ? { ...fadeAt(t), transition: T } : undefined} initial={{ opacity: 1 }}>
                <path d={k.line.d} stroke="white" strokeOpacity={k.line.so} />
                <path d={k.dot.d} fill="white" />
              </m.g>
            );
          })}

          {/* A bright head riding the end of the line while it draws. */}
          <m.circle
            r={4}
            fill="white"
            style={{ offsetPath: `path("${CURVE.d}")`, offsetRotate: "0deg" } as never}
            initial={{ opacity: 0 }}
            animate={on ? { offsetDistance: ["0%", "100%", "100%"], opacity: [0, 1, 0, 0], transition: { ...T, times: [0, DRAW + 0.02, DRAW + 0.04, 1] } } : undefined}
          />
        </m.g>
      </svg>

      {chips && (
        <>
          {MARKERS.map((k) => (
            <ChipAt key={k.label} x={k.chipX} y={k.y} t={at(k.cx)}>
              {k.label}
            </ChipAt>
          ))}
          <m.span
            className="absolute"
            style={{ left: `${(30 / 760) * 100}%`, top: `${(14 / 410) * 100}%` }}
            animate={on ? { opacity: [0, 1, 1, 0, 0], transition: { ...T, times: [0, 0.03, 0.9, 0.97, 1] } } : undefined}
          >
            <Chip className="whitespace-pre bg-bg text-mute">{"- - -  WHAT THE CALLER SAID"}</Chip>
          </m.span>
        </>
      )}
    </div>
  );

  function ChipAt({ x, y, t, children }: { x: number; y: number; t: number; children: ReactNode }) {
    return (
      <m.span
        className="absolute origin-left"
        style={{ left: `${(x / 760) * 100}%`, top: `${(y / 410) * 100}%` }}
        initial={{ opacity: 0 }}
        animate={on ? { opacity: [0, 0, 1, 1, 0, 0], scale: [0.6, 0.6, 1, 1, 1, 0.6], transition: { ...T, times: [0, t, t + 0.03, 0.9, 0.97, 1] } } : undefined}
      >
        <Chip tone="dark">{children}</Chip>
      </m.span>
    );
  }
}

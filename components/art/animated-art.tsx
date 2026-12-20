"use client";

import { m, useInView, type MotionProps } from "motion/react";
import { Fragment, useRef, type CSSProperties, type ReactNode } from "react";
import { ART, type ArtName, type El } from "./data";

/**
 * The Figma illustrations as live SVG. Every shape is the exported path, so the still frame matches the design;
 * on top of that each illustration has its own looping motion. Loops only run while the art is on screen, and
 * `MotionConfig reducedMotion="user"` (see components/motion.tsx) drops the transforms for anyone who asked for it.
 */

type Anim = MotionProps["animate"];
type Tr = MotionProps["transition"];
type Props = { animate?: Anim; transition?: Tr; style?: CSSProperties };

const box: CSSProperties = { transformBox: "fill-box", transformOrigin: "center" };
const loop = (duration: number, delay = 0, extra: Tr = {}): Tr => ({ duration, delay, repeat: Infinity, ease: "easeInOut", ...extra });

/** A group that bobs up and down; `amp` is in viewBox units. */
const bob = (amp: number, duration = 5, delay = 0): Props => ({
  animate: { y: [0, -amp, 0] },
  transition: loop(duration, delay),
});

type Range = readonly [from: number, to: number, props: Props];

type Spec = {
  /** Contiguous index ranges that move together. */
  groups?: readonly Range[];
  /** Extra props for a single element. */
  el?: (i: number, e: El) => Props | undefined;
  /** Bright dashes that race along existing paths (index of the source path). */
  comets?: ReadonlyArray<{ from: number; duration: number; delay?: number; len?: number; width?: number }>;
  /** Extra nodes drawn on top (rings, pings). */
  extra?: ReactNode;
};

/* ---------- per-illustration motion ---------- */

const callMinute: Spec = {
  comets: [1, 3, 5].map((from, k) => ({ from, duration: 5 + k, delay: k * 0.9, len: 0.2 })),
  el: (i) => {
    // 6-46: dots running around the rings, lit one after another like a scan.
    if (i >= 6 && i <= 46) return { animate: { opacity: [0.25, 1, 0.25] }, transition: loop(3.2, (i - 6) * 0.07) };
    // 47-69: minute ticks that keep re-forming like a live feed.
    if (i >= 47 && i <= 69) {
      const k = i - 47;
      return {
        style: { ...box, transformOrigin: "50% 100%" },
        animate: { scaleY: [1, 0.45 + ((k * 37) % 50) / 100, 1.18, 1] },
        transition: loop(2.2 + (k % 5) * 0.35, (k % 7) * 0.2),
      };
    }
    // 70: the cursor line sweeps from the start of the window to the post minute, 71: its knob.
    if (i === 70) return { animate: { pathLength: [0, 1, 1, 1], opacity: [1, 1, 1, 0] }, transition: loop(5.5, 0, { times: [0, 0.7, 0.92, 1], ease: "easeOut" }) };
    if (i === 71) return { animate: { x: [-192, 0, 0, 0], opacity: [1, 1, 1, 0] }, transition: loop(5.5, 0, { times: [0, 0.7, 0.92, 1], ease: "easeOut" }) };
  },
};

const orbit: Spec = {
  groups: [[0, 9, bob(3, 7)]],
  comets: [
    { from: 2, duration: 4.2, len: 0.22, width: 2.6 },
    { from: 4, duration: 5.4, delay: 1.2, len: 0.2, width: 2 },
    { from: 5, duration: 7, delay: 0.6, len: 0.18, width: 1.6 },
    { from: 3, duration: 3, delay: 0.3, len: 0.3, width: 1.6 },
  ],
  el: (i) => {
    if (i === 1) return { animate: { opacity: [1, 0.45, 1] }, transition: loop(4) };
    if (i >= 6) return { style: box, animate: { scale: [1, 1.7, 1] }, transition: loop(2.4, (i - 6) * 0.6) };
  },
};

const sealDome: Spec = {
  groups: [[2, 12, bob(2.5, 6)]],
  comets: [
    { from: 3, duration: 3.6, len: 0.22, width: 2.4 },
    { from: 4, duration: 3.6, delay: 0.9, len: 0.22, width: 2.4 },
    { from: 5, duration: 3.6, delay: 1.8, len: 0.22, width: 2.4 },
    { from: 6, duration: 3.6, delay: 2.7, len: 0.22, width: 2.4 },
    { from: 7, duration: 5, delay: 0.5, len: 0.25, width: 2 },
    { from: 2, duration: 6, delay: 1.2, len: 0.2, width: 2 },
  ],
  el: (i) => {
    if (i === 0 || i === 1) return { animate: { opacity: [1, 0.4, 1] }, transition: loop(4.5, i * 1.1) };
    if (i >= 8) return { style: box, animate: { scale: [1, 1.5, 1] }, transition: loop(2.6, (i - 8) * 0.5) };
  },
};

const receipt: Spec = {
  groups: [
    [0, 1, bob(4, 5.5)],
    [2, 12, { animate: { y: [0, 4, 0] }, transition: loop(5.5, 0.3) }],
  ],
  el: (i) => {
    // 4-11: the lines of text get written, then cleared.
    if (i >= 4 && i <= 11) return { animate: { pathLength: [0, 1, 1, 1], opacity: [1, 1, 1, 0] }, transition: loop(4.8, (i - 4) * 0.22, { times: [0, 0.35, 0.85, 1] }) };
    if (i === 12) return { animate: { opacity: [0.35, 1, 0.35] }, transition: loop(2.4) };
  },
};

const reportCard: Spec = {
  groups: [
    ...[0, 1, 2, 3, 4].map((L): Range => [L * 3, L * 3 + 2, { animate: { y: [0, -L * 3.4, 0] }, transition: loop(4.6, 0) }]),
    [15, 41, { animate: { y: [0, -5 * 3.4, 0] }, transition: loop(4.6, 0) }],
  ],
  el: (i) => (i >= 18 ? { style: box, animate: { opacity: [0.3, 1, 0.3], scale: [1, 1.6, 1] }, transition: loop(2.6, (((i - 18) % 6) + Math.floor((i - 18) / 6)) * 0.16) } : undefined),
};

const headToHead: Spec = {
  groups: [
    [0, 8, bob(5, 5.5)],
    [9, 14, { animate: { y: [0, 5, 0] }, transition: loop(5.5) }],
  ],
  el: (i) => {
    if ((i >= 3 && i <= 8) || i >= 12) return { animate: { opacity: [0.2, 0.9, 0.2] }, transition: loop(3, (i % 6) * 0.25) };
  },
};

const leaderboard: Spec = {
  groups: [
    [0, 4, bob(3, 4.8, 0.6)],
    [5, 11, bob(5, 4.8, 0)],
    [12, 15, bob(3, 4.8, 1.2)],
  ],
  el: (i) => (i >= 8 && i <= 11 ? { animate: { opacity: [0.2, 0.9, 0.2] }, transition: loop(3, (i - 8) * 0.3) } : undefined),
};

const CANDLE_PAIRS = Array.from({ length: 15 }, (_, k): Range => {
  const r = ((k * 53) % 40) / 100;
  return [8 + k * 2, 9 + k * 2, { animate: { scaleY: [1, 1 + r, 1 - r * 0.5, 1], y: [0, -6 * r, 4 * r, 0] }, transition: loop(2.6 + (k % 4) * 0.5, (k % 5) * 0.3), style: { ...box } }];
});

const candles: Spec = {
  groups: CANDLE_PAIRS,
  el: (i) => {
    if (i <= 4) return { style: { transformOrigin: "250px 330px" }, animate: { scale: [1, 1.03, 1] }, transition: loop(4, i * 0.35) };
    if (i === 6 || i === 7) return { animate: { opacity: [1, 0.5, 1] }, transition: loop(4, i) };
    if (i >= 38) return { style: box, animate: { scale: [1, 1.6, 1] }, transition: loop(2.4, (i - 38) * 0.7) };
  },
  extra: (
    <m.circle
      cx={250}
      cy={330}
      r={6}
      fill="none"
      stroke="white"
      strokeWidth={1.2}
      style={{ transformOrigin: "250px 330px" }}
      animate={{ scale: [1, 7], opacity: [0.7, 0] }}
      transition={{ duration: 2.8, repeat: Infinity, ease: "easeOut" }}
    />
  ),
};

const SPECS: Partial<Record<ArtName, Spec>> = {
  "call-minute": callMinute,
  orbit,
  "seal-dome": sealDome,
  receipt,
  "report-card": reportCard,
  "head-to-head": headToHead,
  leaderboard,
  candles,
};

/* ---------- renderer ---------- */

function shape(e: El, i: number, on: boolean, p?: Props, key?: string) {
  const { style, animate, transition } = p ?? {};
  return (
    <m.path
      key={key ?? i}
      d={e.d}
      fill={e.fill}
      stroke={e.stroke ?? (e.so !== undefined || e.sw !== undefined ? "white" : undefined)}
      strokeOpacity={e.so}
      strokeWidth={e.sw}
      strokeLinejoin="round"
      style={style}
      animate={on ? animate : undefined}
      transition={transition}
    />
  );
}

export function AnimatedArt({ name, className }: { name: Exclude<ArtName, "pump-dump">; className?: string }) {
  const ref = useRef<SVGSVGElement>(null);
  const on = useInView(ref, { margin: "80px" });
  const { w, h, els } = ART[name];
  const spec = SPECS[name] ?? {};

  const nodes: ReactNode[] = [];
  for (let i = 0; i < els.length; ) {
    const g = spec.groups?.find(([a]) => a === i);
    const end = g ? g[1] : i;
    const group: ReactNode[] = [];
    for (let k = i; k <= end; k++) {
      const e = els[k] as El;
      group.push(shape(e, k, on, spec.el?.(k, e)));
      const comet = spec.comets?.filter((c) => c.from === k) ?? [];
      for (const c of comet) {
        group.push(
          <m.path
            key={`c${k}`}
            d={e.d}
            fill="none"
            stroke="white"
            strokeWidth={c.width ?? 2}
            strokeLinecap="round"
            initial={{ pathLength: c.len ?? 0.2, pathSpacing: 1, pathOffset: -(c.len ?? 0.2), opacity: 0 }}
            animate={on ? { pathOffset: [-(c.len ?? 0.2), 1], opacity: [0, 1, 1, 0] } : undefined}
            transition={{ duration: c.duration, delay: c.delay ?? 0, repeat: Infinity, ease: "linear" }}
          />,
        );
      }
    }
    nodes.push(
      g ? (
        <m.g key={`g${i}`} style={g[2].style} animate={on ? g[2].animate : undefined} transition={g[2].transition}>
          {group}
        </m.g>
      ) : (
        <Fragment key={`f${i}`}>{group}</Fragment>
      ),
    );
    i = end + 1;
  }

  return (
    <svg ref={ref} viewBox={`0 0 ${w} ${h}`} width={w} height={h} fill="none" aria-hidden="true" preserveAspectRatio="none" className={className}>
      {nodes}
      {on && spec.extra}
    </svg>
  );
}

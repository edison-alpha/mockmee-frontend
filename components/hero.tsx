"use client";

import { AnimatePresence, m, useScroll, useTransform } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { APP_URL, ButtonLink } from "@/components/ui";
import { EASE_OUT } from "@/lib/ease";
import { ArrowUpRight, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { fade, pop, rise, stagger } from "@/components/motion-root";

/* ---------- Call curve with its three labelled points ---------- */

/** x is the point's position along the 1440px design width; y is the top of its label inside the 200px chart. */
const POINTS = [
  { label: "called", value: "$0.0042", x: 349, y: 100 },
  { label: "peak", value: "3.12x", x: 696, y: 40 },
  { label: "now", value: "0.08x", x: 1180, y: -14 },
] as const;

const CURVE_MS = 1.8;

function CallCurve() {
  return (
    <div className="relative mt-14 h-[200px] w-full lg:absolute lg:inset-x-0 lg:top-[510px] lg:mt-0">
      <m.div
        initial={{ clipPath: "inset(0 100% 0 0)" }}
        animate={{ clipPath: "inset(0 0% 0 0)" }}
        transition={{ duration: CURVE_MS, ease: [0.45, 0, 0.2, 1], delay: 0.9 }}
        className="absolute inset-0"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/landing/hero-curve.svg" alt="" className="size-full" />
      </m.div>

      {POINTS.map((p) => (
        <m.div
          key={p.label}
          initial="hidden"
          animate="show"
          variants={stagger(0.06, 0.9 + CURVE_MS * (p.x / 1440))}
          className="absolute hidden md:block"
          style={{ left: `${(p.x / 1440) * 100}%`, top: p.y }}
          aria-hidden="true"
        >
          <m.p variants={rise} className="text-xs leading-normal text-white/85">{p.label}</m.p>
          <m.p variants={rise} className="mt-[6px] font-mono text-sm leading-normal tracking-[0.02em] text-white">{p.value}</m.p>
          <m.span variants={fade} className="absolute left-0 top-[46px] block h-10 w-px origin-top bg-white/70" />
          <m.span variants={pop} className="absolute -left-[5px] top-[61px] block size-[10px]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/landing/point.svg" alt="" width={10} height={10} className="size-full" />
          </m.span>
        </m.div>
      ))}
    </div>
  );
}

/* ---------- Sample receipt carousel ---------- */

type Sample = {
  quote: string;
  meta: string;
  multiple: string;
  hit: boolean;
  rows: ReadonlyArray<readonly [string, string]>;
  hundred: string;
};

const SAMPLES: readonly Sample[] = [
  {
    quote: "“$EXAMPLE is sending to 50x this week. Loaded my bag.”",
    meta: "@example_caller · posted 14:02 UTC · ledger #4127",
    multiple: "0.08x",
    hit: false,
    rows: [["CALL PRICE", "$0.00418"], ["PEAK AFTER", "$0.01304 · 3.12x"], ["LOWEST", "$0.00019"], ["NOW", "$0.00033"]],
    hundred: "$7.89",
  },
  {
    quote: "“$SAMPLEB is heading to $0.03 this week. Easy 1.5x.”",
    meta: "@sample_caller_b · posted 09:15 UTC · ledger #4128",
    multiple: "1.64x",
    hit: true,
    rows: [["CALL PRICE", "$0.02100"], ["PEAK AFTER", "$0.03880 · 1.85x"], ["LOWEST", "$0.01870"], ["NOW", "$0.03440"]],
    hundred: "$163.81",
  },
  {
    quote: "“$SAMPLEC is the next 100x. Do not fade this.”",
    meta: "@sample_caller_c · posted 21:40 UTC · ledger #4129",
    multiple: "0.48x",
    hit: false,
    rows: [["CALL PRICE", "$0.00091"], ["PEAK AFTER", "$0.00112 · 1.23x"], ["LOWEST", "$0.00031"], ["NOW", "$0.00044"]],
    hundred: "$48.35",
  },
];

function ReceiptCard({ s }: { s: Sample }) {
  return (
    <div className="flex flex-col gap-6 md:flex-row md:items-center md:gap-8">
      <div className="flex min-w-0 flex-1 flex-col items-start gap-2.5">
        <p className="font-mono text-[11px] leading-normal tracking-[0.02em] text-white/75">SAMPLE RECEIPT · NOT A REAL CALL</p>
        <p className="max-w-[330px] font-display text-xl leading-[26px] tracking-[-0.01em] text-white">{s.quote}</p>
        <p className="text-[13px] leading-normal text-white/80">{s.meta}</p>
        <div className="mt-3.5 flex items-center gap-2.5">
          <span className="font-display text-4xl leading-normal tracking-[-0.03em] text-white">{s.multiple}</span>
          <span
            className={cn(
              "rounded-[3px] bg-bg/55 px-2 py-1 font-mono text-[11px] leading-normal tracking-[0.02em]",
              s.hit ? "text-good" : "text-bad",
            )}
          >
            CALLED IT? {s.hit ? "YES" : "NO"}
          </span>
        </div>
      </div>
      <dl className="w-full shrink-0 md:w-[300px]">
        {s.rows.map(([k, v]) => (
          <div key={k} className="flex items-center justify-between border-b border-dashed border-white/[0.22] py-[7px] font-mono text-xs">
            <dt className="tracking-[0.01em] text-white/75">{k}</dt>
            <dd className="text-white">{v}</dd>
          </div>
        ))}
        <div className="flex items-center justify-between py-[7px]">
          <dt className="font-mono text-xs tracking-[0.01em] text-white/75">$100 AT CALL</dt>
          <dd className="text-sm font-medium text-white">{s.hundred}</dd>
        </div>
      </dl>
    </div>
  );
}

function ReceiptCarousel() {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const id = window.setInterval(() => setI((n) => (n + 1) % SAMPLES.length), 5200);
    return () => window.clearInterval(id);
  }, [paused, i]);

  const step = (d: 1 | -1) => setI((n) => (n + d + SAMPLES.length) % SAMPLES.length);
  const ctl = "grid size-[34px] place-items-center rounded-full border border-white/35 bg-white/[0.06] text-white backdrop-blur-sm transition-colors hover:bg-white/20";

  return (
    <div className="flex flex-col items-center">
      <m.div
        animate={{ y: [0, -7, 0] }}
        transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
        className="w-full max-w-[734px] overflow-hidden rounded-[30px] border border-white/[0.28] bg-[#0f1c1c]/40 px-5 py-6 backdrop-blur-[18px] sm:px-7"
        aria-live="polite"
      >
        <AnimatePresence mode="wait" initial={false}>
          <m.div
            key={i}
            initial={{ opacity: 0, filter: "blur(8px)" }}
            animate={{ opacity: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, filter: "blur(8px)" }}
            transition={{ duration: 0.45, ease: EASE_OUT }}
          >
            <ReceiptCard s={SAMPLES[i]!} />
          </m.div>
        </AnimatePresence>
      </m.div>

      <div className="mt-8 flex items-center gap-2.5">
        <m.button type="button" aria-label="Previous sample" onClick={() => step(-1)} whileTap={{ scale: 0.9 }} className={ctl}>
          <ChevronLeft size={16} />
        </m.button>
        <m.button
          type="button"
          aria-label={paused ? "Play samples" : "Pause samples"}
          aria-pressed={paused}
          onClick={() => setPaused((p) => !p)}
          whileTap={{ scale: 0.9 }}
          className={ctl}
        >
          {paused ? <Play size={14} fill="currentColor" /> : <Pause size={14} fill="currentColor" />}
        </m.button>
        <m.button type="button" aria-label="Next sample" onClick={() => step(1)} whileTap={{ scale: 0.9 }} className={ctl}>
          <ChevronRight size={16} />
        </m.button>
        <div className="ml-2 flex gap-1.5" aria-hidden="true">
          {SAMPLES.map((_, k) => (
            <m.span key={k} animate={{ width: k === i ? 18 : 6, opacity: k === i ? 1 : 0.45 }} transition={{ duration: 0.4, ease: EASE_OUT }} className="h-1.5 rounded-full bg-white" />
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---------- Hero ---------- */

export function Hero() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const artY = useTransform(scrollYProgress, [0, 1], ["0%", "12%"]);

  return (
    <section ref={ref} id="top" className="relative isolate overflow-hidden bg-bg lg:min-h-[1300px]">
      <m.div style={{ y: artY }} className="absolute inset-0 -z-20">
        <m.div
          initial={{ opacity: 0, scale: 1.12 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 2.2, ease: EASE_OUT }}
          className="size-full"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/landing/hero-clouds.png" alt="" className="mm-drift size-full object-cover" />
        </m.div>
      </m.div>
      <div className="absolute inset-x-0 top-0 -z-10 h-[560px] bg-gradient-to-b from-[#3e5452]/35 to-[#3e5452]/0" />

      <m.div
        initial="hidden"
        animate="show"
        variants={stagger(0.12, 0.25)}
        className="relative mx-auto flex flex-col items-center px-4 pb-20 pt-[140px] text-center sm:px-8 lg:pb-0 lg:pt-[140px]"
      >
        <m.div
          variants={rise}
          className="flex items-center gap-2 rounded-[4px] border border-white/[0.18] bg-black/[0.12] px-3 py-1.5"
        >
          <span className="relative size-[7px] shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/landing/dot-green.svg" alt="" width={7} height={7} className="relative z-10 size-full" />
            <span className="mm-ping absolute inset-0" aria-hidden="true" />
          </span>
          <p className="font-mono text-[11px] leading-normal tracking-[0.02em] text-white sm:text-[13px]">
            PAID IN SHIELDED ZEC · NO ACCOUNT · NO LOGS
          </p>
        </m.div>

        <m.h1
          variants={rise}
          className="font-display mt-6 max-w-[1000px] text-[clamp(2.5rem,7vw,4.25rem)] leading-[1.06] tracking-[-0.03em] text-white"
        >
          Check any crypto call.
          <br />
          Leave no trace.
        </m.h1>

        <m.p variants={rise} className="mt-6 max-w-[600px] text-lg leading-7 text-white/[0.86]">
          Paste an X post that calls a token and pay in shielded ZEC. mockme prints what the price did and notarizes it on Zcash.
        </m.p>

        <m.div variants={rise} className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <ButtonLink href={APP_URL}>Paste a call</ButtonLink>
          <ButtonLink href={APP_URL} variant="ghost">
            Open App <ArrowUpRight size={15} className="mm-arrow text-white/80" />
          </ButtonLink>
        </m.div>

        <CallCurve />

        <m.div variants={rise} className="mt-14 flex w-full justify-center lg:mt-[336px]">
          <ReceiptCarousel />
        </m.div>
      </m.div>
    </section>
  );
}

"use client";

import { AnimatePresence, m, useInView } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Reveal, rise } from "@/components/motion-root";
import { Chip, LabelTab } from "@/components/ui";
import { EASE_OUT } from "@/lib/ease";
import { cn } from "@/lib/utils";
import { AnimatedArt } from "@/components/art/animated-art";
import { Rails } from "@/components/ui";

const STEP_MS = 6500;

const STEPS = [
  {
    title: "Read the post",
    text: "mockme turns a screenshot into text first. Then AI paid in ZEC through Overpay finds the token, the direction, the target and the deadline. If two tokens match, you pick.",
  },
  {
    title: "Pull the candles",
    text: "From the minute of the post to now, mockme pulls 1m candles from CoinGecko, then marks the call price, the peak after it and the lowest point.",
  },
  {
    title: "Notarize and send back",
    text: "The receipt hash is chained to the entry before it and sealed on Zcash. The finished receipt comes back to your wallet as a shielded memo.",
  },
] as const;

/** Which chips light up for each step; the rest dim so the panel follows the story. */
const LIT: ReadonlyArray<readonly string[]> = [
  ["post", "call"],
  ["call", "peak", "now"],
  ["post", "call", "peak", "now"],
];

const CHIPS = [
  { id: "post", x: 262, y: 48, text: "POST · 14:02 UTC", cls: "" },
  { id: "peak", x: 262, y: 232, text: "PEAK +212%", cls: "text-good" },
  { id: "call", x: 262, y: 342, text: "CALL $0.00418", cls: "" },
  { id: "now", x: 598, y: 342, text: "NOW 0.08x", cls: "text-info" },
] as const;

export function Engine() {
  const [active, setActive] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.4 });

  useEffect(() => {
    if (!inView) return;
    const id = window.setTimeout(() => setActive((a) => (a + 1) % STEPS.length), STEP_MS);
    return () => window.clearTimeout(id);
  }, [inView, active]);

  return (
    <Rails className="border-t">
      <LabelTab>MOCKME ENGINE</LabelTab>
      <div ref={ref} className="grid gap-12 px-5 pb-[87px] pt-[109px] sm:px-[55px] lg:grid-cols-[440px_1fr] lg:gap-[80px]">
        <Reveal gap={0.1}>
          <m.h2 variants={rise} className="font-display text-[40px] leading-[44px] tracking-[-0.02em] text-ink">
            Why a screenshot
            <br />
            isn&apos;t a receipt
          </m.h2>
          <m.p variants={rise} className="mt-[26px] max-w-[440px] text-[15px] leading-[23px] text-mute">
            A green candle screenshot shows the moment that looks best. mockme rebuilds the whole price path minute by minute from when the post went out, then seals the result on Zcash.
          </m.p>

          <m.ol variants={rise} className="mt-[34px]">
            {STEPS.map((s, i) => {
              const on = i === active;
              return (
                <li key={s.title} className={cn("border-t border-line", i === STEPS.length - 1 && "border-b")}>
                  <button
                    type="button"
                    onClick={() => setActive(i)}
                    aria-expanded={on}
                    className="block w-full py-5 text-left"
                  >
                    <span className={cn("block text-xl font-medium leading-normal transition-colors duration-500", on ? "text-ink" : "text-dim hover:text-mute")}>
                      {s.title}
                    </span>
                    <AnimatePresence initial={false}>
                      {on && (
                        <m.span
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.5, ease: EASE_OUT }}
                          className="block overflow-hidden"
                        >
                          <span className="mt-2.5 block text-[15px] leading-[23px] text-mute">{s.text}</span>
                          <span className="mt-2.5 block h-0.5 overflow-hidden bg-line-2">
                            <m.span
                              key={`${active}-${inView}`}
                              initial={{ width: 0 }}
                              animate={{ width: inView ? "100%" : "34%" }}
                              transition={{ duration: inView ? STEP_MS / 1000 : 0.6, ease: "linear" }}
                              className="block h-0.5 bg-ink"
                            />
                          </span>
                        </m.span>
                      )}
                    </AnimatePresence>
                  </button>
                </li>
              );
            })}
          </m.ol>
        </Reveal>

        <m.div
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 1, ease: EASE_OUT }}
          className="relative aspect-[680/648] w-full overflow-hidden border border-line bg-black lg:mt-[-24px]"
        >
          <AnimatedArt name="candles" className="absolute inset-0 size-full" />
          <m.span
            aria-hidden="true"
            animate={{ left: ["0%", "100%"] }}
            transition={{ duration: STEP_MS / 1000, ease: "linear", repeat: Infinity }}
            className="absolute inset-y-0 w-px bg-gradient-to-b from-transparent via-white/40 to-transparent"
          />
          {CHIPS.map((c) => (
            <m.span
              key={c.id}
              animate={{ opacity: LIT[active]!.includes(c.id) ? 1 : 0.3 }}
              transition={{ duration: 0.5 }}
              className="absolute"
              style={{ left: `${((c.x + 1) / 680) * 100}%`, top: `${((c.y + 1) / 648) * 100}%` }}
            >
              <Chip className={c.cls}>{c.text}</Chip>
            </m.span>
          ))}
          <p className="absolute bottom-[26px] left-[23px] font-mono text-[11px] leading-normal tracking-[0.01em] text-faint">
            1m candles · Price data by{" "}
            <a href="https://www.coingecko.com" target="_blank" rel="noreferrer" className="underline">CoinGecko</a>
          </p>
        </m.div>
      </div>
    </Rails>
  );
}

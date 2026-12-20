"use client";

import { m, useReducedMotion, useScroll, useTransform } from "motion/react";
import { Check, ChevronRight } from "lucide-react";
import { useRef, useState } from "react";
import { Reveal, rise } from "@/components/motion-root";
import { Button } from "@/components/ui";
import { EASE_OUT } from "@/lib/ease";

const COLUMNS = [
  { h: "Product", l: ["Paste a call", "Report card", "Verify a receipt", "Leaderboard"] },
  { h: "Project", l: ["About", "Zcash Build Weekend", "Changelog", "Notary ledger"] },
  { h: "Social", l: ["X", "GitHub", "Telegram"] },
  { h: "Legal", l: ["Privacy policy", "Terms", "Not financial advice"] },
] as const;

function PasteForm() {
  const [url, setUrl] = useState("");
  const [queued, setQueued] = useState(false);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (url.trim()) setQueued(true);
      }}
      className="mt-8 flex w-full max-w-[480px] items-center gap-2 rounded-full border border-white/35 bg-white/[0.12] py-1.5 pl-5 pr-1.5 backdrop-blur-[14px] transition-[border-color,background-color] duration-300 focus-within:border-white/70 focus-within:bg-white/[0.18]"
    >
      <label htmlFor="post-url" className="sr-only">X post link</label>
      <input
        id="post-url"
        type="url"
        value={url}
        onChange={(e) => {
          setUrl(e.target.value);
          setQueued(false);
        }}
        placeholder="Paste an X post link…"
        className="h-6 min-w-0 flex-1 bg-transparent text-[15px] text-white outline-none placeholder:text-white/60"
      />
      <Button type="submit" className="min-w-[132px] justify-center">
        {queued ? (
          <>
            <Check size={15} /> Queued
          </>
        ) : (
          "Print receipt"
        )}
      </Button>
    </form>
  );
}

/**
 * Footer in the Sama landing layout: full-bleed background fading in from the page colour, the call to action on the
 * left with the link columns on the right, a disclosure, a ruled bottom bar and a giant wordmark cut by the bottom edge.
 */
export function Footer() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end end"] });
  const wordY = useTransform(scrollYProgress, [0, 1], ["35%", "0%"]);

  return (
    <footer id="cta" className="relative isolate overflow-hidden bg-[#0d2a2c] text-white">
      {/* Pixel-cloud photo from the hero, toned down so white type stays readable on it. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/landing/hero-clouds.png" alt="" aria-hidden className="mm-drift pointer-events-none absolute inset-0 -z-20 size-full object-cover object-[50%_20%]" />
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(7,25,27,0.55)_0%,rgba(7,25,27,0.7)_50%,rgba(7,25,27,0.88)_100%)]" />
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(80%_60%_at_15%_55%,rgba(255,214,150,0.22),transparent)]" />
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[30rem] bg-[linear-gradient(180deg,#0a0a0a_0%,rgba(10,10,10,0.97)_10%,rgba(10,10,10,0.9)_20%,rgba(10,10,10,0.78)_30%,rgba(10,10,10,0.62)_42%,rgba(10,10,10,0.45)_54%,rgba(10,10,10,0.3)_65%,rgba(10,10,10,0.17)_76%,rgba(10,10,10,0.07)_88%,transparent_100%)]" />

      <div className="relative mx-auto max-w-[1360px]">
        <span aria-hidden className="pointer-events-none absolute inset-y-0 left-0 w-px bg-gradient-to-b from-transparent via-white/10 to-white/25" />
        <span aria-hidden className="pointer-events-none absolute inset-y-0 right-0 w-px bg-gradient-to-b from-transparent via-white/10 to-white/25" />

        {/* Call to action + links */}
        <div className="grid gap-14 px-6 pb-20 pt-56 sm:px-10 sm:pt-80 lg:grid-cols-[0.9fr_1.5fr] lg:gap-10">
          <Reveal gap={0.1}>
            <m.div variants={rise} className="flex items-center gap-2">
              <span className="relative size-[7px]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/landing/dot-green.svg" alt="" width={7} height={7} className="relative z-10 size-full" />
                <span className="mm-ping absolute inset-0" aria-hidden="true" />
              </span>
              <p className="font-mono text-xs tracking-[0.02em] text-white/85 sm:text-[13px]">PASTE A CALL, GET THE RECEIPT</p>
            </m.div>
            <m.h2 variants={rise} className="font-display mt-5 max-w-[12ch] text-[44px] leading-[1.04] tracking-[-0.03em] sm:text-[60px]">
              Find out who was actually right
            </m.h2>
            <m.p variants={rise} className="mt-5 max-w-sm text-[16px] leading-relaxed text-white/80">
              Paste the link to any X post that calls a token. Pay in shielded ZEC and the receipt comes back to your wallet as a memo, ready to share.
            </m.p>
            <m.div variants={rise}>
              <PasteForm />
            </m.div>
            <m.a
              variants={rise}
              href="#top"
              className="group mt-5 inline-flex items-center gap-1 text-[15px] font-semibold text-white/90 hover:text-white"
            >
              Got a caller to mock? Send a handle
              <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" />
            </m.a>
          </Reveal>

          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-4">
            {COLUMNS.map((c, i) => (
              <m.div
                key={c.h}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.8, ease: EASE_OUT, delay: 0.1 + i * 0.06 }}
              >
                <p className="text-[14px] text-white/60">{c.h}</p>
                <ul className="mt-4 space-y-3">
                  {c.l.map((label) => (
                    <li key={label}>
                      <a href="#top" className="text-[17px] font-semibold tracking-[-0.02em] text-white decoration-white/50 underline-offset-4 hover:underline">
                        {label}
                      </a>
                    </li>
                  ))}
                </ul>
              </m.div>
            ))}
          </nav>
        </div>

        {/* Disclosure */}
        <p className="max-w-[68rem] px-6 pb-12 text-[14.5px] leading-[1.75] text-white/80 sm:px-10">
          mockme is software that reads the text of a public X post, pulls the token&apos;s price history from CoinGecko and prints what
          the price did after the call. Payment is in shielded ZEC and each receipt hash is chained into a public notary ledger on Zcash.
          Only the post text is sent to AI, paid in ZEC through Overpay, and mockme keeps no logs. Receipts show what happened, not
          what will. Nothing here is financial advice. Zcash, Overpay, CoinGecko and other marks belong to their owners and are shown
          only to identify the services mockme is built on.
        </p>

        {/* Bottom bar */}
        <div className="flex flex-col gap-4 border-y border-white/20 px-6 py-5 text-[14px] sm:flex-row sm:items-center sm:justify-between sm:px-10">
          <div className="flex flex-wrap items-center gap-x-7 gap-y-2 font-medium">
            <span>© 2026 mockme</span>
            <a href="#top" className="hover:underline">Privacy policy</a>
            <a href="#top" className="hover:underline">Terms</a>
          </div>
          <span className="flex items-center gap-2 font-medium">
            <span className="relative flex size-2.5">
              <span className="mm-ping absolute inset-0 rounded-full" />
              <span className="relative size-2.5 rounded-full bg-[#3dd68c] ring-2 ring-white/30" />
            </span>
            Built for Zcash Build Weekend
          </span>
        </div>

        {/* Giant wordmark, cut by the bottom edge */}
        <div ref={ref} className="relative h-[22vw] max-h-[300px] overflow-hidden px-6 sm:px-10">
          <m.p
            aria-hidden
            style={reduce ? undefined : { y: wordY }}
            className="font-display pointer-events-none absolute inset-x-0 top-[2%] m-0 select-none whitespace-nowrap text-center text-[25vw] leading-[0.9] tracking-[-0.05em] text-white/25 min-[1360px]:text-[340px]"
          >
            mockme
          </m.p>
        </div>
      </div>
    </footer>
  );
}

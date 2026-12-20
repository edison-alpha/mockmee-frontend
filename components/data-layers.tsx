"use client";

import { m } from "motion/react";
import { Reveal, rise } from "@/components/motion-root";
import { cn } from "@/lib/utils";
import { LOGO_ASCII } from "@/lib/ascii-logo";
import { Rails } from "@/components/ui";

type ChipDef = readonly [label: string, swatch?: string];

const LAYERS: ReadonlyArray<{ title: string; text: string; chips: readonly ChipDef[] }> = [
  {
    title: "Shielded checkout",
    text: "Every order gets its own fresh address and a ZIP-321 QR. No account, no email, and no order code in a memo.",
    chips: [["ZIP-321", "#8b5cf6"], ["Fresh address", "#f5b942"], ["No account", "#ff6b4a"], ["No email", "#3ddc84"]],
  },
  {
    title: "OHLCV candles",
    text: "Open, high, low, close and volume from CoinGecko, from the call to now, at the timeframe that fits the call.",
    chips: [["1m"], ["5m"], ["1h"], ["1d"]],
  },
  {
    title: "AI through Overpay",
    text: "Only the post text goes to AI, paid in ZEC through Overpay. Nothing about you is sent, and mockme keeps no logs.",
    chips: [["No logs"], ["No user data"], ["Paid in ZEC"], ["Text only"]],
  },
  {
    title: "Notary ledger",
    text: "Each receipt hash goes as a shielded memo to a ledger account with a public viewing key, chained to the entry before.",
    chips: [["Receipt hash"], ["Prev hash"], ["Entry #"]],
  },
];

export function DataLayers() {
  return (
    <Rails id="data" className="border-t">
      <div className="grid gap-px px-5 pb-[79px] pt-[77px] sm:px-[55px] lg:grid-cols-2 lg:gap-0">
        <m.div
          initial={{ opacity: 0, x: -24 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
          className="relative min-h-[560px] overflow-hidden bg-[#050505] lg:min-h-[725px]"
        >
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_55%_50%_at_50%_46%,rgba(23,163,165,0.38),rgba(14,124,126,0.14)_55%,transparent_80%)]" />
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.35] [background-image:radial-gradient(rgba(255,255,255,0.22)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:radial-gradient(ellipse_70%_65%_at_50%_50%,#000,transparent)]" />
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,rgba(5,5,5,0.7),transparent_22%,transparent_72%,rgba(5,5,5,0.85))]" />
          <m.pre
            aria-hidden="true"
            initial={{ opacity: 0, scale: 1.06 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 2.4, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 m-0 font-mono text-[10px] leading-[10px] text-[#d8f4f4]/90 drop-shadow-[0_0_14px_rgba(23,163,165,0.45)]"
          >
            {LOGO_ASCII}
          </m.pre>
          <h2 className="font-display absolute left-6 top-6 text-[clamp(2rem,3.6vw,2.75rem)] leading-[1.045] tracking-[-0.03em] text-white">
            Private from
            <br />
            the first click
            <br />
            to the receipt
          </h2>
          <p className="absolute bottom-6 left-6 text-lg font-medium leading-normal text-white/80">
            Nobody sees who checked which caller
          </p>
        </m.div>

        <Reveal gap={0.12} className="border border-line">
          {LAYERS.map((l, i) => (
            <m.div
              key={l.title}
              variants={rise}
              className={cn("group px-6 pb-[26px] pt-6 transition-colors duration-300 hover:bg-white/[0.015]", i < LAYERS.length - 1 && "border-b border-line")}
            >
              <h3 className="text-xl font-medium leading-normal text-ink">{l.title}</h3>
              <p className="mt-2.5 max-w-[480px] text-sm leading-[21px] text-mute">{l.text}</p>
              <ul className="mt-[24px] flex flex-wrap gap-2">
                {l.chips.map(([label, swatch]) => (
                  <li
                    key={label}
                    className="flex items-center gap-1.5 rounded-[3px] bg-chip px-[9px] py-[5px] font-mono text-xs leading-normal text-ink-2 transition-transform duration-300 group-hover:-translate-y-px"
                  >
                    {swatch && <span className="size-2.5 rounded-[2px]" style={{ background: swatch }} />}
                    {label}
                  </li>
                ))}
              </ul>
            </m.div>
          ))}
        </Reveal>
      </div>
    </Rails>
  );
}

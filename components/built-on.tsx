"use client";

import { m } from "motion/react";
import { Reveal, fade, rise } from "@/components/motion-root";

const NAMES = ["CoinGecko API", "ZIP-321", "Zcash Build Weekend"] as const;
const item = "font-display text-[22px] leading-normal tracking-[-0.02em] whitespace-nowrap text-[#7a7a7a] transition-colors duration-300 hover:text-white";

export function BuiltOn() {
  return (
    <Reveal gap={0.09} amount={0.5} className="border-b border-line bg-bg">
      <div className="mx-auto flex min-h-24 max-w-[1440px] flex-wrap items-center justify-center gap-x-[72px] gap-y-3 px-6 py-5">
        <m.p variants={fade} className="font-mono text-xs leading-normal tracking-[0.03em] text-faint">BUILT ON</m.p>
        <m.a variants={rise} href="https://z.cash/" target="_blank" rel="noreferrer" className="flex items-center gap-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/landing/zcash.png" alt="" width={28} height={28} className="size-7 object-contain" />
          <span className={item}>Zcash</span>
        </m.a>
        <m.div variants={rise} className="h-5 w-[162.5px]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/landing/overpay.png" alt="Overpay" className="size-full object-contain" />
        </m.div>
        {NAMES.map((n) => (
          <m.p key={n} variants={rise} className={item}>{n}</m.p>
        ))}
      </div>
    </Reveal>
  );
}

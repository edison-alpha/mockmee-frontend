"use client";

import { m } from "motion/react";
import { Reveal, rise } from "@/components/motion-root";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { AnimatedArt } from "@/components/art/animated-art";
import { APP_URL, Rails } from "@/components/ui";

const WAYS = [
  { art: "receipt", title: "Receipt", text: "Paste one X post, pay in shielded ZEC, and see the call price, peak, now and $100 result.", cta: "Paste a call" },
  { art: "report-card", title: "Report card", text: "Drop up to 10 posts from one caller and get a hit rate, average return and best and worst call.", cta: "Grade a caller" },
  { art: "head-to-head", title: "Verify", text: "Check any receipt against the public notary ledger in one click or with our open script.", cta: "Verify a receipt" },
  { art: "leaderboard", title: "Leaderboard", text: "A public ranking of callers by how their calls actually played out.", cta: "Join the waitlist", soon: true },
] as const;

export function WaysToUse() {
  return (
    <Rails id="ways">
      <Reveal gap={0.1} className="px-5 pb-[60px] pt-12 sm:px-[55px]">
        <m.h2 variants={rise} className="font-display text-4xl leading-normal tracking-[-0.02em] text-ink">
          Four ways to use mockme.
        </m.h2>

        <Reveal gap={0.1} className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {WAYS.map((w) => {
            const soon = "soon" in w;
            return (
              <m.a
                key={w.title}
                href={APP_URL}
                variants={rise}
                whileHover={soon ? undefined : { y: -6 }}
                transition={{ type: "spring", stiffness: 300, damping: 24 }}
                className={cn(
                  "group relative block min-h-[388px] overflow-hidden rounded-md border border-line-2 bg-bg-card",
                  soon && "cursor-default",
                )}
              >
                <div
                  className="relative h-[200px] overflow-hidden border-b border-line-2"
                  style={{ background: "radial-gradient(ellipse 50% 50% at 50% 50%, #1f1f1f 0%, #0c0c0c 100%)" }}
                >
                  <div className="absolute inset-y-0 left-1/2 w-[260px] -translate-x-1/2 transition-transform duration-700 ease-out group-hover:scale-105">
                    <AnimatedArt name={w.art} className="size-full" />
                  </div>
                </div>
                <div className="px-[23px] pt-[22px]">
                  <div className={cn("flex items-center gap-2.5", soon && "text-dim")}>
                    <h3 className={cn("font-display text-[22px] leading-normal tracking-[-0.01em]", !soon && "text-ink")}>{w.title}</h3>
                    {soon && <span className="text-xs">Coming soon</span>}
                  </div>
                  <p className={cn("mt-4 max-w-[240px] text-[15px] leading-[22px]", soon ? "text-dim" : "text-mute-2")}>{w.text}</p>
                  <p className={cn("absolute bottom-[29px] left-[23px] flex items-center gap-1.5 text-sm font-medium", soon ? "text-mute" : "text-ink")}>
                    {w.cta}<ArrowUpRight size={15} className="mm-arrow" />
                  </p>
                </div>
              </m.a>
            );
          })}
        </Reveal>
      </Reveal>
    </Rails>
  );
}

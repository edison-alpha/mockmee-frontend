"use client";

import { m } from "motion/react";
import { Reveal, fade, pop, rise } from "@/components/motion-root";
import { Chip, LabelTab } from "@/components/ui";
import { EASE_OUT } from "@/lib/ease";
import { cn } from "@/lib/utils";
import { DOME } from "@/lib/ascii-dome";
import { AnimatedArt } from "@/components/art/animated-art";
import type { ArtName } from "@/components/art/data";
import { PumpDumpArt } from "@/components/art/pump-dump-art";
import { Rails } from "@/components/ui";

/** A chip placed over diagram art by its pixel position in the original frame (art box 410 x 300). */
function ArtChip({ x, y, w = 410, h = 300, children, className, tone }: {
  x: number; y: number; w?: number; h?: number; children: React.ReactNode; className?: string; tone?: "default" | "dark";
}) {
  return (
    <m.span
      variants={pop}
      style={{ left: `${(x / w) * 100}%`, top: `${(y / h) * 100}%` }}
      className="absolute origin-left"
    >
      <Chip tone={tone} className={className}>{children}</Chip>
    </m.span>
  );
}

function CardShell({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <m.article
      variants={rise}
      whileHover={{ backgroundColor: "#0d0d0d" }}
      className={cn("group relative overflow-hidden border-b border-r border-line", className)}
    >
      {children}
    </m.article>
  );
}

function TopCard({ art, title, text, chips }: { art: Exclude<ArtName, "pump-dump">; title: string; text: string; chips: React.ReactNode }) {
  return (
    <CardShell className="min-h-[430px]">
      <Reveal gap={0.12} delay={0.25} amount={0.4} className="relative mx-auto h-[300px] w-full max-w-[400px]">
        <div className="absolute inset-y-0 left-[-1.5%] w-[102.5%] transition-transform duration-700 ease-out group-hover:scale-[1.03]">
          <AnimatedArt name={art} className="size-full" />
          <div className="absolute inset-0">{chips}</div>
        </div>
      </Reveal>
      <div className="px-[23px] pb-6 pt-[29px]">
        <h3 className="text-[19px] font-medium leading-normal text-ink">{title}</h3>
        <p className="mt-3 max-w-[352px] text-sm leading-[21px] text-mute">{text}</p>
      </div>
    </CardShell>
  );
}

function PumpAndDump() {
  return <PumpDumpArt chips className="relative aspect-[760/410] w-full lg:absolute lg:left-[34.92%] lg:top-[2.1%] lg:w-[63.33%]" />;
}

export function Receipts() {
  return (
    <Rails id="receipts" className="overflow-hidden">
      <LabelTab>RECEIPTS</LabelTab>

      <m.pre
        aria-hidden="true"
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 2, ease: EASE_OUT }}
        className="pointer-events-none absolute right-[clamp(40px,8vw,160px)] top-[30px] m-0 hidden bg-gradient-to-r from-[#d9d9d9]/90 to-[#595959]/50 bg-clip-text font-mono text-[8px] leading-[7.4px] text-transparent lg:block"
      >
        {DOME.replace(/^\n/, "")}
      </m.pre>

      <Reveal gap={0.1} className="px-5 pb-[50px] pt-[96px] sm:px-[55px]">
        <m.h2 variants={rise} className="font-display text-[40px] leading-[44px] tracking-[-0.02em] text-ink">
          Every call,
          <br />
          with the receipt attached
        </m.h2>
        <m.p variants={rise} className="mt-4 max-w-[470px] text-[15px] leading-[23px] text-mute">
          Screenshots of green candles prove nothing. mockme reads the post, finds the exact token, and pulls the real price from the minute it was posted.
        </m.p>

        <Reveal gap={0.14} className="mt-[31px] border-l border-t border-line">
          <div className="grid md:grid-cols-3">
            <TopCard
              art="call-minute"
              title="Price at the minute of the post"
              text="mockme matches the post time to the token’s first candle, so the call price is the real one, not a guess."
              chips={<ArtChip x={245} y={142}>14:02 · $0.00418</ArtChip>}
            />
            <TopCard
              art="orbit"
              title="Peak, low and now"
              text="Every receipt shows the high after the call, the lowest point, and where the token trades today."
              chips={
                <>
                  <ArtChip x={41} y={96}>CALL</ArtChip>
                  <ArtChip x={223} y={44}>PEAK 3.12x</ArtChip>
                  <ArtChip x={305} y={160} className="text-bad">NOW 0.08x</ArtChip>
                </>
              }
            />
            <TopCard
              art="seal-dome"
              title="Notarized on Zcash"
              text="Each receipt hash is chained into a public ledger on Zcash, so nobody can edit or drop it. Not even us."
              chips={
                <m.span
                  variants={fade}
                  style={{ left: `${(165 / 410) * 100}%`, top: `${(128 / 300) * 100}%` }}
                  className="absolute whitespace-nowrap font-mono text-xs leading-normal tracking-[0.02em] text-[#9a9a9a]"
                >
                  ✓ NOTARIZED ON ZCASH
                </m.span>
              }
            />
          </div>

          <CardShell className="min-h-[430px] bg-bg-deep lg:aspect-[1200/430] lg:min-h-0">
            <div className="flex flex-col gap-8 p-6 lg:block lg:p-0">
              <div className="lg:absolute lg:left-[23px] lg:top-[169px]">
                <h3 className="font-display text-[32px] leading-normal tracking-[-0.02em] text-ink">$100 at the call, today</h3>
                <p className="mt-4 max-w-[360px] text-sm leading-[21px] text-mute">
                  The number that settles it. mockme runs the money from the minute of the post to now, so a 50x promise meets its real exit.
                </p>
              </div>
              <PumpAndDump />
            </div>
          </CardShell>
        </Reveal>
      </Reveal>
    </Rails>
  );
}

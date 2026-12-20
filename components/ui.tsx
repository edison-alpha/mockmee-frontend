"use client";

import { m } from "motion/react";
import type { ComponentProps, ReactNode } from "react";
import { SPRING_PRESS } from "@/lib/ease";
import { cn } from "@/lib/utils";

/** Where the buttons point. Set NEXT_PUBLIC_APP_URL at build time once the app has an address. */
export const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "/start";

export const cx = cn;

/* ---------- buttons ---------- */

type Variant = "primary" | "ghost";

const base =
  "relative inline-flex shrink-0 items-center gap-2.5 rounded-full border px-[18px] py-2.5 font-display text-[15px] leading-normal tracking-[-0.01em] whitespace-nowrap transition-colors duration-300";

const variants: Record<Variant, string> = {
  primary: "border-black/15 bg-white text-bg hover:bg-white/85",
  ghost: "border-white/35 bg-white/[0.04] text-white hover:bg-white/15",
};

type Props = ComponentProps<typeof m.a> & { variant?: Variant };

export function ButtonLink({ variant = "primary", className, children, ...props }: Props) {
  return (
    <m.a
      whileHover={{ y: -1 }}
      whileTap={{ scale: 0.96 }}
      transition={SPRING_PRESS}
      className={cn(base, variants[variant], className)}
      {...props}
    >
      {children}
    </m.a>
  );
}

export function Button({
  variant = "primary",
  className,
  children,
  ...props
}: ComponentProps<typeof m.button> & { variant?: Variant }) {
  return (
    <m.button
      whileHover={{ y: -1 }}
      whileTap={{ scale: 0.96 }}
      transition={SPRING_PRESS}
      className={cn(base, variants[variant], className)}
      {...props}
    >
      {children}
    </m.button>
  );
}

/* ---------- chips and labels ---------- */

/** Small mono label used on the diagrams and in the data-layer rows. */
export function Chip({
  children,
  className,
  tone = "default",
}: {
  children: ReactNode;
  className?: string;
  tone?: "default" | "dark";
}) {
  return (
    <span
      className={cn(
        "inline-flex items-start rounded-[2px] px-1.5 py-[3px] font-mono text-[11px] leading-normal tracking-[0.01em] whitespace-nowrap",
        tone === "default" ? "bg-chip text-ink" : "bg-[#141414] text-[#cfcfcf]",
        className,
      )}
    >
      {children}
    </span>
  );
}

/** Tab label pinned to the top-left corner of a section. */
export function LabelTab({ children }: { children: ReactNode }) {
  return (
    <span className="absolute -left-px -top-px z-10 rounded-br-[6px] border border-line-2 bg-bg px-2.5 py-[7px] font-mono text-xs leading-normal text-[#ededed]">
      {children}
    </span>
  );
}

/* ---------- layout ---------- */

/** The 1312px column with the thin vertical rails every body section sits inside. */
export function Rails({ children, className, id }: { children: ReactNode; className?: string; id?: string }) {
  return (
    <section id={id} className="bg-bg">
      <div className={cn("relative mx-auto w-full max-w-[1600px] border-x border-line", className)}>{children}</div>
    </section>
  );
}

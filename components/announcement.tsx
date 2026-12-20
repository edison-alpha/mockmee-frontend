"use client";

import { m } from "motion/react";
import { ArrowRight } from "lucide-react";
import { EASE_OUT } from "@/lib/ease";

export function Announcement() {
  return (
    <m.div
      initial={{ opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, ease: EASE_OUT }}
      className="relative flex h-12 items-center justify-center border-b border-line bg-[#111] px-4"
    >
      <div className="flex items-center gap-4 text-sm">
        <p className="text-ink-2">mockme is live for Zcash Build Weekend</p>
        <span aria-hidden="true" className="hidden h-4 w-px bg-[#3a3a3a] sm:block" />
        <a href="#cta" className="group hidden font-medium text-white sm:block">
          Read the thread <ArrowRight size={14} className="mm-arrow ml-1 inline-block align-[-2px]" />
        </a>
      </div>
    </m.div>
  );
}
